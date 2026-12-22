import {
  GUEST_ACCOUNT_ID,
  SEED_BEDTIME_TRACKS,
  SEED_PROFILES,
  SEED_STORIES,
  SEED_STORY_PAGES,
} from '@/db/seedData';
import type {
  AgeBracket,
  AvatarKey,
  BedtimeTrack,
  ChildProfile,
  ParentAccount,
  ProfileReadingSummary,
  PublicParentAccount,
  ReadingProgress,
  Story,
  StoryPage,
  StoryRating,
  StoryRatingSummary,
  StoryWithProgress,
} from '@/types/models';
import { normalizeEmail } from '@/utils/authCrypto';

const STORAGE_KEY = 'dongeng_nusantara_web_db_v1';
const SEED_VERSION = '8';

const SEED_STORY_BY_ID = new Map(SEED_STORIES.map((s) => [s.id, s]));
const SEED_BEDTIME_BY_ID = new Map(SEED_BEDTIME_TRACKS.map((t) => [t.id, t]));
const SEED_PAGE_META_BY_ID = new Map(
  SEED_STORY_PAGES.map((pg) => [pg.id, pg])
);

const SEED_PAGE_COUNTS_BY_STORY_ID = SEED_STORY_PAGES.reduce<Record<string, number>>(
  (acc, pg) => {
    acc[pg.storyId] = (acc[pg.storyId] ?? 0) + 1;
    return acc;
  },
  {}
);

interface WebDbState {
  meta: Record<string, string>;
  accounts: ParentAccount[];
  profiles: ChildProfile[];
  stories: Story[];
  storyPages: StoryPage[];
  readingProgress: ReadingProgress[];
  storyRatings: StoryRating[];
  bedtimeTracks: BedtimeTrack[];
}

let memoryFallback: WebDbState | null = null;
let initPromise: Promise<void> | null = null;

function createEmptyState(): WebDbState {
  return {
    meta: {},
    accounts: [],
    profiles: [],
    stories: [],
    storyPages: [],
    readingProgress: [],
    storyRatings: [],
    bedtimeTracks: [],
  };
}

function normalizeState(raw: Partial<WebDbState>): WebDbState {
  return {
    meta: raw.meta ?? {},
    accounts: Array.isArray(raw.accounts) ? raw.accounts : [],
    profiles: Array.isArray(raw.profiles)
      ? raw.profiles.map((p) => ({
          ...p,
          accountId: p.accountId || GUEST_ACCOUNT_ID,
        }))
      : [],
    stories: Array.isArray(raw.stories) ? raw.stories : [],
    storyPages: Array.isArray(raw.storyPages) ? raw.storyPages : [],
    readingProgress: Array.isArray(raw.readingProgress) ? raw.readingProgress : [],
    storyRatings: Array.isArray(raw.storyRatings) ? raw.storyRatings : [],
    bedtimeTracks: Array.isArray(raw.bedtimeTracks) ? raw.bedtimeTracks : [],
  };
}

function readState(): WebDbState {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return normalizeState(JSON.parse(raw) as Partial<WebDbState>);
      }
    } catch {
      // Fallback to memory store
    }
  }
  if (!memoryFallback) {
    memoryFallback = createEmptyState();
  }
  return memoryFallback;
}

function writeState(state: WebDbState): void {
  memoryFallback = state;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
}

function toPublicAccount(acc: ParentAccount): PublicParentAccount {
  return {
    id: acc.id,
    name: acc.name,
    email: acc.email,
    createdAt: acc.createdAt,
    updatedAt: acc.updatedAt,
  };
}

export async function initDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const state = readState();
      if (state.meta['is_seeded'] !== '1') {
        const now = new Date().toISOString();
        const seededProgress: ReadingProgress[] = [];
        for (const p of SEED_PROFILES) {
          seededProgress.push(
            {
              profileId: p.id,
              storyId: 'sang-kancil',
              currentPage: 3,
              totalPages: 7,
              isFavorite: true,
              isCompleted: false,
              updatedAt: now,
            },
            {
              profileId: p.id,
              storyId: 'danau-toba',
              currentPage: 8,
              totalPages: 8,
              isFavorite: true,
              isCompleted: true,
              updatedAt: now,
            },
            {
              profileId: p.id,
              storyId: 'bawang-merah',
              currentPage: 1,
              totalPages: 7,
              isFavorite: true,
              isCompleted: false,
              updatedAt: now,
            }
          );
        }

        const nextState: WebDbState = {
          meta: { ...state.meta, is_seeded: '1', seed_version: SEED_VERSION },
          accounts: [],
          profiles: SEED_PROFILES.map((p) => ({ ...p })),
          stories: SEED_STORIES.map((s) => ({ ...s })),
          storyPages: SEED_STORY_PAGES.map((pg) => ({
            ...pg,
            hotspots: pg.hotspots.map((h) => ({ ...h })),
            segments: pg.segments ? pg.segments.map((seg) => ({ ...seg })) : [],
          })),
          readingProgress: seededProgress,
          storyRatings: [],
          bedtimeTracks: SEED_BEDTIME_TRACKS.map((t) => ({ ...t })),
        };
        writeState(nextState);
      } else if (state.meta['seed_version'] !== SEED_VERSION) {
        const offlineById = new Map(
          state.stories.map((s) => [s.id, s.isOfflineDownloaded])
        );
        state.stories = SEED_STORIES.map((s) => ({
          ...s,
          isOfflineDownloaded: offlineById.has(s.id)
            ? Boolean(offlineById.get(s.id))
            : s.isOfflineDownloaded,
        }));
        state.storyPages = SEED_STORY_PAGES.map((pg) => ({
          ...pg,
          hotspots: pg.hotspots.map((h) => ({ ...h })),
          segments: pg.segments ? pg.segments.map((seg) => ({ ...seg })) : [],
        }));
        state.bedtimeTracks = SEED_BEDTIME_TRACKS.map((t) => ({ ...t }));
        state.profiles = state.profiles.map((p) => ({
          ...p,
          accountId: p.accountId || GUEST_ACCOUNT_ID,
        }));
        state.readingProgress = state.readingProgress.map((rp) => {
          const total = SEED_PAGE_COUNTS_BY_STORY_ID[rp.storyId] ?? rp.totalPages;
          return {
            ...rp,
            totalPages: total,
            currentPage: Math.min(rp.currentPage, total),
          };
        });
        state.meta['seed_version'] = SEED_VERSION;
        writeState(state);
      }
    })();
  }
  return initPromise;
}

export async function getMeta(key: string): Promise<string | null> {
  const state = readState();
  return key in state.meta ? state.meta[key] : null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const state = readState();
  state.meta[key] = value;
  writeState(state);
}

// ==========================================
// ACCOUNTS
// ==========================================

export async function getAccountByEmail(email: string): Promise<ParentAccount | null> {
  const state = readState();
  const normalized = normalizeEmail(email);
  const found = state.accounts.find((a) => normalizeEmail(a.email) === normalized);
  return found ? { ...found } : null;
}

export async function getAccountById(accountId: string): Promise<ParentAccount | null> {
  const state = readState();
  const found = state.accounts.find((a) => a.id === accountId);
  return found ? { ...found } : null;
}

export async function listSavedAccounts(): Promise<PublicParentAccount[]> {
  const state = readState();
  return [...state.accounts]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map(toPublicAccount);
}

export async function createAccount(input: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
}): Promise<PublicParentAccount> {
  const state = readState();
  const now = new Date().toISOString();
  const normalized = normalizeEmail(input.email);
  const account: ParentAccount = {
    id: input.id,
    name: input.name.trim(),
    email: normalized,
    passwordHash: input.passwordHash,
    passwordSalt: input.passwordSalt,
    createdAt: now,
    updatedAt: now,
  };
  state.accounts.push(account);
  writeState(state);
  return toPublicAccount(account);
}

export async function updateAccountName(accountId: string, name: string): Promise<void> {
  const state = readState();
  const now = new Date().toISOString();
  state.accounts = state.accounts.map((a) =>
    a.id === accountId ? { ...a, name: name.trim(), updatedAt: now } : a
  );
  writeState(state);
}

export async function updateAccountPassword(
  accountId: string,
  passwordHash: string,
  passwordSalt: string
): Promise<void> {
  const state = readState();
  const now = new Date().toISOString();
  state.accounts = state.accounts.map((a) =>
    a.id === accountId
      ? { ...a, passwordHash, passwordSalt, updatedAt: now }
      : a
  );
  writeState(state);
}

export async function upsertAccountCache(input: {
  id: string;
  name: string;
  email: string;
}): Promise<PublicParentAccount> {
  const state = readState();
  const now = new Date().toISOString();
  const normalized = normalizeEmail(input.email);
  const cleanName = input.name.trim() || normalized.split('@')[0] || 'Orang Tua';
  const existingIdx = state.accounts.findIndex(
    (a) => a.id === input.id || normalizeEmail(a.email) === normalized
  );
  const nextAccount: ParentAccount = {
    id: input.id,
    name: cleanName,
    email: normalized,
    passwordHash: 'supabase_auth',
    passwordSalt: '',
    createdAt: existingIdx >= 0 ? state.accounts[existingIdx].createdAt : now,
    updatedAt: now,
  };
  if (existingIdx >= 0) {
    state.accounts[existingIdx] = nextAccount;
  } else {
    state.accounts.push(nextAccount);
  }
  writeState(state);
  return toPublicAccount(nextAccount);
}

export async function getReadingProgressByAccount(
  accountId: string
): Promise<ReadingProgress[]> {
  const state = readState();
  const profileIds = new Set(
    state.profiles
      .filter((p) => (p.accountId || GUEST_ACCOUNT_ID) === accountId)
      .map((p) => p.id)
  );
  return state.readingProgress
    .filter((rp) => profileIds.has(rp.profileId))
    .map((rp) => ({ ...rp }));
}

export async function replaceProfilesAndProgressForAccount(
  accountId: string,
  profiles: ChildProfile[],
  progressList: ReadingProgress[]
): Promise<void> {
  const state = readState();
  const oldProfileIds = new Set(
    state.profiles
      .filter((p) => (p.accountId || GUEST_ACCOUNT_ID) === accountId)
      .map((p) => p.id)
  );
  const incomingProfileIds = new Set(profiles.map((p) => p.id));

  state.profiles = [
    ...state.profiles.filter(
      (p) => (p.accountId || GUEST_ACCOUNT_ID) !== accountId && !incomingProfileIds.has(p.id)
    ),
    ...profiles.map((p) => ({ ...p, accountId })),
  ];

  state.readingProgress = [
    ...state.readingProgress.filter(
      (rp) => !oldProfileIds.has(rp.profileId) && !incomingProfileIds.has(rp.profileId)
    ),
    ...progressList.map((rp) => ({ ...rp })),
  ];
  writeState(state);
}

// ==========================================
// CHILD PROFILES
// ==========================================

export async function getProfiles(): Promise<ChildProfile[]> {
  const state = readState();
  return state.profiles.map((p) => ({ ...p }));
}

export async function getProfilesByAccount(accountId: string): Promise<ChildProfile[]> {
  const state = readState();
  return state.profiles
    .filter((p) => (p.accountId || GUEST_ACCOUNT_ID) === accountId)
    .map((p) => ({ ...p }));
}

export async function createProfile(input: {
  id: string;
  accountId: string;
  name: string;
  ageBracket: AgeBracket;
  ageYears: number;
  avatarKey: AvatarKey;
}): Promise<ChildProfile> {
  const state = readState();
  const readingLevel =
    input.ageBracket === '3-5' ? 2 : input.ageBracket === '6-8' ? 5 : 8;
  const profile: ChildProfile = {
    id: input.id,
    accountId: input.accountId,
    name: input.name,
    ageBracket: input.ageBracket,
    ageYears: input.ageYears,
    avatarKey: input.avatarKey,
    readingLevel,
    streakCount: 0,
    lastReadDate: null,
  };
  state.profiles.push(profile);
  writeState(state);
  return { ...profile };
}

export async function updateProfile(input: {
  id: string;
  name: string;
  ageBracket: AgeBracket;
  ageYears: number;
  avatarKey: AvatarKey;
}): Promise<ChildProfile | null> {
  const state = readState();
  const readingLevel =
    input.ageBracket === '3-5' ? 2 : input.ageBracket === '6-8' ? 5 : 8;
  let updated: ChildProfile | null = null;
  state.profiles = state.profiles.map((p) => {
    if (p.id !== input.id) return p;
    updated = {
      ...p,
      name: input.name.trim(),
      ageBracket: input.ageBracket,
      ageYears: input.ageYears,
      avatarKey: input.avatarKey,
      readingLevel,
    };
    return updated;
  });
  writeState(state);
  return updated ? { ...(updated as ChildProfile) } : null;
}

export async function deleteProfile(profileId: string): Promise<void> {
  const state = readState();
  state.readingProgress = state.readingProgress.filter(
    (rp) => rp.profileId !== profileId
  );
  state.profiles = state.profiles.filter((p) => p.id !== profileId);
  writeState(state);
}

export async function deleteAccountData(accountId: string): Promise<void> {
  const state = readState();
  const profileIds = new Set(
    state.profiles.filter((p) => p.accountId === accountId).map((p) => p.id)
  );
  state.readingProgress = state.readingProgress.filter(
    (rp) => !profileIds.has(rp.profileId)
  );
  state.profiles = state.profiles.filter((p) => p.accountId !== accountId);
  state.accounts = state.accounts.filter((a) => a.id !== accountId);
  writeState(state);
}

export async function reassignProfilesToAccount(
  fromAccountId: string,
  toAccountId: string
): Promise<void> {
  const state = readState();
  state.profiles = state.profiles.map((p) =>
    (p.accountId || GUEST_ACCOUNT_ID) === fromAccountId
      ? { ...p, accountId: toAccountId }
      : p
  );
  writeState(state);
}

export async function updateProfileStreak(
  profileId: string,
  streakCount: number,
  lastReadDate: string | null
): Promise<void> {
  const state = readState();
  state.profiles = state.profiles.map((p) =>
    p.id === profileId ? { ...p, streakCount, lastReadDate } : p
  );
  writeState(state);
}

export async function resetProfileProgress(profileId: string): Promise<void> {
  const state = readState();
  state.readingProgress = state.readingProgress.filter(
    (rp) => rp.profileId !== profileId
  );
  state.profiles = state.profiles.map((p) =>
    p.id === profileId ? { ...p, streakCount: 0, lastReadDate: null } : p
  );
  writeState(state);
}

export async function getReadingSummaryByAccount(
  accountId: string
): Promise<Record<string, ProfileReadingSummary>> {
  const state = readState();
  const map: Record<string, ProfileReadingSummary> = {};
  const accountProfiles = state.profiles.filter(
    (p) => (p.accountId || GUEST_ACCOUNT_ID) === accountId
  );

  for (const p of accountProfiles) {
    const entries = state.readingProgress.filter((rp) => rp.profileId === p.id);
    map[p.id] = {
      profileId: p.id,
      startedCount: entries.filter((e) => e.currentPage > 1 || e.isCompleted).length,
      completedCount: entries.filter((e) => e.isCompleted).length,
      favoriteCount: entries.filter((e) => e.isFavorite).length,
    };
  }
  return map;
}

// ==========================================
// STORIES & READING PROGRESS
// ==========================================

function buildStoryWithProgress(
  story: Story,
  state: WebDbState,
  profileId: string
): StoryWithProgress {
  const canonical = SEED_STORY_BY_ID.get(story.id);
  const rp = state.readingProgress.find(
    (item) => item.profileId === profileId && item.storyId === story.id
  );
  const pageCount = state.storyPages.filter((pg) => pg.storyId === story.id).length;

  return {
    ...(canonical ?? story),
    ...story,
    artworkKey: story.artworkKey || canonical?.artworkKey || 'custom',
    isOfflineDownloaded: story.isOfflineDownloaded,
    currentPage: rp?.currentPage ?? 1,
    totalPages: Math.max(pageCount, rp?.totalPages ?? 1, 1),
    isFavorite: rp?.isFavorite ?? false,
    isCompleted: rp?.isCompleted ?? false,
    updatedAt: rp?.updatedAt ?? null,
  };
}

export async function mergeCloudCatalog(
  stories: Story[],
  storyPages: StoryPage[],
  bedtimeTracks: BedtimeTrack[]
): Promise<void> {
  const state = readState();
  if (stories.length > 0) {
    const offlineById = new Map(
      state.stories.map((s) => [s.id, s.isOfflineDownloaded])
    );
    state.stories = stories.map((s) => ({
      ...s,
      isOfflineDownloaded: offlineById.has(s.id)
        ? Boolean(offlineById.get(s.id))
        : SEED_STORY_BY_ID.get(s.id)?.isOfflineDownloaded ?? false,
    }));
  }
  if (storyPages.length > 0) {
    state.storyPages = storyPages.map((pg) => {
      const seedMeta = SEED_PAGE_META_BY_ID.get(pg.id);
      return {
        ...pg,
        hotspots: pg.hotspots ? pg.hotspots.map((h) => ({ ...h })) : [],
        segments:
          pg.segments && pg.segments.length > 0
            ? pg.segments.map((seg) => ({ ...seg }))
            : seedMeta?.segments ?? [],
      };
    });
  }
  if (bedtimeTracks.length > 0) {
    state.bedtimeTracks = bedtimeTracks.map((t) => ({ ...t }));
  }
  writeState(state);
}

export async function getStoriesWithProgress(
  profileId: string
): Promise<StoryWithProgress[]> {
  const state = readState();
  const sorted = [...state.stories].sort(
    (a, b) => Number(b.isFeatured) - Number(a.isFeatured)
  );
  return sorted.map((story) => buildStoryWithProgress(story, state, profileId));
}

export async function getStoryById(
  storyId: string,
  profileId: string
): Promise<StoryWithProgress | null> {
  const state = readState();
  const story = state.stories.find((s) => s.id === storyId);
  return story ? buildStoryWithProgress(story, state, profileId) : null;
}

export async function getStoryPages(storyId: string): Promise<StoryPage[]> {
  const state = readState();
  return state.storyPages
    .filter((pg) => pg.storyId === storyId)
    .sort((a, b) => a.pageNumber - b.pageNumber)
    .map((pg) => {
      const seedMeta = SEED_PAGE_META_BY_ID.get(pg.id);
      return {
        ...pg,
        hotspots: pg.hotspots.map((h) => ({ ...h })),
        ambientTheme: pg.ambientTheme ?? seedMeta?.ambientTheme,
        cameraPreset: pg.cameraPreset ?? seedMeta?.cameraPreset,
        sceneActor: pg.sceneActor ?? seedMeta?.sceneActor,
        tapCue: pg.tapCue ?? seedMeta?.tapCue,
        segments:
          pg.segments && pg.segments.length > 0
            ? pg.segments.map((seg) => ({ ...seg }))
            : seedMeta?.segments ?? [],
      };
    });
}

export async function upsertReadingProgress(input: {
  profileId: string;
  storyId: string;
  currentPage: number;
  totalPages: number;
  isCompleted: boolean;
}): Promise<void> {
  const state = readState();
  const now = new Date().toISOString();
  const idx = state.readingProgress.findIndex(
    (rp) => rp.profileId === input.profileId && rp.storyId === input.storyId
  );

  if (idx >= 0) {
    const existing = state.readingProgress[idx];
    state.readingProgress[idx] = {
      ...existing,
      currentPage: input.currentPage,
      totalPages: input.totalPages,
      isCompleted: existing.isCompleted || input.isCompleted,
      updatedAt: now,
    };
  } else {
    state.readingProgress.push({
      profileId: input.profileId,
      storyId: input.storyId,
      currentPage: input.currentPage,
      totalPages: input.totalPages,
      isFavorite: false,
      isCompleted: input.isCompleted,
      updatedAt: now,
    });
  }
  writeState(state);
}

export async function upsertStoryRating(input: {
  profileId: string;
  storyId: string;
  rating: number;
}): Promise<void> {
  const state = readState();
  const now = new Date().toISOString();
  const existingIndex = state.storyRatings.findIndex(
    (item) => item.profileId === input.profileId && item.storyId === input.storyId
  );
  const next: StoryRating = { ...input, updatedAt: now };
  if (existingIndex >= 0) state.storyRatings[existingIndex] = next;
  else state.storyRatings.push(next);
  writeState(state);
}

export async function getStoryRatingSummaries(): Promise<StoryRatingSummary[]> {
  const grouped = new Map<string, number[]>();
  for (const item of readState().storyRatings) {
    grouped.set(item.storyId, [...(grouped.get(item.storyId) ?? []), item.rating]);
  }
  return [...grouped.entries()]
    .map(([storyId, ratings]) => ({
      storyId,
      averageRating: ratings.reduce((total, value) => total + value, 0) / ratings.length,
      ratingCount: ratings.length,
    }))
    .sort((a, b) => b.averageRating - a.averageRating || b.ratingCount - a.ratingCount);
}

export async function toggleStoryFavorite(
  profileId: string,
  storyId: string,
  nextFavorite: boolean,
  totalPages: number
): Promise<void> {
  const state = readState();
  const now = new Date().toISOString();
  const idx = state.readingProgress.findIndex(
    (rp) => rp.profileId === profileId && rp.storyId === storyId
  );

  if (idx >= 0) {
    state.readingProgress[idx] = {
      ...state.readingProgress[idx],
      isFavorite: nextFavorite,
      updatedAt: now,
    };
  } else {
    state.readingProgress.push({
      profileId,
      storyId,
      currentPage: 1,
      totalPages,
      isFavorite: nextFavorite,
      isCompleted: false,
      updatedAt: now,
    });
  }
  writeState(state);
}

export async function toggleStoryOffline(
  storyId: string,
  isDownloaded: boolean
): Promise<void> {
  const state = readState();
  state.stories = state.stories.map((s) =>
    s.id === storyId ? { ...s, isOfflineDownloaded: isDownloaded } : s
  );
  writeState(state);
}

export async function getBedtimeTracks(): Promise<BedtimeTrack[]> {
  const state = readState();
  return state.bedtimeTracks.map((t) => ({ ...(SEED_BEDTIME_BY_ID.get(t.id) ?? t) }));
}
