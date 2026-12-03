// Synthesized pastel music-box BGM + bilingual (ko-KR & vi-VN) Web Speech API TTS engine

import { useEffect, useState } from 'react';

let audioCtx: AudioContext | null = null;
let bgmTimer: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

const BGM_NOTES = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 659.25];
let bgmStep = 0;

export function setBgmPlaying(play: boolean) {
  if (typeof window === 'undefined') return;
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
  if (!play) return;

  const tick = () => {
    const note = BGM_NOTES[bgmStep % BGM_NOTES.length];
    bgmStep++;
    playTone(note, 0.75, 'sine', 0.022, 0);
  };
  tick();
  bgmTimer = window.setInterval(tick, 900);
}

export type TtsLangOption = 'ko-KR' | 'vi-VN' | 'auto';
export type TtsPlaybackStatus = 'idle' | 'speaking' | 'paused';

export interface TtsStateSnapshot {
  status: TtsPlaybackStatus;
  activeId: string | null;
  activeText: string;
  activeLang: 'ko-KR' | 'vi-VN' | 'bilingual';
  supported: boolean;
}

const HANGUL_CHAR_REGEX = /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/;
const HANGUL_RUN_REGEX = /([\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]+(?:[\s,·~?!'"()-]+[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]+)*)/g;

let ttsState: TtsStateSnapshot = {
  status: 'idle',
  activeId: null,
  activeText: '',
  activeLang: 'ko-KR',
  supported: typeof window !== 'undefined' && 'speechSynthesis' in window,
};

let playbackSessionCounter = 0;
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;
const listeners = new Set<(snap: TtsStateSnapshot) => void>();

function notifyListeners() {
  for (const fn of listeners) {
    fn(ttsState);
  }
}

function updateTtsState(patch: Partial<TtsStateSnapshot>) {
  ttsState = { ...ttsState, ...patch };
  notifyListeners();
}

export function getTtsSnapshot(): TtsStateSnapshot {
  return ttsState;
}

export function subscribeTts(listener: (snap: TtsStateSnapshot) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTtsState(): TtsStateSnapshot {
  const [snap, setSnap] = useState<TtsStateSnapshot>(ttsState);
  useEffect(() => subscribeTts(setSnap), []);
  return snap;
}

export interface SpeechSupportInfo {
  supported: boolean;
  hasKoreanVoice: boolean;
  hasVietnameseVoice: boolean;
  voiceName?: string;
  viVoiceName?: string;
}

export function getKoreanSpeechInfo(): SpeechSupportInfo {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { supported: false, hasKoreanVoice: false, hasVietnameseVoice: false };
  }
  const voices = window.speechSynthesis.getVoices();
  const koVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ko'));
  const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
  return {
    supported: true,
    hasKoreanVoice: Boolean(koVoice),
    hasVietnameseVoice: Boolean(viVoice),
    voiceName: koVoice?.name,
    viVoiceName: viVoice?.name,
  };
}

interface SpeechChunk {
  text: string;
  lang: 'ko-KR' | 'vi-VN';
}

function splitLongSentence(text: string, lang: 'ko-KR' | 'vi-VN'): SpeechChunk[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= 160) {
    return [{ text: cleaned, lang }];
  }
  const parts = cleaned.split(/(?<=[.!?\n;:])\s+/);
  const chunks: SpeechChunk[] = [];
  for (const p of parts) {
    const trimmed = p.trim();
    if (trimmed) {
      chunks.push({ text: trimmed, lang });
    }
  }
  return chunks.length > 0 ? chunks : [{ text: cleaned, lang }];
}

function buildSpeechChunks(rawText: string, lang: TtsLangOption): {
  chunks: SpeechChunk[];
  summaryLang: 'ko-KR' | 'vi-VN' | 'bilingual';
} {
  const cleaned = rawText
    .replace(/[①②③④⑤]/g, '')
    .replace(/[•·]/g, ' ')
    .trim();

  if (!cleaned) {
    return { chunks: [], summaryLang: 'vi-VN' };
  }

  if (lang === 'ko-KR' || lang === 'vi-VN') {
    return { chunks: splitLongSentence(cleaned, lang), summaryLang: lang };
  }

  // Auto-detect Korean vs Vietnamese vs Bilingual
  const hasHangul = HANGUL_CHAR_REGEX.test(cleaned);
  if (!hasHangul) {
    return { chunks: splitLongSentence(cleaned, 'vi-VN'), summaryLang: 'vi-VN' };
  }

  const strippedHangul = cleaned
    .replace(HANGUL_RUN_REGEX, '')
    .replace(/[\s\d.,!?'"()\-:/~→]/g, '');

  if (strippedHangul.length === 0) {
    return { chunks: splitLongSentence(cleaned, 'ko-KR'), summaryLang: 'ko-KR' };
  }

  // Bilingual mixed text: split into Korean and Vietnamese runs sequentially
  const rawParts = cleaned.split(HANGUL_RUN_REGEX);
  const chunks: SpeechChunk[] = [];
  let hasKo = false;
  let hasVi = false;

  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    // Skip pure punctuation fragments
    if (!/[a-zA-Z0-9\u00C0-\u1EF9\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(trimmed)) {
      continue;
    }
    const isKo = HANGUL_CHAR_REGEX.test(trimmed);
    const partLang: 'ko-KR' | 'vi-VN' = isKo ? 'ko-KR' : 'vi-VN';
    if (isKo) hasKo = true;
    else hasVi = true;
    chunks.push(...splitLongSentence(trimmed, partLang));
  }

  const summaryLang: 'ko-KR' | 'vi-VN' | 'bilingual' =
    hasKo && hasVi ? 'bilingual' : hasKo ? 'ko-KR' : 'vi-VN';

  return { chunks, summaryLang };
}

function findBestVoice(lang: 'ko-KR' | 'vi-VN'): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang === 'ko-KR' ? 'ko' : 'vi';
  return (
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
  );
}

export function stopSpeech() {
  playbackSessionCounter++;
  activeUtteranceRef = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
  updateTtsState({
    status: 'idle',
    activeId: null,
    activeText: '',
  });
}

export function pauseSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (ttsState.status !== 'speaking') return;
  try {
    window.speechSynthesis.pause();
    updateTtsState({ status: 'paused' });
  } catch {
    // Ignore pause errors
  }
}

export function resumeSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (ttsState.status !== 'paused') return;
  try {
    window.speechSynthesis.resume();
    updateTtsState({ status: 'speaking' });
  } catch {
    // Ignore resume errors
  }
}

export interface SpeakTextOptions {
  id?: string;
  lang?: TtsLangOption;
  slow?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

export function speakText(text: string, options?: SpeakTextOptions) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    updateTtsState({ supported: false });
    options?.onError?.(
      'Trình duyệt hiện tại không hỗ trợ Web Speech API. Vui lòng thử trên Chrome, Edge hoặc Safari mới nhất.',
    );
    return;
  }

  const { chunks, summaryLang } = buildSpeechChunks(text, options?.lang || 'auto');
  if (chunks.length === 0) return;

  const sessionId = ++playbackSessionCounter;
  const activeId = options?.id || `tts_${sessionId}`;

  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore cancel errors
  }

  updateTtsState({
    supported: true,
    status: 'speaking',
    activeId,
    activeText: text.replace(/\s+/g, ' ').trim().slice(0, 120),
    activeLang: summaryLang,
  });

  let idx = 0;

  const speakNext = () => {
    if (sessionId !== playbackSessionCounter) return;
    if (idx >= chunks.length) {
      activeUtteranceRef = null;
      updateTtsState({
        status: 'idle',
        activeId: null,
        activeText: '',
      });
      options?.onEnd?.();
      return;
    }

    const chunk = chunks[idx];
    const utterance = new SpeechSynthesisUtterance(chunk.text);
    activeUtteranceRef = utterance;
    utterance.lang = chunk.lang;
    utterance.rate = options?.slow ? 0.65 : chunk.lang === 'ko-KR' ? 0.94 : 0.98;
    utterance.pitch = 1.0;

    const voice = findBestVoice(chunk.lang);
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => {
      if (sessionId !== playbackSessionCounter) return;
      if (idx === 0) {
        options?.onStart?.();
      }
      updateTtsState({ status: 'speaking' });
    };

    utterance.onend = () => {
      if (sessionId !== playbackSessionCounter) return;
      idx++;
      speakNext();
    };

    utterance.onerror = (ev) => {
      if (sessionId !== playbackSessionCounter) return;
      const errCode = (ev as SpeechSynthesisErrorEvent | undefined)?.error;
      if (errCode === 'canceled' || errCode === 'interrupted') {
        return;
      }
      activeUtteranceRef = null;
      updateTtsState({
        status: 'idle',
        activeId: null,
        activeText: '',
      });
      options?.onEnd?.();
      const langLabel = chunk.lang === 'ko-KR' ? 'tiếng Hàn (ko-KR)' : 'tiếng Việt (vi-VN)';
      options?.onError?.(
        `Không thể phát giọng đọc ${langLabel} trên thiết bị này. Hãy kiểm tra gói giọng đọc trong trình duyệt.`,
      );
    };

    window.speechSynthesis.speak(utterance);
  };

  speakNext();
}

export function speakKorean(
  text: string,
  options?: {
    id?: string;
    slow?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (msg: string) => void;
  },
) {
  const normalized = text.replace(/[①②③④⑤]/g, '').trim();
  if (!normalized) return;
  speakText(normalized, {
    id: options?.id,
    lang: 'ko-KR',
    slow: options?.slow,
    onStart: options?.onStart,
    onEnd: options?.onEnd,
    onError: options?.onError,
  });
}

export function speakWordFeedback(
  text: string,
  enabled: boolean,
  options?: { slow?: boolean },
) {
  if (!enabled) return;
  const cleaned = text
    .replace(/[①②③④⑤]/g, '')
    .split('—')[0]
    .trim();
  if (!cleaned) return;
  speakKorean(cleaned, { slow: options?.slow });
}
