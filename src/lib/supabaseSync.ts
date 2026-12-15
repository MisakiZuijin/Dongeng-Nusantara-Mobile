import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AgeBracket,
  AuthErrorCode,
  AvatarKey,
  ChildProfile,
  ReadingProgress,
} from '@/types/models';

export interface CloudSyncPullResult {
  parentName: string | null;
  parentEmail: string | null;
  profiles: ChildProfile[];
  readingProgress: ReadingProgress[];
}

export function mapSupabaseAuthError(
  err: { message?: string; status?: number; code?: string } | null | undefined
): { code: AuthErrorCode; message: string } {
  const raw = (err?.message ?? '').toLowerCase();
  const errCode = (err?.code ?? '').toLowerCase();

  if (
    raw.includes('failed to fetch') ||
    raw.includes('network') ||
    raw.includes('timeout') ||
    raw.includes('load failed')
  ) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Tidak dapat terhubung ke server Supabase. Periksa koneksi internet Anda.',
    };
  }

  if (raw.includes('email not confirmed') || errCode === 'email_not_confirmed') {
    return {
      code: 'EMAIL_NOT_CONFIRMED',
      message:
        'Email akun belum dikonfirmasi. Buka inbox email Anda dan klik tautan verifikasi terlebih dahulu.',
    };
  }

  if (
    raw.includes('user already registered') ||
    raw.includes('already exists') ||
    errCode === 'user_already_exists'
  ) {
    return {
      code: 'EMAIL_EXISTS',
      message: 'Email ini sudah terdaftar di Supabase. Silakan masuk dengan akun tersebut.',
    };
  }

  if (
    raw.includes('invalid login credentials') ||
    raw.includes('invalid credentials') ||
    errCode === 'invalid_credentials'
  ) {
    return {
      code: 'WRONG_PASSWORD',
      message:
        'Email atau kata sandi belum sesuai. Periksa kembali atau gunakan Lupa Kata Sandi.',
    };
  }

  if (raw.includes('password') && (raw.includes('short') || raw.includes('weak') || raw.includes('least'))) {
    return {
      code: 'WEAK_PASSWORD',
      message: 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.',
    };
  }

  if (raw.includes('invalid email') || raw.includes('unable to validate email')) {
    return {
      code: 'INVALID_EMAIL',
      message: 'Format alamat email tidak valid.',
    };
  }

  if (raw.includes('rate limit') || raw.includes('too many requests')) {
    return {
      code: 'UNKNOWN',
      message: 'Terlalu banyak percobaan dalam waktu singkat. Mohon tunggu sebentar lalu coba lagi.',
    };
  }

  return {
    code: 'UNKNOWN',
    message: err?.message || 'Terjadi kendala saat menghubungi Supabase. Coba lagi sesaat lagi.',
  };
}

export async function syncParentAccountToCloud(input: {
  userId: string;
  fullName: string;
  email: string;
}): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('parent_accounts').upsert(
      {
        id: input.userId,
        full_name: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function pullFamilyDataFromCloud(
  userId: string
): Promise<CloudSyncPullResult | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const [parentRes, profilesRes, progressRes] = await Promise.all([
      supabase
        .from('parent_accounts')
        .select('full_name, email')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('child_profiles')
        .select(
          'id, user_id, name, age_bracket, age_years, avatar_key, reading_level, streak_count, last_read_date'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('reading_progress')
        .select(
          'profile_id, story_id, current_page, total_pages, is_favorite, is_completed, updated_at'
        )
        .eq('user_id', userId),
    ]);

    if (profilesRes.error || progressRes.error) {
      return null;
    }

    const profiles: ChildProfile[] = (profilesRes.data ?? []).map((row) => ({
      id: String(row.id),
      accountId: userId,
      name: String(row.name),
      ageBracket: (row.age_bracket as AgeBracket) || '6-8',
      ageYears: Number(row.age_years ?? 6),
      avatarKey: (row.avatar_key as AvatarKey) || 'kancil',
      readingLevel: Number(row.reading_level ?? 1),
      streakCount: Number(row.streak_count ?? 0),
      lastReadDate: row.last_read_date ? String(row.last_read_date) : null,
    }));

    const readingProgress: ReadingProgress[] = (progressRes.data ?? []).map((row) => ({
      profileId: String(row.profile_id),
      storyId: String(row.story_id),
      currentPage: Number(row.current_page ?? 1),
      totalPages: Number(row.total_pages ?? 1),
      isFavorite: Boolean(row.is_favorite),
      isCompleted: Boolean(row.is_completed),
      updatedAt: String(row.updated_at ?? new Date().toISOString()),
    }));

    return {
      parentName: parentRes.data?.full_name ? String(parentRes.data.full_name) : null,
      parentEmail: parentRes.data?.email ? String(parentRes.data.email) : null,
      profiles,
      readingProgress,
    };
  } catch {
    return null;
  }
}

export async function pushChildProfileToCloud(
  userId: string,
  profile: ChildProfile
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('child_profiles').upsert(
      {
        id: profile.id,
        user_id: userId,
        name: profile.name,
        age_bracket: profile.ageBracket,
        age_years: profile.ageYears,
        avatar_key: profile.avatarKey,
        reading_level: profile.readingLevel,
        streak_count: profile.streakCount,
        last_read_date: profile.lastReadDate,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function deleteChildProfileFromCloud(
  userId: string,
  profileId: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase
      .from('child_profiles')
      .delete()
      .eq('id', profileId)
      .eq('user_id', userId);
    return !error;
  } catch {
    return false;
  }
}

export async function pushReadingProgressToCloud(
  userId: string,
  progress: ReadingProgress
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('reading_progress').upsert(
      {
        user_id: userId,
        profile_id: progress.profileId,
        story_id: progress.storyId,
        current_page: progress.currentPage,
        total_pages: progress.totalPages,
        is_favorite: progress.isFavorite,
        is_completed: progress.isCompleted,
        updated_at: progress.updatedAt,
      },
      { onConflict: 'profile_id,story_id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function resetChildProgressInCloud(
  userId: string,
  profileId: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const [delRes, updRes] = await Promise.all([
      supabase
        .from('reading_progress')
        .delete()
        .eq('user_id', userId)
        .eq('profile_id', profileId),
      supabase
        .from('child_profiles')
        .update({
          streak_count: 0,
          last_read_date: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profileId)
        .eq('user_id', userId),
    ]);
    return !delRes.error && !updRes.error;
  } catch {
    return false;
  }
}

export async function pushBatchProfilesAndProgressToCloud(
  userId: string,
  profiles: ChildProfile[],
  progressList: ReadingProgress[]
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    if (profiles.length > 0) {
      const { error: profErr } = await supabase.from('child_profiles').upsert(
        profiles.map((p) => ({
          id: p.id,
          user_id: userId,
          name: p.name,
          age_bracket: p.ageBracket,
          age_years: p.ageYears,
          avatar_key: p.avatarKey,
          reading_level: p.readingLevel,
          streak_count: p.streakCount,
          last_read_date: p.lastReadDate,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: 'id' }
      );
      if (profErr) return false;
    }

    if (progressList.length > 0) {
      const { error: progErr } = await supabase.from('reading_progress').upsert(
        progressList.map((rp) => ({
          user_id: userId,
          profile_id: rp.profileId,
          story_id: rp.storyId,
          current_page: rp.currentPage,
          total_pages: rp.totalPages,
          is_favorite: rp.isFavorite,
          is_completed: rp.isCompleted,
          updated_at: rp.updatedAt,
        })),
        { onConflict: 'profile_id,story_id' }
      );
      if (progErr) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function checkCatalogHealthFromCloud(): Promise<{
  reachable: boolean;
  storyCount: number;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { reachable: false, storyCount: 0 };
  }
  try {
    const { count, error } = await supabase
      .from('stories')
      .select('id', { count: 'exact', head: true });
    if (error) return { reachable: false, storyCount: 0 };
    return { reachable: true, storyCount: count ?? 0 };
  } catch {
    return { reachable: false, storyCount: 0 };
  }
}
