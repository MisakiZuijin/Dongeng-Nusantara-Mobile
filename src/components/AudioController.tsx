import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useAudioStore } from '@/store/useAudioStore';
import type { BedtimeAudioKey } from '@/types/models';

const AUDIO_SOURCES: Record<BedtimeAudioKey, number> = {
  lullaby_gamelan: require('../../assets/audio/lullaby_gamelan.wav'),
  lullaby_nature: require('../../assets/audio/lullaby_nature.wav'),
};

export function AudioController() {
  const tracks = useAudioStore((s) => s.tracks);
  const currentTrackIndex = useAudioStore((s) => s.currentTrackIndex);
  const isPlaying = useAudioStore((s) => s.isPlaying);
  const volume = useAudioStore((s) => s.volume);
  const remainingSeconds = useAudioStore((s) => s.remainingSeconds);
  const seekRequestedSeconds = useAudioStore((s) => s.seekRequestedSeconds);
  const tickSecond = useAudioStore((s) => s.tickSecond);
  const setPlaybackProgress = useAudioStore((s) => s.setPlaybackProgress);
  const clearSeekRequest = useAudioStore((s) => s.clearSeekRequest);

  const currentTrack = tracks[currentTrackIndex];
  const audioKey: BedtimeAudioKey = currentTrack?.audioKey ?? 'lullaby_gamelan';
  const player = useAudioPlayer(AUDIO_SOURCES[audioKey], { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const prevTrackIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'doNotMix',
        });
      } catch {
        // Ignore on unsupported web/preview environments
      }
      if (active) {
        player.loop = true;
      }
    })();
    return () => {
      active = false;
    };
  }, [player]);

  useEffect(() => {
    if (!currentTrack) return;
    if (prevTrackIdRef.current !== null && prevTrackIdRef.current !== currentTrack.id) {
      try {
        player.replace(AUDIO_SOURCES[currentTrack.audioKey]);
        player.loop = true;
      } catch {
        // Ignore replace errors before user interaction
      }
    }
    prevTrackIdRef.current = currentTrack.id;
  }, [currentTrack, player]);

  useEffect(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      const fadeFactor =
        remainingSeconds > 0 && remainingSeconds <= 10
          ? Math.max(0.05, remainingSeconds / 10)
          : 1.0;
      player.volume = Math.max(0.03, Math.min(1, volume * fadeFactor));

      if (Platform.OS !== 'web') {
        try {
          player.setActiveForLockScreen(true, {
            title: currentTrack.title,
            artist: 'Dongeng Nusantara',
            albumTitle: currentTrack.category,
          });
        } catch {
          // Ignore lock screen metadata failures
        }
      }
      if (!status.playing) {
        try {
          player.play();
        } catch {
          // Ignore browser autoplay restrictions until user interaction
        }
      }
    } else {
      if (status.playing) {
        try {
          player.pause();
        } catch {
          // Ignore
        }
      }
      if (Platform.OS !== 'web') {
        try {
          player.setActiveForLockScreen(false);
        } catch {
          // Ignore
        }
      }
    }
  }, [isPlaying, currentTrack, volume, remainingSeconds, player, status.playing]);

  useEffect(() => {
    setPlaybackProgress(status.currentTime || 0, status.duration || 0);
  }, [status.currentTime, status.duration, setPlaybackProgress]);

  useEffect(() => {
    if (seekRequestedSeconds !== null) {
      try {
        player.seekTo(seekRequestedSeconds);
      } catch {
        // Ignore seek errors if audio not loaded yet
      }
      clearSeekRequest();
    }
  }, [seekRequestedSeconds, player, clearSeekRequest]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      tickSecond();
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, tickSecond]);

  return null;
}
