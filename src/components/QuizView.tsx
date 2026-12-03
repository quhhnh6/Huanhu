import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Home,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { generateQuizQuestions } from '../data/quizzesAndExams';
import {
  LEVEL_LABELS,
  TOPIC_LABELS,
  type LevelId,
  type QuizQuestion,
  type QuizQuestionType,
  type TopicId,
} from '../types/korean';
import { launchPastelConfetti } from '../utils/confetti';
import { speakKorean, speakWordFeedback } from '../utils/soundEngine';
import { SpeakButton } from './SpeakButton';

function getQuizSpokenKorean(q: QuizQuestion, pickedIdx?: number): string {
  if (q.audioText) return q.audioText;
  if (q.correctSentence) return q.correctSentence;
  const correctIdx = q.correctIndex ?? 0;
  if ((q.type === 'fill_blank' || q.type === 'grammar_choice') && q.koreanPrompt) {
    const ans = q.options?.[correctIdx] || '';
    return q.koreanPrompt.replace(/\(\s*\)|_+/g, ans);
  }
  if (q.koreanPrompt) return q.koreanPrompt;
  if (q.options && q.options.length > 0) {
    const chosen =
      (q.type === 'vi_to_ko' || q.type === 'usage_choice') &&
      pickedIdx !== undefined &&
      q.options[pickedIdx]
        ? q.options[pickedIdx]
        : q.options[correctIdx] || '';
    if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(chosen)) {
      return chosen;
    }
  }
  if (q.readingPassage) {
    return q.readingPassage.split(/[.!?]/)[0] || q.readingPassage;
  }
  return '';
}

const QUIZ_TYPE_LABELS: { id: QuizQuestionType; label: string }[] = [
  { id: 'ko_to_vi', label: '1. Chọn nghĩa đúng của từ Hàn' },
  { id: 'vi_to_ko', label: '2. Chọn từ Hàn theo nghĩa Việt' },
  { id: 'fill_blank', label: '3. Điền từ còn thiếu' },
  { id: 'grammar_choice', label: '4. Chọn ngữ pháp đúng' },
  { id: 'sentence_order', label: '5. Sắp xếp từ thành câu' },
  { id: 'usage_choice', label: '6. Chọn cách sử dụng đúng' },
  { id: 'listening_mcq', label: '7. Nghe âm thanh chọn đáp án' },
  { id: 'reading_comprehension', label: '8. Đọc câu & trả lời câu hỏi' },
  { id: 'error_spotting', label: '9. Tìm lỗi sai' },
  { id: 'matching_pairs', label: '10. Ghép từ với nghĩa' },
];

type QuizPhase = 'setup' | 'playing' | 'summary';

interface AnswerRecord {
  selectedOption?: number;
  builtSentence?: string;
  matchedCorrect?: boolean;
  isCorrect: boolean;
}

export const QuizView: React.FC = () => {
  const {
    profile,
    allVocabulary,
    recordQuizResult,
    setActiveTab,
    quizLaunchSeed,
    clearQuizLaunchSeed,
    setResumePoint,
  } = useLearning();

  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [level, setLevel] = useState<LevelId>(profile.currentLevel);
  const [topic, setTopic] = useState<TopicId | 'all'>('all');
  const [selectedTypes, setSelectedTypes] = useState<QuizQuestionType[]>([
    'ko_to_vi',
    'vi_to_ko',
    'fill_blank',
    'grammar_choice',
    'sentence_order',
    'usage_choice',
    'listening_mcq',
    'reading_comprehension',
    'error_spotting',
    'matching_pairs',
  ]);
  const [questionCount, setQuestionCount] = useState<5 | 10 | 20 | 30>(10);
  const [timedMode, setTimedMode] = useState(false);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>({});
  const [tileOrder, setTileOrder] = useState<string[]>([]);
  const [matchLeftId, setMatchLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState(0);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [aiExplain, setAiExplain] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState(false);

  const startQuiz = (customQuestions?: QuizQuestion[], seedWordId?: string) => {
    const generated =
      customQuestions ||
      generateQuizQuestions({
        vocabulary: allVocabulary,
        level,
        topic,
        types: selectedTypes.length > 0 ? selectedTypes : ['ko_to_vi', 'vi_to_ko'],
        count: questionCount,
        seedWordId,
      });

    setQuestions(generated);
    setCurrentIdx(0);
    setAnswers({});
    setTileOrder([]);
    setMatchLeftId(null);
    setMatchedIds([]);
    setMatchMistakes(0);
    setElapsedSec(0);
    setTimeLeftSec(generated.length * 30);
    setAiExplain({});
    setPhase('playing');
    setResumePoint({
      tab: 'quiz',
      label: `Quiz ${generated.length} câu (${LEVEL_LABELS[level]})`,
      detail: 'Đang làm bài kiểm tra tương tác',
      updatedAt: Date.now(),
    });
  };

  // Auto-launch when navigated from Dictionary "Tạo bài kiểm tra"
  useEffect(() => {
    if (quizLaunchSeed) {
      if (quizLaunchSeed.level) setLevel(quizLaunchSeed.level);
      if (quizLaunchSeed.topic) setTopic(quizLaunchSeed.topic);
      const qs = generateQuizQuestions({
        vocabulary: allVocabulary,
        level: quizLaunchSeed.level || profile.currentLevel,
        topic: quizLaunchSeed.topic || 'all',
        types: ['ko_to_vi', 'vi_to_ko', 'listening_mcq', 'fill_blank', 'grammar_choice'],
        count: 5,
        seedWordId: quizLaunchSeed.wordId,
      });
      clearQuizLaunchSeed();
      startQuiz(qs, quizLaunchSeed.wordId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizLaunchSeed]);

  // Timer tick while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (timedMode) {
        setTimeLeftSec((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            finishQuiz();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timedMode, questions.length]);

  const activeQ = questions[currentIdx];
  const activeAnswer = activeQ ? answers[activeQ.id] : undefined;

  // Reset per-question interactive state on navigation
  useEffect(() => {
    setTileOrder([]);
    setMatchLeftId(null);
    setMatchedIds([]);
    setMatchMistakes(0);
  }, [currentIdx]);

  const finishQuiz = (overrideAnswers?: Record<string, AnswerRecord>) => {
    const finalAns = overrideAnswers || answers;
    const total = questions.length;
    const correct = questions.filter((q) => finalAns[q.id]?.isCorrect).length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    const xpEarned = Math.max(10, correct * 10 + (accuracy >= 80 ? 20 : 0));

    recordQuizResult({
      id: `quiz_${Date.now()}`,
      dateIso: new Date().toISOString(),
      level,
      topic,
      totalQuestions: total,
      correctCount: correct,
      accuracy,
      durationSec: elapsedSec,
      xpEarned,
    });

    speakWordFeedback(accuracy >= 60 ? '잘했어요!' : '수고했어요!', profile.soundEnabled);
    if (accuracy >= 60) {
      launchPastelConfetti(profile.reducedMotion);
    }
    setPhase('summary');
  };

  const submitMcq = (optIdx: number) => {
    if (!activeQ || activeAnswer) return;
    const isCorrect = optIdx === activeQ.correctIndex;
    speakWordFeedback(getQuizSpokenKorean(activeQ, optIdx), profile.soundEnabled);
    setAnswers((prev) => ({
      ...prev,
      [activeQ.id]: { selectedOption: optIdx, isCorrect },
    }));
  };

  const submitSentenceOrder = () => {
    if (!activeQ || activeAnswer || !activeQ.correctSentence) return;
    const built = tileOrder.join(' ').trim();
    const isCorrect = built === activeQ.correctSentence.trim();
    speakWordFeedback(activeQ.correctSentence, profile.soundEnabled);
    setAnswers((prev) => ({
      ...prev,
      [activeQ.id]: { builtSentence: built, isCorrect },
    }));
  };

  const shuffledRightPairs = useMemo(() => {
    if (!activeQ?.matchingPairs) return [];
    return [...activeQ.matchingPairs].sort((a, b) => a.vietnamese.localeCompare(b.vietnamese));
  }, [activeQ]);

  const handleMatchRightClick = (rightId: string) => {
    if (!activeQ?.matchingPairs || !matchLeftId || activeAnswer) return;
    if (matchLeftId === rightId) {
      const nextMatched = [...matchedIds, rightId];
      setMatchedIds(nextMatched);
      setMatchLeftId(null);
      const matchedPair = activeQ.matchingPairs.find((p) => p.id === rightId);
      if (matchedPair) {
        speakWordFeedback(matchedPair.korean, profile.soundEnabled);
      }

      if (nextMatched.length === activeQ.matchingPairs.length) {
        const isCorrect = matchMistakes <= 1;
        setAnswers((prev) => ({
          ...prev,
          [activeQ.id]: { matchedCorrect: isCorrect, isCorrect },
        }));
      }
    } else {
      setMatchMistakes((m) => m + 1);
      const pickedPair = activeQ.matchingPairs.find((p) => p.id === matchLeftId);
      if (pickedPair) {
        speakWordFeedback(pickedPair.korean, profile.soundEnabled);
      }
      setMatchLeftId(null);
    }
  };

  const handleExplainWrongWithAI = async (q: QuizQuestion, userAnsText: string, correctAnsText: string) => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'explain_mistake',
          payload: {
            level: LEVEL_LABELS[q.level],
            question: `${q.promptVi} ${q.koreanPrompt || ''}`,
            userAnswer: userAnsText,
            correctAnswer: correctAnsText,
          },
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      setAiExplain((prev) => ({
        ...prev,
        [q.id]: data.text || `Giải thích nội bộ: ${q.explanationVi}`,
      }));
    } catch {
      setAiExplain((prev) => ({
        ...prev,
        [q.id]: `Giải thích nội bộ: ${q.explanationVi}`,
      }));
    } finally {
      setAiLoading(false);
    }
  };

  const toggleType = (id: QuizQuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id],
    );
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // SETUP SCREEN
  if (phase === 'setup') {
    return (
      <div className="space-y-6 pb-10">
        <div>
          <p className="text-xs font-semibold text-[#8A5A10] dark:text-[#F6D37C]">KOREAN QUIZ</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
            Kiểm tra kiến thức tương tác 10 dạng bài
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Tùy chỉnh trình độ, chủ đề, số câu hỏi và chế độ đếm giờ trên kho {allVocabulary.length.toLocaleString('vi-VN')} từ vựng.
          </p>
        </div>

        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-semibold text-[var(--km-text-muted)]">Trình độ</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as LevelId)}
                className="w-full h-11 mt-1.5 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm font-medium text-[var(--km-text)]"
              >
                {(Object.keys(LEVEL_LABELS) as LevelId[]).map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABELS[l]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--km-text-muted)]">Chủ đề</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as TopicId | 'all')}
                className="w-full h-11 mt-1.5 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm font-medium text-[var(--km-text)]"
              >
                <option value="all">Tất cả chủ đề</option>
                {(Object.keys(TOPIC_LABELS) as TopicId[]).map((t) => (
                  <option key={t} value={t}>
                    {TOPIC_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--km-text-muted)]">Số lượng câu hỏi</label>
              <div className="grid grid-cols-4 gap-1.5 mt-1.5">
                {([5, 10, 20, 30] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`h-11 rounded-xl text-sm font-bold border transition-colors ${
                      questionCount === cnt
                        ? 'bg-[#C6891B] border-[#C6891B] text-white'
                        : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--km-text-muted)]">Chế độ thời gian</label>
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                <button
                  type="button"
                  onClick={() => setTimedMode(false)}
                  className={`h-11 rounded-xl text-xs font-semibold border ${
                    !timedMode
                      ? 'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#C6891B] text-[#8A5A10] dark:text-[#F6D37C]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                  }`}
                >
                  Không giới hạn
                </button>
                <button
                  type="button"
                  onClick={() => setTimedMode(true)}
                  className={`h-11 rounded-xl text-xs font-semibold border ${
                    timedMode
                      ? 'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#C6891B] text-[#8A5A10] dark:text-[#F6D37C]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                  }`}
                >
                  Đếm ngược
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--km-text-muted)]">
                Chọn dạng câu hỏi ({selectedTypes.length}/10 dạng đang bật)
              </label>
              <button
                type="button"
                onClick={() => setSelectedTypes(QUIZ_TYPE_LABELS.map((x) => x.id))}
                className="text-xs font-semibold text-[#8A5A10] dark:text-[#F6D37C] hover:underline"
              >
                Chọn tất cả
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {QUIZ_TYPE_LABELS.map((qt) => {
                const active = selectedTypes.includes(qt.id);
                return (
                  <button
                    key={qt.id}
                    type="button"
                    onClick={() => toggleType(qt.id)}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-left text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#D99B26] text-[#8A5A10] dark:text-[#F6D37C]'
                        : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                    }`}
                  >
                    {qt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => startQuiz()}
              className="min-h-[48px] px-7 py-3 rounded-2xl bg-[#C6891B] hover:bg-[#AC7513] text-white text-sm font-bold transition-colors"
            >
              Bắt đầu làm bài ({questionCount} câu)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // SUMMARY SCREEN
  if (phase === 'summary') {
    const total = questions.length;
    const correctList = questions.filter((q) => answers[q.id]?.isCorrect);
    const wrongList = questions.filter((q) => !answers[q.id]?.isCorrect);
    const accuracy = total > 0 ? Math.round((correctList.length / total) * 100) : 0;
    const weakTopics = Array.from(new Set(wrongList.map((q) => TOPIC_LABELS[q.topic])));

    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-10">
        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <p className="text-xs font-semibold text-[#8A5A10] dark:text-[#F6D37C]">KẾT QUẢ KIỂM TRA</p>
          <h1 className="text-3xl font-bold text-[var(--km-text)] font-mono tabular-nums">
            {correctList.length} / {total} câu đúng ({accuracy}%)
          </h1>
          <p className="text-sm text-[var(--km-text-muted)]">
            {accuracy >= 80
              ? 'Xuất sắc! Bạn đã nắm rất vững phần kiến thức này!'
              : 'Rất tốt! Hãy ôn lại các câu chưa đúng bên dưới để ghi nhớ sâu hơn nhé.'}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-left">
            <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
              <p className="text-xs text-[var(--km-text-muted)]">Tổng số câu</p>
              <p className="text-lg font-bold font-mono tabular-nums text-[var(--km-text)]">{total}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C]">
              <p className="text-xs text-[#1E6B52] dark:text-[#86E0C0]">Câu đúng</p>
              <p className="text-lg font-bold text-[#1E6B52] dark:text-[#86E0C0] font-mono tabular-nums">{correctList.length}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FDF2F5] dark:bg-[#3A232E] border border-[#F5D0DC] dark:border-[#6A394D]">
              <p className="text-xs text-[#9D2B54] dark:text-[#F6A5C0]">Câu sai / bỏ qua</p>
              <p className="text-lg font-bold text-[#9D2B54] dark:text-[#F6A5C0] font-mono tabular-nums">{wrongList.length}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F5F2FD] dark:bg-[#2A233A] border border-[#DDD3F8] dark:border-[#514378]">
              <p className="text-xs text-[#5B3E96] dark:text-[#CFC0FA]">Thời gian</p>
              <p className="text-lg font-bold text-[#5B3E96] dark:text-[#CFC0FA] font-mono tabular-nums">
                {formatTimer(elapsedSec)}
              </p>
            </div>
          </div>

          {weakTopics.length > 0 && (
            <p className="text-xs text-[var(--km-text-muted)] pt-1">
              Nội dung cần ôn thêm: <strong className="text-[var(--km-text)]">{weakTopics.join(', ')}</strong>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => startQuiz()}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#C6891B] text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Làm lại</span>
            </button>
            {wrongList.length > 0 && (
              <button
                type="button"
                onClick={() => startQuiz(wrongList)}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#FDF2F5] dark:bg-[#3A232E] border border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0] text-sm font-semibold"
              >
                Ôn {wrongList.length} câu sai
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--km-surface)] border border-[var(--km-border)] text-[var(--km-text)] text-sm font-semibold"
            >
              Chọn bài khác
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-[var(--km-text-muted)] text-sm font-semibold flex items-center gap-1.5"
            >
              <Home className="w-4 h-4" />
              <span>Trang chủ</span>
            </button>
          </div>
        </div>

        {/* Wrong Questions Review */}
        {wrongList.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[var(--km-text)]">Danh sách câu sai & lời giải</h2>
            {wrongList.map((q) => {
              const rec = answers[q.id];
              const correctLabel =
                q.correctSentence ||
                (q.options && q.correctIndex !== undefined ? q.options[q.correctIndex] : 'Hoàn thành ghép cặp');
              const userLabel =
                rec?.builtSentence ||
                (q.options && rec?.selectedOption !== undefined ? q.options[rec.selectedOption] : 'Chưa trả lời');
              return (
                <div key={q.id} className="bg-[var(--km-surface)] border border-[#F5D0DC] dark:border-[#6A394D] rounded-3xl p-5 space-y-2.5">
                  <p className="text-sm font-bold text-[var(--km-text)]">{q.promptVi}</p>
                  {q.koreanPrompt && (
                    <p className="font-korean text-lg font-semibold text-[#5B3E96] dark:text-[#CFC0FA]">{q.koreanPrompt}</p>
                  )}
                  <div className="text-xs space-y-1">
                    <p className="text-[#9D2B54] dark:text-[#F6A5C0]">Bạn chọn: {userLabel}</p>
                    <p className="text-[#1E6B52] dark:text-[#86E0C0] font-semibold">Đáp án đúng: {correctLabel}</p>
                    <p className="text-[var(--km-text-muted)] pt-1">Giải thích: {q.explanationVi}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // PLAYING SCREEN
  if (!activeQ) return null;
  const progressPct = Math.round(((currentIdx + 1) / questions.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      {/* Top Progress Bar */}
      <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-[#8A5A10] dark:text-[#F6D37C]">
            Câu {currentIdx + 1} / {questions.length} · {TOPIC_LABELS[activeQ.topic]}
          </span>
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span className="flex items-center gap-1 text-[var(--km-text-muted)]">
              <Clock className="w-3.5 h-3.5" />
              {timedMode ? `Còn ${formatTimer(timeLeftSec)}` : formatTimer(elapsedSec)}
            </span>
            <button
              type="button"
              onClick={() => finishQuiz()}
              className="px-3 py-1 rounded-lg bg-[#D94F7E] text-white font-sans font-semibold"
            >
              Nộp bài
            </button>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--km-surface-alt)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#C6891B] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <p className="text-base sm:text-lg font-bold text-[var(--km-text)]">{activeQ.promptVi}</p>
            <SpeakButton
              id={`quiz_prompt_${activeQ.id}`}
              text={activeQ.promptVi}
              lang="vi-VN"
              size="xs"
              tone="neutral"
              title="Đọc câu hỏi (tiếng Việt)"
            />
          </div>

          {activeQ.readingPassage && (
            <div className="p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] font-korean text-base leading-relaxed text-[var(--km-text)] flex items-start justify-between gap-3">
              <span>{activeQ.readingPassage}</span>
              <SpeakButton
                id={`quiz_passage_${activeQ.id}`}
                text={activeQ.readingPassage}
                lang="ko-KR"
                size="sm"
                tone="butter"
                title="Đọc đoạn văn tiếng Hàn"
              />
            </div>
          )}

          {activeQ.koreanPrompt && (
            <div className="p-5 rounded-2xl bg-[#FEF9EB]/60 dark:bg-[#352D1E] border border-[#F5E2A8] dark:border-[#6A5730] flex items-center justify-between gap-3">
              <p className="font-korean text-2xl sm:text-3xl font-bold text-[var(--km-text)] text-center flex-1">
                {activeQ.koreanPrompt}
              </p>
              <SpeakButton
                id={`quiz_koprompt_${activeQ.id}`}
                text={activeQ.koreanPrompt}
                lang="ko-KR"
                size="sm"
                tone="butter"
                title="Đọc câu / từ tiếng Hàn"
              />
            </div>
          )}

          {activeQ.audioText && (
            <div className="flex flex-wrap items-center gap-3">
              <SpeakButton
                id={`quiz_audio_${activeQ.id}`}
                text={activeQ.audioText}
                lang="ko-KR"
                size="md"
                tone="mint"
                label="Nghe câu hỏi"
              />
              <button
                type="button"
                onClick={() => speakKorean(activeQ.audioText!, { slow: true })}
                className="min-h-[42px] px-4 py-2 rounded-2xl bg-[var(--km-surface)] border border-[var(--km-border)] text-[var(--km-text-muted)] text-xs font-semibold"
              >
                Nghe chậm
              </button>
            </div>
          )}
        </div>

        {/* MCQ Options */}
        {activeQ.options && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeQ.options.map((opt, idx) => {
              const isPicked = activeAnswer?.selectedOption === idx;
              const isCorrect = idx === activeQ.correctIndex;
              let btnCls =
                'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)] hover:border-[#D99B26] hover:bg-[#FEF9EB]/50 dark:hover:bg-[#352D1E]';
              if (activeAnswer) {
                if (isCorrect)
                  btnCls =
                    'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#268768] text-[#1E6B52] dark:text-[#86E0C0] font-bold';
                else if (isPicked)
                  btnCls =
                    'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#D94F7E] text-[#9D2B54] dark:text-[#F6A5C0]';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(activeAnswer)}
                  onClick={() => submitMcq(idx)}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border text-left text-sm sm:text-base font-korean transition-colors ${btnCls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {/* Sentence Order */}
        {activeQ.type === 'sentence_order' && activeQ.wordTiles && (
          <div className="space-y-4">
            <div className="min-h-[60px] p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] flex flex-wrap gap-2 items-center">
              {tileOrder.length === 0 ? (
                <span className="text-xs text-[var(--km-text-muted)]">
                  Nhấn vào các thẻ từ bên dưới theo đúng thứ tự câu tiếng Hàn...
                </span>
              ) : (
                tileOrder.map((w, i) => (
                  <button
                    key={`${w}_${i}`}
                    type="button"
                    disabled={Boolean(activeAnswer)}
                    onClick={() => setTileOrder((prev) => prev.filter((_, idx) => idx !== i))}
                    className="px-3.5 py-2 rounded-xl bg-[#F5F2FD] dark:bg-[#2A233A] border border-[#7658CA] font-korean text-sm font-bold text-[#5B3E96] dark:text-[#D5C6FC]"
                  >
                    {w}
                  </button>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {activeQ.wordTiles.map((tile, idx) => {
                const usedCount = tileOrder.filter((x) => x === tile).length;
                const totalCount = activeQ.wordTiles!.filter((x) => x === tile).length;
                const disabled = usedCount >= totalCount || Boolean(activeAnswer);
                return (
                  <button
                    key={`${tile}_${idx}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTileOrder((prev) => [...prev, tile])}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--km-surface)] border border-[var(--km-border)] hover:border-[#7658CA] font-korean text-sm font-semibold text-[var(--km-text)] disabled:opacity-35"
                  >
                    {tile}
                  </button>
                );
              })}
            </div>

            {!activeAnswer && (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={tileOrder.length !== activeQ.wordTiles.length}
                  onClick={submitSentenceOrder}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C6891B] text-white text-sm font-semibold disabled:opacity-45"
                >
                  Kiểm tra câu
                </button>
                <button
                  type="button"
                  onClick={() => setTileOrder([])}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--km-border)] text-xs font-semibold text-[var(--km-text-muted)]"
                >
                  Xếp lại
                </button>
              </div>
            )}
          </div>
        )}

        {/* Matching Pairs */}
        {activeQ.type === 'matching_pairs' && activeQ.matchingPairs && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--km-text-muted)]">Tiếng Hàn</p>
              {activeQ.matchingPairs.map((pair) => {
                const done = matchedIds.includes(pair.id);
                const selected = matchLeftId === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={done || Boolean(activeAnswer)}
                    onClick={() => {
                      setMatchLeftId(pair.id);
                      speakWordFeedback(pair.korean, profile.soundEnabled);
                    }}
                    className={`w-full min-h-[46px] px-3 py-2 rounded-xl border font-korean text-sm font-bold transition-colors ${
                      done
                        ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#268768] text-[#1E6B52] dark:text-[#86E0C0]'
                        : selected
                        ? 'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#C6891B] text-[#8A5A10] dark:text-[#F6D37C]'
                        : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                    }`}
                  >
                    {pair.korean}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--km-text-muted)]">Nghĩa tiếng Việt</p>
              {shuffledRightPairs.map((pair) => {
                const done = matchedIds.includes(pair.id);
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={done || !matchLeftId || Boolean(activeAnswer)}
                    onClick={() => handleMatchRightClick(pair.id)}
                    className={`w-full min-h-[46px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors ${
                      done
                        ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#268768] text-[#1E6B52] dark:text-[#86E0C0]'
                        : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)] hover:border-[#C6891B] disabled:opacity-70'
                    }`}
                  >
                    {pair.vietnamese}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Instant Feedback Banner */}
        {activeAnswer && (
          <div
            className={`p-4 rounded-2xl border space-y-2 ${
              activeAnswer.isCorrect
                ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0]'
                : 'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0]'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {activeAnswer.isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>정답! Chính xác!</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5" />
                  <span>다시 해봐요! Hãy thử lại nhé!</span>
                </>
              )}
            </div>

            {!activeAnswer.isCorrect && activeQ.correctSentence && (
              <p className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">
                Câu đúng: <span className="font-korean">{activeQ.correctSentence}</span>
              </p>
            )}

            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-[var(--km-text)] leading-relaxed">{activeQ.explanationVi}</p>
              <SpeakButton
                id={`quiz_explain_${activeQ.id}`}
                text={activeQ.explanationVi}
                lang="auto"
                size="xs"
                tone="neutral"
                title="Đọc giải thích"
              />
            </div>

            {!activeAnswer.isCorrect && (
              <div>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() =>
                    handleExplainWrongWithAI(
                      activeQ,
                      activeAnswer.builtSentence ||
                        (activeQ.options && activeAnswer.selectedOption !== undefined
                          ? activeQ.options[activeAnswer.selectedOption]
                          : 'Sai cặp'),
                      activeQ.correctSentence ||
                        (activeQ.options && activeQ.correctIndex !== undefined
                          ? activeQ.options[activeQ.correctIndex]
                          : 'Đáp án đúng'),
                    )
                  }
                  className="text-xs font-semibold text-[#5B3E96] dark:text-[#D5C6FC] hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiLoading ? 'Đang phân tích...' : 'Giải thích chi tiết thêm'}</span>
                </button>
                {aiExplain[activeQ.id] && (
                  <div className="mt-2 p-3 rounded-xl bg-[var(--km-surface)] text-xs text-[var(--km-text)] whitespace-pre-line flex items-start justify-between gap-2">
                    <span>{aiExplain[activeQ.id]}</span>
                    <SpeakButton
                      id={`quiz_ai_explain_${activeQ.id}`}
                      text={aiExplain[activeQ.id]}
                      lang="auto"
                      size="xs"
                      tone="lavender"
                      title="Đọc phân tích chi tiết"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--km-border)]">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--km-border)] text-sm font-semibold text-[var(--km-text)] flex items-center gap-1.5 disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Câu trước</span>
          </button>

          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => i + 1)}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C6891B] text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <span>Câu tiếp theo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => finishQuiz()}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#D94F7E] text-white text-sm font-semibold"
            >
              Nộp bài & Xem kết quả
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
