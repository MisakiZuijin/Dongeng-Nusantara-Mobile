import * as SQLite from 'expo-sqlite';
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
  BedtimeAudioKey,
  BedtimeTrack,
  ChildProfile,
  IslandName,
  ParentAccount,
  ProfileReadingSummary,
  PublicParentAccount,
  ReadingProgress,
  SceneActorType,
  SceneAmbientTheme,
  SceneCameraPreset,
  Story,
  StoryAnimationCue,
  StoryArtworkKey,
  StoryHotspot,
  StoryPage,
  StoryRatingSummary,
  StoryWithProgress,
} from '@/types/models';
import { normalizeEmail } from '@/utils/authCrypto';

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

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initPromise: Promise<void> | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('dongeng.db');
  }
  return dbPromise;
}

export async function initDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = await getDb();
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS app_meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS accounts (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          password_salt TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS profiles (
          id TEXT PRIMARY KEY NOT NULL,
          account_id TEXT NOT NULL DEFAULT 'guest',
          name TEXT NOT NULL,
          age_bracket TEXT NOT NULL,
          age_years INTEGER NOT NULL,
          avatar_key TEXT NOT NULL,
          reading_level INTEGER NOT NULL DEFAULT 1,
          streak_count INTEGER NOT NULL DEFAULT 0,
          last_read_date TEXT
        );
        CREATE TABLE IF NOT EXISTS stories (
          id TEXT PRIMARY KEY NOT NULL,
          slug TEXT NOT NULL,
          title TEXT NOT NULL,
          island TEXT NOT NULL,
          province TEXT NOT NULL,
          duration_minutes INTEGER NOT NULL,
          age_min INTEGER NOT NULL,
          age_max INTEGER NOT NULL,
          is_interactive INTEGER NOT NULL DEFAULT 0,
          is_featured INTEGER NOT NULL DEFAULT 0,
          narrator_name TEXT NOT NULL,
          synopsis TEXT NOT NULL,
          moral_message TEXT NOT NULL,
          artwork_key TEXT NOT NULL,
          is_offline_downloaded INTEGER NOT NULL DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS story_pages (
          id TEXT PRIMARY KEY NOT NULL,
          story_id TEXT NOT NULL,
          page_number INTEGER NOT NULL,
          artwork_key TEXT NOT NULL,
          text TEXT NOT NULL,
          highlight_phrase TEXT,
          hotspots_json TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS reading_progress (
          profile_id TEXT NOT NULL,
          story_id TEXT NOT NULL,
          current_page INTEGER NOT NULL DEFAULT 1,
          total_pages INTEGER NOT NULL DEFAULT 1,
          is_favorite INTEGER NOT NULL DEFAULT 0,
          is_completed INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (profile_id, story_id)
        );
        CREATE TABLE IF NOT EXISTS story_ratings (
          profile_id TEXT NOT NULL,
          story_id TEXT NOT NULL,
          rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
          updated_at TEXT NOT NULL,
          PRIMARY KEY (profile_id, story_id)
        );
        CREATE TABLE IF NOT EXISTS bedtime_tracks (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          description TEXT NOT NULL,
          duration_seconds INTEGER NOT NULL,
          artwork_key TEXT NOT NULL,
          audio_key TEXT NOT NULL
        );
      `);

      // Ensure legacy tables gain new columns before querying
      const profileCols = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(profiles)'
      );
      if (!profileCols.some((c) => c.name === 'account_id')) {
        await db.execAsync(
          `ALTER TABLE profiles ADD COLUMN account_id TEXT NOT NULL DEFAULT '${GUEST_ACCOUNT_ID}'`
        );
      }

      const storyCols = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(stories)'
      );
      if (!storyCols.some((c) => c.name === 'cover_image_url')) {
        await db.execAsync('ALTER TABLE stories ADD COLUMN cover_image_url TEXT');
      }
      if (!storyCols.some((c) => c.name === 'bgm_key')) {
        await db.execAsync("ALTER TABLE stories ADD COLUMN bgm_key TEXT DEFAULT 'bgm_timun_mas'");
      }
      if (!storyCols.some((c) => c.name === 'bgm_audio_url')) {
        await db.execAsync('ALTER TABLE stories ADD COLUMN bgm_audio_url TEXT');
      }

      const pageCols = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(story_pages)'
      );
      for (const colDef of [
        ['image_url', 'TEXT'],
        ['cue_image_url', 'TEXT'],
        ['narration_audio_url', 'TEXT'],
        ['ambient_theme', 'TEXT'],
        ['camera_preset', 'TEXT'],
        ['scene_actor', 'TEXT'],
        ['tap_cue_json', 'TEXT'],
      ]) {
        if (!pageCols.some((c) => c.name === colDef[0])) {
          await db.execAsync(`ALTER TABLE story_pages ADD COLUMN ${colDef[0]} ${colDef[1]}`);
        }
      }

      const trackCols = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(bedtime_tracks)'
      );
      if (!trackCols.some((c) => c.name === 'cover_image_url')) {
        await db.execAsync('ALTER TABLE bedtime_tracks ADD COLUMN cover_image_url TEXT');
      }
      if (!trackCols.some((c) => c.name === 'audio_url')) {
        await db.execAsync('ALTER TABLE bedtime_tracks ADD COLUMN audio_url TEXT');
      }

      const seeded = await getMeta('is_seeded');
      if (seeded !== '1') {
        await seedInitialData(db);
        await setMeta('is_seeded', '1');
        await setMeta('seed_version', SEED_VERSION);
      } else if ((await getMeta('seed_version')) !== SEED_VERSION) {
        await upsertCatalogData(db);
        await setMeta('seed_version', SEED_VERSION);
      }
    })();
  }
  return initPromise;
}

async function upsertCatalogData(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const s of SEED_STORIES) {
    await db.runAsync(
      `INSERT INTO stories (id, slug, title, island, province, duration_minutes, age_min, age_max, is_interactive, is_featured, narrator_name, synopsis, moral_message, artwork_key, is_offline_downloaded)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         slug = excluded.slug,
         title = excluded.title,
         island = excluded.island,
         province = excluded.province,
         duration_minutes = excluded.duration_minutes,
         age_min = excluded.age_min,
         age_max = excluded.age_max,
         is_interactive = excluded.is_interactive,
         is_featured = excluded.is_featured,
         narrator_name = excluded.narrator_name,
         synopsis = excluded.synopsis,
         moral_message = excluded.moral_message,
         artwork_key = excluded.artwork_key`,
      s.id,
      s.slug,
      s.title,
      s.island,
      s.province,
      s.durationMinutes,
      s.ageMin,
      s.ageMax,
      s.isInteractive ? 1 : 0,
      s.isFeatured ? 1 : 0,
      s.narratorName,
      s.synopsis,
      s.moralMessage,
      s.artworkKey,
      s.isOfflineDownloaded ? 1 : 0
    );
  }

  await db.runAsync('DELETE FROM story_pages');
  for (const pg of SEED_STORY_PAGES) {
    await db.runAsync(
      `INSERT INTO story_pages (id, story_id, page_number, artwork_key, text, highlight_phrase, hotspots_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      pg.id,
      pg.storyId,
      pg.pageNumber,
      pg.artworkKey,
      pg.text,
      pg.highlightPhrase,
      JSON.stringify(pg.hotspots)
    );
  }

  for (const t of SEED_BEDTIME_TRACKS) {
    await db.runAsync(
      `INSERT OR REPLACE INTO bedtime_tracks (id, title, category, description, duration_seconds, artwork_key, audio_key)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      t.id,
      t.title,
      t.category,
      t.description,
      t.durationSeconds,
      t.artworkKey,
      t.audioKey
    );
  }

  for (const [storyId, count] of Object.entries(SEED_PAGE_COUNTS_BY_STORY_ID)) {
    await db.runAsync(
      `UPDATE reading_progress
       SET total_pages = ?,
           current_page = CASE WHEN current_page > ? THEN ? ELSE current_page END
       WHERE story_id = ?`,
      count,
      count,
      count,
      storyId
    );
  }
}

async function seedInitialData(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const p of SEED_PROFILES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO profiles (id, account_id, name, age_bracket, age_years, avatar_key, reading_level, streak_count, last_read_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p.id,
      p.accountId,
      p.name,
      p.ageBracket,
      p.ageYears,
      p.avatarKey,
      p.readingLevel,
      p.streakCount,
      p.lastReadDate
    );
  }

  await upsertCatalogData(db);

  const now = new Date().toISOString();
  for (const p of SEED_PROFILES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO reading_progress (profile_id, story_id, current_page, total_pages, is_favorite, is_completed, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      p.id,
      'sang-kancil',
      3,
      7,
      1,
      0,
      now
    );
    await db.runAsync(
      `INSERT OR IGNORE INTO reading_progress (profile_id, story_id, current_page, total_pages, is_favorite, is_completed, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      p.id,
      'danau-toba',
      8,
      8,
      1,
      1,
      now
    );
    await db.runAsync(
      `INSERT OR IGNORE INTO reading_progress (profile_id, story_id, current_page, total_pages, is_favorite, is_completed, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      p.id,
      'bawang-merah',
      1,
      7,
      1,
      0,
      now
    );
  }
}

export async function getMeta(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    key
  );
  return row ? row.value : null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO app_meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value
  );
}

// ==========================================
// ACCOUNTS
// ==========================================

interface AccountRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  password_salt: string;
  created_at: string;
  updated_at: string;
}

function mapAccount(row: AccountRow): ParentAccount {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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

export async function getAccountByEmail(email: string): Promise<ParentAccount | null> {
  const db = await getDb();
  const normalized = normalizeEmail(email);
  const row = await db.getFirstAsync<AccountRow>(
    'SELECT * FROM accounts WHERE LOWER(email) = ?',
    normalized
  );
  return row ? mapAccount(row) : null;
}

export async function getAccountById(accountId: string): Promise<ParentAccount | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<AccountRow>(
    'SELECT * FROM accounts WHERE id = ?',
    accountId
  );
  return row ? mapAccount(row) : null;
}

export async function listSavedAccounts(): Promise<PublicParentAccount[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<AccountRow>(
    'SELECT * FROM accounts ORDER BY updated_at DESC'
  );
  return rows.map((r) => toPublicAccount(mapAccount(r)));
}

export async function createAccount(input: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
}): Promise<PublicParentAccount> {
  const db = await getDb();
  const now = new Date().toISOString();
  const normalized = normalizeEmail(input.email);
  await db.runAsync(
    `INSERT INTO accounts (id, name, email, password_hash, password_salt, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.id,
    input.name.trim(),
    normalized,
    input.passwordHash,
    input.passwordSalt,
    now,
    now
  );
  return {
    id: input.id,
    name: input.name.trim(),
    email: normalized,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateAccountName(accountId: string, name: string): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    'UPDATE accounts SET name = ?, updated_at = ? WHERE id = ?',
    name.trim(),
    now,
    accountId
  );
}

export async function updateAccountPassword(
  accountId: string,
  passwordHash: string,
  passwordSalt: string
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    'UPDATE accounts SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?',
    passwordHash,
    passwordSalt,
    now,
    accountId
  );
}

export async function upsertAccountCache(input: {
  id: string;
  name: string;
  email: string;
}): Promise<PublicParentAccount> {
  const db = await getDb();
  const now = new Date().toISOString();
  const normalized = normalizeEmail(input.email);
  const cleanName = input.name.trim() || normalized.split('@')[0] || 'Orang Tua';
  await db.runAsync(
    `INSERT INTO accounts (id, name, email, password_hash, password_salt, created_at, updated_at)
     VALUES (?, ?, ?, 'supabase_auth', '', ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       email = excluded.email,
       updated_at = excluded.updated_at`,
    input.id,
    cleanName,
    normalized,
    now,
    now
  );
  return {
    id: input.id,
    name: cleanName,
    email: normalized,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getReadingProgressByAccount(
  accountId: string
): Promise<ReadingProgress[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    profile_id: string;
    story_id: string;
    current_page: number;
    total_pages: number;
    is_favorite: number;
    is_completed: number;
    updated_at: string;
  }>(
    `SELECT rp.profile_id, rp.story_id, rp.current_page, rp.total_pages, rp.is_favorite, rp.is_completed, rp.updated_at
     FROM reading_progress rp
     JOIN profiles p ON p.id = rp.profile_id
     WHERE p.account_id = ?`,
    accountId
  );
  return rows.map((r) => ({
    profileId: r.profile_id,
    storyId: r.story_id,
    currentPage: r.current_page,
    totalPages: r.total_pages,
    isFavorite: r.is_favorite === 1,
    isCompleted: r.is_completed === 1,
    updatedAt: r.updated_at,
  }));
}

export async function replaceProfilesAndProgressForAccount(
  accountId: string,
  profiles: ChildProfile[],
  progressList: ReadingProgress[]
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'DELETE FROM reading_progress WHERE profile_id IN (SELECT id FROM profiles WHERE account_id = ?)',
    accountId
  );
  await db.runAsync('DELETE FROM profiles WHERE account_id = ?', accountId);

  for (const p of profiles) {
    await db.runAsync(
      `INSERT OR REPLACE INTO profiles (id, account_id, name, age_bracket, age_years, avatar_key, reading_level, streak_count, last_read_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p.id,
      accountId,
      p.name,
      p.ageBracket,
      p.ageYears,
      p.avatarKey,
      p.readingLevel,
      p.streakCount,
      p.lastReadDate
    );
  }

  for (const rp of progressList) {
    await db.runAsync(
      `INSERT OR REPLACE INTO reading_progress (profile_id, story_id, current_page, total_pages, is_favorite, is_completed, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      rp.profileId,
      rp.storyId,
      rp.currentPage,
      rp.totalPages,
      rp.isFavorite ? 1 : 0,
      rp.isCompleted ? 1 : 0,
      rp.updatedAt
    );
  }
}

// ==========================================
// CHILD PROFILES
// ==========================================

interface ProfileRow {
  id: string;
  account_id: string | null;
  name: string;
  age_bracket: string;
  age_years: number;
  avatar_key: string;
  reading_level: number;
  streak_count: number;
  last_read_date: string | null;
}

function mapProfile(row: ProfileRow): ChildProfile {
  return {
    id: row.id,
    accountId: row.account_id || GUEST_ACCOUNT_ID,
    name: row.name,
    ageBracket: row.age_bracket as AgeBracket,
    ageYears: row.age_years,
    avatarKey: row.avatar_key as AvatarKey,
    readingLevel: row.reading_level,
    streakCount: row.streak_count,
    lastReadDate: row.last_read_date,
  };
}

export async function getProfiles(): Promise<ChildProfile[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ProfileRow>('SELECT * FROM profiles ORDER BY rowid ASC');
  return rows.map(mapProfile);
}

export async function getProfilesByAccount(accountId: string): Promise<ChildProfile[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ProfileRow>(
    'SELECT * FROM profiles WHERE account_id = ? ORDER BY rowid ASC',
    accountId
  );
  return rows.map(mapProfile);
}

export async function createProfile(input: {
  id: string;
  accountId: string;
  name: string;
  ageBracket: AgeBracket;
  ageYears: number;
  avatarKey: AvatarKey;
}): Promise<ChildProfile> {
  const db = await getDb();
  const readingLevel = input.ageBracket === '3-5' ? 2 : input.ageBracket === '6-8' ? 5 : 8;
  await db.runAsync(
    `INSERT INTO profiles (id, account_id, name, age_bracket, age_years, avatar_key, reading_level, streak_count, last_read_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL)`,
    input.id,
    input.accountId,
    input.name,
    input.ageBracket,
    input.ageYears,
    input.avatarKey,
    readingLevel
  );
  return {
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
}

export async function updateProfile(input: {
  id: string;
  name: string;
  ageBracket: AgeBracket;
  ageYears: number;
  avatarKey: AvatarKey;
}): Promise<ChildProfile | null> {
  const db = await getDb();
  const readingLevel = input.ageBracket === '3-5' ? 2 : input.ageBracket === '6-8' ? 5 : 8;
  await db.runAsync(
    `UPDATE profiles
     SET name = ?, age_bracket = ?, age_years = ?, avatar_key = ?, reading_level = ?
     WHERE id = ?`,
    input.name.trim(),
    input.ageBracket,
    input.ageYears,
    input.avatarKey,
    readingLevel,
    input.id
  );
  const row = await db.getFirstAsync<ProfileRow>(
    'SELECT * FROM profiles WHERE id = ?',
    input.id
  );
  return row ? mapProfile(row) : null;
}

export async function deleteProfile(profileId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM reading_progress WHERE profile_id = ?', profileId);
  await db.runAsync('DELETE FROM profiles WHERE id = ?', profileId);
}

export async function deleteAccountData(accountId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'DELETE FROM reading_progress WHERE profile_id IN (SELECT id FROM profiles WHERE account_id = ?)',
    accountId
  );
  await db.runAsync('DELETE FROM profiles WHERE account_id = ?', accountId);
  await db.runAsync('DELETE FROM accounts WHERE id = ?', accountId);
}

export async function reassignProfilesToAccount(
  fromAccountId: string,
  toAccountId: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE profiles SET account_id = ? WHERE account_id = ?',
    toAccountId,
    fromAccountId
  );
}

export async function updateProfileStreak(
  profileId: string,
  streakCount: number,
  lastReadDate: string | null
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE profiles SET streak_count = ?, last_read_date = ? WHERE id = ?',
    streakCount,
    lastReadDate,
    profileId
  );
}

export async function resetProfileProgress(profileId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM reading_progress WHERE profile_id = ?', profileId);
  await db.runAsync(
    'UPDATE profiles SET streak_count = 0, last_read_date = NULL WHERE id = ?',
    profileId
  );
}

export async function getReadingSummaryByAccount(
  accountId: string
): Promise<Record<string, ProfileReadingSummary>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    profile_id: string;
    started_count: number;
    completed_count: number;
    favorite_count: number;
  }>(
    `SELECT p.id AS profile_id,
            SUM(CASE WHEN rp.current_page > 1 OR rp.is_completed = 1 THEN 1 ELSE 0 END) AS started_count,
            SUM(CASE WHEN rp.is_completed = 1 THEN 1 ELSE 0 END) AS completed_count,
            SUM(CASE WHEN rp.is_favorite = 1 THEN 1 ELSE 0 END) AS favorite_count
     FROM profiles p
     LEFT JOIN reading_progress rp ON rp.profile_id = p.id
     WHERE p.account_id = ?
     GROUP BY p.id`,
    accountId
  );

  const map: Record<string, ProfileReadingSummary> = {};
  for (const row of rows) {
    map[row.profile_id] = {
      profileId: row.profile_id,
      startedCount: row.started_count ?? 0,
      completedCount: row.completed_count ?? 0,
      favoriteCount: row.favorite_count ?? 0,
    };
  }
  return map;
}

// ==========================================
// STORIES & READING PROGRESS
// ==========================================

interface StoryJoinRow {
  id: string;
  slug: string;
  title: string;
  island: string;
  province: string;
  duration_minutes: number;
  age_min: number;
  age_max: number;
  is_interactive: number;
  is_featured: number;
  narrator_name: string;
  synopsis: string;
  moral_message: string;
  artwork_key: string;
  cover_image_url: string | null;
  bgm_key: string | null;
  bgm_audio_url: string | null;
  is_offline_downloaded: number;
  current_page: number | null;
  total_pages: number | null;
  is_favorite: number | null;
  is_completed: number | null;
  updated_at: string | null;
  page_count: number;
}

function mapStoryWithProgress(row: StoryJoinRow): StoryWithProgress {
  const canonical = SEED_STORY_BY_ID.get(row.id);
  return {
    id: row.id,
    slug: row.slug || canonical?.slug || row.id,
    title: row.title || canonical?.title || row.id,
    island: (row.island || canonical?.island || 'Jawa') as Exclude<IslandName, 'Semua'>,
    province: row.province || canonical?.province || '',
    durationMinutes: row.duration_minutes ?? canonical?.durationMinutes ?? 5,
    ageMin: row.age_min ?? canonical?.ageMin ?? 4,
    ageMax: row.age_max ?? canonical?.ageMax ?? 10,
    isInteractive: row.is_interactive === 1,
    isFeatured: row.is_featured === 1,
    narratorName: row.narrator_name || canonical?.narratorName || 'Narator Nusantara',
    synopsis: row.synopsis || canonical?.synopsis || '',
    moralMessage: row.moral_message || canonical?.moralMessage || '',
    artworkKey: (row.artwork_key || canonical?.artworkKey || 'custom') as StoryArtworkKey,
    coverImageUrl: row.cover_image_url ?? null,
    bgmKey: row.bgm_key ?? null,
    bgmAudioUrl: row.bgm_audio_url ?? null,
    isOfflineDownloaded: row.is_offline_downloaded === 1,
    currentPage: row.current_page ?? 1,
    totalPages: Math.max(row.page_count, row.total_pages ?? 1, 1),
    isFavorite: row.is_favorite === 1,
    isCompleted: row.is_completed === 1,
    updatedAt: row.updated_at,
  };
}

export async function mergeCloudCatalog(
  stories: Story[],
  storyPages: StoryPage[],
  bedtimeTracks: BedtimeTrack[]
): Promise<void> {
  const db = await getDb();
  if (stories.length > 0) {
    const existingRows = await db.getAllAsync<{ id: string; is_offline_downloaded: number }>(
      'SELECT id, is_offline_downloaded FROM stories'
    );
    const offlineMap = new Map(existingRows.map((r) => [r.id, r.is_offline_downloaded === 1]));
    const incomingIds = new Set(stories.map((s) => s.id));

    for (const old of existingRows) {
      if (!incomingIds.has(old.id)) {
        await db.runAsync('DELETE FROM stories WHERE id = ?', old.id);
      }
    }

    for (const s of stories) {
      const keepOffline = offlineMap.has(s.id)
        ? offlineMap.get(s.id)
        : SEED_STORY_BY_ID.get(s.id)?.isOfflineDownloaded ?? false;
      await db.runAsync(
        `INSERT INTO stories (
           id, slug, title, island, province, duration_minutes, age_min, age_max,
           is_interactive, is_featured, narrator_name, synopsis, moral_message,
           artwork_key, cover_image_url, bgm_key, bgm_audio_url, is_offline_downloaded
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           slug = excluded.slug,
           title = excluded.title,
           island = excluded.island,
           province = excluded.province,
           duration_minutes = excluded.duration_minutes,
           age_min = excluded.age_min,
           age_max = excluded.age_max,
           is_interactive = excluded.is_interactive,
           is_featured = excluded.is_featured,
           narrator_name = excluded.narrator_name,
           synopsis = excluded.synopsis,
           moral_message = excluded.moral_message,
           artwork_key = excluded.artwork_key,
           cover_image_url = excluded.cover_image_url,
           bgm_key = excluded.bgm_key,
           bgm_audio_url = excluded.bgm_audio_url`,
        s.id,
        s.slug,
        s.title,
        s.island,
        s.province,
        s.durationMinutes,
        s.ageMin,
        s.ageMax,
        s.isInteractive ? 1 : 0,
        s.isFeatured ? 1 : 0,
        s.narratorName,
        s.synopsis,
        s.moralMessage,
        s.artworkKey,
        s.coverImageUrl ?? null,
        s.bgmKey ?? 'bgm_timun_mas',
        s.bgmAudioUrl ?? null,
        keepOffline ? 1 : 0
      );
    }
  }

  if (storyPages.length > 0) {
    await db.runAsync('DELETE FROM story_pages');
    for (const pg of storyPages) {
      await db.runAsync(
        `INSERT INTO story_pages (
           id, story_id, page_number, artwork_key, text, highlight_phrase, hotspots_json,
           image_url, cue_image_url, narration_audio_url, ambient_theme, camera_preset, scene_actor, tap_cue_json
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        pg.id,
        pg.storyId,
        pg.pageNumber,
        pg.artworkKey,
        pg.text,
        pg.highlightPhrase ?? '',
        JSON.stringify(pg.hotspots ?? []),
        pg.imageUrl ?? null,
        pg.cueImageUrl ?? null,
        pg.narrationAudioUrl ?? null,
        pg.ambientTheme ?? null,
        pg.cameraPreset ?? null,
        pg.sceneActor ?? null,
        pg.tapCue ? JSON.stringify(pg.tapCue) : null
      );
    }
  }

  if (bedtimeTracks.length > 0) {
    for (const t of bedtimeTracks) {
      await db.runAsync(
        `INSERT OR REPLACE INTO bedtime_tracks (
           id, title, category, description, duration_seconds, artwork_key, audio_key, cover_image_url, audio_url
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        t.id,
        t.title,
        t.category,
        t.description,
        t.durationSeconds,
        t.artworkKey,
        t.audioKey,
        t.coverImageUrl ?? null,
        t.audioUrl ?? null
      );
    }
  }
}

export async function getStoriesWithProgress(profileId: string): Promise<StoryWithProgress[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<StoryJoinRow>(
    `SELECT s.*,
            rp.current_page,
            rp.total_pages,
            rp.is_favorite,
            rp.is_completed,
            rp.updated_at,
            (SELECT COUNT(*) FROM story_pages sp WHERE sp.story_id = s.id) AS page_count
     FROM stories s
     LEFT JOIN reading_progress rp
       ON rp.story_id = s.id AND rp.profile_id = ?
     ORDER BY s.is_featured DESC, s.rowid ASC`,
    profileId
  );
  return rows.map(mapStoryWithProgress);
}

export async function getStoryById(
  storyId: string,
  profileId: string
): Promise<StoryWithProgress | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<StoryJoinRow>(
    `SELECT s.*,
            rp.current_page,
            rp.total_pages,
            rp.is_favorite,
            rp.is_completed,
            rp.updated_at,
            (SELECT COUNT(*) FROM story_pages sp WHERE sp.story_id = s.id) AS page_count
     FROM stories s
     LEFT JOIN reading_progress rp
       ON rp.story_id = s.id AND rp.profile_id = ?
     WHERE s.id = ?`,
    profileId,
    storyId
  );
  return row ? mapStoryWithProgress(row) : null;
}

interface StoryPageRow {
  id: string;
  story_id: string;
  page_number: number;
  artwork_key: string;
  text: string;
  highlight_phrase: string | null;
  hotspots_json: string;
  image_url?: string | null;
  cue_image_url?: string | null;
  narration_audio_url?: string | null;
  ambient_theme?: string | null;
  camera_preset?: string | null;
  scene_actor?: string | null;
  tap_cue_json?: string | null;
}

export async function getStoryPages(storyId: string): Promise<StoryPage[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<StoryPageRow>(
    'SELECT * FROM story_pages WHERE story_id = ? ORDER BY page_number ASC',
    storyId
  );
  return rows.map((row) => {
    let hotspots: StoryHotspot[] = [];
    try {
      hotspots = JSON.parse(row.hotspots_json) as StoryHotspot[];
    } catch {
      hotspots = [];
    }
    let parsedTapCue: StoryAnimationCue | undefined;
    if (row.tap_cue_json) {
      try {
        parsedTapCue = JSON.parse(row.tap_cue_json) as StoryAnimationCue;
      } catch {
        parsedTapCue = undefined;
      }
    }
    const seedMeta = SEED_PAGE_META_BY_ID.get(row.id);
    return {
      id: row.id,
      storyId: row.story_id,
      pageNumber: row.page_number,
      artworkKey: row.artwork_key as StoryArtworkKey,
      imageUrl: row.image_url ?? null,
      cueImageUrl: row.cue_image_url ?? null,
      narrationAudioUrl: row.narration_audio_url ?? null,
      text: row.text,
      highlightPhrase: row.highlight_phrase,
      hotspots,
      ambientTheme: (row.ambient_theme as SceneAmbientTheme | null) ?? seedMeta?.ambientTheme,
      cameraPreset: (row.camera_preset as SceneCameraPreset | null) ?? seedMeta?.cameraPreset,
      sceneActor: (row.scene_actor as SceneActorType | null) ?? seedMeta?.sceneActor,
      tapCue: parsedTapCue ?? seedMeta?.tapCue,
      segments: seedMeta?.segments ?? [],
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
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO reading_progress (profile_id, story_id, current_page, total_pages, is_favorite, is_completed, updated_at)
     VALUES (?, ?, ?, ?, 0, ?, ?)
     ON CONFLICT(profile_id, story_id) DO UPDATE SET
       current_page = excluded.current_page,
       total_pages = excluded.total_pages,
       is_completed = CASE WHEN reading_progress.is_completed = 1 THEN 1 ELSE excluded.is_completed END,
       updated_at = excluded.updated_at`,
    input.profileId,
    input.storyId,
    input.currentPage,
    input.totalPages,
    input.isCompleted ? 1 : 0,
    now
  );
}

export async function upsertStoryRating(input: {
  profileId: string;
  storyId: string;
  rating: number;
}): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO story_ratings (profile_id, story_id, rating, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(profile_id, story_id) DO UPDATE SET
       rating = excluded.rating, updated_at = excluded.updated_at`,
    input.profileId,
    input.storyId,
    input.rating,
    now
  );
}

export async function getStoryRatingSummaries(): Promise<StoryRatingSummary[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    story_id: string;
    average_rating: number;
    rating_count: number;
  }>(
    `SELECT story_id, AVG(rating) AS average_rating, COUNT(*) AS rating_count
     FROM story_ratings GROUP BY story_id
     ORDER BY average_rating DESC, rating_count DESC, story_id ASC`
  );
  return rows.map((row) => ({
    storyId: row.story_id,
    averageRating: Number(row.average_rating),
    ratingCount: Number(row.rating_count),
  }));
}

export async function toggleStoryFavorite(
  profileId: string,
  storyId: string,
  nextFavorite: boolean,
  totalPages: number
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO reading_progress (profile_id, story_id, current_page, total_pages, is_favorite, is_completed, updated_at)
     VALUES (?, ?, 1, ?, ?, 0, ?)
     ON CONFLICT(profile_id, story_id) DO UPDATE SET
       is_favorite = excluded.is_favorite,
       updated_at = excluded.updated_at`,
    profileId,
    storyId,
    totalPages,
    nextFavorite ? 1 : 0,
    now
  );
}

export async function toggleStoryOffline(storyId: string, isDownloaded: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE stories SET is_offline_downloaded = ? WHERE id = ?',
    isDownloaded ? 1 : 0,
    storyId
  );
}

interface TrackRow {
  id: string;
  title: string;
  category: string;
  description: string;
  duration_seconds: number;
  artwork_key: string;
  audio_key: string;
}

export async function getBedtimeTracks(): Promise<BedtimeTrack[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TrackRow>('SELECT * FROM bedtime_tracks ORDER BY rowid ASC');
  return rows.map((row) => {
    const canonical = SEED_BEDTIME_BY_ID.get(row.id);
    return {
      id: row.id,
      title: canonical?.title ?? row.title,
      category: canonical?.category ?? row.category,
      description: canonical?.description ?? row.description,
      durationSeconds: canonical?.durationSeconds ?? row.duration_seconds,
      artworkKey: (canonical?.artworkKey ?? row.artwork_key) as StoryArtworkKey,
      audioKey: (canonical?.audioKey ?? row.audio_key) as BedtimeAudioKey,
    };
  });
}
