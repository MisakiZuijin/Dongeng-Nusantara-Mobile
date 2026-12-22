export type AgeBracket = '3-5' | '6-8' | '9-12';

export type AvatarKey = 'kancil' | 'cendrawasih' | 'komodo' | 'jalak';

export type IslandName =
  | 'Semua'
  | 'Jawa'
  | 'Sumatera'
  | 'Kalimantan'
  | 'Sulawesi'
  | 'Papua';

export type StoryArtworkKey =
  | 'timun-mas'
  | 'sang-kancil'
  | 'danau-toba'
  | 'bawang-merah'
  | 'pesut-mahakam'
  | 'nene-mallomo'
  | 'cendrawasih-papua'
  | 'gamelan'
  | 'nature'
  | 'custom';

export type SfxKey =
  | 'sfx_chime'
  | 'sfx_wave'
  | 'sfx_timun_emas'
  | 'sfx_tabur_garam'
  | 'sfx_ombak'
  | 'sfx_lumpur_panas'
  | 'sfx_sungai'
  | 'sfx_sapaan_kancil'
  | 'sfx_cipratan_air'
  | 'sfx_ikan_mas'
  | 'sfx_danau'
  | 'sfx_aliran_sungai'
  | 'sfx_labu_ajaib'
  | 'sfx_burung_pagi'
  | 'sfx_langkah_hutan'
  | 'sfx_sulur_tumbuh'
  | 'sfx_bambu_tumbuh'
  | 'sfx_hujan_lembut'
  | 'sfx_uap_hangat'
  | 'sfx_gong_bijak'
  | 'sfx_sayap_burung';

export type HotspotEffectType = 'magic' | 'water' | 'salt' | 'mud' | 'cheer';

export type SceneAmbientTheme =
  | 'sunbeams'
  | 'fireflies'
  | 'sparkles'
  | 'leaves'
  | 'vines'
  | 'bamboo'
  | 'waves'
  | 'mud'
  | 'river'
  | 'rain'
  | 'storm'
  | 'feathers'
  | 'stars';

export type SceneCameraPreset =
  | 'zoom-in'
  | 'pan-right'
  | 'pan-left'
  | 'float'
  | 'dramatic-zoom'
  | 'gentle-sway';

export type SceneCueType =
  | 'magic'
  | 'salt'
  | 'waves'
  | 'mud'
  | 'vines'
  | 'bamboo'
  | 'rain'
  | 'feathers'
  | 'cheer'
  | 'stars'
  | 'water';

export type SceneActorType =
  | 'morning-birds'
  | 'glowing-cucumber'
  | 'magic-bundles'
  | 'growing-vines'
  | 'swaying-bamboo'
  | 'ocean-waves'
  | 'boiling-mud'
  | 'hopping-river'
  | 'golden-fish'
  | 'rain-clouds'
  | 'floating-cloth'
  | 'magic-gourd'
  | 'leaping-pesut'
  | 'bugis-lanterns'
  | 'flying-cendrawasih'
  | 'starry-celebration';

export interface StoryAnimationCue {
  cueType: SceneCueType;
  sfxKey: SfxKey;
  caption: string;
}

export type StoryBgmKey =
  | 'bgm_timun_mas'
  | 'bgm_sang_kancil'
  | 'bgm_danau_toba'
  | 'bgm_bawang_merah';

export type BedtimeAudioKey = 'lullaby_gamelan' | 'lullaby_nature';

export type SessionMode = 'none' | 'guest' | 'account';

export type UserRole = 'admin' | 'user' | 'guest' | null;

export interface ParentAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicParentAccount {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export type AuthErrorCode =
  | 'INVALID_NAME'
  | 'INVALID_EMAIL'
  | 'EMAIL_EXISTS'
  | 'ACCOUNT_NOT_FOUND'
  | 'WRONG_PASSWORD'
  | 'WEAK_PASSWORD'
  | 'EMAIL_NOT_CONFIRMED'
  | 'ROLE_MISMATCH'
  | 'NETWORK_ERROR'
  | 'NOT_AUTHENTICATED'
  | 'UNKNOWN';

export type AuthResult =
  | {
      ok: true;
      account?: PublicParentAccount;
      role?: Exclude<UserRole, null>;
      needsEmailConfirmation?: boolean;
      infoMessage?: string;
    }
  | { ok: false; code: AuthErrorCode; message: string };

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface ChildProfile {
  id: string;
  accountId: string;
  name: string;
  ageBracket: AgeBracket;
  ageYears: number;
  avatarKey: AvatarKey;
  readingLevel: number;
  streakCount: number;
  lastReadDate: string | null;
}

export interface ProfileReadingSummary {
  profileId: string;
  startedCount: number;
  completedCount: number;
  favoriteCount: number;
}

export interface Story {
  id: string;
  slug: string;
  title: string;
  island: Exclude<IslandName, 'Semua'>;
  province: string;
  durationMinutes: number;
  ageMin: number;
  ageMax: number;
  isInteractive: boolean;
  isFeatured: boolean;
  narratorName: string;
  synopsis: string;
  moralMessage: string;
  artworkKey: StoryArtworkKey;
  coverImageUrl?: string | null;
  bgmKey?: string | null;
  bgmAudioUrl?: string | null;
  isOfflineDownloaded: boolean;
}

export interface StoryHotspot {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  sfxKey: SfxKey;
  badgeColor: 'gold' | 'teal' | 'orange';
  effectType?: HotspotEffectType;
}

export interface TextSegment {
  text: string;
  startMs: number;
  endMs: number;
  autoSfxKey?: SfxKey;
  autoCue?: StoryAnimationCue;
}

export interface StoryPage {
  id: string;
  storyId: string;
  pageNumber: number;
  artworkKey: StoryArtworkKey;
  imageUrl?: string | null;
  cueImageUrl?: string | null;
  narrationAudioUrl?: string | null;
  text: string;
  highlightPhrase: string | null;
  hotspots: StoryHotspot[];
  ambientTheme?: SceneAmbientTheme;
  cameraPreset?: SceneCameraPreset;
  sceneActor?: SceneActorType;
  tapCue?: StoryAnimationCue;
  segments?: TextSegment[];
}

export interface ReadingProgress {
  profileId: string;
  storyId: string;
  currentPage: number;
  totalPages: number;
  isFavorite: boolean;
  isCompleted: boolean;
  updatedAt: string;
}

export interface StoryRating {
  profileId: string;
  storyId: string;
  rating: number;
  updatedAt: string;
}

export interface StoryRatingSummary {
  storyId: string;
  averageRating: number;
  ratingCount: number;
}

export interface StoryWithProgress extends Story {
  currentPage: number;
  totalPages: number;
  isFavorite: boolean;
  isCompleted: boolean;
  updatedAt: string | null;
}

export interface BedtimeTrack {
  id: string;
  title: string;
  category: string;
  description: string;
  durationSeconds: number;
  artworkKey: StoryArtworkKey;
  coverImageUrl?: string | null;
  audioKey: BedtimeAudioKey;
  audioUrl?: string | null;
}

export interface AudioAssetRecord {
  key: string;
  category: 'bgm' | 'sfx' | 'lullaby' | 'narration';
  label: string;
  storagePath: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number | null;
}

export interface AdminStoryInput {
  id?: string;
  title: string;
  island: Exclude<IslandName, 'Semua'>;
  province: string;
  durationMinutes: number;
  ageMin: number;
  ageMax: number;
  isFeatured: boolean;
  narratorName: string;
  synopsis: string;
  moralMessage: string;
  artworkKey: StoryArtworkKey;
  coverImageUrl?: string | null;
  bgmKey: string;
  bgmAudioUrl?: string | null;
}

export interface AdminStoryPageInput {
  id?: string;
  storyId: string;
  pageNumber: number;
  artworkKey: StoryArtworkKey;
  text: string;
  highlightPhrase: string;
  imageUrl?: string | null;
  cueImageUrl?: string | null;
  narrationAudioUrl?: string | null;
  ambientTheme: SceneAmbientTheme;
  cameraPreset: SceneCameraPreset;
  sceneActor: SceneActorType;
  tapCue: StoryAnimationCue;
}
