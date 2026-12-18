import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

interface TextChunk {
  text: string;
  startChar: number;
}

let cachedIndonesianVoiceId: string | null | undefined;
let activePlaybackToken = 0;
let activeWebAudio: HTMLAudioElement | null = null;
let activePreloadAudio: HTMLAudioElement | null = null;
let activeNativePlayer: AudioPlayer | null = null;
let activeNativeCleanup: (() => void) | null = null;

function ensureWebNoReferrer(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  try {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="referrer"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'referrer';
      document.head.appendChild(meta);
    }
    if (meta.content !== 'no-referrer') {
      meta.content = 'no-referrer';
    }
  } catch {
    // Ignore DOM errors in restricted environments
  }
}

function splitIndonesianChunks(raw: string, maxLen = 170): TextChunk[] {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) {
    return [{ text: cleaned, startChar: 0 }];
  }

  const chunks: TextChunk[] = [];
  let cursor = 0;

  while (cursor < cleaned.length) {
    while (cursor < cleaned.length && cleaned[cursor] === ' ') {
      cursor += 1;
    }
    if (cursor >= cleaned.length) break;

    const remaining = cleaned.length - cursor;
    if (remaining <= maxLen) {
      chunks.push({
        text: cleaned.slice(cursor).trim(),
        startChar: cursor,
      });
      break;
    }

    const windowText = cleaned.slice(cursor, cursor + maxLen);
    let splitAt = -1;

    // Utamakan berhenti di akhir kalimat agar intonasi Bahasa Indonesia tetap alami
    const sentenceMatches = [...windowText.matchAll(/[.!?;:]\s/g)];
    if (sentenceMatches.length > 0) {
      const last = sentenceMatches[sentenceMatches.length - 1];
      if (typeof last.index === 'number' && last.index >= 25) {
        splitAt = last.index + 1;
      }
    }

    // Jika tidak ada tanda titik, berhenti di koma/jeda
    if (splitAt === -1) {
      const commaIdx = windowText.lastIndexOf(', ');
      if (commaIdx >= 30) {
        splitAt = commaIdx + 1;
      }
    }

    // Jika tetap panjang, berhenti di batas spasi kata terakhir
    if (splitAt === -1) {
      const spaceIdx = windowText.lastIndexOf(' ');
      splitAt = spaceIdx > 10 ? spaceIdx : maxLen;
    }

    const piece = cleaned.slice(cursor, cursor + splitAt).trim();
    if (piece) {
      chunks.push({ text: piece, startChar: cursor });
    }
    cursor += splitAt;
  }

  return chunks;
}

function buildIndonesianTtsUrl(chunk: string): string {
  return (
    'https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&ttsspeed=0.95&q=' +
    encodeURIComponent(chunk)
  );
}

async function waitForWebVoices(): Promise<void> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const synth = window.speechSynthesis;
  if (!synth || synth.getVoices().length > 0) return;

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = setTimeout(done, 550);
    const prev = synth.onvoiceschanged;
    synth.onvoiceschanged = (ev) => {
      clearTimeout(timer);
      if (typeof prev === 'function') {
        try {
          prev.call(synth, ev);
        } catch {
          // ignore
        }
      }
      done();
    };
  });
}

async function resolveIndonesianVoice(preferFemale: boolean): Promise<string | undefined> {
  try {
    await waitForWebVoices();
    const voices = await Speech.getAvailableVoicesAsync();
    const idVoices = voices.filter((v) => {
      const lang = (v.language || '').toLowerCase();
      const name = (v.name || '').toLowerCase();
      return (
        lang === 'id-id' ||
        lang === 'id_id' ||
        lang.startsWith('id-') ||
        lang === 'id' ||
        name.includes('indonesia')
      );
    });

    if (idVoices.length === 0) {
      cachedIndonesianVoiceId = null;
      return undefined;
    }

    const matchGender = idVoices.find((v) => {
      const label = `${v.name || ''} ${v.identifier || ''}`.toLowerCase();
      if (preferFemale) {
        return (
          label.includes('female') ||
          label.includes('gadis') ||
          label.includes('damayanti') ||
          label.includes('sari') ||
          label.includes('idf') ||
          label.includes('wavenet-a') ||
          label.includes('wavenet-d')
        );
      }
      return (
        label.includes('male') ||
        label.includes('ardi') ||
        label.includes('bima') ||
        label.includes('idm') ||
        label.includes('wavenet-b') ||
        label.includes('wavenet-c')
      );
    });

    const chosen = matchGender ?? idVoices[0];
    cachedIndonesianVoiceId = chosen.identifier;
    return chosen.identifier;
  } catch {
    return cachedIndonesianVoiceId ?? undefined;
  }
}

export function isFemaleNarratorName(narratorName?: string | null): boolean {
  const lower = (narratorName || '').toLowerCase();
  return (
    lower.includes('bunda') ||
    lower.includes('ibu') ||
    lower.includes('kakak perempuan') ||
    lower.includes('sari') ||
    lower.includes('mbok')
  );
}

/**
 * Estimates a warm Indonesian storytelling reading duration (~145 words/min)
 * so karaoke highlights stay smooth even between chunk transitions.
 */
export function estimateTtsDurationMs(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const punctuationPauses = (text.match(/[.,!?;:—–]/g) ?? []).length * 220;
  return Math.max(3200, Math.round(words * 420 + punctuationPauses));
}

export interface AutoNarrationOptions {
  text: string;
  narratorName?: string | null;
  muted?: boolean;
  onStart?: () => void;
  onBoundary?: (charIndex: number) => void;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: () => void;
}

function cleanupActiveAudioOnly(): void {
  if (activeWebAudio) {
    try {
      activeWebAudio.onplaying = null;
      activeWebAudio.ontimeupdate = null;
      activeWebAudio.onended = null;
      activeWebAudio.onerror = null;
      activeWebAudio.pause();
      activeWebAudio.removeAttribute('src');
      activeWebAudio.load();
    } catch {
      // ignore cleanup error
    }
    activeWebAudio = null;
  }
  if (activePreloadAudio) {
    try {
      activePreloadAudio.pause();
      activePreloadAudio.removeAttribute('src');
      activePreloadAudio.load();
    } catch {
      // ignore
    }
    activePreloadAudio = null;
  }
  if (activeNativeCleanup) {
    try {
      activeNativeCleanup();
    } catch {
      // ignore
    }
    activeNativeCleanup = null;
  }
  if (activeNativePlayer) {
    try {
      activeNativePlayer.pause();
      activeNativePlayer.remove();
    } catch {
      // ignore
    }
    activeNativePlayer = null;
  }
}

export async function stopAutoNarration(): Promise<void> {
  activePlaybackToken += 1;
  cleanupActiveAudioOnly();
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors if no utterance is active
  }
}

async function playIndonesianCloudWeb(
  chunks: TextChunk[],
  token: number,
  options: AutoNarrationOptions
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof window.Audio === 'undefined') {
    return false;
  }

  ensureWebNoReferrer();

  const rate = isFemaleNarratorName(options.narratorName) ? 0.98 : 0.95;
  let notifiedStart = false;

  for (let i = 0; i < chunks.length; i += 1) {
    if (token !== activePlaybackToken) return true;

    const chunk = chunks[i];
    const url = buildIndonesianTtsUrl(chunk.text);

    // Preload kalimat berikutnya agar transisi antar-kalimat mulus
    if (i + 1 < chunks.length) {
      try {
        const preloadEl = new window.Audio(buildIndonesianTtsUrl(chunks[i + 1].text));
        preloadEl.preload = 'auto';
        activePreloadAudio = preloadEl;
      } catch {
        // ignore preload failure
      }
    } else {
      activePreloadAudio = null;
    }

    const ok = await new Promise<'ended' | 'aborted' | 'error'>((resolve) => {
      if (token !== activePlaybackToken) {
        resolve('aborted');
        return;
      }

      const audio = new window.Audio(url);
      activeWebAudio = audio;
      audio.preload = 'auto';
      audio.volume = options.muted ? 0 : 1;
      audio.playbackRate = rate;

      let settled = false;
      const finish = (outcome: 'ended' | 'aborted' | 'error') => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        audio.onplaying = null;
        audio.ontimeupdate = null;
        audio.onended = null;
        audio.onerror = null;
        if (activeWebAudio === audio) {
          activeWebAudio = null;
        }
        resolve(outcome);
      };

      const timeoutId = setTimeout(() => {
        if (!notifiedStart && i === 0) {
          try {
            audio.pause();
          } catch {
            // ignore
          }
          finish('error');
        }
      }, 6000);

      audio.onplaying = () => {
        if (token !== activePlaybackToken) {
          finish('aborted');
          return;
        }
        clearTimeout(timeoutId);
        if (!notifiedStart) {
          notifiedStart = true;
          options.onStart?.();
        }
        options.onBoundary?.(chunk.startChar);
      };

      audio.ontimeupdate = () => {
        if (token !== activePlaybackToken) return;
        const dur = audio.duration;
        if (Number.isFinite(dur) && dur > 0) {
          const ratio = Math.min(0.99, Math.max(0, audio.currentTime / dur));
          const charPos =
            chunk.startChar + Math.floor(ratio * Math.max(1, chunk.text.length));
          options.onBoundary?.(charPos);
        }
      };

      audio.onended = () => {
        finish(token === activePlaybackToken ? 'ended' : 'aborted');
      };

      audio.onerror = () => {
        finish('error');
      };

      void audio.play().catch(() => {
        finish('error');
      });
    });

    if (ok === 'aborted' || token !== activePlaybackToken) {
      return true;
    }
    if (ok === 'error') {
      // Jika gagal di potongan pertama (mis. offline), kembalikan false untuk fallback lokal
      if (i === 0 && !notifiedStart) return false;
      options.onError?.();
      return true;
    }
  }

  if (token === activePlaybackToken) {
    options.onDone?.();
  }
  return true;
}

async function playIndonesianCloudNative(
  chunks: TextChunk[],
  token: number,
  options: AutoNarrationOptions
): Promise<boolean> {
  let notifiedStart = false;

  for (let i = 0; i < chunks.length; i += 1) {
    if (token !== activePlaybackToken) return true;

    const chunk = chunks[i];
    const url = buildIndonesianTtsUrl(chunk.text);

    const outcome = await new Promise<'ended' | 'aborted' | 'error'>((resolve) => {
      if (token !== activePlaybackToken) {
        resolve('aborted');
        return;
      }

      let settled = false;
      let startedThisChunk = false;
      let player: AudioPlayer | null = null;
      let subscription: { remove: () => void } | null = null;

      const finish = (result: 'ended' | 'aborted' | 'error') => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        try {
          subscription?.remove();
        } catch {
          // ignore
        }
        try {
          player?.pause();
          player?.remove();
        } catch {
          // ignore
        }
        if (activeNativePlayer === player) {
          activeNativePlayer = null;
        }
        activeNativeCleanup = null;
        resolve(result);
      };

      const timeoutId = setTimeout(() => {
        if (!startedThisChunk) {
          finish('error');
        }
      }, 6000);

      activeNativeCleanup = () => finish('aborted');

      try {
        player = createAudioPlayer({ uri: url }, { updateInterval: 120 });
        activeNativePlayer = player;
        player.volume = options.muted ? 0 : 1;

        subscription = player.addListener('playbackStatusUpdate', (status) => {
          if (token !== activePlaybackToken) {
            finish('aborted');
            return;
          }
          if (status.playing && !startedThisChunk) {
            startedThisChunk = true;
            clearTimeout(timeoutId);
            if (!notifiedStart) {
              notifiedStart = true;
              options.onStart?.();
            }
            options.onBoundary?.(chunk.startChar);
          }
          if (status.playing && status.duration > 0) {
            const ratio = Math.min(0.99, Math.max(0, status.currentTime / status.duration));
            const charPos =
              chunk.startChar + Math.floor(ratio * Math.max(1, chunk.text.length));
            options.onBoundary?.(charPos);
          }
          if (status.didJustFinish) {
            finish('ended');
          }
        });

        player.play();
      } catch {
        finish('error');
      }
    });

    if (outcome === 'aborted' || token !== activePlaybackToken) {
      return true;
    }
    if (outcome === 'error') {
      if (i === 0 && !notifiedStart) return false;
      options.onError?.();
      return true;
    }
  }

  if (token === activePlaybackToken) {
    options.onDone?.();
  }
  return true;
}

async function speakOfflineDeviceFallback(
  cleanText: string,
  token: number,
  options: AutoNarrationOptions
): Promise<void> {
  if (token !== activePlaybackToken) return;

  const preferFemale = isFemaleNarratorName(options.narratorName);
  const voice = await resolveIndonesianVoice(preferFemale);

  if (token !== activePlaybackToken) return;

  try {
    Speech.speak(cleanText, {
      language: 'id-ID',
      voice,
      rate: 0.92,
      pitch: preferFemale ? 1.05 : 0.94,
      volume: options.muted ? 0 : 1,
      onStart: () => {
        if (token === activePlaybackToken) options.onStart?.();
      },
      onBoundary: (event: unknown) => {
        if (token !== activePlaybackToken) return;
        const charIdx =
          typeof event === 'object' && event !== null && 'charIndex' in event
            ? Number((event as { charIndex?: number }).charIndex)
            : NaN;
        if (Number.isFinite(charIdx) && charIdx >= 0) {
          options.onBoundary?.(charIdx);
        }
      },
      onDone: () => {
        if (token === activePlaybackToken) options.onDone?.();
      },
      onStopped: () => {
        if (token === activePlaybackToken) options.onStopped?.();
      },
      onError: () => {
        if (token === activePlaybackToken) options.onError?.();
      },
    });
  } catch {
    if (token === activePlaybackToken) options.onError?.();
  }
}

export async function speakAutoNarration(options: AutoNarrationOptions): Promise<void> {
  const cleanText = options.text.trim();
  if (!cleanText) {
    options.onDone?.();
    return;
  }

  await stopAutoNarration();
  const myToken = ++activePlaybackToken;

  const chunks = splitIndonesianChunks(cleanText, 170);

  // Prioritas 1: Audio TTS Bahasa Indonesia asli (seragam di Windows Web, Android APK & iOS)
  const cloudHandled =
    Platform.OS === 'web'
      ? await playIndonesianCloudWeb(chunks, myToken, options)
      : await playIndonesianCloudNative(chunks, myToken, options);

  if (cloudHandled || myToken !== activePlaybackToken) {
    return;
  }

  // Prioritas 2: Fallback offline memakai engine TTS bawaan perangkat (id-ID)
  await speakOfflineDeviceFallback(cleanText, myToken, options);
}
