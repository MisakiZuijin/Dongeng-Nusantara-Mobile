import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as DocumentPicker from 'expo-document-picker';
import { type Href, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { StoryArtwork } from '@/components/StoryArtwork';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/constants/theme';
import { getStoryPages } from '@/db/database';
import {
  adminDeleteStory,
  adminDeleteStoryPage,
  adminUpsertStory,
  adminUpsertStoryPage,
  listCloudAudioAssets,
  uploadAdminMediaFile,
} from '@/lib/supabaseSync';
import { useAudioStore } from '@/store/useAudioStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useSessionStore } from '@/store/useSessionStore';
import { speakAutoNarration, stopAutoNarration } from '@/utils/autoNarrator';
import type {
  AudioAssetRecord,
  IslandName,
  SceneActorType,
  SceneAmbientTheme,
  SceneCameraPreset,
  SceneCueType,
  SfxKey,
  StoryPage,
  StoryWithProgress,
} from '@/types/models';

const ISLAND_OPTIONS: Exclude<IslandName, 'Semua'>[] = [
  'Jawa',
  'Sumatera',
  'Kalimantan',
  'Sulawesi',
  'Papua',
];

const BGM_OPTIONS: { key: string; label: string }[] = [
  { key: 'bgm_timun_mas', label: 'Gamelan Jawa' },
  { key: 'bgm_sang_kancil', label: 'Rimba Sunda' },
  { key: 'bgm_danau_toba', label: 'Danau Toba' },
  { key: 'bgm_bawang_merah', label: 'Sungai Melayu' },
];

const ACTOR_OPTIONS: { key: SceneActorType; label: string }[] = [
  { key: 'morning-birds', label: 'Burung Pagi' },
  { key: 'flying-cendrawasih', label: 'Cendrawasih' },
  { key: 'leaping-pesut', label: 'Pesut Lompat' },
  { key: 'golden-fish', label: 'Ikan Mas' },
  { key: 'ocean-waves', label: 'Ombak Laut' },
  { key: 'growing-vines', label: 'Sulur Tumbuh' },
  { key: 'swaying-bamboo', label: 'Hutan Bambu' },
  { key: 'rain-clouds', label: 'Awan Hujan' },
  { key: 'bugis-lanterns', label: 'Lentera Bugis' },
  { key: 'magic-gourd', label: 'Labu Ajaib' },
  { key: 'floating-cloth', label: 'Kain Songket' },
  { key: 'boiling-mud', label: 'Uap / Lumpur' },
  { key: 'starry-celebration', label: 'Bintang Ceria' },
];

const AMBIENT_OPTIONS: { key: SceneAmbientTheme; label: string }[] = [
  { key: 'sunbeams', label: 'Sinar Pagi' },
  { key: 'sparkles', label: 'Kilau Ajaib' },
  { key: 'fireflies', label: 'Kunang-Kunang' },
  { key: 'leaves', label: 'Daun Hutan' },
  { key: 'river', label: 'Aliran Sungai' },
  { key: 'waves', label: 'Ombak' },
  { key: 'rain', label: 'Gerimis' },
  { key: 'feathers', label: 'Bulu Emas' },
  { key: 'stars', label: 'Langit Bintang' },
];

const SFX_OPTIONS: { key: SfxKey; label: string; cueType: SceneCueType }[] = [
  { key: 'sfx_burung_pagi', label: 'Kicau Pagi', cueType: 'stars' },
  { key: 'sfx_timun_emas', label: 'Kilau Ajaib', cueType: 'magic' },
  { key: 'sfx_langkah_hutan', label: 'Desir Hutan', cueType: 'vines' },
  { key: 'sfx_sulur_tumbuh', label: 'Sulur Tumbuh', cueType: 'vines' },
  { key: 'sfx_bambu_tumbuh', label: 'Hutan Bambu', cueType: 'bamboo' },
  { key: 'sfx_tabur_garam', label: 'Tabur Garam', cueType: 'salt' },
  { key: 'sfx_ombak', label: 'Ombak Laut', cueType: 'waves' },
  { key: 'sfx_aliran_sungai', label: 'Aliran Sungai', cueType: 'water' },
  { key: 'sfx_ikan_mas', label: 'Ikan Mas', cueType: 'magic' },
  { key: 'sfx_hujan_lembut', label: 'Hujan Lembut', cueType: 'rain' },
  { key: 'sfx_labu_ajaib', label: 'Labu Ajaib', cueType: 'magic' },
  { key: 'sfx_gong_bijak', label: 'Gong Bijak', cueType: 'stars' },
  { key: 'sfx_sayap_burung', label: 'Sayap Emas', cueType: 'feathers' },
  { key: 'sfx_uap_hangat', label: 'Uap Hangat', cueType: 'mud' },
  { key: 'sfx_cipratan_air', label: 'Cipratan Air', cueType: 'water' },
];

type DeleteConfirm =
  | { type: 'story'; story: StoryWithProgress }
  | { type: 'page'; storyId: string; page: StoryPage };

export default function AdminDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const isAdmin = useSessionStore((s) => s.isAdmin);
  const parentEmail = useSessionStore((s) => s.parentEmail);
  const activeProfile = useSessionStore((s) => s.activeProfile);
  const logout = useSessionStore((s) => s.logout);
  const stopAudio = useAudioStore((s) => s.stopAudio);

  const stories = useLibraryStore((s) => s.stories);
  const isSyncingCatalog = useLibraryStore((s) => s.isSyncingCatalog);
  const loadStories = useLibraryStore((s) => s.loadStories);
  const syncCatalogFromCloud = useLibraryStore((s) => s.syncCatalogFromCloud);
  const resetLibrary = useLibraryStore((s) => s.resetLibrary);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handleConfirmLogout = async () => {
    setLogoutConfirmOpen(false);
    await stopAutoNarration();
    stopAudio();
    resetLibrary();
    await logout();
    router.replace('/(auth)/sign-in?mode=admin' as Href);
  };

  const [audioAssets, setAudioAssets] = useState<AudioAssetRecord[]>([]);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Page management view
  const [managingStory, setManagingStory] = useState<StoryWithProgress | null>(null);
  const [storyPages, setStoryPages] = useState<StoryPage[]>([]);
  const [loadingPages, setLoadingPages] = useState(false);

  // Story Create/Edit modal state
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [sTitle, setSTitle] = useState('');
  const [sIsland, setSIsland] = useState<Exclude<IslandName, 'Semua'>>('Jawa');
  const [sProvince, setSProvince] = useState('');
  const [sDuration, setSDuration] = useState('6');
  const [sAgeMin, setSAgeMin] = useState('4');
  const [sAgeMax, setSAgeMax] = useState('10');
  const [sNarrator, setSNarrator] = useState('Narator Kak Bima');
  const [sSynopsis, setSSynopsis] = useState('');
  const [sMoral, setSMoral] = useState('');
  const [sBgmKey, setSBgmKey] = useState('bgm_timun_mas');
  const [sBgmUrl, setSBgmUrl] = useState('');
  const [sCoverUrl, setSCoverUrl] = useState('');
  const [sFeatured, setSFeatured] = useState(false);
  const [sArtworkKey, setSArtworkKey] = useState<StoryWithProgress['artworkKey']>('custom');
  const [savingStory, setSavingStory] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingBgm, setUploadingBgm] = useState(false);

  // Page Create/Edit modal state
  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pNumber, setPNumber] = useState('1');
  const [pText, setPText] = useState('');
  const [pHighlight, setPHighlight] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pNarrationUrl, setPNarrationUrl] = useState('');
  const [pActor, setPActor] = useState<SceneActorType>('morning-birds');
  const [pAmbient, setPAmbient] = useState<SceneAmbientTheme>('sunbeams');
  const [pSfxKey, setPSfxKey] = useState<SfxKey>('sfx_burung_pagi');
  const [pCueCaption, setPCueCaption] = useState('Keajaiban Dongeng Nusantara ✨');
  const [savingPage, setSavingPage] = useState(false);
  const [uploadingPageImg, setUploadingPageImg] = useState(false);
  const [uploadingPageAudio, setUploadingPageAudio] = useState(false);
  const [previewingTts, setPreviewingTts] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<DeleteConfirm | null>(null);

  useEffect(() => {
    if (!pageModalOpen) {
      setPreviewingTts(false);
      void stopAutoNarration();
    }
    return () => {
      void stopAutoNarration();
    };
  }, [pageModalOpen]);

  const handleToggleTtsPreview = async () => {
    if (previewingTts) {
      setPreviewingTts(false);
      await stopAutoNarration();
      return;
    }
    if (!pText.trim()) {
      showBanner('error', 'Tuliskan teks cerita halaman terlebih dahulu untuk mencoba suara otomatis.');
      return;
    }
    setPreviewingTts(true);
    await speakAutoNarration({
      text: pText.trim(),
      narratorName: managingStory?.narratorName,
      onDone: () => setPreviewingTts(false),
      onStopped: () => setPreviewingTts(false),
      onError: () => setPreviewingTts(false),
    });
  };

  const showBanner = useCallback((type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
  }, []);

  const refreshCloud = useCallback(async () => {
    const scopeId = activeProfile?.id || '__admin__';
    await loadStories(scopeId);
    const [ok, assets] = await Promise.all([
      syncCatalogFromCloud(scopeId),
      listCloudAudioAssets(),
    ]);
    setAudioAssets(assets);
    return ok;
  }, [loadStories, syncCatalogFromCloud, activeProfile?.id]);

  const loadPagesForStory = useCallback(async (storyId: string) => {
    setLoadingPages(true);
    try {
      const list = await getStoryPages(storyId);
      setStoryPages(list);
    } finally {
      setLoadingPages(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void refreshCloud();
    }
  }, [isAdmin, refreshCloud]);

  // Keep managingStory synced with updated stories array
  useEffect(() => {
    if (!managingStory) return;
    const fresh = stories.find((s) => s.id === managingStory.id);
    if (fresh) {
      setManagingStory(fresh);
    }
  }, [stories, managingStory]);

  const openCreateStory = () => {
    setEditingStoryId(null);
    setSTitle('');
    setSIsland('Jawa');
    setSProvince('');
    setSDuration('6');
    setSAgeMin('4');
    setSAgeMax('10');
    setSNarrator('Narator Kak Bima');
    setSSynopsis('');
    setSMoral('');
    setSBgmKey('bgm_timun_mas');
    setSBgmUrl('');
    setSCoverUrl('');
    setSFeatured(false);
    setSArtworkKey('custom');
    setStoryModalOpen(true);
  };

  const openEditStory = (story: StoryWithProgress) => {
    setEditingStoryId(story.id);
    setSTitle(story.title);
    setSIsland(story.island);
    setSProvince(story.province);
    setSDuration(String(story.durationMinutes));
    setSAgeMin(String(story.ageMin));
    setSAgeMax(String(story.ageMax));
    setSNarrator(story.narratorName);
    setSSynopsis(story.synopsis);
    setSMoral(story.moralMessage);
    setSBgmKey(story.bgmKey || 'bgm_timun_mas');
    setSBgmUrl(story.bgmAudioUrl || '');
    setSCoverUrl(story.coverImageUrl || '');
    setSFeatured(story.isFeatured);
    setSArtworkKey(story.artworkKey);
    setStoryModalOpen(true);
  };

  const handlePickAndUpload = async (
    kind: 'cover' | 'bgm' | 'page-image' | 'page-audio'
  ) => {
    const isImage = kind === 'cover' || kind === 'page-image';
    const picked = await DocumentPicker.getDocumentAsync({
      type: isImage ? ['image/*'] : ['audio/*'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled || !picked.assets?.[0]) return;

    const file = picked.assets[0];
    const folder =
      kind === 'cover'
        ? 'uploads/covers'
        : kind === 'page-image'
        ? 'uploads/pages'
        : 'uploads/audio';

    if (kind === 'cover') setUploadingCover(true);
    if (kind === 'bgm') setUploadingBgm(true);
    if (kind === 'page-image') setUploadingPageImg(true);
    if (kind === 'page-audio') setUploadingPageAudio(true);

    try {
      const res = await uploadAdminMediaFile({
        uri: file.uri,
        fileName: file.name || (isImage ? 'ilustrasi.jpg' : 'audio.mp3'),
        mimeType: file.mimeType || (isImage ? 'image/jpeg' : 'audio/mpeg'),
        folder,
      });
      if (!res.ok) {
        showBanner('error', res.message);
        return;
      }
      if (kind === 'cover') setSCoverUrl(res.publicUrl);
      if (kind === 'bgm') setSBgmUrl(res.publicUrl);
      if (kind === 'page-image') setPImageUrl(res.publicUrl);
      if (kind === 'page-audio') setPNarrationUrl(res.publicUrl);
      showBanner('success', `Berhasil upload "${file.name}" ke Supabase Storage.`);
    } finally {
      setUploadingCover(false);
      setUploadingBgm(false);
      setUploadingPageImg(false);
      setUploadingPageAudio(false);
    }
  };

  const handleSaveStory = async () => {
    if (savingStory) return;
    if (sTitle.trim().length < 3) {
      showBanner('error', 'Judul cerita minimal 3 karakter.');
      return;
    }
    if (sSynopsis.trim().length < 10) {
      showBanner('error', 'Sinopsis cerita minimal 10 karakter.');
      return;
    }

    setSavingStory(true);
    try {
      const res = await adminUpsertStory({
        id: editingStoryId ?? undefined,
        title: sTitle,
        island: sIsland,
        province: sProvince || sIsland,
        durationMinutes: Number(sDuration) || 6,
        ageMin: Number(sAgeMin) || 4,
        ageMax: Number(sAgeMax) || 10,
        isFeatured: sFeatured,
        narratorName: sNarrator || 'Narator Nusantara',
        synopsis: sSynopsis,
        moralMessage: sMoral || 'Kebaikan hati selalu membawa kebahagiaan.',
        artworkKey: editingStoryId ? sArtworkKey : 'custom',
        coverImageUrl: sCoverUrl.trim() || null,
        bgmKey: sBgmKey,
        bgmAudioUrl: sBgmUrl.trim() || null,
      });

      if (!res.ok) {
        showBanner('error', res.message);
        return;
      }

      // If brand-new story, create an automatic Page 1 starter so it's immediately readable!
      if (!editingStoryId) {
        await adminUpsertStoryPage({
          storyId: res.storyId,
          pageNumber: 1,
          artworkKey: 'custom',
          text: sSynopsis.trim(),
          highlightPhrase: sTitle.trim(),
          imageUrl: sCoverUrl.trim() || null,
          ambientTheme: 'sunbeams',
          cameraPreset: 'zoom-in',
          sceneActor: 'morning-birds',
          tapCue: {
            cueType: 'stars',
            sfxKey: 'sfx_burung_pagi',
            caption: `Kisah ${sTitle.trim()} ✨`,
          },
        });
      }

      await refreshCloud();
      setStoryModalOpen(false);
      showBanner(
        'success',
        editingStoryId
          ? `Cerita "${sTitle.trim()}" berhasil diperbarui di Supabase.`
          : `Cerita baru "${sTitle.trim()}" berhasil ditambahkan ke Supabase & langsung tampil di APK!`
      );
    } finally {
      setSavingStory(false);
    }
  };

  const openManagePages = async (story: StoryWithProgress) => {
    setManagingStory(story);
    await loadPagesForStory(story.id);
  };

  const openCreatePage = () => {
    if (!managingStory) return;
    const nextNum =
      storyPages.length > 0
        ? Math.max(...storyPages.map((p) => p.pageNumber)) + 1
        : 1;
    setEditingPageId(null);
    setPNumber(String(nextNum));
    setPText('');
    setPHighlight('');
    setPImageUrl(managingStory.coverImageUrl || '');
    setPNarrationUrl('');
    setPActor('morning-birds');
    setPAmbient('sunbeams');
    setPSfxKey('sfx_burung_pagi');
    setPCueCaption('Keajaiban Dongeng Nusantara ✨');
    setPageModalOpen(true);
  };

  const openEditPage = (page: StoryPage) => {
    setEditingPageId(page.id);
    setPNumber(String(page.pageNumber));
    setPText(page.text);
    setPHighlight(page.highlightPhrase || '');
    setPImageUrl(page.imageUrl || '');
    setPNarrationUrl(page.narrationAudioUrl || '');
    setPActor(page.sceneActor || 'morning-birds');
    setPAmbient(page.ambientTheme || 'sunbeams');
    setPSfxKey(page.tapCue?.sfxKey || 'sfx_burung_pagi');
    setPCueCaption(page.tapCue?.caption || 'Keajaiban Dongeng Nusantara ✨');
    setPageModalOpen(true);
  };

  const handleSavePage = async () => {
    if (!managingStory || savingPage) return;
    if (pText.trim().length < 10) {
      showBanner('error', 'Teks cerita halaman minimal 10 karakter.');
      return;
    }

    const sfxMeta = SFX_OPTIONS.find((s) => s.key === pSfxKey) ?? SFX_OPTIONS[0];
    setSavingPage(true);
    try {
      const res = await adminUpsertStoryPage({
        id: editingPageId ?? undefined,
        storyId: managingStory.id,
        pageNumber: Math.max(1, Number(pNumber) || 1),
        artworkKey: managingStory.artworkKey,
        text: pText,
        highlightPhrase: pHighlight,
        imageUrl: pImageUrl.trim() || null,
        narrationAudioUrl: pNarrationUrl.trim() || null,
        ambientTheme: pAmbient,
        cameraPreset: 'zoom-in' as SceneCameraPreset,
        sceneActor: pActor,
        tapCue: {
          cueType: sfxMeta.cueType,
          sfxKey: pSfxKey,
          caption: pCueCaption.trim() || `${sfxMeta.label} ✨`,
        },
      });
      if (!res.ok) {
        showBanner('error', res.message);
        return;
      }

      await refreshCloud();
      await loadPagesForStory(managingStory.id);
      setPageModalOpen(false);
      showBanner(
        'success',
        `Halaman ${pNumber} untuk "${managingStory.title}" tersimpan ke Supabase!`
      );
    } finally {
      setSavingPage(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    const action = deleteConfirm;
    setDeleteConfirm(null);

    if (action.type === 'story') {
      const res = await adminDeleteStory(action.story.id);
      if (!res.ok) {
        showBanner('error', res.message);
        return;
      }
      if (managingStory?.id === action.story.id) {
        setManagingStory(null);
      }
      await refreshCloud();
      showBanner('success', `Cerita "${action.story.title}" telah dihapus dari Supabase.`);
      return;
    }

    if (action.type === 'page') {
      const res = await adminDeleteStoryPage(action.storyId, action.page.id);
      if (!res.ok) {
        showBanner('error', res.message);
        return;
      }
      await refreshCloud();
      await loadPagesForStory(action.storyId);
      showBanner('success', `Halaman ${action.page.pageNumber} berhasil dihapus.`);
    }
  };

  // Strict Role Guard UI
  if (!isAdmin) {
    return (
      <View style={[styles.root, styles.deniedWrap, { paddingTop: Math.max(insets.top, 24) }]}>
        <StatusBar style="dark" />
        <View style={styles.deniedCard}>
          <View style={styles.deniedIcon}>
            <MaterialIcons name="admin-panel-settings" size={38} color={COLORS.sunsetOrange} />
          </View>
          <Text style={styles.deniedTitle}>Akses Khusus Admin</Text>
          <Text style={styles.deniedBody}>
            Halaman pengelolaan dongeng ini hanya tersedia untuk akun dengan role Admin terdaftar di Supabase.
          </Text>
          <ButtonPrimary
            label="Kembali ke Beranda"
            onPress={() => router.replace('/(drawer)/home')}
          />
        </View>
      </View>
    );
  }

  const totalPages = stories.reduce((sum, s) => sum + (s.totalPages || 0), 0);
  const bgmCount = audioAssets.filter((a) => a.category === 'bgm').length;
  const sfxCount = audioAssets.filter((a) => a.category === 'sfx').length;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) }]}>
        {managingStory ? (
          <Pressable
            onPress={() => setManagingStory(null)}
            hitSlop={10}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke Daftar Cerita"
          >
            <MaterialIcons name="arrow-back" size={20} color={COLORS.midnightBlue} />
          </Pressable>
        ) : (
          <View style={[styles.iconBtn, styles.adminOrbBtn]}>
            <MaterialIcons name="admin-panel-settings" size={20} color={COLORS.goldenAccent} />
          </View>
        )}

        <View style={styles.headerCenter}>
          <View style={styles.adminPill}>
            <MaterialIcons name="verified-user" size={12} color={COLORS.goldenAccent} />
            <Text style={styles.adminPillText}>ROLE ADMIN • SUPABASE</Text>
          </View>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {managingStory ? `Halaman: ${managingStory.title}` : 'Panel Admin Dongeng'}
          </Text>
        </View>

        <Pressable
          onPress={() => setLogoutConfirmOpen(true)}
          hitSlop={10}
          style={styles.logoutHeaderBtn}
          accessibilityRole="button"
          accessibilityLabel="Keluar Admin"
        >
          <MaterialIcons name="logout" size={16} color="#C0392B" />
          <Text style={styles.logoutHeaderText}>Keluar</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 28) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {banner ? (
          <View
            style={[
              styles.banner,
              banner.type === 'error' ? styles.bannerError : styles.bannerSuccess,
            ]}
          >
            <MaterialIcons
              name={banner.type === 'error' ? 'error-outline' : 'check-circle'}
              size={18}
              color={banner.type === 'error' ? '#C0392B' : COLORS.emeraldLeaf}
            />
            <Text
              style={[
                styles.bannerText,
                banner.type === 'error' && styles.bannerTextError,
              ]}
            >
              {banner.text}
            </Text>
            <Pressable onPress={() => setBanner(null)} hitSlop={8}>
              <MaterialIcons name="close" size={16} color={COLORS.slateGray} />
            </Pressable>
          </View>
        ) : null}

        {!managingStory ? (
          <>
            {/* Admin Summary Card */}
            <View style={[styles.summaryCard, SHADOWS.card]}>
              <View style={styles.summaryTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryTitle}>Kelola Katalog Dongeng</Text>
                  <Text style={styles.summaryEmail}>Login Admin: {parentEmail}</Text>
                </View>
                <Pressable
                  onPress={async () => {
                    const ok = await refreshCloud();
                    showBanner(
                      ok ? 'success' : 'error',
                      ok
                        ? 'Katalog cerita & aset media terbaru berhasil dimuat dari Supabase.'
                        : 'Gagal memuat ulang dari Supabase.'
                    );
                  }}
                  disabled={isSyncingCatalog}
                  style={styles.syncChip}
                >
                  <MaterialIcons name="sync" size={14} color={COLORS.midnightBlue} />
                  <Text style={styles.syncChipText}>
                    {isSyncingCatalog ? 'Sinkron...' : 'Refresh'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{stories.length}</Text>
                  <Text style={styles.statLabel}>Cerita</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{totalPages}</Text>
                  <Text style={styles.statLabel}>Halaman</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{audioAssets.length}</Text>
                  <Text style={styles.statLabel}>
                    Audio Cloud ({bgmCount} BGM • {sfxCount} SFX)
                  </Text>
                </View>
              </View>

              <ButtonPrimary
                label="Tambah Cerita Baru ke APK"
                iconName="add-circle"
                onPress={openCreateStory}
              />
            </View>

            {/* Stories Management List */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Daftar Cerita di Supabase ({stories.length})</Text>
              <Text style={styles.sectionHint}>
                Perubahan langsung masuk ke APK pengguna saat online.
              </Text>
            </View>

            <View style={styles.listGap}>
              {stories.map((story) => (
                <View key={story.id} style={[styles.storyRowCard, SHADOWS.card]}>
                  <View style={styles.storyRowTop}>
                    <StoryArtwork
                      artworkKey={story.artworkKey}
                      imageUrl={story.coverImageUrl}
                      style={styles.storyThumb}
                      size="sm"
                    />
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={styles.titleBadgeRow}>
                        <Text style={styles.storyTitle} numberOfLines={1}>
                          {story.title}
                        </Text>
                        {story.isFeatured ? (
                          <View style={styles.featuredBadge}>
                            <Text style={styles.featuredBadgeText}>Unggulan</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.storyMeta}>
                        {story.island} • {story.province} • {story.totalPages} Hal •{' '}
                        {story.durationMinutes} mnt
                      </Text>
                      <Text style={styles.storySynopsis} numberOfLines={2}>
                        {story.synopsis}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.rowActions}>
                    <Pressable
                      onPress={() => void openManagePages(story)}
                      style={styles.actionPrimaryChip}
                      accessibilityRole="button"
                    >
                      <MaterialIcons name="menu-book" size={14} color={COLORS.white} />
                      <Text style={styles.actionPrimaryText}>
                        Kelola Halaman ({story.totalPages})
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => openEditStory(story)}
                      style={styles.actionOutlineChip}
                      accessibilityRole="button"
                    >
                      <MaterialIcons name="edit" size={14} color={COLORS.midnightBlue} />
                      <Text style={styles.actionOutlineText}>Edit</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setDeleteConfirm({ type: 'story', story })}
                      style={styles.actionDangerChip}
                      accessibilityRole="button"
                    >
                      <MaterialIcons name="delete-outline" size={15} color="#C0392B" />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          /* Manage Pages View */
          <>
            <View style={[styles.summaryCard, SHADOWS.card]}>
              <View style={styles.storyRowTop}>
                <StoryArtwork
                  artworkKey={managingStory.artworkKey}
                  imageUrl={managingStory.coverImageUrl}
                  style={styles.storyThumb}
                  size="sm"
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.storyTitle}>{managingStory.title}</Text>
                  <Text style={styles.storyMeta}>
                    {managingStory.island} • {managingStory.province} • {storyPages.length} Halaman
                  </Text>
                </View>
              </View>

              <View style={styles.inlineBtns}>
                <View style={{ flex: 1 }}>
                  <ButtonPrimary
                    label="Tambah Halaman Baru"
                    iconName="post-add"
                    onPress={openCreatePage}
                  />
                </View>
                <Pressable
                  onPress={() => router.push(`/reader/${managingStory.id}`)}
                  style={styles.previewBtn}
                >
                  <MaterialIcons name="visibility" size={18} color={COLORS.midnightBlue} />
                  <Text style={styles.previewBtnText}>Uji Baca</Text>
                </Pressable>
              </View>
            </View>

            {loadingPages ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={COLORS.sunsetOrange} />
                <Text style={styles.sectionHint}>Memuat halaman cerita...</Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {storyPages.map((pg) => (
                  <View key={pg.id} style={[styles.pageRowCard, SHADOWS.card]}>
                    <View style={styles.pageRowHeader}>
                      <View style={styles.pageNumBadge}>
                        <Text style={styles.pageNumText}>Halaman {pg.pageNumber}</Text>
                      </View>
                      <View style={styles.pageTagRow}>
                        {pg.narrationAudioUrl ? (
                          <View style={styles.audioOkPill}>
                            <MaterialIcons name="graphic-eq" size={12} color={COLORS.emeraldLeaf} />
                            <Text style={styles.audioOkText}>Audio Cloud</Text>
                          </View>
                        ) : (
                          <View style={styles.ttsAutoPill}>
                            <MaterialIcons name="record-voice-over" size={12} color="#0E7490" />
                            <Text style={styles.ttsAutoText}>Narasi Otomatis (TTS)</Text>
                          </View>
                        )}
                        <Text style={styles.pageMetaTag}>{pg.sceneActor || 'morning-birds'}</Text>
                      </View>
                    </View>

                    <Text style={styles.pageExcerpt} numberOfLines={3}>
                      {pg.text}
                    </Text>

                    <View style={styles.rowActions}>
                      <Pressable
                        onPress={() => openEditPage(pg)}
                        style={[styles.actionOutlineChip, { flex: 1 }]}
                      >
                        <MaterialIcons name="edit" size={14} color={COLORS.midnightBlue} />
                        <Text style={styles.actionOutlineText}>Edit Halaman & Media</Text>
                      </Pressable>
                      {storyPages.length > 1 ? (
                        <Pressable
                          onPress={() =>
                            setDeleteConfirm({
                              type: 'page',
                              storyId: managingStory.id,
                              page: pg,
                            })
                          }
                          style={styles.actionDangerChip}
                        >
                          <MaterialIcons name="delete-outline" size={15} color="#C0392B" />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Modal Tambah / Edit Cerita */}
      <Modal
        visible={storyModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setStoryModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingStoryId ? 'Edit Cerita' : 'Tambah Cerita Baru'}
              </Text>
              <Pressable onPress={() => setStoryModalOpen(false)} style={styles.modalCloseBtn}>
                <MaterialIcons name="close" size={20} color={COLORS.midnightBlue} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formGap}
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Judul Cerita *</Text>
                <TextInput
                  value={sTitle}
                  onChangeText={setSTitle}
                  placeholder="Contoh: Legenda Malin Kundang"
                  placeholderTextColor={COLORS.slateGrayLight}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Pulau Asal</Text>
                <View style={styles.chipsWrap}>
                  {ISLAND_OPTIONS.map((isl) => (
                    <Pressable
                      key={isl}
                      onPress={() => setSIsland(isl)}
                      style={[styles.chip, sIsland === isl && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, sIsland === isl && styles.chipTextActive]}>
                        {isl}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Provinsi</Text>
                  <TextInput
                    value={sProvince}
                    onChangeText={setSProvince}
                    placeholder="Contoh: Sumatera Barat"
                    placeholderTextColor={COLORS.slateGrayLight}
                    style={styles.input}
                  />
                </View>
                <View style={[styles.fieldGroup, { width: 92 }]}>
                  <Text style={styles.label}>Durasi (mnt)</Text>
                  <TextInput
                    value={sDuration}
                    onChangeText={(t) => setSDuration(t.replace(/[^\d]/g, ''))}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Nama Narator</Text>
                  <TextInput
                    value={sNarrator}
                    onChangeText={setSNarrator}
                    placeholder="Narator Kak Bima"
                    placeholderTextColor={COLORS.slateGrayLight}
                    style={styles.input}
                  />
                </View>
                <View style={[styles.fieldGroup, { width: 64 }]}>
                  <Text style={styles.label}>Usia</Text>
                  <TextInput
                    value={sAgeMin}
                    onChangeText={(t) => setSAgeMin(t.replace(/[^\d]/g, ''))}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
                <View style={[styles.fieldGroup, { width: 64 }]}>
                  <Text style={styles.label}>s/d</Text>
                  <TextInput
                    value={sAgeMax}
                    onChangeText={(t) => setSAgeMax(t.replace(/[^\d]/g, ''))}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Sinopsis Cerita *</Text>
                <TextInput
                  value={sSynopsis}
                  onChangeText={setSSynopsis}
                  placeholder="Ringkasan singkat yang menarik untuk anak..."
                  placeholderTextColor={COLORS.slateGrayLight}
                  multiline
                  numberOfLines={3}
                  style={[styles.input, styles.textArea]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Pesan Moral</Text>
                <TextInput
                  value={sMoral}
                  onChangeText={setSMoral}
                  placeholder="Pelajaran baik yang bisa dipetik anak..."
                  placeholderTextColor={COLORS.slateGrayLight}
                  multiline
                  numberOfLines={2}
                  style={[styles.input, { minHeight: 62, textAlignVertical: 'top' }]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Musik Latar (BGM)</Text>
                <View style={styles.chipsWrap}>
                  {BGM_OPTIONS.map((b) => (
                    <Pressable
                      key={b.key}
                      onPress={() => {
                        setSBgmKey(b.key);
                        setSBgmUrl('');
                      }}
                      style={[styles.chip, sBgmKey === b.key && !sBgmUrl && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          sBgmKey === b.key && !sBgmUrl && styles.chipTextActive,
                        ]}
                      >
                        {b.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable
                  onPress={() => void handlePickAndUpload('bgm')}
                  disabled={uploadingBgm}
                  style={styles.uploadBtn}
                >
                  <MaterialIcons name="audio-file" size={16} color={COLORS.midnightBlue} />
                  <Text style={styles.uploadBtnText}>
                    {uploadingBgm
                      ? 'Mengupload BGM...'
                      : sBgmUrl
                      ? 'Ganti BGM Kustom (Sudah Terupload ✓)'
                      : 'Atau Upload Audio BGM Kustom (.mp3/.wav)'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Ilustrasi Cover Cerita</Text>
                <Pressable
                  onPress={() => void handlePickAndUpload('cover')}
                  disabled={uploadingCover}
                  style={styles.uploadBtn}
                >
                  <MaterialIcons name="add-photo-alternate" size={17} color={COLORS.midnightBlue} />
                  <Text style={styles.uploadBtnText}>
                    {uploadingCover
                      ? 'Mengupload Gambar ke Supabase Storage...'
                      : 'Upload Gambar Cover dari Perangkat'}
                  </Text>
                </Pressable>
                <TextInput
                  value={sCoverUrl}
                  onChangeText={setSCoverUrl}
                  placeholder="Atau tempel URL gambar cover (https://...)"
                  placeholderTextColor={COLORS.slateGrayLight}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.label}>Jadikan Cerita Unggulan (Featured)</Text>
                <Switch
                  value={sFeatured}
                  onValueChange={setSFeatured}
                  trackColor={{ false: '#D5D8DC', true: '#F8C471' }}
                  thumbColor={sFeatured ? COLORS.sunsetOrange : '#F4F6F6'}
                />
              </View>

              <ButtonPrimary
                label={savingStory ? 'Menyimpan ke Supabase...' : 'Simpan Cerita ke Supabase'}
                onPress={handleSaveStory}
                disabled={savingStory || uploadingCover || uploadingBgm}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal Tambah / Edit Halaman Cerita */}
      <Modal
        visible={pageModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPageModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingPageId ? 'Edit Halaman Cerita' : 'Tambah Halaman Baru'}
              </Text>
              <Pressable onPress={() => setPageModalOpen(false)} style={styles.modalCloseBtn}>
                <MaterialIcons name="close" size={20} color={COLORS.midnightBlue} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formGap}
            >
              <View style={styles.twoCol}>
                <View style={[styles.fieldGroup, { width: 96 }]}>
                  <Text style={styles.label}>No. Halaman</Text>
                  <TextInput
                    value={pNumber}
                    onChangeText={(t) => setPNumber(t.replace(/[^\d]/g, ''))}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Frasa Sorotan (Highlight)</Text>
                  <TextInput
                    value={pHighlight}
                    onChangeText={setPHighlight}
                    placeholder="Kalimat penting yang disorot"
                    placeholderTextColor={COLORS.slateGrayLight}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Teks Cerita Halaman *</Text>
                <TextInput
                  value={pText}
                  onChangeText={setPText}
                  placeholder="Tuliskan paragraf dongeng yang ramah anak..."
                  placeholderTextColor={COLORS.slateGrayLight}
                  multiline
                  numberOfLines={4}
                  style={[styles.input, styles.textArea]}
                />
                <Pressable
                  onPress={() => void handleToggleTtsPreview()}
                  style={[
                    styles.ttsPreviewBtn,
                    previewingTts && styles.ttsPreviewBtnActive,
                  ]}
                  accessibilityRole="button"
                >
                  <MaterialIcons
                    name={previewingTts ? 'stop-circle' : 'volume-up'}
                    size={17}
                    color={previewingTts ? COLORS.white : '#0E7490'}
                  />
                  <Text
                    style={[
                      styles.ttsPreviewBtnText,
                      previewingTts && styles.ttsPreviewBtnTextActive,
                    ]}
                  >
                    {previewingTts
                      ? 'Hentikan Preview Suara'
                      : 'Dengarkan Preview Narasi Otomatis'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Ilustrasi Halaman</Text>
                <Pressable
                  onPress={() => void handlePickAndUpload('page-image')}
                  disabled={uploadingPageImg}
                  style={styles.uploadBtn}
                >
                  <MaterialIcons name="add-photo-alternate" size={17} color={COLORS.midnightBlue} />
                  <Text style={styles.uploadBtnText}>
                    {uploadingPageImg
                      ? 'Mengupload Ilustrasi...'
                      : 'Upload Gambar Halaman ke Supabase Storage'}
                  </Text>
                </Pressable>
                <TextInput
                  value={pImageUrl}
                  onChangeText={setPImageUrl}
                  placeholder="URL gambar halaman (otomatis terisi setelah upload)"
                  placeholderTextColor={COLORS.slateGrayLight}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Audio Narasi Halaman (Opsional — TTS Otomatis Aktif ✓)
                </Text>
                <Text style={styles.helperHint}>
                  Jika dikosongkan, suara narator Bahasa Indonesia otomatis membacakan teks halaman ini di APK & Web. Upload MP3 hanya jika ingin memakai rekaman khusus.
                </Text>
                <Pressable
                  onPress={() => void handlePickAndUpload('page-audio')}
                  disabled={uploadingPageAudio}
                  style={styles.uploadBtn}
                >
                  <MaterialIcons name="record-voice-over" size={17} color={COLORS.midnightBlue} />
                  <Text style={styles.uploadBtnText}>
                    {uploadingPageAudio
                      ? 'Mengupload Audio Narasi...'
                      : 'Upload Rekaman Khusus (.mp3 / .wav) — Opsional'}
                  </Text>
                </Pressable>
                <TextInput
                  value={pNarrationUrl}
                  onChangeText={setPNarrationUrl}
                  placeholder="Kosongkan agar otomatis dibacakan Narator TTS"
                  placeholderTextColor={COLORS.slateGrayLight}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Aktor Animasi Bergerak</Text>
                <View style={styles.chipsWrap}>
                  {ACTOR_OPTIONS.map((a) => (
                    <Pressable
                      key={a.key}
                      onPress={() => setPActor(a.key)}
                      style={[styles.chip, pActor === a.key && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, pActor === a.key && styles.chipTextActive]}>
                        {a.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Tema Atmosfer</Text>
                <View style={styles.chipsWrap}>
                  {AMBIENT_OPTIONS.map((am) => (
                    <Pressable
                      key={am.key}
                      onPress={() => setPAmbient(am.key)}
                      style={[styles.chip, pAmbient === am.key && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, pAmbient === am.key && styles.chipTextActive]}>
                        {am.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Efek Suara Ramah Anak (SFX)</Text>
                <View style={styles.chipsWrap}>
                  {SFX_OPTIONS.map((sfx) => (
                    <Pressable
                      key={sfx.key}
                      onPress={() => setPSfxKey(sfx.key)}
                      style={[styles.chip, pSfxKey === sfx.key && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, pSfxKey === sfx.key && styles.chipTextActive]}>
                        {sfx.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Caption Aksi Saat Disentuh</Text>
                <TextInput
                  value={pCueCaption}
                  onChangeText={setPCueCaption}
                  placeholder="Contoh: Ombak Lautan Biru ✨"
                  placeholderTextColor={COLORS.slateGrayLight}
                  style={styles.input}
                />
              </View>

              <ButtonPrimary
                label={savingPage ? 'Menyimpan Halaman...' : 'Simpan Halaman ke Supabase'}
                onPress={handleSavePage}
                disabled={savingPage || uploadingPageImg || uploadingPageAudio}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        visible={Boolean(deleteConfirm)}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteConfirm(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.modalTitle}>Konfirmasi Hapus</Text>
            <Text style={styles.confirmBody}>
              {deleteConfirm?.type === 'story'
                ? `Hapus cerita "${deleteConfirm.story.title}" beserta seluruh halamannya dari Supabase?`
                : deleteConfirm?.type === 'page'
                ? `Hapus Halaman ${deleteConfirm.page.pageNumber} dari cerita ini?`
                : ''}
            </Text>
            <View style={styles.confirmRow}>
              <Pressable
                onPress={() => setDeleteConfirm(null)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </Pressable>
              <Pressable onPress={executeDelete} style={styles.dangerBtn}>
                <Text style={styles.dangerBtnText}>Ya, Hapus</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Konfirmasi Logout Admin */}
      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutConfirmOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.modalTitle}>Keluar dari Panel Admin?</Text>
            <Text style={styles.confirmBody}>
              Anda akan keluar dari akun Admin ({parentEmail}) dan kembali ke halaman Login.
            </Text>
            <View style={styles.confirmRow}>
              <Pressable
                onPress={() => setLogoutConfirmOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleConfirmLogout()}
                style={styles.dangerBtn}
              >
                <Text style={styles.dangerBtnText}>Ya, Keluar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
  },
  deniedWrap: {
    justifyContent: 'center',
    padding: 24,
  },
  deniedCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  deniedIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFF0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deniedTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    color: COLORS.midnightBlue,
  },
  deniedBody: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.slateGray,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: COLORS.softPeach,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSoft,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  adminOrbBtn: {
    backgroundColor: COLORS.midnightBlue,
    borderColor: COLORS.midnightBlue,
  },
  logoutHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    backgroundColor: '#FDEDEC',
    borderWidth: 1,
    borderColor: '#F5B7B1',
  },
  logoutHeaderText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: '#C0392B',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 3,
  },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.midnightBlue,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  adminPillText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.goldenAccent,
    letterSpacing: 0.4,
  },
  headerTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    color: COLORS.midnightBlue,
  },
  scrollContent: {
    padding: 18,
    gap: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: '#EDF9F5',
    borderColor: '#C6EBDD',
  },
  bannerError: {
    backgroundColor: '#FDEDEC',
    borderColor: '#F5B7B1',
  },
  bannerText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.midnightBlue,
    lineHeight: 18,
  },
  bannerTextError: {
    color: '#922B21',
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    color: COLORS.midnightBlue,
  },
  summaryEmail: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.slateGray,
  },
  syncChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  syncChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    color: COLORS.midnightBlue,
  },
  statLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 10,
    color: COLORS.slateGray,
    textAlign: 'center',
  },
  sectionHeader: {
    gap: 2,
  },
  sectionTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    color: COLORS.midnightBlue,
  },
  sectionHint: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.slateGray,
  },
  listGap: {
    gap: 12,
  },
  storyRowCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  storyRowTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  storyThumb: {
    width: 68,
    height: 68,
    borderRadius: RADIUS.md,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  storyTitle: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.midnightBlue,
  },
  featuredBadge: {
    backgroundColor: '#FFF3CD',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  featuredBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: '#9A6B00',
  },
  storyMeta: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.emeraldLeaf,
  },
  storySynopsis: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.slateGray,
    lineHeight: 17,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionPrimaryChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.midnightBlue,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
  },
  actionPrimaryText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.white,
  },
  actionOutlineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.warmCream,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  actionOutlineText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  actionDangerChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FDEDEC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F5B7B1',
  },
  inlineBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  previewBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  pageRowCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  pageRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pageNumBadge: {
    backgroundColor: COLORS.midnightBlue,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  pageNumText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.white,
  },
  pageTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  audioOkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EDF9F5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  audioOkText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.emeraldLeaf,
  },
  ttsAutoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFEFF',
    borderWidth: 1,
    borderColor: '#A5F3FC',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  ttsAutoText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: '#0E7490',
  },
  ttsPreviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: '#ECFEFF',
    borderWidth: 1,
    borderColor: '#67E8F9',
    marginTop: 2,
  },
  ttsPreviewBtnActive: {
    backgroundColor: '#0E7490',
    borderColor: '#0E7490',
  },
  ttsPreviewBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: '#0E7490',
  },
  ttsPreviewBtnTextActive: {
    color: COLORS.white,
  },
  helperHint: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.slateGray,
    lineHeight: 16,
  },
  pageMetaTag: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.slateGray,
  },
  pageExcerpt: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.midnightBlue,
    lineHeight: 19,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 27, 58, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 17,
    color: COLORS.midnightBlue,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formGap: {
    gap: 12,
    paddingBottom: 10,
  },
  fieldGroup: {
    gap: 5,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  input: {
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  chipActive: {
    backgroundColor: COLORS.midnightBlue,
    borderColor: COLORS.midnightBlue,
  },
  chipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.midnightBlue,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: '#EDF9F5',
    borderWidth: 1,
    borderColor: '#B8E6D6',
  },
  uploadBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 12,
  },
  confirmBody: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.slateGray,
    lineHeight: 20,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  cancelBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  dangerBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
    backgroundColor: '#C0392B',
    alignItems: 'center',
  },
  dangerBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.white,
  },
});
