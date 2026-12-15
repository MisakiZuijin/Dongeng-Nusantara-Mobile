import { create } from 'zustand';
import { getBedtimeTracks, getMeta, setMeta } from '@/db/database';
import type { BedtimeTrack } from '@/types/models';

export type SleepTimerMinutes = 0 | 15 | 30 | 45 | 60;

const VALID_TIMERS = new Set<number>([0, 15, 30, 45, 60]);

const STORY_TO_TRACK_ID: Record<string, string> = {
  'timun-mas': 'track-gamelan',
  'nene-mallomo': 'track-gamelan',
  'sang-kancil': 'track-kancil',
  'danau-toba': 'track-nature',
  'bawang-merah': 'track-nature',
  'pesut-mahakam': 'track-nature',
  'cendrawasih-papua': 'track-papua',
};

function resolveTrackIndex(tracks: BedtimeTrack[], storyIdOrTitle?: string): number {
  if (!storyIdOrTitle || tracks.length === 0) return 0;
  const key = storyIdOrTitle.trim().toLowerCase();

  const mappedTrackId = STORY_TO_TRACK_ID[key];
  if (mappedTrackId) {
    const mappedIdx = tracks.findIndex((t) => t.id === mappedTrackId);
    if (mappedIdx >= 0) return mappedIdx;
  }

  if (key.includes('kancil')) {
    const idx = tracks.findIndex((t) => t.id === 'track-kancil');
    if (idx >= 0) return idx;
  }
  if (key.includes('papua') || key.includes('cendrawasih')) {
    const idx = tracks.findIndex((t) => t.id === 'track-papua');
    if (idx >= 0) return idx;
  }
  if (
    key.includes('toba') ||
    key.includes('bawang') ||
    key.includes('mahakam') ||
    key.includes('pesut') ||
    key.includes('air')
  ) {
    const idx = tracks.findIndex((t) => t.id === 'track-nature');
    if (idx >= 0) return idx;
  }
  if (key.includes('timun') || key.includes('mallomo') || key.includes('gamelan')) {
    const idx = tracks.findIndex((t) => t.id === 'track-gamelan');
    if (idx >= 0) return idx;
  }

  const fuzzy = tracks.findIndex((t) => t.title.toLowerCase().includes(key));
  return fuzzy >= 0 ? fuzzy : 0;
}

interface AudioState {
  tracks: BedtimeTrack[];
  currentTrackIndex: number;
  isPlaying: boolean;
  isShuffle: boolean;
  volume: number;
  sleepTimerMinutes: SleepTimerMinutes;
  remainingSeconds: number;
  elapsedSeconds: number;
  positionSeconds: number;
  durationSeconds: number;
  seekRequestedSeconds: number | null;
  loadTracks: () => Promise<void>;
  playTrackByIndex: (index: number) => void;
  playTrackByStoryIdOrDefault: (storyIdOrTitle?: string) => void;
  togglePlayPause: () => void;
  setPlaying: (playing: boolean) => void;
  setVolume: (volume: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  toggleShuffle: () => void;
  setSleepTimer: (minutes: SleepTimerMinutes) => void;
  tickSecond: () => void;
  setPlaybackProgress: (positionSeconds: number, durationSeconds: number) => void;
  requestSeek: (seconds: number) => void;
  clearSeekRequest: () => void;
  stopAudio: () => void;
}

export const useAudioStore = create<AudioState>((set, get) => ({
  tracks: [],
  currentTrackIndex: 0,
  isPlaying: false,
  isShuffle: false,
  volume: 0.85,
  sleepTimerMinutes: 30,
  remainingSeconds: 0,
  elapsedSeconds: 0,
  positionSeconds: 0,
  durationSeconds: 0,
  seekRequestedSeconds: null,

  loadTracks: async () => {
    const [tracks, savedTimer, savedVolume] = await Promise.all([
      getBedtimeTracks(),
      getMeta('sleep_timer_minutes'),
      getMeta('bedtime_volume'),
    ]);

    const parsedTimer = savedTimer !== null ? Number(savedTimer) : 30;
    const sleepTimerMinutes: SleepTimerMinutes = VALID_TIMERS.has(parsedTimer)
      ? (parsedTimer as SleepTimerMinutes)
      : 30;

    const parsedVol = savedVolume !== null ? Number(savedVolume) : 0.85;
    const volume =
      Number.isFinite(parsedVol) && parsedVol >= 0.1 && parsedVol <= 1
        ? parsedVol
        : 0.85;

    set({ tracks, sleepTimerMinutes, volume });
  },

  playTrackByIndex: (index: number) => {
    const { tracks, sleepTimerMinutes, remainingSeconds } = get();
    if (tracks.length === 0) return;
    const bounded = ((index % tracks.length) + tracks.length) % tracks.length;
    set({
      currentTrackIndex: bounded,
      isPlaying: true,
      elapsedSeconds: 0,
      positionSeconds: 0,
      remainingSeconds:
        remainingSeconds > 0
          ? remainingSeconds
          : sleepTimerMinutes > 0
          ? sleepTimerMinutes * 60
          : 0,
    });
  },

  playTrackByStoryIdOrDefault: (storyIdOrTitle?: string) => {
    const { tracks, sleepTimerMinutes, remainingSeconds } = get();
    if (tracks.length === 0) return;
    const idx = resolveTrackIndex(tracks, storyIdOrTitle);
    set({
      currentTrackIndex: idx,
      isPlaying: true,
      elapsedSeconds: 0,
      positionSeconds: 0,
      remainingSeconds:
        remainingSeconds > 0
          ? remainingSeconds
          : sleepTimerMinutes > 0
          ? sleepTimerMinutes * 60
          : 0,
    });
  },

  togglePlayPause: () => {
    const { isPlaying, sleepTimerMinutes, remainingSeconds } = get();
    const nextPlaying = !isPlaying;
    set({
      isPlaying: nextPlaying,
      remainingSeconds:
        nextPlaying && remainingSeconds === 0 && sleepTimerMinutes > 0
          ? sleepTimerMinutes * 60
          : remainingSeconds,
    });
  },

  setPlaying: (playing) => set({ isPlaying: playing }),

  setVolume: (vol) => {
    const clamped = Math.max(0.1, Math.min(1, Math.round(vol * 20) / 20));
    set({ volume: clamped });
    void setMeta('bedtime_volume', String(clamped));
  },

  nextTrack: () => {
    const { tracks, currentTrackIndex, isShuffle } = get();
    if (tracks.length === 0) return;
    let nextIdx = (currentTrackIndex + 1) % tracks.length;
    if (isShuffle && tracks.length > 1) {
      nextIdx =
        (currentTrackIndex + 1 + Math.floor(Math.random() * (tracks.length - 1))) %
        tracks.length;
    }
    set({
      currentTrackIndex: nextIdx,
      isPlaying: true,
      elapsedSeconds: 0,
      positionSeconds: 0,
    });
  },

  prevTrack: () => {
    const { tracks, currentTrackIndex } = get();
    if (tracks.length === 0) return;
    const prevIdx = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    set({
      currentTrackIndex: prevIdx,
      isPlaying: true,
      elapsedSeconds: 0,
      positionSeconds: 0,
    });
  },

  toggleShuffle: () => set({ isShuffle: !get().isShuffle }),

  setSleepTimer: (minutes: SleepTimerMinutes) => {
    set({
      sleepTimerMinutes: minutes,
      remainingSeconds: minutes > 0 ? minutes * 60 : 0,
    });
    void setMeta('sleep_timer_minutes', String(minutes));
  },

  tickSecond: () => {
    const { remainingSeconds, isPlaying, elapsedSeconds, tracks, currentTrackIndex } = get();
    if (!isPlaying) return;
    const trackDur = tracks[currentTrackIndex]?.durationSeconds ?? 900;
    const nextElapsed = elapsedSeconds + 1 >= trackDur ? 0 : elapsedSeconds + 1;

    if (remainingSeconds <= 0) {
      set({ elapsedSeconds: nextElapsed });
      return;
    }

    const nextRem = remainingSeconds - 1;
    if (nextRem <= 0) {
      set({ remainingSeconds: 0, isPlaying: false, elapsedSeconds: 0 });
    } else {
      set({ remainingSeconds: nextRem, elapsedSeconds: nextElapsed });
    }
  },

  setPlaybackProgress: (positionSeconds, durationSeconds) =>
    set({ positionSeconds, durationSeconds }),

  requestSeek: (seconds) => set({ seekRequestedSeconds: seconds }),
  clearSeekRequest: () => set({ seekRequestedSeconds: null }),

  stopAudio: () =>
    set({ isPlaying: false, remainingSeconds: 0, elapsedSeconds: 0, positionSeconds: 0 }),
}));
