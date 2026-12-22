import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import {
  HotspotEffectOverlay,
  type HotspotBurst,
} from '@/components/HotspotEffectOverlay';
import {
  LivingSceneCanvas,
  type ActiveSceneCue,
} from '@/components/LivingSceneCanvas';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/constants/theme';
import { getStoryById, getStoryPages } from '@/db/database';
import { SEED_STORY_PAGES } from '@/db/seedData';
import { useAudioStore } from '@/store/useAudioStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useSessionStore } from '@/store/useSessionStore';
import type {
  HotspotEffectType,
  SceneCueType,
  SfxKey,
  StoryAnimationCue,
  StoryPage,
  StoryWithProgress,
  TextSegment,
} from '@/types/models';
import {
  estimateTtsDurationMs,
  speakAutoNarration,
  stopAutoNarration,
} from '@/utils/autoNarrator';

const SFX_SOURCES: Record<SfxKey, number> = {
  sfx_chime: require('../../../assets/audio/sfx_chime.wav'),
  sfx_wave: require('../../../assets/audio/sfx_wave.wav'),
  sfx_timun_emas: require('../../../assets/audio/sfx_timun_emas.wav'),
  sfx_tabur_garam: require('../../../assets/audio/sfx_tabur_garam.wav'),
  sfx_ombak: require('../../../assets/audio/sfx_ombak.wav'),
  sfx_lumpur_panas: require('../../../assets/audio/sfx_lumpur_panas.wav'),
  sfx_sungai: require('../../../assets/audio/sfx_sungai.wav'),
  sfx_sapaan_kancil: require('../../../assets/audio/sfx_sapaan_kancil.wav'),
  sfx_cipratan_air: require('../../../assets/audio/sfx_cipratan_air.wav'),
  sfx_ikan_mas: require('../../../assets/audio/sfx_ikan_mas.wav'),
  sfx_danau: require('../../../assets/audio/sfx_danau.wav'),
  sfx_aliran_sungai: require('../../../assets/audio/sfx_aliran_sungai.wav'),
  sfx_labu_ajaib: require('../../../assets/audio/sfx_labu_ajaib.wav'),
  sfx_burung_pagi: require('../../../assets/audio/sfx_burung_pagi.wav'),
  sfx_langkah_hutan: require('../../../assets/audio/sfx_langkah_hutan.wav'),
  sfx_sulur_tumbuh: require('../../../assets/audio/sfx_sulur_tumbuh.wav'),
  sfx_bambu_tumbuh: require('../../../assets/audio/sfx_bambu_tumbuh.wav'),
  sfx_hujan_lembut: require('../../../assets/audio/sfx_hujan_lembut.wav'),
  sfx_uap_hangat: require('../../../assets/audio/sfx_uap_hangat.wav'),
  sfx_gong_bijak: require('../../../assets/audio/sfx_gong_bijak.wav'),
  sfx_sayap_burung: require('../../../assets/audio/sfx_sayap_burung.wav'),
};

const NARRATION_SOURCES: Record<string, number> = {
  'timun-mas-1': require('../../../assets/audio/narration/timun-mas-1.mp3'),
  'timun-mas-2': require('../../../assets/audio/narration/timun-mas-2.mp3'),
  'timun-mas-3': require('../../../assets/audio/narration/timun-mas-3.mp3'),
  'timun-mas-4': require('../../../assets/audio/narration/timun-mas-4.mp3'),
  'timun-mas-5': require('../../../assets/audio/narration/timun-mas-5.mp3'),
  'timun-mas-6': require('../../../assets/audio/narration/timun-mas-6.mp3'),
  'timun-mas-7': require('../../../assets/audio/narration/timun-mas-7.mp3'),
  'timun-mas-8': require('../../../assets/audio/narration/timun-mas-8.mp3'),
  'timun-mas-9': require('../../../assets/audio/narration/timun-mas-9.mp3'),
  'timun-mas-10': require('../../../assets/audio/narration/timun-mas-10.mp3'),

  'sang-kancil-1': require('../../../assets/audio/narration/sang-kancil-1.mp3'),
  'sang-kancil-2': require('../../../assets/audio/narration/sang-kancil-2.mp3'),
  'sang-kancil-3': require('../../../assets/audio/narration/sang-kancil-3.mp3'),
  'sang-kancil-4': require('../../../assets/audio/narration/sang-kancil-4.mp3'),
  'sang-kancil-5': require('../../../assets/audio/narration/sang-kancil-5.mp3'),
  'sang-kancil-6': require('../../../assets/audio/narration/sang-kancil-6.mp3'),
  'sang-kancil-7': require('../../../assets/audio/narration/sang-kancil-7.mp3'),

  'danau-toba-1': require('../../../assets/audio/narration/danau-toba-1.mp3'),
  'danau-toba-2': require('../../../assets/audio/narration/danau-toba-2.mp3'),
  'danau-toba-3': require('../../../assets/audio/narration/danau-toba-3.mp3'),
  'danau-toba-4': require('../../../assets/audio/narration/danau-toba-4.mp3'),
  'danau-toba-5': require('../../../assets/audio/narration/danau-toba-5.mp3'),
  'danau-toba-6': require('../../../assets/audio/narration/danau-toba-6.mp3'),
  'danau-toba-7': require('../../../assets/audio/narration/danau-toba-7.mp3'),
  'danau-toba-8': require('../../../assets/audio/narration/danau-toba-8.mp3'),

  'bawang-merah-1': require('../../../assets/audio/narration/bawang-merah-1.mp3'),
  'bawang-merah-2': require('../../../assets/audio/narration/bawang-merah-2.mp3'),
  'bawang-merah-3': require('../../../assets/audio/narration/bawang-merah-3.mp3'),
  'bawang-merah-4': require('../../../assets/audio/narration/bawang-merah-4.mp3'),
  'bawang-merah-5': require('../../../assets/audio/narration/bawang-merah-5.mp3'),
  'bawang-merah-6': require('../../../assets/audio/narration/bawang-merah-6.mp3'),
  'bawang-merah-7': require('../../../assets/audio/narration/bawang-merah-7.mp3'),

  'pesut-mahakam-1': require('../../../assets/audio/narration/pesut-mahakam-1.mp3'),
  'pesut-mahakam-2': require('../../../assets/audio/narration/pesut-mahakam-2.mp3'),
  'pesut-mahakam-3': require('../../../assets/audio/narration/pesut-mahakam-3.mp3'),
  'pesut-mahakam-4': require('../../../assets/audio/narration/pesut-mahakam-4.mp3'),
  'pesut-mahakam-5': require('../../../assets/audio/narration/pesut-mahakam-5.mp3'),
  'pesut-mahakam-6': require('../../../assets/audio/narration/pesut-mahakam-6.mp3'),

  'nene-mallomo-1': require('../../../assets/audio/narration/nene-mallomo-1.mp3'),
  'nene-mallomo-2': require('../../../assets/audio/narration/nene-mallomo-2.mp3'),
  'nene-mallomo-3': require('../../../assets/audio/narration/nene-mallomo-3.mp3'),
  'nene-mallomo-4': require('../../../assets/audio/narration/nene-mallomo-4.mp3'),
  'nene-mallomo-5': require('../../../assets/audio/narration/nene-mallomo-5.mp3'),
  'nene-mallomo-6': require('../../../assets/audio/narration/nene-mallomo-6.mp3'),

  'cendrawasih-papua-1': require('../../../assets/audio/narration/cendrawasih-papua-1.mp3'),
  'cendrawasih-papua-2': require('../../../assets/audio/narration/cendrawasih-papua-2.mp3'),
  'cendrawasih-papua-3': require('../../../assets/audio/narration/cendrawasih-papua-3.mp3'),
  'cendrawasih-papua-4': require('../../../assets/audio/narration/cendrawasih-papua-4.mp3'),
  'cendrawasih-papua-5': require('../../../assets/audio/narration/cendrawasih-papua-5.mp3'),
  'cendrawasih-papua-6': require('../../../assets/audio/narration/cendrawasih-papua-6.mp3'),
  'cendrawasih-papua-7': require('../../../assets/audio/narration/cendrawasih-papua-7.mp3'),
  'cendrawasih-papua-8': require('../../../assets/audio/narration/cendrawasih-papua-8.mp3'),
};

const BGM_BY_KEY: Record<string, { source: number; label: string }> = {
  bgm_timun_mas: {
    source: require('../../../assets/audio/bgm_timun_mas.wav'),
    label: 'Gamelan Jawa',
  },
  bgm_sang_kancil: {
    source: require('../../../assets/audio/bgm_sang_kancil.wav'),
    label: 'Rimba Sunda',
  },
  bgm_danau_toba: {
    source: require('../../../assets/audio/bgm_danau_toba.wav'),
    label: 'Danau Toba',
  },
  bgm_bawang_merah: {
    source: require('../../../assets/audio/bgm_bawang_merah.wav'),
    label: 'Sungai Melayu',
  },
};

const STORY_BGM_CONFIG: Record<string, { source: number; label: string }> = {
  'timun-mas': {
    source: require('../../../assets/audio/bgm_timun_mas.wav'),
    label: 'Gamelan Jawa',
  },
  'sang-kancil': {
    source: require('../../../assets/audio/bgm_sang_kancil.wav'),
    label: 'Rimba Sunda',
  },
  'danau-toba': {
    source: require('../../../assets/audio/bgm_danau_toba.wav'),
    label: 'Danau Toba',
  },
  'bawang-merah': {
    source: require('../../../assets/audio/bgm_bawang_merah.wav'),
    label: 'Sungai Melayu',
  },
  'pesut-mahakam': {
    source: require('../../../assets/audio/bgm_bawang_merah.wav'),
    label: 'Sungai Mahakam',
  },
  'nene-mallomo': {
    source: require('../../../assets/audio/bgm_timun_mas.wav'),
    label: 'Tanah Bugis',
  },
  'cendrawasih-papua': {
    source: require('../../../assets/audio/bgm_sang_kancil.wav'),
    label: 'Rimba Papua',
  },
};

// Base scene artwork per page — every story beat shows its own bespoke illustration
const READER_SCENE_OVERRIDES: Record<string, Record<number, number>> = {
  'timun-mas': {
    1: require('../../../assets/images/reader_timun_mas_kebun.jpg'),
    2: require('../../../assets/images/reader_timun_mas_hal2.jpg'),
    3: require('../../../assets/images/story_timun_mas.png'),
    4: require('../../../assets/images/reader_timun_mas_pertapa.jpg'),
    5: require('../../../assets/images/reader_timun_mas_lari.png'),
    6: require('../../../assets/images/reader_timun_mas_sulur.jpg'),
    7: require('../../../assets/images/reader_timun_mas_bambu.jpg'),
    8: require('../../../assets/images/reader_timun_mas_garam.png'),
    9: require('../../../assets/images/reader_timun_mas_hal4.jpg'),
    10: require('../../../assets/images/reader_timun_mas_hal5.jpg'),
  },
  'sang-kancil': {
    1: require('../../../assets/images/reader_kancil_buaya.jpg'),
    2: require('../../../assets/images/reader_kancil_buaya.jpg'),
    3: require('../../../assets/images/reader_kancil_hal2_3.jpg'),
    4: require('../../../assets/images/reader_kancil_hal2_3.jpg'),
    5: require('../../../assets/images/story_sang_kancil.jpg'),
    6: require('../../../assets/images/story_sang_kancil.jpg'),
    7: require('../../../assets/images/reader_kancil_jambu.jpg'),
  },
  'danau-toba': {
    1: require('../../../assets/images/story_danau_toba.jpg'),
    2: require('../../../assets/images/story_danau_toba.jpg'),
    3: require('../../../assets/images/reader_toba_putri.jpg'),
    4: require('../../../assets/images/reader_toba_samosir.jpg'),
    5: require('../../../assets/images/reader_toba_samosir.jpg'),
    6: require('../../../assets/images/reader_toba_hal2_3.jpg'),
    7: require('../../../assets/images/reader_toba_hal2_3.jpg'),
    8: require('../../../assets/images/reader_toba_hal4.jpg'),
  },
  'bawang-merah': {
    1: require('../../../assets/images/reader_bawang_desa.jpg'),
    2: require('../../../assets/images/story_bawang_merah.png'),
    3: require('../../../assets/images/reader_bawang_nenek.jpg'),
    4: require('../../../assets/images/reader_bawang_nenek.jpg'),
    5: require('../../../assets/images/reader_bawang_labu.jpg'),
    6: require('../../../assets/images/reader_bawang_nenek.jpg'),
    7: require('../../../assets/images/reader_bawang_desa.jpg'),
  },
  'pesut-mahakam': {
    1: require('../../../assets/images/story_pesut_mahakam.jpg'),
    2: require('../../../assets/images/reader_pesut_bubur.jpg'),
    3: require('../../../assets/images/reader_pesut_bubur.jpg'),
    4: require('../../../assets/images/story_pesut_mahakam.jpg'),
    5: require('../../../assets/images/reader_pesut_lompat.jpg'),
    6: require('../../../assets/images/reader_pesut_lompat.jpg'),
  },
  'nene-mallomo': {
    1: require('../../../assets/images/story_nene_mallomo.jpg'),
    2: require('../../../assets/images/story_nene_mallomo.jpg'),
    3: require('../../../assets/images/story_nene_mallomo.jpg'),
    4: require('../../../assets/images/reader_nene_mallomo_adil.jpg'),
    5: require('../../../assets/images/reader_nene_mallomo_adil.jpg'),
    6: require('../../../assets/images/reader_nene_mallomo_adil.jpg'),
  },
  'cendrawasih-papua': {
    1: require('../../../assets/images/reader_cendrawasih_kweiya.jpg'),
    2: require('../../../assets/images/reader_cendrawasih_kweiya.jpg'),
    3: require('../../../assets/images/reader_cendrawasih_hutan.jpg'),
    4: require('../../../assets/images/reader_cendrawasih_hutan.jpg'),
    5: require('../../../assets/images/reader_cendrawasih_hutan.jpg'),
    6: require('../../../assets/images/story_cendrawasih_papua.jpg'),
    7: require('../../../assets/images/story_cendrawasih_papua.jpg'),
    8: require('../../../assets/images/story_cendrawasih_papua.jpg'),
  },
};

// Mid-sentence climax morph target: illustration transforms when narrator speaks the magic keyword!
const READER_CUE_SCENE_MORPHS: Record<string, Record<number, number>> = {
  'sang-kancil': {
    4: require('../../../assets/images/story_sang_kancil.jpg'),
  },
  'danau-toba': {
    7: require('../../../assets/images/reader_toba_hal4.jpg'),
  },
  'bawang-merah': {
    6: require('../../../assets/images/reader_bawang_labu.jpg'),
  },
  'pesut-mahakam': {
    4: require('../../../assets/images/reader_pesut_lompat.jpg'),
  },
  'nene-mallomo': {
    6: require('../../../assets/images/story_nene_mallomo.jpg'),
  },
  'cendrawasih-papua': {
    5: require('../../../assets/images/story_cendrawasih_papua.jpg'),
  },
};

const FONT_SIZES = [15, 17, 20] as const;

function cueToBurstEffect(cueType: SceneCueType): {
  effectType: HotspotEffectType;
  badgeColor: 'gold' | 'teal' | 'orange';
} {
  switch (cueType) {
    case 'salt':
      return { effectType: 'salt', badgeColor: 'gold' };
    case 'mud':
      return { effectType: 'mud', badgeColor: 'orange' };
    case 'waves':
    case 'water':
    case 'rain':
      return { effectType: 'water', badgeColor: 'teal' };
    case 'cheer':
    case 'vines':
    case 'bamboo':
      return { effectType: 'cheer', badgeColor: 'teal' };
    default:
      return { effectType: 'magic', badgeColor: 'gold' };
  }
}

function HighlightedParagraph({
  text,
  phrase,
  segments,
  activeSegmentIndex,
  isNarrating,
  fontSize,
  nightMode,
}: {
  text: string;
  phrase: string | null;
  segments?: TextSegment[];
  activeSegmentIndex: number;
  isNarrating: boolean;
  fontSize: number;
  nightMode: boolean;
}) {
  const textColor = nightMode ? COLORS.warmCreamAlt : COLORS.midnightBlue;
  const lineHeight = fontSize + 10;
  const highlightStyle = {
    backgroundColor: nightMode
      ? 'rgba(255, 184, 0, 0.28)'
      : COLORS.karaokeHighlight,
    color: nightMode ? COLORS.goldenAccent : COLORS.midnightBlue,
  };

  if (isNarrating && segments && segments.length > 0) {
    return (
      <Text style={[styles.storyText, { fontSize, lineHeight, color: textColor }]}>
        {segments.map((seg, idx) => {
          const isActive = idx === activeSegmentIndex;
          return (
            <Text
              key={idx}
              style={isActive ? [styles.highlightedSpan, highlightStyle] : undefined}
            >
              {seg.text}
            </Text>
          );
        })}
      </Text>
    );
  }

  if (!phrase || !text.includes(phrase)) {
    return (
      <Text style={[styles.storyText, { fontSize, lineHeight, color: textColor }]}>
        {text}
      </Text>
    );
  }

  const idx = text.indexOf(phrase);
  const before = text.slice(0, idx);
  const after = text.slice(idx + phrase.length);

  return (
    <Text style={[styles.storyText, { fontSize, lineHeight, color: textColor }]}>
      {before}
      <Text style={[styles.highlightedSpan, highlightStyle]}>{phrase}</Text>
      {after}
    </Text>
  );
}

export default function StoryReaderScreen() {
  const { id, start } = useLocalSearchParams<{ id: string; start?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeProfile = useSessionStore((s) => s.activeProfile);
  const isAdmin = useSessionStore((s) => s.isAdmin);
  const recordReadingStreak = useSessionStore((s) => s.recordReadingStreak);
  const saveProgress = useLibraryStore((s) => s.saveProgress);
  const rateStory = useLibraryStore((s) => s.rateStory);
  const setGlobalAudioPlaying = useAudioStore((s) => s.setPlaying);

  const [story, setStory] = useState<StoryWithProgress | null>(null);
  const [pages, setPages] = useState<StoryPage[]>([]);
  const [pageIdx, setPageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fontIdx, setFontIdx] = useState(1);
  const [nightMode, setNightMode] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [completionModal, setCompletionModal] = useState(false);
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [updatedStreak, setUpdatedStreak] = useState(0);
  const [cueCaption, setCueCaption] = useState<string | null>(null);
  const [activeCue, setActiveCue] = useState<ActiveSceneCue | null>(null);
  const [isCueMorphed, setIsCueMorphed] = useState(false);
  const [activeBursts, setActiveBursts] = useState<HotspotBurst[]>([]);
  const [playbackMs, setPlaybackMs] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [sceneSize, setSceneSize] = useState({ width: 412, height: 500 });

  const burstSeqRef = useRef(0);
  const cueSeqRef = useRef(0);
  const captionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoNextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggeredSegmentsRef = useRef<Set<number>>(new Set());

  // Strict anti-double-skip guards for auto-advance narration
  const activePageIdRef = useRef<string | null>(null);
  const pageHasStartedAudioRef = useRef(false);
  const didAdvanceFromPageIdRef = useRef<string | null>(null);
  const didFinishCurrentPageRef = useRef(false);

  const lastSfxKeyRef = useRef<SfxKey>('sfx_timun_emas');
  const loadedBgmStoryRef = useRef<string | null>(null);
  const ttsStartAtRef = useRef<number | null>(null);
  const ttsRunIdRef = useRef<number>(0);
  const ttsWordCharOffsetsRef = useRef<number[]>([]);

  const toastScale = useSharedValue(0.88);
  const toastAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: toastScale.value }],
  }));

  const activeBgm: { source: number | { uri: string }; label: string } =
    story?.bgmAudioUrl && story.bgmAudioUrl.includes('/uploads/')
      ? { source: { uri: story.bgmAudioUrl }, label: 'Musik Cerita' }
      : (story?.id ? STORY_BGM_CONFIG[story.id] : undefined) ??
        (story?.bgmKey ? BGM_BY_KEY[story.bgmKey] : undefined) ??
        STORY_BGM_CONFIG['timun-mas'];

  const sfxPlayer = useAudioPlayer(SFX_SOURCES.sfx_timun_emas);
  const bgmPlayer = useAudioPlayer(STORY_BGM_CONFIG['timun-mas'].source);
  const voicePlayer = useAudioPlayer(null);
  const voiceStatus = useAudioPlayerStatus(voicePlayer);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      setLoading(true);
      const profileId = activeProfile?.id ?? (isAdmin ? '__admin__' : 'profile-adek');
      const [s, pList] = await Promise.all([
        getStoryById(id, profileId),
        getStoryPages(id),
      ]);
      if (!active) return;
      setStory(s);
      setPages(pList);

      // Mulai dari Halaman 1 jika: cerita baru, sudah selesai, sudah di halaman terakhir,
      // dibuka dengan ?start=1, atau saat Admin memakai Uji Baca.
      const shouldStartFromFirstPage =
        isAdmin ||
        start === '1' ||
        !activeProfile?.id ||
        !s ||
        s.isCompleted ||
        s.currentPage <= 1 ||
        s.currentPage >= pList.length;

      const initialIdx = shouldStartFromFirstPage
        ? 0
        : Math.min(Math.max(0, s.currentPage - 1), Math.max(0, pList.length - 1));
      setPageIdx(initialIdx);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [id, start, activeProfile?.id, isAdmin]);

  const currentPage = pages[pageIdx];
  activePageIdRef.current = currentPage?.id ?? null;

  const playSfxKey = useCallback(
    (key: SfxKey, volume: number) => {
      if (isMuted) return;
      try {
        const source = SFX_SOURCES[key] ?? SFX_SOURCES.sfx_timun_emas;
        if (lastSfxKeyRef.current !== key) {
          sfxPlayer.replace(source);
          lastSfxKeyRef.current = key;
        }
        sfxPlayer.volume = volume;
        sfxPlayer.seekTo(0);
        sfxPlayer.play();
      } catch {
        // Ignore browser playback restrictions
      }
    },
    [isMuted, sfxPlayer]
  );

  const triggerSceneCue = useCallback(
    (
      cue: StoryAnimationCue,
      options: { xPercent?: number; yPercent?: number; volume: number; triggerMorph?: boolean }
    ) => {
      const cueId = ++cueSeqRef.current;
      setActiveCue({ id: cueId, cueType: cue.cueType, caption: cue.caption });
      if (options.triggerMorph) {
        setIsCueMorphed(true);
      }

      if (cueTimerRef.current) clearTimeout(cueTimerRef.current);
      cueTimerRef.current = setTimeout(() => {
        setActiveCue((curr) => (curr?.id === cueId ? null : curr));
      }, 2200);

      const { effectType, badgeColor } = cueToBurstEffect(cue.cueType);
      const burstId = ++burstSeqRef.current;
      setActiveBursts((prev) => [
        ...prev.slice(-3),
        {
          id: burstId,
          xPercent: options.xPercent ?? 50,
          yPercent: options.yPercent ?? 52,
          effectType,
          badgeColor,
        },
      ]);
      setTimeout(() => {
        setActiveBursts((prev) => prev.filter((item) => item.id !== burstId));
      }, 1000);

      toastScale.value = withSequence(
        withTiming(0.86, { duration: 0 }),
        withSpring(1, { damping: 11, stiffness: 260 })
      );
      setCueCaption(cue.caption);
      if (captionTimerRef.current) clearTimeout(captionTimerRef.current);
      captionTimerRef.current = setTimeout(() => setCueCaption(null), 2200);

      playSfxKey(cue.sfxKey, options.volume);
    },
    [playSfxKey, toastScale]
  );

  const hasRecordedNarration = Boolean(
    currentPage &&
      (NARRATION_SOURCES[currentPage.id] || currentPage.narrationAudioUrl)
  );
  const isUsingAutoTts = Boolean(currentPage && !hasRecordedNarration);

  // Pelacak waktu narasi setiap 40ms + penanda pasti bahwa audio halaman aktif benar-benar mulai berjalan
  useEffect(() => {
    if (!isNarrating) {
      setPlaybackMs(0);
      return;
    }

    const interval = setInterval(() => {
      if (isUsingAutoTts) {
        if (ttsStartAtRef.current !== null) {
          const elapsed = Date.now() - ttsStartAtRef.current;
          setPlaybackMs(elapsed);
          if (!pageHasStartedAudioRef.current && elapsed >= 250) {
            pageHasStartedAudioRef.current = true;
          }
        }
        return;
      }

      const currentSec = voicePlayer.currentTime ?? 0;
      const durSec = voicePlayer.duration ?? 0;
      const ms = currentSec * 1000;
      setPlaybackMs(ms);

      // Hanya anggap halaman baru sudah benar-benar mulai diputar setelah waktu berada di awal/tengah audio baru
      if (
        !pageHasStartedAudioRef.current &&
        currentSec >= 0.35 &&
        (durSec === 0 || currentSec < Math.max(1.2, durSec - 0.6))
      ) {
        pageHasStartedAudioRef.current = true;
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isNarrating, isUsingAutoTts, voicePlayer]);

  // Ambil segmen karaoke + autoCue dari SEED_STORY_PAGES (atau hitung otomatis untuk cerita Admin/TTS)
  const currentSegments = useMemo<TextSegment[]>(() => {
    if (!currentPage) return [];
    const seedMatch = SEED_STORY_PAGES.find((p) => p.id === currentPage.id);
    const existing = seedMatch?.segments ?? currentPage.segments ?? [];
    if (existing.length > 0) return existing;

    const totalDurationMs = isUsingAutoTts
      ? estimateTtsDurationMs(currentPage.text)
      : (voicePlayer.duration && voicePlayer.duration > 0
          ? voicePlayer.duration
          : 8) * 1000;
    const words = currentPage.text.match(/\S+\s*/g) ?? [currentPage.text];
    const stepMs = totalDurationMs / Math.max(1, words.length);
    const midWordIdx = Math.max(0, Math.floor(words.length * 0.45));

    return words.map((word, idx) => ({
      text: word,
      startMs: idx * stepMs,
      endMs: (idx + 1) * stepMs,
      autoCue:
        idx === midWordIdx && currentPage.tapCue
          ? currentPage.tapCue
          : undefined,
    }));
  }, [currentPage, isUsingAutoTts, voicePlayer.duration]);

  // Peta offset karakter per kata agar event onBoundary TTS tepat menyorot kata yang diucapkan
  useEffect(() => {
    let offset = 0;
    const offsets: number[] = [];
    for (const seg of currentSegments) {
      offsets.push(offset);
      offset += seg.text.length;
    }
    ttsWordCharOffsetsRef.current = offsets;
  }, [currentSegments]);

  const finishStory = useCallback(async () => {
    if (!story) return;
    if (activeProfile?.id) {
      await saveProgress(
        activeProfile.id,
        story.id,
        pages.length,
        pages.length,
        true
      );
      const streak = await recordReadingStreak();
      setUpdatedStreak(streak);
    }
    setIsNarrating(false);
    setSelectedRating(null);
    setCompletionModal(true);
  }, [story, activeProfile?.id, pages.length, saveProgress, recordReadingStreak]);

  const submitRating = async (rating: number) => {
    if (!story || !activeProfile?.id || isAdmin) return;
    setSelectedRating(rating);
    await rateStory(activeProfile.id, story.id, rating);
  };

  // Ganti sumber BGM daerah ketika cerita berubah
  useEffect(() => {
    const storyKey = story?.id ?? 'timun-mas';
    if (loadedBgmStoryRef.current !== null && loadedBgmStoryRef.current !== storyKey) {
      try {
        bgmPlayer.replace(activeBgm.source);
        bgmPlayer.loop = true;
      } catch {
        // Ignore replace failures before interaction
      }
    }
    loadedBgmStoryRef.current = storyKey;
  }, [story?.id, activeBgm.source, bgmPlayer]);

  // Ganti sumber audio narasi setiap berpindah halaman — reset seluruh guard sinkron!
  useEffect(() => {
    if (!currentPage) return;
    triggeredSegmentsRef.current.clear();
    pageHasStartedAudioRef.current = false;
    didFinishCurrentPageRef.current = false;
    ttsStartAtRef.current = null;
    ttsRunIdRef.current += 1;
    void stopAutoNarration();

    if (didAdvanceFromPageIdRef.current === currentPage.id) {
      didAdvanceFromPageIdRef.current = null;
    }
    if (autoNextTimerRef.current) {
      clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
    setActiveCue(null);
    setIsCueMorphed(false);
    setPlaybackMs(0);

    const source =
      NARRATION_SOURCES[currentPage.id] ??
      (currentPage.narrationAudioUrl ? { uri: currentPage.narrationAudioUrl } : null);
    try {
      if (source) {
        voicePlayer.replace(source);
        if (isNarrating) {
          voicePlayer.volume = isMuted ? 0 : 1;
          voicePlayer.play();
        }
      } else {
        voicePlayer.pause();
      }
    } catch {
      // Ignore browser autoplay restrictions
    }
    // Intentionally triggered only when page changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage?.id]);

  // Sinkronisasi Putar/Jeda Narasi MP3, Mute, dan BGM lembut
  useEffect(() => {
    bgmPlayer.loop = true;
    try {
      voicePlayer.volume = isMuted ? 0 : 1;
      if (isNarrating) {
        setHasInteracted(true);
        setGlobalAudioPlaying(false);
        if (!isUsingAutoTts) {
          if (didFinishCurrentPageRef.current) {
            triggeredSegmentsRef.current.clear();
            pageHasStartedAudioRef.current = false;
            didFinishCurrentPageRef.current = false;
            didAdvanceFromPageIdRef.current = null;
            setIsCueMorphed(false);
            setPlaybackMs(0);
            voicePlayer.seekTo(0);
          }
          voicePlayer.play();
        } else {
          voicePlayer.pause();
        }
      } else {
        if (autoNextTimerRef.current) {
          clearTimeout(autoNextTimerRef.current);
          autoNextTimerRef.current = null;
        }
        voicePlayer.pause();
      }
    } catch {
      // Ignore browser autoplay restrictions
    }

    try {
      if (isNarrating && bgmEnabled && !isMuted) {
        bgmPlayer.volume = 0.14;
        bgmPlayer.play();
      } else {
        bgmPlayer.pause();
      }
    } catch {
      // Ignore browser autoplay restrictions
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isNarrating,
    isUsingAutoTts,
    bgmEnabled,
    isMuted,
    bgmPlayer,
    voicePlayer,
    setGlobalAudioPlaying,
  ]);

  // Narator Otomatis Bahasa Indonesia (expo-speech) untuk halaman tanpa MP3 rekaman
  useEffect(() => {
    if (!isUsingAutoTts || !currentPage) {
      ttsRunIdRef.current += 1;
      ttsStartAtRef.current = null;
      void stopAutoNarration();
      return;
    }

    if (!isNarrating) {
      ttsRunIdRef.current += 1;
      ttsStartAtRef.current = null;
      if (autoNextTimerRef.current) {
        clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      void stopAutoNarration();
      return;
    }

    const myRunId = ++ttsRunIdRef.current;
    const expectedPageId = currentPage.id;
    const nextIdx = pageIdx + 1;
    const totalPages = pages.length;
    const estTotalMs = estimateTtsDurationMs(currentPage.text);

    triggeredSegmentsRef.current.clear();
    pageHasStartedAudioRef.current = false;
    didFinishCurrentPageRef.current = false;
    didAdvanceFromPageIdRef.current = null;
    setIsCueMorphed(false);
    setPlaybackMs(0);
    ttsStartAtRef.current = Date.now();

    let fallbackDoneTimer: ReturnType<typeof setTimeout> | null = null;

    const completeTtsPage = () => {
      if (ttsRunIdRef.current !== myRunId) return;
      if (activePageIdRef.current !== expectedPageId) return;
      if (didAdvanceFromPageIdRef.current === expectedPageId) return;

      if (fallbackDoneTimer) {
        clearTimeout(fallbackDoneTimer);
        fallbackDoneTimer = null;
      }
      didFinishCurrentPageRef.current = true;
      didAdvanceFromPageIdRef.current = expectedPageId;
      ttsStartAtRef.current = null;
      setPlaybackMs(estTotalMs);

      if (nextIdx < totalPages) {
        autoNextTimerRef.current = setTimeout(async () => {
          if (
            activePageIdRef.current !== expectedPageId ||
            ttsRunIdRef.current !== myRunId
          ) {
            return;
          }
          setPageIdx(nextIdx);
          if (story && activeProfile?.id) {
            await saveProgress(
              activeProfile.id,
              story.id,
              nextIdx + 1,
              totalPages,
              false
            );
          }
        }, 1200);
      } else {
        autoNextTimerRef.current = setTimeout(() => {
          if (
            activePageIdRef.current !== expectedPageId ||
            ttsRunIdRef.current !== myRunId
          ) {
            return;
          }
          void finishStory();
        }, 1000);
      }
    };

    void speakAutoNarration({
      text: currentPage.text,
      narratorName: story?.narratorName,
      muted: isMuted,
      onStart: () => {
        if (ttsRunIdRef.current !== myRunId) return;
        ttsStartAtRef.current = Date.now();
        pageHasStartedAudioRef.current = true;
      },
      onBoundary: (charIndex) => {
        if (ttsRunIdRef.current !== myRunId) return;
        const offsets = ttsWordCharOffsetsRef.current;
        if (offsets.length === 0) return;
        let wordIdx = 0;
        for (let i = 0; i < offsets.length; i += 1) {
          if (offsets[i] <= charIndex) {
            wordIdx = i;
          } else {
            break;
          }
        }
        const seg = currentSegments[wordIdx];
        if (seg) {
          const targetMs = seg.startMs + 20;
          setPlaybackMs(targetMs);
          ttsStartAtRef.current = Date.now() - targetMs;
        }
      },
      onDone: () => {
        completeTtsPage();
      },
      onError: () => {
        if (ttsRunIdRef.current !== myRunId) return;
        // Jika engine TTS perangkat tidak tersedia (mis. browser headless), lanjutkan karaoke halus berdasar estimasi
        fallbackDoneTimer = setTimeout(() => {
          completeTtsPage();
        }, estTotalMs);
      },
    });

    return () => {
      if (fallbackDoneTimer) {
        clearTimeout(fallbackDoneTimer);
      }
      if (ttsRunIdRef.current === myRunId) {
        ttsRunIdRef.current += 1;
        ttsStartAtRef.current = null;
        void stopAutoNarration();
      }
    };
    // Intentionally excludes currentSegments to avoid restarting TTS mid-sentence
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isNarrating,
    isUsingAutoTts,
    currentPage?.id,
    isMuted,
    story?.id,
    story?.narratorName,
    pageIdx,
    pages.length,
    activeProfile?.id,
    saveProgress,
    finishStory,
  ]);

  // Auto-advance AMAN untuk audio rekaman MP3 (TTS otomatis ditangani langsung oleh onDone di atas)
  useEffect(() => {
    if (!isNarrating || !currentPage || isUsingAutoTts) return;
    if (!pageHasStartedAudioRef.current) return;
    if (didAdvanceFromPageIdRef.current === currentPage.id) return;

    const durSec = voicePlayer.duration ?? 0;
    const reachedAudioEnd =
      voiceStatus.didJustFinish ||
      (durSec > 2.5 && playbackMs >= (durSec - 0.12) * 1000);

    if (!reachedAudioEnd || playbackMs < 2500) return;

    didFinishCurrentPageRef.current = true;
    didAdvanceFromPageIdRef.current = currentPage.id;
    pageHasStartedAudioRef.current = false;

    const expectedPageId = currentPage.id;
    const nextIdx = pageIdx + 1;

    if (pageIdx < pages.length - 1) {
      autoNextTimerRef.current = setTimeout(async () => {
        // Pastikan pengguna belum berpindah halaman secara manual selama jeda 1.2 detik
        if (activePageIdRef.current !== expectedPageId) return;
        setPageIdx(nextIdx);
        if (story && activeProfile?.id) {
          await saveProgress(
            activeProfile.id,
            story.id,
            nextIdx + 1,
            pages.length,
            false
          );
        }
      }, 1200);
    } else {
      autoNextTimerRef.current = setTimeout(() => {
        if (activePageIdRef.current !== expectedPageId) return;
        void finishStory();
      }, 1000);
    }
  }, [
    voiceStatus.didJustFinish,
    playbackMs,
    isNarrating,
    isUsingAutoTts,
    currentPage,
    pageIdx,
    pages.length,
    story,
    activeProfile?.id,
    saveProgress,
    finishStory,
    voicePlayer.duration,
  ]);

  // Bersihkan seluruh timer & hentikan audio saat unmount
  useEffect(() => {
    return () => {
      ttsRunIdRef.current += 1;
      void stopAutoNarration();
      if (captionTimerRef.current) clearTimeout(captionTimerRef.current);
      if (cueTimerRef.current) clearTimeout(cueTimerRef.current);
      if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
      try {
        voicePlayer.pause();
      } catch {
        // Ignore cleanup errors
      }
      try {
        bgmPlayer.pause();
      } catch {
        // Ignore cleanup errors
      }
      try {
        sfxPlayer.pause();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [voicePlayer, bgmPlayer, sfxPlayer]);

  // Indeks kata karaoke yang sedang diucapkan
  const activeSegmentIndex = useMemo(() => {
    if (!isNarrating || currentSegments.length === 0) return -1;
    return currentSegments.findIndex(
      (seg) => playbackMs >= seg.startMs && playbackMs <= seg.endMs
    );
  }, [isNarrating, currentSegments, playbackMs]);

  // Picu perubahan animasi + morph adegan + SFX akurat tepat di kata kunci!
  useEffect(() => {
    if (!isNarrating || activeSegmentIndex === -1) return;
    const seg = currentSegments[activeSegmentIndex];
    if (triggeredSegmentsRef.current.has(activeSegmentIndex)) return;

    if (seg?.autoCue) {
      triggeredSegmentsRef.current.add(activeSegmentIndex);
      triggerSceneCue(seg.autoCue, { volume: 0.58, triggerMorph: true });
    } else if (seg?.autoSfxKey) {
      triggeredSegmentsRef.current.add(activeSegmentIndex);
      const fallbackCue: StoryAnimationCue = currentPage?.tapCue ?? {
        cueType: seg.autoSfxKey === 'sfx_wave' ? 'waves' : 'magic',
        sfxKey: seg.autoSfxKey,
        caption: 'Efek Cerita Ajaib ✨',
      };
      triggerSceneCue(fallbackCue, { volume: 0.58, triggerMorph: true });
    }
  }, [activeSegmentIndex, isNarrating, currentSegments, currentPage, triggerSceneCue]);

  // Sentuh di mana saja pada ilustrasi bergerak untuk memicu animasi + morph + suara ramah anak
  const handleTapScene = (e: GestureResponderEvent) => {
    if (!currentPage) return;
    setHasInteracted(true);
    const locX = e.nativeEvent.locationX ?? sceneSize.width / 2;
    const locY = e.nativeEvent.locationY ?? sceneSize.height / 2;
    const xPercent = Math.max(
      10,
      Math.min(90, Math.round((locX / Math.max(1, sceneSize.width)) * 100))
    );
    const yPercent = Math.max(
      15,
      Math.min(86, Math.round((locY / Math.max(1, sceneSize.height)) * 100))
    );

    const cue: StoryAnimationCue = currentPage.tapCue ?? {
      cueType: 'magic',
      sfxKey: 'sfx_timun_emas',
      caption: 'Keajaiban Dongeng ✨',
    };
    triggerSceneCue(cue, {
      xPercent,
      yPercent,
      volume: 0.72,
      triggerMorph: true,
    });
  };

  const handleSafeBack = () => {
    setIsNarrating(false);
    ttsRunIdRef.current += 1;
    void stopAutoNarration();
    pageHasStartedAudioRef.current = false;
    if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    try {
      voicePlayer.pause();
      bgmPlayer.pause();
    } catch {
      // Ignore cleanup errors
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace((isAdmin ? '/(admin)/dashboard' : '/(drawer)/home') as Href);
    }
  };

  const handlePrev = async () => {
    if (pageIdx <= 0 || !story) return;
    pageHasStartedAudioRef.current = false;
    if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    const nextIdx = pageIdx - 1;
    setPageIdx(nextIdx);
    if (activeProfile?.id) {
      await saveProgress(
        activeProfile.id,
        story.id,
        nextIdx + 1,
        pages.length,
        false
      );
    }
  };

  const handleNext = async () => {
    if (!story) return;
    pageHasStartedAudioRef.current = false;
    if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    if (pageIdx < pages.length - 1) {
      const nextIdx = pageIdx + 1;
      setPageIdx(nextIdx);
      if (activeProfile?.id) {
        await saveProgress(
          activeProfile.id,
          story.id,
          nextIdx + 1,
          pages.length,
          false
        );
      }
      return;
    }
    await finishStory();
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={COLORS.sunsetOrange} />
      </View>
    );
  }

  if (!story || !currentPage) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.errorTitle}>Halaman cerita tidak tersedia.</Text>
        <ButtonPrimary label="Kembali" onPress={handleSafeBack} />
      </View>
    );
  }

  const bgSurface = nightMode ? COLORS.midnightBlue : COLORS.warmCream;

  return (
    <View style={[styles.root, { backgroundColor: bgSurface }]}>
      <StatusBar style={nightMode ? 'light' : 'dark'} />

      {/* Upper 60% Living Animated Scene — Real Moving Actors + Mid-Sentence Morph + Tap Anywhere */}
      <View
        style={styles.sceneWrap}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) setSceneSize({ width, height });
        }}
      >
        <Pressable
          onPress={handleTapScene}
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Sentuh ilustrasi untuk efek cerita ajaib"
        >
          <LivingSceneCanvas
            pageId={currentPage.id}
            artworkKey={currentPage.artworkKey}
            imageOverride={READER_SCENE_OVERRIDES[story.id]?.[currentPage.pageNumber]}
            imageUrl={currentPage.imageUrl ?? story.coverImageUrl}
            cueImageOverride={READER_CUE_SCENE_MORPHS[story.id]?.[currentPage.pageNumber]}
            cueImageUrl={currentPage.cueImageUrl}
            isCueMorphed={isCueMorphed}
            ambientTheme={currentPage.ambientTheme ?? 'sparkles'}
            cameraPreset={currentPage.cameraPreset ?? 'zoom-in'}
            sceneActor={currentPage.sceneActor}
            isNarrating={isNarrating}
            activeCue={activeCue}
          />
        </Pressable>

        <HotspotEffectOverlay bursts={activeBursts} />

        {/* Dynamic Cue Caption Pill OR Gentle Tap Hint */}
        {cueCaption ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.cueToast, toastAnimatedStyle]}
          >
            <MaterialIcons name="auto-awesome" size={16} color={COLORS.goldenAccent} />
            <Text style={styles.cueToastText}>{cueCaption}</Text>
          </Animated.View>
        ) : !hasInteracted && !isNarrating ? (
          <View pointerEvents="none" style={styles.hintPill}>
            <MaterialIcons name="touch-app" size={14} color={COLORS.goldenAccent} />
            <Text style={styles.hintPillText}>
              Sentuh gambar atau putar narasi untuk animasi hidup
            </Text>
          </View>
        ) : null}

        {/* Floating Top Controls */}
        <View
          style={[
            styles.floatingControls,
            { paddingTop: Math.max(insets.top, 14) },
          ]}
        >
          <Pressable
            onPress={handleSafeBack}
            hitSlop={10}
            style={styles.circleBtn}
            accessibilityRole="button"
            accessibilityLabel="Tutup Pembaca"
          >
            <MaterialIcons name="close" size={19} color={COLORS.midnightBlue} />
          </Pressable>

          <View style={styles.pagePill}>
            <Text style={styles.pagePillText}>
              Halaman {pageIdx + 1} / {pages.length}
            </Text>
          </View>

          <View style={styles.rightControls}>
            <Pressable
              onPress={() => setBgmEnabled((v) => !v)}
              hitSlop={8}
              style={[
                styles.circleBtn,
                bgmEnabled && !isMuted && isNarrating && styles.circleBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Musik Latar ${activeBgm.label}`}
            >
              <MaterialIcons
                name={bgmEnabled ? 'music-note' : 'music-off'}
                size={18}
                color={
                  bgmEnabled && !isMuted ? COLORS.emeraldLeaf : COLORS.slateGray
                }
              />
            </Pressable>

            <Pressable
              onPress={() => setIsMuted((v) => !v)}
              hitSlop={8}
              style={styles.circleBtn}
              accessibilityRole="button"
              accessibilityLabel="Matikan atau Hidupkan Suara"
            >
              <MaterialIcons
                name={isMuted ? 'volume-off' : 'volume-up'}
                size={19}
                color={isMuted ? COLORS.slateGray : COLORS.sunsetOrange}
              />
            </Pressable>

            <Pressable
              onPress={() => setFontIdx((i) => (i + 1) % FONT_SIZES.length)}
              hitSlop={8}
              style={styles.circleBtn}
              accessibilityRole="button"
              accessibilityLabel="Ubah Ukuran Tulisan"
            >
              <Text style={styles.aaText}>Aa</Text>
            </Pressable>

            <Pressable
              onPress={() => setNightMode((v) => !v)}
              hitSlop={8}
              style={styles.circleBtn}
              accessibilityRole="button"
              accessibilityLabel="Mode Malam"
            >
              <MaterialIcons
                name={nightMode ? 'light-mode' : 'bedtime'}
                size={18}
                color={nightMode ? COLORS.goldenYellow : COLORS.midnightBlue}
              />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Lower 40% Text & Navigation */}
      <View
        style={[
          styles.textPanel,
          {
            backgroundColor: bgSurface,
            borderTopColor: nightMode ? COLORS.twilightPurple : COLORS.borderSoft,
            paddingBottom: Math.max(insets.bottom, 18),
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.textScroll}
          showsVerticalScrollIndicator={false}
        >
          <HighlightedParagraph
            text={currentPage.text}
            phrase={currentPage.highlightPhrase}
            segments={currentSegments}
            activeSegmentIndex={activeSegmentIndex}
            isNarrating={isNarrating}
            fontSize={FONT_SIZES[fontIdx]}
            nightMode={nightMode}
          />
        </ScrollView>

        <View
          style={[
            styles.bottomNav,
            {
              borderTopColor: nightMode
                ? 'rgba(255,255,255,0.12)'
                : COLORS.borderSoft,
            },
          ]}
        >
          <Pressable
            onPress={handlePrev}
            disabled={pageIdx === 0}
            style={[
              styles.pageCircleBtn,
              pageIdx === 0 && { opacity: 0.4 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Halaman Sebelumnya"
          >
            <MaterialIcons name="chevron-left" size={26} color={COLORS.midnightBlue} />
          </Pressable>

          <Pressable
            onPress={() => setIsNarrating((v) => !v)}
            style={[styles.narratePill, isNarrating && styles.narratePillActive]}
            accessibilityRole="button"
            accessibilityLabel="Putar atau Jeda Narasi"
          >
            <MaterialIcons
              name={isNarrating ? 'pause-circle-filled' : 'play-circle-filled'}
              size={22}
              color={COLORS.sunsetOrange}
            />
            <Text style={styles.narrateText} numberOfLines={1}>
              {isNarrating ? 'Jeda Narasi' : 'Putar Narasi'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleNext}
            style={[styles.nextCircleBtn, SHADOWS.cta]}
            accessibilityRole="button"
            accessibilityLabel="Halaman Berikutnya"
          >
            <MaterialIcons
              name={pageIdx === pages.length - 1 ? 'check' : 'chevron-right'}
              size={26}
              color={COLORS.white}
            />
          </Pressable>
        </View>
      </View>

      {/* Completion & Streak Modal */}
      <Modal
        visible={completionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setCompletionModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.trophyOrb}>
              <MaterialIcons
                name="military-tech"
                size={36}
                color={COLORS.goldenAccent}
              />
            </View>
            <Text style={styles.modalTitle}>Hebat! Cerita Selesai</Text>
            <Text style={styles.modalStreak}>
              Tantangan 7 Hari: {updatedStreak}/7 Malam
            </Text>

            <View style={styles.modalMoralBox}>
              <Text style={styles.modalMoralHead}>Pesan Moral Hari Ini:</Text>
              <Text style={styles.modalMoralBody}>{story.moralMessage}</Text>
            </View>

            {!isAdmin ? (
              <View style={styles.ratingBox}>
                <Text style={styles.ratingPrompt}>Seberapa suka kamu dengan dongeng ini?</Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <Pressable
                      key={rating}
                      onPress={() => void submitRating(rating)}
                      accessibilityRole="button"
                      accessibilityLabel={`Beri nilai ${rating} dari 5 bintang`}
                      style={styles.starButton}
                    >
                      <MaterialIcons
                        name={selectedRating !== null && rating <= selectedRating ? 'star' : 'star-border'}
                        size={32}
                        color={COLORS.goldenAccent}
                      />
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.ratingHint}>
                  {selectedRating ? 'Terima kasih, nilaimu sudah tersimpan!' : 'Pilih bintang untuk memberi nilai'}
                </Text>
              </View>
            ) : null}

            <ButtonPrimary
              label={isAdmin ? 'Kembali ke Panel Admin' : 'Kembali ke Beranda'}
              onPress={() => {
                setCompletionModal(false);
                router.replace(
                  (isAdmin ? '/(admin)/dashboard' : '/(drawer)/home') as Href
                );
              }}
              style={{ width: '100%' }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  centerState: {
    flex: 1,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  errorTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.midnightBlue,
  },
  sceneWrap: {
    height: '60%',
    position: 'relative',
    overflow: 'hidden',
  },
  floatingControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  circleBtnActive: {
    backgroundColor: COLORS.emeraldLeafLight,
    borderColor: COLORS.emeraldLeaf,
  },
  pagePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  pagePillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  rightControls: {
    flexDirection: 'row',
    gap: 5,
  },
  aaText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  cueToast: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(30, 34, 70, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 209, 102, 0.45)',
  },
  cueToastText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.goldenAccent,
  },
  hintPill: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(24, 27, 58, 0.72)',
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  hintPillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.warmCream,
  },
  textPanel: {
    flex: 1,
    borderTopWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 14,
    justifyContent: 'space-between',
  },
  textScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 8,
  },
  storyText: {
    fontFamily: FONTS.semiBold,
  },
  highlightedSpan: {
    fontFamily: FONTS.bold,
  },
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  pageCircleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  narratePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  narratePillActive: {
    backgroundColor: COLORS.softPeach,
    borderColor: COLORS.sunsetOrange,
  },
  narrateText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
  },
  nextCircleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.sunsetOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 34, 70, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  trophyOrb: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.midnightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    color: COLORS.midnightBlue,
  },
  modalStreak: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.emeraldLeaf,
  },
  modalMoralBox: {
    width: '100%',
    backgroundColor: 'rgba(255, 184, 0, 0.16)',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 209, 102, 0.6)',
    padding: 14,
    gap: 4,
  },
  modalMoralHead: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.midnightBlue,
  },
  modalMoralBody: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.midnightBlue,
  },
  ratingBox: {
    width: '100%',
    alignItems: 'center',
    gap: 6,
  },
  ratingPrompt: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.midnightBlue,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
  },
  starButton: {
    padding: 3,
  },
  ratingHint: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.slateGray,
    textAlign: 'center',
  },
});
