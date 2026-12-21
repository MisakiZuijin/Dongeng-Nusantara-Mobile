import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import {
  createAccount,
  createProfile,
  deleteAccountData,
  deleteProfile,
  getAccountByEmail,
  getAccountById,
  getMeta,
  getProfilesByAccount,
  getReadingProgressByAccount,
  initDatabase,
  listSavedAccounts,
  reassignProfilesToAccount,
  replaceProfilesAndProgressForAccount,
  resetProfileProgress,
  setMeta,
  updateAccountName,
  updateAccountPassword,
  updateProfile,
  updateProfileStreak,
  upsertAccountCache,
} from '@/db/database';
import { GUEST_ACCOUNT_ID } from '@/db/seedData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  checkIsAdminUser,
  deleteChildProfileFromCloud,
  deleteOwnAccountInCloud,
  mapSupabaseAuthError,
  pullFamilyDataFromCloud,
  pushBatchProfilesAndProgressToCloud,
  pushChildProfileToCloud,
  resetChildProgressInCloud,
  syncParentAccountToCloud,
} from '@/lib/supabaseSync';
import type {
  AgeBracket,
  AuthResult,
  AvatarKey,
  ChildProfile,
  CloudSyncStatus,
  PublicParentAccount,
  SessionMode,
  UserRole,
} from '@/types/models';
import {
  generateSalt,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  validatePasswordStrength,
  verifyPassword,
} from '@/utils/authCrypto';

const LEGACY_SECURE_PIN_KEY = 'dongeng_parent_pin';

function getPinStorageKey(accountScope: string): string {
  const safeScope = accountScope.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `dongeng_parent_pin_${safeScope}`;
}

function getPendingChildMetaKey(email: string): string {
  return `pending_child_${normalizeEmail(email)}`;
}

async function readStorageKey(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(key)
        : null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorageKey(key: string, value: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (value === null) {
          window.localStorage.removeItem(key);
        } else {
          window.localStorage.setItem(key, value);
        }
      }
    } catch {
      // Ignore web storage restrictions
    }
    return;
  }
  try {
    if (value === null) {
      await SecureStore.deleteItemAsync(key);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
  } catch {
    // Ignore secure store fallback on unsupported environments
  }
}

async function safeGetSecurePin(accountScope: string): Promise<string | null> {
  const scoped = await readStorageKey(getPinStorageKey(accountScope));
  if (scoped !== null) return scoped;
  if (accountScope === GUEST_ACCOUNT_ID) {
    return readStorageKey(LEGACY_SECURE_PIN_KEY);
  }
  return null;
}

async function safeSetSecurePin(accountScope: string, pin: string | null): Promise<void> {
  await writeStorageKey(getPinStorageKey(accountScope), pin);
  if (accountScope === GUEST_ACCOUNT_ID && pin === null) {
    await writeStorageKey(LEGACY_SECURE_PIN_KEY, null);
  }
}

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatLocalDate(d);
}

function makeUniqueProfileId(): string {
  return `profile-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function defaultAgeForBracket(ageBracket: AgeBracket): number {
  if (ageBracket === '3-5') return 4;
  if (ageBracket === '6-8') return 7;
  return 10;
}

export interface RegisterFamilyInput {
  parentName: string;
  email: string;
  password: string;
  childName: string;
  ageBracket: AgeBracket;
  ageYears?: number;
  avatarKey?: AvatarKey;
  migrateGuestProfiles?: boolean;
}

interface PendingChildDraft {
  childName: string;
  ageBracket: AgeBracket;
  ageYears: number;
  avatarKey: AvatarKey;
  migrateGuestProfiles?: boolean;
}

interface SessionState {
  isBooted: boolean;
  onboardingDone: boolean;
  sessionMode: SessionMode;
  activeAccountId: string | null;
  parentName: string;
  parentEmail: string;
  lastLoginEmail: string;
  savedAccounts: PublicParentAccount[];
  parentPin: string | null;
  profiles: ChildProfile[];
  activeProfile: ChildProfile | null;
  isAdmin: boolean;
  userRole: UserRole;
  isSupabaseEnabled: boolean;
  cloudSyncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  hydrate: () => Promise<void>;
  syncNow: () => Promise<boolean>;
  completeOnboarding: () => Promise<void>;
  loginAsGuest: () => Promise<void>;
  loginWithAccount: (
    email: string,
    password: string,
    options?: { expectedRole?: 'admin' | 'user' }
  ) => Promise<AuthResult>;
  registerFamily: (input: RegisterFamilyInput) => Promise<AuthResult>;
  resetAccountPassword: (email: string, newPassword?: string) => Promise<AuthResult>;
  updateParentName: (name: string) => Promise<AuthResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
  selectProfile: (profileId: string) => Promise<void>;
  addChildProfile: (input: {
    name: string;
    ageBracket: AgeBracket;
    ageYears?: number;
    avatarKey: AvatarKey;
  }) => Promise<ChildProfile>;
  editChildProfile: (input: {
    id: string;
    name: string;
    ageBracket: AgeBracket;
    ageYears: number;
    avatarKey: AvatarKey;
  }) => Promise<ChildProfile | null>;
  deleteChildProfile: (profileId: string) => Promise<void>;
  resetChildProgress: (profileId: string) => Promise<void>;
  recordReadingStreak: () => Promise<number>;
  setParentPin: (pin: string | null) => Promise<void>;
  markCloudSynced: (synced: boolean) => void;
  deleteCurrentAccount: () => Promise<AuthResult>;
  logout: () => Promise<void>;
}

async function ensureProfilesForScope(accountScope: string): Promise<ChildProfile[]> {
  const existing = await getProfilesByAccount(accountScope);
  if (existing.length > 0) return existing;

  const created = await createProfile({
    id: makeUniqueProfileId(),
    accountId: accountScope,
    name: accountScope === GUEST_ACCOUNT_ID ? 'Adek' : 'Si Kecil',
    ageBracket: '6-8',
    ageYears: 7,
    avatarKey: 'kancil',
  });
  return [created];
}

async function hydrateSupabaseAccountSession(
  userId: string,
  userEmail: string,
  fallbackName: string,
  preferredProfileId: string | null
): Promise<{
  account: PublicParentAccount;
  profiles: ChildProfile[];
  activeProfile: ChildProfile | null;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
}> {
  const cleanEmail = normalizeEmail(userEmail);
  const pulled = await pullFamilyDataFromCloud(userId);
  const resolvedName =
    pulled?.parentName?.trim() ||
    fallbackName.trim() ||
    cleanEmail.split('@')[0] ||
    'Orang Tua';

  const account = await upsertAccountCache({
    id: userId,
    name: resolvedName,
    email: cleanEmail,
  });

  let syncStatus: CloudSyncStatus = pulled ? 'synced' : 'offline';
  let lastSyncedAt: string | null = pulled ? new Date().toISOString() : null;
  let profiles: ChildProfile[] = [];

  if (pulled) {
    // Ensure parent_accounts row exists in Supabase
    if (!pulled.parentName) {
      await syncParentAccountToCloud({
        userId,
        fullName: resolvedName,
        email: cleanEmail,
      });
    }

    if (pulled.profiles.length > 0) {
      await replaceProfilesAndProgressForAccount(
        userId,
        pulled.profiles,
        pulled.readingProgress
      );
      profiles = pulled.profiles;
    } else {
      // Check if a pending child draft was saved during sign-up before email confirmation
      const pendingRaw = await getMeta(getPendingChildMetaKey(cleanEmail));
      let pendingDraft: PendingChildDraft | null = null;
      if (pendingRaw) {
        try {
          pendingDraft = JSON.parse(pendingRaw) as PendingChildDraft;
        } catch {
          pendingDraft = null;
        }
      }

      if (pendingDraft?.migrateGuestProfiles) {
        const guestProfiles = await getProfilesByAccount(GUEST_ACCOUNT_ID);
        if (guestProfiles.length > 0) {
          await reassignProfilesToAccount(GUEST_ACCOUNT_ID, userId);
          profiles = await getProfilesByAccount(userId);
          const localProgress = await getReadingProgressByAccount(userId);
          await pushBatchProfilesAndProgressToCloud(userId, profiles, localProgress);
        }
      }

      if (profiles.length === 0) {
        const existingLocal = await getProfilesByAccount(userId);
        if (existingLocal.length > 0) {
          profiles = existingLocal;
          const localProgress = await getReadingProgressByAccount(userId);
          await pushBatchProfilesAndProgressToCloud(userId, profiles, localProgress);
        } else {
          const child = await createProfile({
            id: makeUniqueProfileId(),
            accountId: userId,
            name: pendingDraft?.childName?.trim() || 'Si Kecil',
            ageBracket: pendingDraft?.ageBracket ?? '6-8',
            ageYears:
              pendingDraft?.ageYears ??
              defaultAgeForBracket(pendingDraft?.ageBracket ?? '6-8'),
            avatarKey: pendingDraft?.avatarKey ?? 'kancil',
          });
          profiles = [child];
          await pushChildProfileToCloud(userId, child);
        }
      }

      if (pendingRaw) {
        await setMeta(getPendingChildMetaKey(cleanEmail), '');
      }
    }
  } else {
    profiles = await ensureProfilesForScope(userId);
  }

  const activeProfile = preferredProfileId
    ? profiles.find((p) => p.id === preferredProfileId) ?? null
    : null;

  return { account, profiles, activeProfile, syncStatus, lastSyncedAt };
}

export const useSessionStore = create<SessionState>((set, get) => ({
  isBooted: false,
  onboardingDone: false,
  sessionMode: 'none',
  activeAccountId: null,
  parentName: 'Orang Tua',
  parentEmail: '',
  lastLoginEmail: '',
  savedAccounts: [],
  parentPin: null,
  profiles: [],
  activeProfile: null,
  isAdmin: false,
  userRole: null,
  isSupabaseEnabled: isSupabaseConfigured,
  cloudSyncStatus: 'idle',
  lastSyncedAt: null,

  hydrate: async () => {
    await initDatabase();
    const [
      onboardingVal,
      sessionVal,
      activeAccountIdVal,
      activeProfileIdVal,
      lastLoginEmailVal,
      legacyParentEmailVal,
      savedAccountsInit,
    ] = await Promise.all([
      getMeta('onboarding_done'),
      getMeta('session_mode'),
      getMeta('active_account_id'),
      getMeta('active_profile_id'),
      getMeta('last_login_email'),
      getMeta('parent_email'),
      listSavedAccounts(),
    ]);

    const rememberedEmail = lastLoginEmailVal || legacyParentEmailVal || '';
    const rawMode = (sessionVal as SessionMode) || 'none';

    // 1. Check live Supabase Auth session first
    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        const supaUser = data.session?.user ?? null;
        if (supaUser && supaUser.email) {
          const metaName =
            typeof supaUser.user_metadata?.full_name === 'string'
              ? supaUser.user_metadata.full_name
              : '';
          const hydrated = await hydrateSupabaseAccountSession(
            supaUser.id,
            supaUser.email,
            metaName,
            activeProfileIdVal
          );
          const [pin, savedAccounts, isAdmin] = await Promise.all([
            safeGetSecurePin(supaUser.id),
            listSavedAccounts(),
            checkIsAdminUser(supaUser.id),
          ]);

          await Promise.all([
            setMeta('onboarding_done', '1'),
            setMeta('session_mode', 'account'),
            setMeta('active_account_id', supaUser.id),
            setMeta('last_login_email', hydrated.account.email),
          ]);

          set({
            isBooted: true,
            onboardingDone: true,
            sessionMode: 'account',
            activeAccountId: supaUser.id,
            parentName: hydrated.account.name,
            parentEmail: hydrated.account.email,
            lastLoginEmail: hydrated.account.email,
            savedAccounts,
            parentPin: pin,
            profiles: hydrated.profiles,
            activeProfile: isAdmin ? null : hydrated.activeProfile,
            isAdmin,
            userRole: isAdmin ? 'admin' : 'user',
            isSupabaseEnabled: true,
            cloudSyncStatus: hydrated.syncStatus,
            lastSyncedAt: hydrated.lastSyncedAt,
          });
          return;
        }
      } catch {
        // Fall through to cached offline account or guest mode below
      }
    }

    // 2. Cached account session (local-only mode or offline fallback)
    if (rawMode === 'account' && activeAccountIdVal) {
      const account = await getAccountById(activeAccountIdVal);
      if (account) {
        const [profiles, pin] = await Promise.all([
          ensureProfilesForScope(account.id),
          safeGetSecurePin(account.id),
        ]);
        const activeProfile = activeProfileIdVal
          ? profiles.find((p) => p.id === activeProfileIdVal) ?? null
          : null;

        set({
          isBooted: true,
          onboardingDone: onboardingVal === '1',
          sessionMode: 'account',
          activeAccountId: account.id,
          parentName: account.name,
          parentEmail: account.email,
          lastLoginEmail: account.email,
          savedAccounts: savedAccountsInit,
          parentPin: pin,
          profiles,
          activeProfile,
          isAdmin: false,
          userRole: 'user',
          isSupabaseEnabled: isSupabaseConfigured,
          cloudSyncStatus: isSupabaseConfigured ? 'offline' : 'idle',
          lastSyncedAt: null,
        });
        return;
      }

      await Promise.all([
        setMeta('session_mode', 'none'),
        setMeta('active_account_id', ''),
        setMeta('active_profile_id', ''),
      ]);
    }

    // 3. Guest mode
    if (rawMode === 'guest') {
      const [profiles, pin] = await Promise.all([
        ensureProfilesForScope(GUEST_ACCOUNT_ID),
        safeGetSecurePin(GUEST_ACCOUNT_ID),
      ]);
      const activeProfile = activeProfileIdVal
        ? profiles.find((p) => p.id === activeProfileIdVal) ?? null
        : null;

      set({
        isBooted: true,
        onboardingDone: onboardingVal === '1',
        sessionMode: 'guest',
        activeAccountId: GUEST_ACCOUNT_ID,
        parentName: 'Mode Tamu',
        parentEmail: '',
        lastLoginEmail: rememberedEmail,
        savedAccounts: savedAccountsInit,
        parentPin: pin,
        profiles,
        activeProfile,
        isAdmin: false,
        userRole: 'guest',
        isSupabaseEnabled: isSupabaseConfigured,
        cloudSyncStatus: 'idle',
        lastSyncedAt: null,
      });
      return;
    }

    // 4. Signed out
    set({
      isBooted: true,
      onboardingDone: onboardingVal === '1',
      sessionMode: 'none',
      activeAccountId: null,
      parentName: 'Orang Tua',
      parentEmail: '',
      lastLoginEmail: rememberedEmail,
      savedAccounts: savedAccountsInit,
      parentPin: null,
      profiles: [],
      activeProfile: null,
      isAdmin: false,
      userRole: null,
      isSupabaseEnabled: isSupabaseConfigured,
      cloudSyncStatus: 'idle',
      lastSyncedAt: null,
    });
  },

  syncNow: async () => {
    const { sessionMode, activeAccountId, parentName, parentEmail, activeProfile } = get();
    if (!isSupabaseConfigured || !supabase || sessionMode !== 'account' || !activeAccountId) {
      return false;
    }

    set({ cloudSyncStatus: 'syncing' });
    try {
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user?.id;
      if (!userId) {
        set({ cloudSyncStatus: 'offline' });
        return false;
      }

      const [localProfiles, localProgress] = await Promise.all([
        getProfilesByAccount(userId),
        getReadingProgressByAccount(userId),
      ]);

      const pushedAccount = await syncParentAccountToCloud({
        userId,
        fullName: parentName,
        email: parentEmail || data.session?.user?.email || '',
      });
      const pushedBatch = await pushBatchProfilesAndProgressToCloud(
        userId,
        localProfiles,
        localProgress
      );

      const pulled = await pullFamilyDataFromCloud(userId);
      if (pulled && pulled.profiles.length > 0) {
        await replaceProfilesAndProgressForAccount(
          userId,
          pulled.profiles,
          pulled.readingProgress
        );
        const nextActive = activeProfile
          ? pulled.profiles.find((p) => p.id === activeProfile.id) ?? pulled.profiles[0] ?? null
          : pulled.profiles[0] ?? null;

        set({
          profiles: pulled.profiles,
          activeProfile: nextActive,
          parentName: pulled.parentName || parentName,
          cloudSyncStatus: pushedAccount && pushedBatch ? 'synced' : 'offline',
          lastSyncedAt: new Date().toISOString(),
        });
        return pushedAccount && pushedBatch;
      }

      const ok = pushedAccount && pushedBatch;
      set({
        cloudSyncStatus: ok ? 'synced' : 'offline',
        lastSyncedAt: ok ? new Date().toISOString() : get().lastSyncedAt,
      });
      return ok;
    } catch {
      set({ cloudSyncStatus: 'error' });
      return false;
    }
  },

  completeOnboarding: async () => {
    await setMeta('onboarding_done', '1');
    set({ onboardingDone: true });
  },

  loginAsGuest: async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore offline signOut failures
      }
    }

    const [profiles, pin] = await Promise.all([
      ensureProfilesForScope(GUEST_ACCOUNT_ID),
      safeGetSecurePin(GUEST_ACCOUNT_ID),
    ]);
    await Promise.all([
      setMeta('onboarding_done', '1'),
      setMeta('session_mode', 'guest'),
      setMeta('active_account_id', GUEST_ACCOUNT_ID),
      setMeta('active_profile_id', ''),
    ]);
    set({
      onboardingDone: true,
      sessionMode: 'guest',
      activeAccountId: GUEST_ACCOUNT_ID,
      parentName: 'Mode Tamu',
      parentEmail: '',
      parentPin: pin,
      profiles,
      activeProfile: null,
      isAdmin: false,
      userRole: 'guest',
      cloudSyncStatus: 'idle',
      lastSyncedAt: null,
    });
  },

  loginWithAccount: async (
    email: string,
    password: string,
    options?: { expectedRole?: 'admin' | 'user' }
  ): Promise<AuthResult> => {
    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      return {
        ok: false,
        code: 'INVALID_EMAIL',
        message: 'Format alamat email belum valid.',
      };
    }

    if (!password) {
      return {
        ok: false,
        code: 'WRONG_PASSWORD',
        message: 'Masukkan kata sandi akun Anda.',
      };
    }

    // Supabase Auth primary path
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        const mapped = mapSupabaseAuthError(error);
        return { ok: false, code: mapped.code, message: mapped.message };
      }

      const isAdmin = await checkIsAdminUser(data.user.id);

      if (options?.expectedRole === 'admin' && !isAdmin) {
        try {
          await supabase.auth.signOut();
        } catch {
          // ignore
        }
        return {
          ok: false,
          code: 'ROLE_MISMATCH',
          message:
            'Akun ini bukan role Admin. Silakan masuk melalui tab Masuk Keluarga (User).',
        };
      }

      if (options?.expectedRole === 'user' && isAdmin) {
        try {
          await supabase.auth.signOut();
        } catch {
          // ignore
        }
        return {
          ok: false,
          code: 'ROLE_MISMATCH',
          message:
            'Akun ini terdaftar sebagai Admin. Silakan masuk melalui tab Masuk Admin.',
        };
      }

      const metaName =
        typeof data.user.user_metadata?.full_name === 'string'
          ? data.user.user_metadata.full_name
          : '';
      const hydrated = await hydrateSupabaseAccountSession(
        data.user.id,
        data.user.email || cleanEmail,
        metaName,
        null
      );

      const [pin, savedAccounts] = await Promise.all([
        safeGetSecurePin(data.user.id),
        listSavedAccounts(),
      ]);

      await Promise.all([
        setMeta('onboarding_done', '1'),
        setMeta('session_mode', 'account'),
        setMeta('active_account_id', data.user.id),
        setMeta('active_profile_id', ''),
        setMeta('last_login_email', hydrated.account.email),
      ]);

      const resolvedRole: 'admin' | 'user' = isAdmin ? 'admin' : 'user';
      set({
        onboardingDone: true,
        sessionMode: 'account',
        activeAccountId: data.user.id,
        parentName: hydrated.account.name,
        parentEmail: hydrated.account.email,
        lastLoginEmail: hydrated.account.email,
        savedAccounts,
        parentPin: pin,
        profiles: hydrated.profiles,
        activeProfile: null,
        isAdmin,
        userRole: resolvedRole,
        cloudSyncStatus: hydrated.syncStatus,
        lastSyncedAt: hydrated.lastSyncedAt,
      });

      return { ok: true, account: hydrated.account, role: resolvedRole };
    }

    if (options?.expectedRole === 'admin') {
      return {
        ok: false,
        code: 'ROLE_MISMATCH',
        message: 'Login Admin membutuhkan koneksi Supabase Cloud yang aktif.',
      };
    }

    // Offline local fallback when Supabase env is not configured
    const account = await getAccountByEmail(cleanEmail);
    if (!account) {
      return {
        ok: false,
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Email belum terdaftar di perangkat ini. Silakan daftar akun keluarga terlebih dahulu.',
      };
    }

    const valid = verifyPassword(password, account.passwordSalt, account.passwordHash);
    if (!valid) {
      return {
        ok: false,
        code: 'WRONG_PASSWORD',
        message: 'Kata sandi belum sesuai. Periksa kembali atau gunakan Lupa Kata Sandi.',
      };
    }

    const [profiles, pin, savedAccounts] = await Promise.all([
      ensureProfilesForScope(account.id),
      safeGetSecurePin(account.id),
      listSavedAccounts(),
    ]);

    await Promise.all([
      setMeta('onboarding_done', '1'),
      setMeta('session_mode', 'account'),
      setMeta('active_account_id', account.id),
      setMeta('active_profile_id', ''),
      setMeta('last_login_email', account.email),
    ]);

    set({
      onboardingDone: true,
      sessionMode: 'account',
      activeAccountId: account.id,
      parentName: account.name,
      parentEmail: account.email,
      lastLoginEmail: account.email,
      savedAccounts,
      parentPin: pin,
      profiles,
      activeProfile: null,
      isAdmin: false,
      userRole: 'user',
    });

    return {
      ok: true,
      role: 'user',
      account: {
        id: account.id,
        name: account.name,
        email: account.email,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
      },
    };
  },

  registerFamily: async (input: RegisterFamilyInput): Promise<AuthResult> => {
    const cleanParentName = input.parentName.trim();
    const cleanEmail = normalizeEmail(input.email);
    const cleanChildName = input.childName.trim();

    if (cleanParentName.length < 2) {
      return {
        ok: false,
        code: 'INVALID_NAME',
        message: 'Nama orang tua minimal terdiri dari 2 huruf.',
      };
    }

    if (!isValidEmail(cleanEmail)) {
      return {
        ok: false,
        code: 'INVALID_EMAIL',
        message: 'Masukkan alamat email yang valid (contoh: bunda@keluarga.id).',
      };
    }

    const pwCheck = validatePasswordStrength(input.password);
    if (!pwCheck.valid) {
      return {
        ok: false,
        code: 'WEAK_PASSWORD',
        message: pwCheck.reason || 'Kata sandi belum memenuhi syarat keamanan.',
      };
    }

    const resolvedAgeYears = input.ageYears ?? defaultAgeForBracket(input.ageBracket);
    const resolvedAvatar: AvatarKey = input.avatarKey ?? 'kancil';

    // Supabase Auth primary path
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: input.password,
        options: {
          data: {
            full_name: cleanParentName,
          },
        },
      });

      if (error) {
        const mapped = mapSupabaseAuthError(error);
        return { ok: false, code: mapped.code, message: mapped.message };
      }

      const supaUser = data.user;
      if (!supaUser) {
        return {
          ok: false,
          code: 'UNKNOWN',
          message: 'Gagal membuat akun di Supabase. Coba lagi sesaat lagi.',
        };
      }

      // Supabase returns empty identities when an account with this email already exists
      if (Array.isArray(supaUser.identities) && supaUser.identities.length === 0) {
        return {
          ok: false,
          code: 'EMAIL_EXISTS',
          message: 'Email ini sudah terdaftar di Supabase. Silakan masuk dengan akun tersebut.',
        };
      }

      // Case A: Email confirmation required (no session returned yet)
      if (!data.session) {
        const draft: PendingChildDraft = {
          childName: cleanChildName || 'Si Kecil',
          ageBracket: input.ageBracket,
          ageYears: resolvedAgeYears,
          avatarKey: resolvedAvatar,
          migrateGuestProfiles: input.migrateGuestProfiles,
        };
        await Promise.all([
          setMeta(getPendingChildMetaKey(cleanEmail), JSON.stringify(draft)),
          setMeta('last_login_email', cleanEmail),
        ]);
        set({ lastLoginEmail: cleanEmail });

        return {
          ok: true,
          needsEmailConfirmation: true,
          infoMessage:
            'Akun keluarga berhasil dibuat! Cek inbox email Anda untuk mengonfirmasi pendaftaran, lalu masuk menggunakan email & kata sandi tersebut.',
        };
      }

      // Case B: Immediate live session returned
      const userId = supaUser.id;
      const createdAccount = await upsertAccountCache({
        id: userId,
        name: cleanParentName,
        email: cleanEmail,
      });

      await syncParentAccountToCloud({
        userId,
        fullName: cleanParentName,
        email: cleanEmail,
      });

      let profiles: ChildProfile[] = [];
      let inheritedPin: string | null = null;

      if (input.migrateGuestProfiles) {
        const guestProfiles = await getProfilesByAccount(GUEST_ACCOUNT_ID);
        if (guestProfiles.length > 0) {
          await reassignProfilesToAccount(GUEST_ACCOUNT_ID, userId);
          profiles = await getProfilesByAccount(userId);
          const migratedProgress = await getReadingProgressByAccount(userId);
          await pushBatchProfilesAndProgressToCloud(userId, profiles, migratedProgress);
        }
        const guestPin = await safeGetSecurePin(GUEST_ACCOUNT_ID);
        if (guestPin) {
          await safeSetSecurePin(userId, guestPin);
          inheritedPin = guestPin;
        }
      }

      if (profiles.length === 0) {
        const child = await createProfile({
          id: makeUniqueProfileId(),
          accountId: userId,
          name: cleanChildName || 'Si Kecil',
          ageBracket: input.ageBracket,
          ageYears: resolvedAgeYears,
          avatarKey: resolvedAvatar,
        });
        profiles = [child];
        await pushChildProfileToCloud(userId, child);
      }

      const firstProfile = profiles[0] ?? null;
      const savedAccounts = await listSavedAccounts();
      const nowIso = new Date().toISOString();

      await Promise.all([
        setMeta('onboarding_done', '1'),
        setMeta('session_mode', 'account'),
        setMeta('active_account_id', userId),
        setMeta('active_profile_id', firstProfile?.id ?? ''),
        setMeta('last_login_email', createdAccount.email),
      ]);

      set({
        onboardingDone: true,
        sessionMode: 'account',
        activeAccountId: userId,
        parentName: createdAccount.name,
        parentEmail: createdAccount.email,
        lastLoginEmail: createdAccount.email,
        savedAccounts,
        parentPin: inheritedPin,
        profiles,
        activeProfile: firstProfile,
        isAdmin: false,
        userRole: 'user',
        cloudSyncStatus: 'synced',
        lastSyncedAt: nowIso,
      });

      return { ok: true, account: createdAccount };
    }

    // Local-only fallback when Supabase is not configured
    const existing = await getAccountByEmail(cleanEmail);
    if (existing) {
      return {
        ok: false,
        code: 'EMAIL_EXISTS',
        message: 'Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.',
      };
    }

    const salt = generateSalt();
    const passwordHash = hashPassword(input.password, salt);
    const accountId = `acc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const createdAccount = await createAccount({
      id: accountId,
      name: cleanParentName,
      email: cleanEmail,
      passwordHash,
      passwordSalt: salt,
    });

    let profiles: ChildProfile[] = [];
    let inheritedPin: string | null = null;

    if (input.migrateGuestProfiles) {
      const guestProfiles = await getProfilesByAccount(GUEST_ACCOUNT_ID);
      if (guestProfiles.length > 0) {
        await reassignProfilesToAccount(GUEST_ACCOUNT_ID, accountId);
        profiles = await getProfilesByAccount(accountId);
      }
      const guestPin = await safeGetSecurePin(GUEST_ACCOUNT_ID);
      if (guestPin) {
        await safeSetSecurePin(accountId, guestPin);
        inheritedPin = guestPin;
      }
    }

    if (profiles.length === 0) {
      const child = await createProfile({
        id: makeUniqueProfileId(),
        accountId,
        name: cleanChildName || 'Si Kecil',
        ageBracket: input.ageBracket,
        ageYears: resolvedAgeYears,
        avatarKey: resolvedAvatar,
      });
      profiles = [child];
    }

    const firstProfile = profiles[0] ?? null;
    const savedAccounts = await listSavedAccounts();

    await Promise.all([
      setMeta('onboarding_done', '1'),
      setMeta('session_mode', 'account'),
      setMeta('active_account_id', accountId),
      setMeta('active_profile_id', firstProfile?.id ?? ''),
      setMeta('last_login_email', createdAccount.email),
    ]);

    set({
      onboardingDone: true,
      sessionMode: 'account',
      activeAccountId: accountId,
      parentName: createdAccount.name,
      parentEmail: createdAccount.email,
      lastLoginEmail: createdAccount.email,
      savedAccounts,
      parentPin: inheritedPin,
      profiles,
      activeProfile: firstProfile,
      isAdmin: false,
      userRole: 'user',
    });

    return { ok: true, role: 'user', account: createdAccount };
  },

  resetAccountPassword: async (
    email: string,
    newPassword?: string
  ): Promise<AuthResult> => {
    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      return {
        ok: false,
        code: 'INVALID_EMAIL',
        message: 'Masukkan alamat email yang valid.',
      };
    }

    // Supabase Auth sends a real password recovery email
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) {
        const mapped = mapSupabaseAuthError(error);
        return { ok: false, code: mapped.code, message: mapped.message };
      }
      await setMeta('last_login_email', cleanEmail);
      set({ lastLoginEmail: cleanEmail });
      return {
        ok: true,
        infoMessage:
          'Tautan atur ulang kata sandi sudah dikirim ke email Anda melalui Supabase. Silakan cek inbox atau folder spam.',
      };
    }

    // Offline local fallback
    const pwCheck = validatePasswordStrength(newPassword || '');
    if (!pwCheck.valid) {
      return {
        ok: false,
        code: 'WEAK_PASSWORD',
        message: pwCheck.reason || 'Kata sandi baru belum memenuhi syarat.',
      };
    }

    const account = await getAccountByEmail(cleanEmail);
    if (!account) {
      return {
        ok: false,
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Email tidak ditemukan pada akun yang tersimpan di perangkat ini.',
      };
    }

    const newSalt = generateSalt();
    const newHash = hashPassword(newPassword || '', newSalt);
    await updateAccountPassword(account.id, newHash, newSalt);
    await setMeta('last_login_email', account.email);
    const savedAccounts = await listSavedAccounts();
    set({ lastLoginEmail: account.email, savedAccounts });

    return { ok: true };
  },

  updateParentName: async (name: string): Promise<AuthResult> => {
    const clean = name.trim();
    if (clean.length < 2) {
      return {
        ok: false,
        code: 'INVALID_NAME',
        message: 'Nama orang tua minimal 2 huruf.',
      };
    }
    const { sessionMode, activeAccountId, parentEmail } = get();
    if (sessionMode !== 'account' || !activeAccountId) {
      return {
        ok: false,
        code: 'NOT_AUTHENTICATED',
        message: 'Masuk dengan akun keluarga terlebih dahulu untuk mengubah nama.',
      };
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: clean },
      });
      if (error) {
        const mapped = mapSupabaseAuthError(error);
        return { ok: false, code: mapped.code, message: mapped.message };
      }
      const synced = await syncParentAccountToCloud({
        userId: activeAccountId,
        fullName: clean,
        email: parentEmail,
      });
      set({
        cloudSyncStatus: synced ? 'synced' : 'offline',
        lastSyncedAt: synced ? new Date().toISOString() : get().lastSyncedAt,
      });
    }

    await updateAccountName(activeAccountId, clean);
    const savedAccounts = await listSavedAccounts();
    set({ parentName: clean, savedAccounts });
    return { ok: true };
  },

  changePassword: async (
    currentPassword: string,
    newPassword: string
  ): Promise<AuthResult> => {
    const { sessionMode, activeAccountId, parentEmail } = get();
    if (sessionMode !== 'account' || !activeAccountId) {
      return {
        ok: false,
        code: 'NOT_AUTHENTICATED',
        message: 'Fitur ubah kata sandi tersedia untuk Akun Keluarga.',
      };
    }

    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.valid) {
      return {
        ok: false,
        code: 'WEAK_PASSWORD',
        message: pwCheck.reason || 'Kata sandi baru belum memenuhi syarat.',
      };
    }

    if (isSupabaseConfigured && supabase) {
      // Verify current password first
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: parentEmail,
        password: currentPassword,
      });
      if (verifyErr) {
        return {
          ok: false,
          code: 'WRONG_PASSWORD',
          message: 'Kata sandi lama belum sesuai.',
        };
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) {
        const mapped = mapSupabaseAuthError(updateErr);
        return { ok: false, code: mapped.code, message: mapped.message };
      }
      return { ok: true };
    }

    const account = await getAccountById(activeAccountId);
    if (!account) {
      return {
        ok: false,
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Data akun tidak ditemukan.',
      };
    }

    if (!verifyPassword(currentPassword, account.passwordSalt, account.passwordHash)) {
      return {
        ok: false,
        code: 'WRONG_PASSWORD',
        message: 'Kata sandi lama belum sesuai.',
      };
    }

    const newSalt = generateSalt();
    const newHash = hashPassword(newPassword, newSalt);
    await updateAccountPassword(account.id, newHash, newSalt);
    return { ok: true };
  },

  selectProfile: async (profileId: string) => {
    const target = get().profiles.find((p) => p.id === profileId) ?? null;
    if (!target) return;
    await setMeta('active_profile_id', target.id);
    set({ activeProfile: target });
  },

  addChildProfile: async ({ name, ageBracket, ageYears, avatarKey }) => {
    const { activeAccountId, sessionMode } = get();
    const scope = activeAccountId || GUEST_ACCOUNT_ID;
    const resolvedAge = ageYears ?? defaultAgeForBracket(ageBracket);
    const profile = await createProfile({
      id: makeUniqueProfileId(),
      accountId: scope,
      name: name.trim() || 'Petualang Cilik',
      ageBracket,
      ageYears: resolvedAge,
      avatarKey,
    });
    const profiles = [...get().profiles, profile];
    set({ profiles });

    if (isSupabaseConfigured && sessionMode === 'account' && activeAccountId) {
      const synced = await pushChildProfileToCloud(activeAccountId, profile);
      get().markCloudSynced(synced);
    }

    return profile;
  },

  editChildProfile: async (input) => {
    const updated = await updateProfile(input);
    if (!updated) return null;
    const profiles = get().profiles.map((p) => (p.id === updated.id ? updated : p));
    const active = get().activeProfile;
    const nextActive = active?.id === updated.id ? updated : active;
    set({ profiles, activeProfile: nextActive });

    const { sessionMode, activeAccountId } = get();
    if (isSupabaseConfigured && sessionMode === 'account' && activeAccountId) {
      const synced = await pushChildProfileToCloud(activeAccountId, updated);
      get().markCloudSynced(synced);
    }

    return updated;
  },

  deleteChildProfile: async (profileId: string) => {
    await deleteProfile(profileId);
    const profiles = get().profiles.filter((p) => p.id !== profileId);
    const active = get().activeProfile;
    const nextActive = active?.id === profileId ? profiles[0] ?? null : active;
    await setMeta('active_profile_id', nextActive?.id ?? '');
    set({ profiles, activeProfile: nextActive });

    const { sessionMode, activeAccountId } = get();
    if (isSupabaseConfigured && sessionMode === 'account' && activeAccountId) {
      const synced = await deleteChildProfileFromCloud(activeAccountId, profileId);
      get().markCloudSynced(synced);
    }
  },

  resetChildProgress: async (profileId: string) => {
    await resetProfileProgress(profileId);
    const profiles = get().profiles.map((p) =>
      p.id === profileId ? { ...p, streakCount: 0, lastReadDate: null } : p
    );
    const active = get().activeProfile;
    const nextActive =
      active?.id === profileId
        ? { ...active, streakCount: 0, lastReadDate: null }
        : active;
    set({ profiles, activeProfile: nextActive });

    const { sessionMode, activeAccountId } = get();
    if (isSupabaseConfigured && sessionMode === 'account' && activeAccountId) {
      const synced = await resetChildProgressInCloud(activeAccountId, profileId);
      get().markCloudSynced(synced);
    }
  },

  recordReadingStreak: async () => {
    const active = get().activeProfile;
    if (!active) return 0;
    const today = getTodayDateString();
    if (active.lastReadDate === today) {
      return active.streakCount;
    }

    const yesterday = getYesterdayDateString();
    const nextStreak =
      active.lastReadDate === yesterday
        ? Math.min(7, active.streakCount + 1)
        : 1;

    await updateProfileStreak(active.id, nextStreak, today);
    const updatedActive: ChildProfile = {
      ...active,
      streakCount: nextStreak,
      lastReadDate: today,
    };
    const updatedProfiles = get().profiles.map((p) =>
      p.id === active.id ? updatedActive : p
    );
    set({ activeProfile: updatedActive, profiles: updatedProfiles });

    const { sessionMode, activeAccountId } = get();
    if (isSupabaseConfigured && sessionMode === 'account' && activeAccountId) {
      const synced = await pushChildProfileToCloud(activeAccountId, updatedActive);
      get().markCloudSynced(synced);
    }

    return nextStreak;
  },

  setParentPin: async (pin: string | null) => {
    const scope = get().activeAccountId || GUEST_ACCOUNT_ID;
    await safeSetSecurePin(scope, pin);
    set({ parentPin: pin });
  },

  markCloudSynced: (synced: boolean) => {
    set((prev) => ({
      cloudSyncStatus: synced ? 'synced' : 'offline',
      lastSyncedAt: synced ? new Date().toISOString() : prev.lastSyncedAt,
    }));
  },

  deleteCurrentAccount: async (): Promise<AuthResult> => {
    const { sessionMode, activeAccountId, isAdmin } = get();
    if (isAdmin) {
      return {
        ok: false,
        code: 'ROLE_MISMATCH',
        message: 'Akun Admin tidak dapat dihapus melalui Pengaturan Orang Tua.',
      };
    }

    const scopeId = activeAccountId || GUEST_ACCOUNT_ID;

    if (sessionMode === 'account' && isSupabaseConfigured && supabase && activeAccountId) {
      const cloudRes = await deleteOwnAccountInCloud(activeAccountId);
      if (!cloudRes.ok) {
        return {
          ok: false,
          code: 'UNKNOWN',
          message: cloudRes.message || 'Gagal menghapus akun dari Supabase.',
        };
      }
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore signOut error if auth user was already removed by RPC
      }
    }

    await deleteAccountData(scopeId);
    await safeSetSecurePin(scopeId, null);
    await Promise.all([
      setMeta('session_mode', 'none'),
      setMeta('active_account_id', ''),
      setMeta('active_profile_id', ''),
      setMeta('last_login_email', ''),
    ]);

    const savedAccounts = await listSavedAccounts();
    set({
      sessionMode: 'none',
      activeAccountId: null,
      parentName: 'Orang Tua',
      parentEmail: '',
      lastLoginEmail: '',
      parentPin: null,
      profiles: [],
      activeProfile: null,
      isAdmin: false,
      userRole: null,
      savedAccounts,
      cloudSyncStatus: 'idle',
      lastSyncedAt: null,
    });

    return {
      ok: true,
      infoMessage:
        sessionMode === 'account'
          ? 'Akun keluarga beserta seluruh profil anak dan progres membaca telah dihapus permanen.'
          : 'Seluruh data Mode Tamu di perangkat ini telah dihapus.',
    };
  },

  logout: async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore offline signOut failures
      }
    }

    await Promise.all([
      setMeta('session_mode', 'none'),
      setMeta('active_account_id', ''),
      setMeta('active_profile_id', ''),
    ]);
    const savedAccounts = await listSavedAccounts();
    set({
      sessionMode: 'none',
      activeAccountId: null,
      parentName: 'Orang Tua',
      parentEmail: '',
      parentPin: null,
      profiles: [],
      activeProfile: null,
      isAdmin: false,
      userRole: null,
      savedAccounts,
      cloudSyncStatus: 'idle',
      lastSyncedAt: null,
    });
  },
}));
