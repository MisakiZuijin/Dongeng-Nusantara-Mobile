import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AdminStoryInput,
  AdminStoryPageInput,
  AgeBracket,
  AudioAssetRecord,
  AuthErrorCode,
  AvatarKey,
  BedtimeAudioKey,
  BedtimeTrack,
  ChildProfile,
  IslandName,
  ReadingProgress,
  StoryRatingSummary,
  SceneActorType,
  SceneAmbientTheme,
  SceneCameraPreset,
  Story,
  StoryAnimationCue,
  StoryArtworkKey,
  StoryPage,
} from '@/types/models';

export const STORY_MEDIA_BUCKET = 'story-media';

export interface CloudSyncPullResult {
  parentName: string | null;
  parentEmail: string | null;
  profiles: ChildProfile[];
  readingProgress: ReadingProgress[];
}

export interface CloudCatalogResult {
  stories: Story[];
  storyPages: StoryPage[];
  bedtimeTracks: BedtimeTrack[];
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

  if (
    raw.includes('password') &&
    (raw.includes('short') || raw.includes('weak') || raw.includes('least'))
  ) {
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

export async function checkIsAdminUser(userId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase || !userId) return false;
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return false;
    return Boolean(data?.user_id);
  } catch {
    return false;
  }
}

export async function pullCatalogFromCloud(): Promise<CloudCatalogResult | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const [storiesRes, pagesRes, tracksRes] = await Promise.all([
      supabase
        .from('stories')
        .select(
          'id, slug, title, island, province, duration_minutes, age_min, age_max, is_interactive, is_featured, narrator_name, synopsis, moral_message, artwork_key, cover_image_url, bgm_key, bgm_audio_url, sort_order'
        )
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('story_pages')
        .select(
          'id, story_id, page_number, artwork_key, image_url, cue_image_url, narration_audio_url, text, highlight_phrase, ambient_theme, camera_preset, scene_actor, tap_cue'
        )
        .order('story_id', { ascending: true })
        .order('page_number', { ascending: true }),
      supabase
        .from('bedtime_tracks')
        .select(
          'id, title, category, description, duration_seconds, artwork_key, cover_image_url, audio_key, audio_url, sort_order'
        )
        .order('sort_order', { ascending: true }),
    ]);

    if (storiesRes.error || pagesRes.error || tracksRes.error) {
      return null;
    }

    const stories: Story[] = (storiesRes.data ?? []).map((row) => ({
      id: String(row.id),
      slug: String(row.slug),
      title: String(row.title),
      island: (row.island as Exclude<IslandName, 'Semua'>) || 'Jawa',
      province: String(row.province),
      durationMinutes: Number(row.duration_minutes ?? 5),
      ageMin: Number(row.age_min ?? 4),
      ageMax: Number(row.age_max ?? 10),
      isInteractive: Boolean(row.is_interactive ?? true),
      isFeatured: Boolean(row.is_featured ?? false),
      narratorName: String(row.narrator_name ?? 'Narator Nusantara'),
      synopsis: String(row.synopsis ?? ''),
      moralMessage: String(row.moral_message ?? ''),
      artworkKey: (row.artwork_key as StoryArtworkKey) || 'custom',
      coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : null,
      bgmKey: row.bgm_key ? String(row.bgm_key) : 'bgm_timun_mas',
      bgmAudioUrl: row.bgm_audio_url ? String(row.bgm_audio_url) : null,
      isOfflineDownloaded: false,
    }));

    const storyPages: StoryPage[] = (pagesRes.data ?? []).map((row) => ({
      id: String(row.id),
      storyId: String(row.story_id),
      pageNumber: Number(row.page_number ?? 1),
      artworkKey: (row.artwork_key as StoryArtworkKey) || 'custom',
      imageUrl: row.image_url ? String(row.image_url) : null,
      cueImageUrl: row.cue_image_url ? String(row.cue_image_url) : null,
      narrationAudioUrl: row.narration_audio_url ? String(row.narration_audio_url) : null,
      text: String(row.text ?? ''),
      highlightPhrase: row.highlight_phrase ? String(row.highlight_phrase) : null,
      hotspots: [],
      ambientTheme: (row.ambient_theme as SceneAmbientTheme) || 'sunbeams',
      cameraPreset: (row.camera_preset as SceneCameraPreset) || 'zoom-in',
      sceneActor: (row.scene_actor as SceneActorType) || 'morning-birds',
      tapCue: (row.tap_cue as StoryAnimationCue) || undefined,
    }));

    const bedtimeTracks: BedtimeTrack[] = (tracksRes.data ?? []).map((row) => ({
      id: String(row.id),
      title: String(row.title),
      category: String(row.category),
      description: String(row.description),
      durationSeconds: Number(row.duration_seconds ?? 900),
      artworkKey: (row.artwork_key as StoryArtworkKey) || 'nature',
      coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : null,
      audioKey: (row.audio_key as BedtimeAudioKey) || 'lullaby_nature',
      audioUrl: row.audio_url ? String(row.audio_url) : null,
    }));

    return { stories, storyPages, bedtimeTracks };
  } catch {
    return null;
  }
}

export async function listCloudAudioAssets(): Promise<AudioAssetRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data, error } = await supabase
      .from('audio_assets')
      .select('key, category, label, storage_path, public_url, mime_type, size_bytes')
      .order('category', { ascending: true })
      .order('label', { ascending: true });
    if (error || !data) return [];
    return data.map((r) => ({
      key: String(r.key),
      category: r.category as AudioAssetRecord['category'],
      label: String(r.label),
      storagePath: String(r.storage_path),
      publicUrl: String(r.public_url),
      mimeType: String(r.mime_type ?? 'audio/wav'),
      sizeBytes: r.size_bytes != null ? Number(r.size_bytes) : null,
    }));
  } catch {
    return [];
  }
}

export function slugifyStoryTitle(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return base || `dongeng-${Date.now()}`;
}

export async function uploadAdminMediaFile(input: {
  uri: string;
  fileName: string;
  mimeType: string;
  folder: 'uploads/covers' | 'uploads/pages' | 'uploads/audio';
}): Promise<{ ok: true; publicUrl: string; storagePath: string } | { ok: false; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase belum dikonfigurasi.' };
  }

  try {
    const cleanName = input.fileName
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const storagePath = `${input.folder}/${Date.now()}_${cleanName || 'media'}`;

    const response = await fetch(input.uri);
    const arrayBuffer = await response.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    const { error } = await supabase.storage
      .from(STORY_MEDIA_BUCKET)
      .upload(storagePath, bytes, {
        contentType: input.mimeType || 'application/octet-stream',
        upsert: true,
        cacheControl: '31536000',
      });

    if (error) {
      return {
        ok: false,
        message: `Gagal upload ke Supabase Storage: ${error.message}`,
      };
    }

    const { data } = supabase.storage
      .from(STORY_MEDIA_BUCKET)
      .getPublicUrl(storagePath);

    return { ok: true, publicUrl: data.publicUrl, storagePath };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal membaca file untuk upload.',
    };
  }
}

export async function adminUpsertStory(
  input: AdminStoryInput
): Promise<{ ok: true; storyId: string } | { ok: false; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase belum terhubung.' };
  }
  const storyId = input.id?.trim() || slugifyStoryTitle(input.title);
  try {
    const { error } = await supabase.from('stories').upsert(
      {
        id: storyId,
        slug: storyId,
        title: input.title.trim(),
        island: input.island,
        province: input.province.trim() || input.island,
        duration_minutes: Math.max(1, Math.round(input.durationMinutes || 5)),
        age_min: Math.max(1, Math.round(input.ageMin || 4)),
        age_max: Math.max(Math.round(input.ageMin || 4), Math.round(input.ageMax || 10)),
        is_interactive: true,
        is_featured: Boolean(input.isFeatured),
        narrator_name: input.narratorName.trim() || 'Narator Nusantara',
        synopsis: input.synopsis.trim(),
        moral_message: input.moralMessage.trim(),
        artwork_key: input.artworkKey || 'custom',
        cover_image_url: input.coverImageUrl?.trim() || null,
        bgm_key: input.bgmKey || 'bgm_timun_mas',
        bgm_audio_url: input.bgmAudioUrl?.trim() || null,
        sort_order: input.id ? undefined : 50,
      },
      { onConflict: 'id' }
    );
    if (error) {
      return { ok: false, message: `Gagal menyimpan cerita: ${error.message}` };
    }
    return { ok: true, storyId };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menyimpan cerita.',
    };
  }
}

export async function adminDeleteStory(
  storyId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase belum terhubung.' };
  }
  try {
    const { error } = await supabase.from('stories').delete().eq('id', storyId);
    if (error) {
      return { ok: false, message: `Gagal menghapus cerita: ${error.message}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menghapus cerita.',
    };
  }
}

export async function adminUpsertStoryPage(
  input: AdminStoryPageInput
): Promise<{ ok: true; pageId: string } | { ok: false; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase belum terhubung.' };
  }
  const pageId = input.id?.trim() || `${input.storyId}-${input.pageNumber}`;
  try {
    const { error } = await supabase.from('story_pages').upsert(
      {
        id: pageId,
        story_id: input.storyId,
        page_number: Math.max(1, Math.round(input.pageNumber)),
        artwork_key: input.artworkKey || 'custom',
        text: input.text.trim(),
        highlight_phrase: input.highlightPhrase.trim(),
        image_url: input.imageUrl?.trim() || null,
        cue_image_url: input.cueImageUrl?.trim() || null,
        narration_audio_url: input.narrationAudioUrl?.trim() || null,
        ambient_theme: input.ambientTheme,
        camera_preset: input.cameraPreset,
        scene_actor: input.sceneActor,
        tap_cue: input.tapCue,
      },
      { onConflict: 'id' }
    );
    if (error) {
      return { ok: false, message: `Gagal menyimpan halaman: ${error.message}` };
    }

    // Keep stories.total_pages accurate
    const { count } = await supabase
      .from('story_pages')
      .select('id', { count: 'exact', head: true })
      .eq('story_id', input.storyId);
    if (typeof count === 'number' && count > 0) {
      await supabase
        .from('stories')
        .update({ total_pages: count })
        .eq('id', input.storyId);
    }

    return { ok: true, pageId };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menyimpan halaman.',
    };
  }
}

export async function adminDeleteStoryPage(
  storyId: string,
  pageId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase belum terhubung.' };
  }
  try {
    const { error } = await supabase
      .from('story_pages')
      .delete()
      .eq('id', pageId)
      .eq('story_id', storyId);
    if (error) {
      return { ok: false, message: `Gagal menghapus halaman: ${error.message}` };
    }

    const { count } = await supabase
      .from('story_pages')
      .select('id', { count: 'exact', head: true })
      .eq('story_id', storyId);
    await supabase
      .from('stories')
      .update({ total_pages: Math.max(1, count ?? 1) })
      .eq('id', storyId);

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menghapus halaman.',
    };
  }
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

export async function pushStoryRatingToCloud(
  userId: string,
  input: { profileId: string; storyId: string; rating: number }
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('story_ratings').upsert(
      {
        user_id: userId,
        profile_id: input.profileId,
        story_id: input.storyId,
        rating: input.rating,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'profile_id,story_id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function pullStoryRatingSummaries(): Promise<StoryRatingSummary[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('story_rating_summaries')
      .select('story_id, average_rating, rating_count')
      .order('average_rating', { ascending: false })
      .order('rating_count', { ascending: false });
    if (error) return null;
    return (data ?? []).map((row) => ({
      storyId: String(row.story_id),
      averageRating: Number(row.average_rating),
      ratingCount: Number(row.rating_count),
    }));
  } catch {
    return null;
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

export async function deleteOwnAccountInCloud(
  userId: string
): Promise<{ ok: boolean; message?: string }> {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { ok: true };
  }
  try {
    const { error: rpcErr } = await supabase.rpc('delete_own_account');
    if (!rpcErr) {
      return { ok: true };
    }

    const msg = (rpcErr.message || '').toLowerCase();
    if (msg.includes('akun admin')) {
      return { ok: false, message: rpcErr.message };
    }

    // Fallback: hapus seluruh data keluarga milik pengguna via RLS jika RPC belum dipasang
    await supabase.from('reading_progress').delete().eq('user_id', userId);
    await supabase.from('child_profiles').delete().eq('user_id', userId);
    await supabase.from('parent_accounts').delete().eq('id', userId);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menghapus akun di Supabase.',
    };
  }
}
