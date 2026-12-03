import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import {
  composeHangul,
  FINAL_CONSONANTS,
  HANGUL_CHARS,
  INITIAL_CONSONANTS,
  MEDIAL_VOWELS,
  PRONUNCIATION_RULES,
} from '../data/hangul';
import { LISTENING_EXERCISES, SPEAKING_PHRASES } from '../data/listeningSpeaking';
import { LEVEL_LABELS, type HangulChar, type ListeningExercise } from '../types/korean';
import { getKoreanSpeechInfo, speakKorean, speakWordFeedback } from '../utils/soundEngine';
import { SpeakButton } from './SpeakButton';

type SubTab = 'hangul' | 'speaking' | 'listening';

const HANGUL_GROUPS: { id: HangulChar['category']; label: string }[] = [
  { id: 'basic_vowel', label: 'Nguyên âm cơ bản (10)' },
  { id: 'compound_vowel', label: 'Nguyên âm kép (11)' },
  { id: 'basic_consonant', label: 'Phụ âm cơ bản (14)' },
  { id: 'double_consonant', label: 'Phụ âm kép (5)' },
  { id: 'batchim', label: 'Phụ âm cuối Batchim (7)' },
];

const LISTENING_MODE_LABELS: Record<ListeningExercise['mode'], string> = {
  single_word: 'Nghe từ đơn',
  phrase: 'Nghe cụm từ',
  short_sentence: 'Nghe câu ngắn',
  dialogue: 'Nghe hội thoại',
  paragraph: 'Nghe đoạn văn',
  topik_listening: 'Nghe dạng bài TOPIK',
};

export const SpeakingListeningView: React.FC = () => {
  const {
    profile,
    markHangulLearned,
    markListeningCompleted,
    awardXP,
    setResumePoint,
    pushToast,
  } = useLearning();

  const [subTab, setSubTab] = useState<SubTab>('hangul');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Hangul state
  const [hangulCat, setHangulCat] = useState<HangulChar['category']>('basic_vowel');
  const [selectedChar, setSelectedChar] = useState<HangulChar>(HANGUL_CHARS[0]);
  const [iniIdx, setIniIdx] = useState(11); // ㅇ
  const [medIdx, setMedIdx] = useState(0); // ㅏ
  const [finIdx, setFinIdx] = useState(4); // ㄴ

  // Speaking & Recording state
  const [selectedPhraseId, setSelectedPhraseId] = useState(SPEAKING_PHRASES[0].id);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [recognizedText, setRecognizedText] = useState<string | null>(null);
  const [sttSupported, setSttSupported] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Listening state
  const [listenMode, setListenMode] = useState<ListeningExercise['mode'] | 'all'>('all');
  const [activeListenId, setActiveListenId] = useState(LISTENING_EXERCISES[0].id);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [listenSubmitted, setListenSubmitted] = useState(false);
  const [showScript, setShowScript] = useState(false);

  useEffect(() => {
    const checkVoices = () => {
      const info = getKoreanSpeechInfo();
      if (!info.supported) {
        setSpeechNotice(
          'Trình duyệt của bạn không hỗ trợ Web Speech API. Vui lòng thử trên Google Chrome, Microsoft Edge hoặc Safari để nghe phát âm ko-KR.',
        );
      } else if (!info.hasKoreanVoice) {
        setSpeechNotice(
          'Trình duyệt chưa phát hiện gói giọng đọc tiếng Hàn (ko-KR) cài sẵn. Hệ thống vẫn thử gọi ko-KR; nếu không có tiếng, hãy thử trình duyệt Chrome/Edge hoặc bật giọng tiếng Hàn trong cài đặt thiết bị.',
        );
      } else {
        setSpeechNotice(null);
      }
    };
    checkVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = checkVoices;
    }

    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    setSttSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const filteredChars = useMemo(
    () => HANGUL_CHARS.filter((c) => c.category === hangulCat),
    [hangulCat],
  );

  const composed = useMemo(
    () => composeHangul(iniIdx, medIdx, finIdx),
    [iniIdx, medIdx, finIdx],
  );

  const activePhrase = useMemo(
    () => SPEAKING_PHRASES.find((p) => p.id === selectedPhraseId) || SPEAKING_PHRASES[0],
    [selectedPhraseId],
  );

  const filteredListening = useMemo(
    () =>
      listenMode === 'all'
        ? LISTENING_EXERCISES
        : LISTENING_EXERCISES.filter((e) => e.mode === listenMode),
    [listenMode],
  );

  const activeListening = useMemo(
    () => filteredListening.find((e) => e.id === activeListenId) || filteredListening[0],
    [filteredListening, activeListenId],
  );

  const handlePlayAudio = (text: string, slow = false) => {
    speakKorean(text, {
      slow,
      onError: (msg) => setSpeechNotice(msg),
    });
  };

  const handleSelectChar = (ch: HangulChar) => {
    setSelectedChar(ch);
    markHangulLearned(ch.id);
    const speakText = ch.char.replace(/\s*\(받침\)/, '');
    handlePlayAudio(ch.exampleWord || speakText);
  };

  const startRecording = async () => {
    setMicError(null);
    setRecognizedText(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Trình duyệt không hỗ trợ ghi âm micro (MediaDevices API).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedUrl(url);
        stream.getTracks().forEach((t) => t.stop());
        awardXP(`speak_${activePhrase.id}_${new Date().toISOString().slice(0, 10)}`, 10, 'Luyện phát âm tiếng Hàn');
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError(
        'Không có quyền truy cập micro hoặc thiết bị không có micro. Hãy cấp quyền micro trong trình duyệt để thu âm giọng đọc của bạn.',
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSpeechRecognitionTest = () => {
    setMicError(null);
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      setMicError('Trình duyệt không hỗ trợ nhận diện giọng nói tiếng Hàn (Web Speech Recognition).');
      return;
    }
    try {
      const recognition = new Rec();
      recognition.lang = 'ko-KR';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setRecognizedText(transcript);
        awardXP(`stt_${activePhrase.id}_${new Date().toISOString().slice(0, 10)}`, 10, 'Thử đọc câu tiếng Hàn');
      };
      recognition.onerror = () => {
        setMicError('Không nhận diện được giọng nói rõ ràng. Hãy thử đọc chậm hơn gần micro.');
      };
      recognition.start();
      pushToast({ title: 'Đang lắng nghe tiếng Hàn...', detail: 'Hãy đọc to câu mẫu ngay bây giờ.', tone: 'info' });
    } catch {
      setMicError('Không thể bật nhận diện giọng nói trên trình duyệt này.');
    }
  };

  const handleCheckListening = () => {
    if (!activeListening || selectedOption === null) return;
    setListenSubmitted(true);
    const isCorrect = selectedOption === activeListening.correctIndex;
    speakWordFeedback(activeListening.audioScript, profile.soundEnabled);
    if (isCorrect) {
      markListeningCompleted(activeListening.id);
    }
    setResumePoint({
      tab: 'speaking',
      label: `Luyện nghe: ${activeListening.title}`,
      detail: LISTENING_MODE_LABELS[activeListening.mode],
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">KOREAN SPEAKING & LISTENING</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
            Đọc âm · Bảng chữ cái Hangul · Luyện nghe & nói
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Học phát âm chuẩn ko-KR với tốc độ thường & tốc độ chậm, ghép âm tiết Hangul và luyện nghe 6 cấp độ.
          </p>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap gap-1.5 bg-[var(--km-surface)] p-1.5 rounded-2xl border border-[var(--km-border)]">
          {[
            { id: 'hangul' as const, label: 'Bảng chữ cái Hangul' },
            { id: 'speaking' as const, label: 'Luyện đọc & Thu âm' },
            { id: 'listening' as const, label: 'Luyện nghe 6 cấp độ' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                subTab === t.id
                  ? 'bg-[#268768] text-white'
                  : 'text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {speechNotice && (
        <div className="p-4 rounded-2xl bg-[#FEF9EB] dark:bg-[#352D1E] border border-[#F5E2A8] dark:border-[#6A5730] text-xs sm:text-sm text-[#8A5A10] dark:text-[#F6D37C] flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{speechNotice}</p>
        </div>
      )}

      {/* TAB 1: HANGUL + SYLLABLE COMPOSER + PRONUNCIATION RULES */}
      {subTab === 'hangul' && (
        <div className="space-y-8">
          {/* Category Switcher */}
          <div className="flex flex-wrap gap-2">
            {HANGUL_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setHangulCat(g.id);
                  const first = HANGUL_CHARS.find((c) => c.category === g.id);
                  if (first) setSelectedChar(first);
                }}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  hangulCat === g.id
                    ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#268768] text-[#1E6B52] dark:text-[#86E0C0]'
                    : 'bg-[var(--km-surface)] border border-[var(--km-border)] text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Hangul Grid */}
            <div className="lg:col-span-7 grid grid-cols-3 sm:grid-cols-5 gap-3">
              {filteredChars.map((ch) => {
                const isSelected = selectedChar.id === ch.id;
                const isLearned = profile.learnedHangulIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChar(ch)}
                    className={`min-h-[96px] p-3 rounded-2xl border text-center flex flex-col items-center justify-center gap-1 transition-all ${
                      isSelected
                        ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#268768] shadow-sm'
                        : 'bg-[var(--km-surface)] border-[var(--km-border)] hover:border-[#C3EBDD] dark:hover:border-[#3D7261]'
                    }`}
                  >
                    <span className="font-korean text-2xl font-bold text-[var(--km-text)]">
                      {ch.char.replace(' (받침)', '')}
                    </span>
                    <span className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">{ch.romanization}</span>
                    {isLearned && (
                      <span className="text-[10px] text-[var(--km-text-muted)]">Đã nghe</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Character Detail */}
            <div className="lg:col-span-5 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">{selectedChar.name}</p>
                  <p className="font-korean text-5xl font-bold text-[var(--km-text)] mt-1">
                    {selectedChar.char.replace(' (받침)', '')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SpeakButton
                    id={`hangul_char_${selectedChar.id}`}
                    text={selectedChar.exampleWord}
                    lang="ko-KR"
                    size="sm"
                    tone="mint"
                    label="Nghe"
                  />
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(selectedChar.exampleWord, true)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0] text-xs font-semibold"
                  >
                    Chậm
                  </button>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <p>
                  <span className="font-semibold text-[var(--km-text)]">Phiên âm: </span>
                  <span className="font-mono text-[#1E6B52] dark:text-[#86E0C0]">{selectedChar.romanization}</span>
                </p>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[var(--km-text-muted)] leading-relaxed">{selectedChar.vietnameseSound}</p>
                  <SpeakButton
                    id={`hangul_tip_vi_${selectedChar.id}`}
                    text={`${selectedChar.vietnameseSound}. Cách viết: ${selectedChar.strokeTip}`}
                    lang="vi-VN"
                    size="xs"
                    tone="neutral"
                    title="Đọc hướng dẫn phát âm & cách viết (tiếng Việt)"
                  />
                </div>
                <p className="text-xs text-[var(--km-text-muted)]">Cách viết: {selectedChar.strokeTip}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#EFFAF6]/70 dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C] flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#1E6B52] dark:text-[#86E0C0] font-semibold">Từ ví dụ minh họa</p>
                  <p className="font-korean text-xl font-bold text-[var(--km-text)]">
                    {selectedChar.exampleWord}{' '}
                    <span className="text-sm font-normal text-[var(--km-text-muted)]">
                      ({selectedChar.exampleRoman})
                    </span>
                  </p>
                  <p className="text-sm text-[var(--km-text-muted)]">{selectedChar.exampleMeaning}</p>
                </div>
                <SpeakButton
                  id={`hangul_ex_${selectedChar.id}`}
                  text={selectedChar.exampleWord}
                  lang="ko-KR"
                  size="sm"
                  tone="mint"
                  title="Nghe từ ví dụ"
                />
              </div>
            </div>
          </div>

          {/* Interactive Syllable Composer */}
          <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--km-text)]">
                Thực hành ghép âm tiết Hangul (초성 + 중성 + 종성)
              </h2>
              <p className="text-sm text-[var(--km-text-muted)]">
                Chọn phụ âm đầu, nguyên âm giữa và phụ âm cuối (Batchim) để ghép thành chữ hoàn chỉnh và nghe âm đọc ngay.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-4 bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C] rounded-3xl p-6 text-center space-y-3">
                <p className="font-korean text-7xl font-bold text-[var(--km-text)]">{composed.syllable}</p>
                <p className="text-sm font-mono font-semibold text-[#1E6B52] dark:text-[#86E0C0]">
                  [{composed.romanization}]
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <SpeakButton
                    id="hangul_composed_syllable"
                    text={composed.syllable}
                    lang="ko-KR"
                    size="sm"
                    tone="mint"
                    label="Đọc âm tiết"
                  />
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(composed.syllable, true)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--km-surface)] border border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0] text-xs font-semibold"
                  >
                    Nghe chậm
                  </button>
                </div>
              </div>

              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">1. Phụ âm đầu (초성)</label>
                  <div className="mt-2 grid grid-cols-5 gap-1.5 max-h-44 overflow-y-auto p-1">
                    {INITIAL_CONSONANTS.map((c, idx) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setIniIdx(idx)}
                        className={`h-10 rounded-xl font-korean font-bold text-base border transition-colors ${
                          iniIdx === idx
                            ? 'bg-[#268768] border-[#268768] text-white'
                            : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">2. Nguyên âm (중성)</label>
                  <div className="mt-2 grid grid-cols-5 gap-1.5 max-h-44 overflow-y-auto p-1">
                    {MEDIAL_VOWELS.map((v, idx) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setMedIdx(idx)}
                        className={`h-10 rounded-xl font-korean font-bold text-base border transition-colors ${
                          medIdx === idx
                            ? 'bg-[#D94F7E] border-[#D94F7E] text-white'
                            : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">3. Batchim (종성)</label>
                  <div className="mt-2 grid grid-cols-5 gap-1.5 max-h-44 overflow-y-auto p-1">
                    {FINAL_CONSONANTS.slice(0, 15).map((f, idx) => (
                      <button
                        key={f || 'none'}
                        type="button"
                        onClick={() => setFinIdx(idx)}
                        className={`h-10 rounded-xl font-korean font-bold text-sm border transition-colors ${
                          finIdx === idx
                            ? 'bg-[#7658CA] border-[#7658CA] text-white'
                            : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                        }`}
                      >
                        {f || 'Ø'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pronunciation Rules */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[var(--km-text)]">Quy tắc phát âm tiếng Hàn cơ bản</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PRONUNCIATION_RULES.map((rule) => (
                <div key={rule.id} className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[var(--km-text)]">{rule.title}</h3>
                    <span className="font-korean text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">
                      {rule.koreanTitle}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[#5B3E96] dark:text-[#CFC0FA] bg-[#F5F2FD] dark:bg-[#2A233A] px-3 py-1.5 rounded-xl">
                    {rule.formula}
                  </p>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-[var(--km-text-muted)] leading-relaxed">{rule.summaryVi}</p>
                    <SpeakButton
                      id={`hangul_rule_vi_${rule.id}`}
                      text={rule.summaryVi}
                      lang="auto"
                      size="xs"
                      tone="neutral"
                      title="Đọc giải thích quy tắc phát âm"
                    />
                  </div>
                  <div className="space-y-2 pt-1">
                    {rule.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-xs"
                      >
                        <div>
                          <span className="font-korean font-bold text-[var(--km-text)]">{ex.written}</span>
                          <span className="mx-1.5 text-[var(--km-text-muted)]">→</span>
                          <span className="font-korean font-bold text-[#1E6B52] dark:text-[#86E0C0]">[{ex.spoken}]</span>
                          <span className="ml-2 text-[var(--km-text-muted)]">({ex.meaningVi})</span>
                        </div>
                        <SpeakButton
                          id={`hangul_rule_ex_${rule.id}_${i}`}
                          text={ex.written}
                          lang="ko-KR"
                          size="xs"
                          tone="mint"
                          title={`Nghe ${ex.written}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SPEAKING & RECORDING */}
      {subTab === 'speaking' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--km-border)] text-xs font-semibold text-[var(--km-text)]">
              Chọn từ hoặc câu để luyện phát âm
            </div>
            <div className="divide-y divide-[var(--km-border)]">
              {SPEAKING_PHRASES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPhraseId(p.id);
                    setRecordedUrl(null);
                    setRecognizedText(null);
                  }}
                  className={`w-full text-left p-4 transition-colors ${
                    p.id === activePhrase.id
                      ? 'bg-[#EFFAF6] dark:bg-[#1E332C]'
                      : 'hover:bg-[var(--km-surface-alt)]'
                  }`}
                >
                  <p className="font-korean text-base font-bold text-[var(--km-text)]">{p.korean}</p>
                  <p className="text-xs text-[var(--km-text-muted)] mt-0.5">{p.vietnamese}</p>
                  <p className="text-[11px] text-[var(--km-text-muted)] mt-0.5">{LEVEL_LABELS[p.level]}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">
                {LEVEL_LABELS[activePhrase.level]} · Luyện đọc theo mẫu
              </p>
              <h2 className="font-korean text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
                {activePhrase.korean}
              </h2>
              <p className="text-sm text-[var(--km-text-muted)]">{activePhrase.romanization}</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-base font-semibold text-[var(--km-text)]">{activePhrase.vietnamese}</p>
                <SpeakButton
                  id={`speaking_phrase_vi_${activePhrase.id}`}
                  text={activePhrase.vietnamese}
                  lang="vi-VN"
                  size="xs"
                  tone="neutral"
                  title="Đọc nghĩa tiếng Việt"
                />
              </div>
              <div className="text-xs text-[var(--km-text-muted)] bg-[var(--km-surface-alt)] border border-[var(--km-border)] p-3 rounded-xl flex items-start justify-between gap-2">
                <span>Mẹo phát âm: {activePhrase.pronunciationTip}</span>
                <SpeakButton
                  id={`speaking_tip_${activePhrase.id}`}
                  text={activePhrase.pronunciationTip}
                  lang="auto"
                  size="xs"
                  tone="neutral"
                  title="Đọc mẹo phát âm"
                />
              </div>
            </div>

            {/* Step 1: Listen to Model */}
            <div className="flex flex-wrap gap-2.5">
              <SpeakButton
                id={`speaking_phrase_ko_${activePhrase.id}`}
                text={activePhrase.korean}
                lang="ko-KR"
                size="md"
                tone="mint"
                label="Nghe giọng mẫu"
              />
              <button
                type="button"
                onClick={() => handlePlayAudio(activePhrase.korean, true)}
                className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0] text-sm font-semibold flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Nghe chậm (0.65x)</span>
              </button>
            </div>

            {/* Step 2: Record & Compare */}
            <div className="p-5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] space-y-4">
              <p className="text-sm font-bold text-[var(--km-text)]">
                Tự ghi âm và nghe lại để so sánh với giọng mẫu
              </p>

              <div className="flex flex-wrap gap-2.5">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#D94F7E] hover:bg-[#C23E6B] text-white text-sm font-semibold flex items-center gap-2"
                  >
                    <Mic className="w-4 h-4" />
                    <span>Bắt đầu ghi âm</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#2E2429] dark:bg-white dark:text-[#18151C] text-white text-sm font-semibold flex items-center gap-2"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>Dừng ghi âm</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSpeechRecognitionTest}
                  disabled={!sttSupported}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#F5F2FD] dark:bg-[#2A233A] border border-[#DDD3F8] dark:border-[#514378] text-[#5B3E96] dark:text-[#D5C6FC] text-sm font-semibold disabled:opacity-50"
                >
                  Thử nhận diện chữ tiếng Hàn
                </button>
              </div>

              {!sttSupported && (
                <p className="text-xs text-[var(--km-text-muted)]">
                  Lưu ý: Trình duyệt hiện tại chưa hỗ trợ Web Speech Recognition (ko-KR). Bạn vẫn có thể ghi âm và nghe lại bản thu của mình bên trên.
                </p>
              )}

              {micError && (
                <div className="p-3 rounded-xl bg-[#FDF2F5] dark:bg-[#3A232E] border border-[#F5D0DC] dark:border-[#6A394D] text-xs text-[#9D2B54] dark:text-[#F6A5C0]">
                  {micError}
                </div>
              )}

              {recordedUrl && (
                <div className="space-y-2 pt-2 border-t border-[var(--km-border)]">
                  <p className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">
                    Bản ghi của bạn — hãy nghe lại và đối chiếu với giọng mẫu:
                  </p>
                  <audio controls src={recordedUrl} className="w-full h-10" />
                </div>
              )}

              {recognizedText !== null && (
                <div className="p-3.5 rounded-xl bg-[var(--km-surface)] border border-[#DDD3F8] dark:border-[#514378] space-y-1 text-xs">
                  <p className="text-[var(--km-text-muted)]">Nội dung hệ thống nhận diện được:</p>
                  <p className="font-korean text-base font-bold text-[var(--km-text)]">
                    “{recognizedText || '(Không nghe rõ)'}”
                  </p>
                  <p className="text-[var(--km-text-muted)]">
                    Lưu ý trung thực: Công cụ nhận diện giọng nói chỉ chuyển đổi âm thanh sang văn bản tham khảo, không đánh giá độ chuẩn ngữ âm chuyên sâu như giáo viên.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 6-MODE LISTENING COMPREHENSION */}
      {subTab === 'listening' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setListenMode('all')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold ${
                listenMode === 'all'
                  ? 'bg-[#268768] text-white'
                  : 'bg-[var(--km-surface)] border border-[var(--km-border)] text-[var(--km-text-muted)]'
              }`}
            >
              Tất cả bài nghe
            </button>
            {(Object.keys(LISTENING_MODE_LABELS) as ListeningExercise['mode'][]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setListenMode(m);
                  const first = LISTENING_EXERCISES.find((e) => e.mode === m);
                  if (first) {
                    setActiveListenId(first.id);
                    setSelectedOption(null);
                    setListenSubmitted(false);
                    setShowScript(false);
                  }
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  listenMode === m
                    ? 'bg-[#268768] text-white'
                    : 'bg-[var(--km-surface)] border border-[var(--km-border)] text-[var(--km-text-muted)]'
                }`}
              >
                {LISTENING_MODE_LABELS[m]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl overflow-hidden divide-y divide-[var(--km-border)]">
              {filteredListening.map((ex) => {
                const done = profile.completedListeningIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setActiveListenId(ex.id);
                      setSelectedOption(null);
                      setListenSubmitted(false);
                      setShowScript(false);
                    }}
                    className={`w-full text-left p-4 transition-colors flex items-start justify-between gap-2 ${
                      ex.id === activeListening?.id
                        ? 'bg-[#EFFAF6] dark:bg-[#1E332C]'
                        : 'hover:bg-[var(--km-surface-alt)]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">
                        {LISTENING_MODE_LABELS[ex.mode]} · {LEVEL_LABELS[ex.level]}
                      </p>
                      <p className="text-sm font-bold text-[var(--km-text)] mt-0.5">{ex.title}</p>
                    </div>
                    {done && <CheckCircle2 className="w-4 h-4 text-[#268768] dark:text-[#86E0C0] shrink-0 mt-1" />}
                  </button>
                );
              })}
            </div>

            {activeListening && (
              <div className="lg:col-span-8 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">
                      {LISTENING_MODE_LABELS[activeListening.mode]} · {LEVEL_LABELS[activeListening.level]}
                    </p>
                    <h2 className="text-xl font-bold text-[var(--km-text)]">{activeListening.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <SpeakButton
                      id={`listening_audio_${activeListening.id}`}
                      text={activeListening.audioScript}
                      lang="ko-KR"
                      size="md"
                      tone="mint"
                      label="Phát audio"
                    />
                    <button
                      type="button"
                      onClick={() => handlePlayAudio(activeListening.audioScript, true)}
                      className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0] text-sm font-semibold"
                    >
                      Nghe chậm
                    </button>
                  </div>
                </div>

                {/* Question */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-base font-bold text-[var(--km-text)]">{activeListening.question}</p>
                    <SpeakButton
                      id={`listening_q_${activeListening.id}`}
                      text={activeListening.question}
                      lang="vi-VN"
                      size="xs"
                      tone="neutral"
                      title="Đọc câu hỏi (tiếng Việt)"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {activeListening.options.map((opt, idx) => {
                      const isPicked = selectedOption === idx;
                      const isCorrect = idx === activeListening.correctIndex;
                      let cls =
                        'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)] hover:border-[#268768]';
                      if (listenSubmitted) {
                        if (isCorrect)
                          cls =
                            'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#268768] text-[#1E6B52] dark:text-[#86E0C0] font-semibold';
                        else if (isPicked)
                          cls =
                            'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#D94F7E] text-[#9D2B54] dark:text-[#F6A5C0]';
                      } else if (isPicked) {
                        cls =
                          'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#268768] text-[#1E6B52] dark:text-[#86E0C0] font-semibold';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={listenSubmitted}
                          onClick={() => setSelectedOption(idx)}
                          className={`w-full text-left min-h-[46px] px-4 py-3 rounded-2xl border text-sm transition-colors ${cls}`}
                        >
                          {idx + 1}. {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {!listenSubmitted ? (
                    <button
                      type="button"
                      disabled={selectedOption === null}
                      onClick={handleCheckListening}
                      className="min-h-[44px] px-5 py-2 rounded-2xl bg-[#268768] text-white text-sm font-semibold disabled:opacity-50"
                    >
                      Kiểm tra đáp án
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOption(null);
                        setListenSubmitted(false);
                      }}
                      className="min-h-[44px] px-5 py-2 rounded-2xl border border-[var(--km-border)] text-sm font-semibold text-[var(--km-text)]"
                    >
                      Làm lại bài này
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowScript((s) => !s)}
                    className="min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-xs font-semibold text-[var(--km-text-muted)]"
                  >
                    {showScript ? 'Ẩn lời thoại & dịch nghĩa' : 'Xem lời thoại & dịch nghĩa'}
                  </button>
                </div>

                {listenSubmitted && (
                  <div
                    className={`p-4 rounded-2xl border text-sm space-y-1 ${
                      selectedOption === activeListening.correctIndex
                        ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0]'
                        : 'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0]'
                    }`}
                  >
                    <p className="font-bold">
                      {selectedOption === activeListening.correctIndex
                        ? '정답! Chính xác! (+15 XP)'
                        : '다시 해봐요! Hãy thử lại nhé!'}
                    </p>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[var(--km-text)]">{activeListening.explanationVi}</p>
                      <SpeakButton
                        id={`listening_explain_${activeListening.id}`}
                        text={activeListening.explanationVi}
                        lang="auto"
                        size="xs"
                        tone="mint"
                        title="Đọc giải thích"
                      />
                    </div>
                  </div>
                )}

                {showScript && (
                  <div className="p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] space-y-2.5 text-sm">
                    <p className="text-xs font-semibold text-[var(--km-text-muted)]">Nội dung bài nghe (Script)</p>
                    {activeListening.speakerLines ? (
                      activeListening.speakerLines.map((line, i) => (
                        <div key={i} className="flex items-start justify-between gap-2 pb-1.5 border-b border-[var(--km-border)] last:border-none last:pb-0">
                          <div className="space-y-0.5">
                            <p className="font-korean font-semibold text-[var(--km-text)]">
                              {line.speaker}: {line.text}
                            </p>
                            <p className="text-xs text-[var(--km-text-muted)]">{line.vi}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <SpeakButton
                              id={`listening_line_ko_${activeListening.id}_${i}`}
                              text={line.text}
                              lang="ko-KR"
                              size="xs"
                              tone="mint"
                              title="Đọc lời thoại tiếng Hàn"
                            />
                            <SpeakButton
                              id={`listening_line_vi_${activeListening.id}_${i}`}
                              text={line.vi}
                              lang="vi-VN"
                              size="xs"
                              tone="neutral"
                              title="Đọc nghĩa tiếng Việt"
                            />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-korean font-semibold text-[var(--km-text)]">
                            {activeListening.audioScript}
                          </p>
                          <SpeakButton
                            id={`listening_script_ko_${activeListening.id}`}
                            text={activeListening.audioScript}
                            lang="ko-KR"
                            size="xs"
                            tone="mint"
                            title="Đọc đoạn văn tiếng Hàn"
                          />
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs text-[var(--km-text-muted)]">Dịch nghĩa: {activeListening.translationVi}</p>
                          <SpeakButton
                            id={`listening_script_vi_${activeListening.id}`}
                            text={activeListening.translationVi}
                            lang="vi-VN"
                            size="xs"
                            tone="neutral"
                            title="Đọc bản dịch tiếng Việt"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
