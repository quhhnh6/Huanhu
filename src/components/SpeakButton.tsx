import React from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import {
  pauseSpeech,
  resumeSpeech,
  speakText,
  stopSpeech,
  useTtsState,
  type TtsLangOption,
} from '../utils/soundEngine';

export interface SpeakButtonProps {
  text: string;
  id: string;
  lang?: TtsLangOption;
  slow?: boolean;
  label?: string;
  title?: string;
  size?: 'xs' | 'sm' | 'md';
  tone?: 'pastel' | 'mint' | 'lavender' | 'butter' | 'blue' | 'neutral';
  className?: string;
  onBeforePlay?: () => boolean | void;
}

const TONE_CLASSES: Record<NonNullable<SpeakButtonProps['tone']>, string> = {
  pastel:
    'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0] hover:bg-[#F7C7D8]/50 dark:hover:bg-[#4F2D3D]',
  mint:
    'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0] hover:bg-[#C6EDE0]/60 dark:hover:bg-[#29473E]',
  lavender:
    'bg-[#F5F2FD] dark:bg-[#2F2840] border-[#DDD3F8] dark:border-[#514378] text-[#5B3E96] dark:text-[#D5C6FC] hover:bg-[#DED4F8]/70 dark:hover:bg-[#3C3352]',
  butter:
    'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#F5E2A8] dark:border-[#6A5730] text-[#8A5A10] dark:text-[#F6D37C] hover:bg-[#FBE9AC]/60 dark:hover:bg-[#473B26]',
  blue:
    'bg-[#F3F5FE] dark:bg-[#22273A] border-[#CED6F8] dark:border-[#3E4A73] text-[#36468A] dark:text-[#A9BAFA] hover:bg-[#CED6F8]/60 dark:hover:bg-[#2D3450]',
  neutral:
    'bg-[var(--km-surface)] border-[var(--km-border)] text-[var(--km-text-muted)] hover:text-[var(--km-accent-ink)] hover:border-[var(--km-accent-border)]',
};

const SIZE_CLASSES: Record<NonNullable<SpeakButtonProps['size']>, { btn: string; icon: string }> = {
  xs: { btn: 'min-h-[30px] min-w-[30px] px-2 py-1 rounded-lg text-[11px]', icon: 'w-3.5 h-3.5' },
  sm: { btn: 'min-h-[36px] min-w-[36px] px-2.5 py-1.5 rounded-xl text-xs', icon: 'w-4 h-4' },
  md: { btn: 'min-h-[42px] min-w-[42px] px-3.5 py-2 rounded-2xl text-xs sm:text-sm', icon: 'w-4 h-4' },
};

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  id,
  lang = 'auto',
  slow = false,
  label,
  title,
  size = 'sm',
  tone = 'neutral',
  className = '',
  onBeforePlay,
}) => {
  const { pushToast } = useLearning();
  const tts = useTtsState();
  const isActive = tts.activeId === id && tts.status !== 'idle';
  const isPaused = isActive && tts.status === 'paused';

  const sizeCfg = SIZE_CLASSES[size];
  const toneCls = TONE_CLASSES[tone];

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!text.trim()) return;
    if (onBeforePlay && onBeforePlay() === false) {
      return;
    }
    speakText(text, {
      id,
      lang,
      slow,
      onError: (msg) => pushToast({ title: 'Thông báo giọng đọc', detail: msg, tone: 'info' }),
    });
  };

  if (isActive) {
    return (
      <div
        className={`inline-flex items-center gap-1 shrink-0 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => (isPaused ? resumeSpeech() : pauseSpeech())}
          title={isPaused ? 'Tiếp tục đọc' : 'Tạm dừng đọc'}
          aria-label={isPaused ? 'Tiếp tục đọc' : 'Tạm dừng đọc'}
          className={`${sizeCfg.btn} border border-[var(--km-accent)] bg-[var(--km-accent)] text-white font-semibold inline-flex items-center justify-center gap-1 transition-colors`}
        >
          {isPaused ? (
            <Play className={`${sizeCfg.icon} fill-current`} />
          ) : (
            <Pause className={sizeCfg.icon} />
          )}
          {label && <span>{isPaused ? 'Tiếp tục' : 'Tạm dừng'}</span>}
        </button>

        <button
          type="button"
          onClick={() => stopSpeech()}
          title="Dừng đọc"
          aria-label="Dừng đọc"
          className={`${sizeCfg.btn} border border-[#F5D0DC] dark:border-[#6A394D] bg-[#FDF2F5] dark:bg-[#3A232E] text-[#9D2B54] dark:text-[#F6A5C0] font-semibold inline-flex items-center justify-center gap-1 transition-colors`}
        >
          <Square className={`${sizeCfg.icon} fill-current`} />
          {label && <span>Dừng</span>}
        </button>
      </div>
    );
  }

  const defaultTitle =
    title ||
    (lang === 'ko-KR'
      ? 'Đọc nội dung bằng tiếng Hàn (ko-KR)'
      : lang === 'vi-VN'
      ? 'Đọc nội dung bằng tiếng Việt (vi-VN)'
      : 'Đọc nội dung bằng giọng nói');

  return (
    <button
      type="button"
      onClick={handlePlay}
      title={defaultTitle}
      aria-label={label || defaultTitle}
      className={`${sizeCfg.btn} border font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 ${toneCls} ${className}`}
    >
      <Volume2 className={sizeCfg.icon} />
      {label && <span>{label}</span>}
    </button>
  );
};

export const TtsPlayerBar: React.FC = () => {
  const tts = useTtsState();
  if (tts.status === 'idle') return null;

  const isPaused = tts.status === 'paused';
  const langLabel =
    tts.activeLang === 'ko-KR'
      ? 'Tiếng Hàn (ko-KR)'
      : tts.activeLang === 'vi-VN'
      ? 'Tiếng Việt (vi-VN)'
      : 'Song ngữ Hàn – Việt';

  return (
    <aside
      aria-label="Trình điều khiển đọc văn bản"
      className="fixed bottom-20 lg:bottom-6 left-4 z-40 max-w-sm w-[calc(100vw-2rem)] bg-[var(--km-surface)] border border-[var(--km-accent-border)] rounded-2xl p-3.5 shadow-xl flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[var(--km-accent-soft)] text-[var(--km-accent-ink)] flex items-center justify-center shrink-0">
          <Volume2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[var(--km-accent-ink)]">
            {isPaused ? 'Đang tạm dừng' : 'Đang đọc'} · {langLabel}
          </p>
          <p className="text-xs text-[var(--km-text)] truncate">{tts.activeText}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => (isPaused ? resumeSpeech() : pauseSpeech())}
          className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[var(--km-accent)] hover:bg-[var(--km-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1"
          aria-label={isPaused ? 'Tiếp tục đọc' : 'Tạm dừng đọc'}
          title={isPaused ? 'Tiếp tục đọc' : 'Tạm dừng đọc'}
        >
          {isPaused ? (
            <Play className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Pause className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">{isPaused ? 'Tiếp tục' : 'Tạm dừng'}</span>
        </button>

        <button
          type="button"
          onClick={() => stopSpeech()}
          className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#FDF2F5] dark:bg-[#3A232E] border border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0] text-xs font-semibold inline-flex items-center gap-1"
          aria-label="Dừng đọc"
          title="Dừng đọc"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span className="hidden sm:inline">Dừng</span>
        </button>
      </div>
    </aside>
  );
};
