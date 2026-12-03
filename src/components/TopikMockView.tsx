import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TOPIK_MOCK_EXAMS } from '../data/quizzesAndExams';
import { TOPIC_LABELS, type TopikHistoryItem, type TopikMockExam, type TopicId } from '../types/korean';
import { launchPastelConfetti } from '../utils/confetti';
import { speakWordFeedback } from '../utils/soundEngine';
import { SpeakButton } from './SpeakButton';

const ACTIVE_EXAM_STORAGE_KEY = 'korean_master_active_topik_v1';

interface PersistedExamSession {
  examId: string;
  startedAt: number;
  deadlineAt: number;
  untimed: boolean;
  currentIdx: number;
  mcqAnswers: Record<string, number>;
  writingAnswers: Record<string, string>;
  flaggedIds: string[];
  audioReplaysUsed: Record<string, number>;
}

type ExamScreen = 'catalog' | 'briefing' | 'active' | 'result';

const SKILL_LABELS: Record<'listening' | 'reading' | 'writing', string> = {
  listening: 'Nghe hiểu',
  reading: 'Đọc hiểu',
  writing: 'Viết',
};

export const TopikMockView: React.FC = () => {
  const { profile, recordTopikResult, setResumePoint, pushToast } = useLearning();

  const [screen, setScreen] = useState<ExamScreen>('catalog');
  const [filterMode, setFilterMode] = useState<'all' | 'topik1' | 'topik2'>('all');
  const [untimedPractice, setUntimedPractice] = useState(false);

  const [selectedExam, setSelectedExam] = useState<TopikMockExam>(TOPIK_MOCK_EXAMS[0]);
  const [session, setSession] = useState<PersistedExamSession | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [latestResult, setLatestResult] = useState<TopikHistoryItem | null>(null);
  const [showAnswerReview, setShowAnswerReview] = useState(false);

  const [aiWritingFeedback, setAiWritingFeedback] = useState<Record<string, string>>({});
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  // Restore ongoing exam session across reloads consistently
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_EXAM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedExamSession;
        const found = TOPIK_MOCK_EXAMS.find((e) => e.id === parsed.examId);
        if (found) {
          setSelectedExam(found);
          setSession(parsed);
          setScreen('active');
        }
      }
    } catch {
      // Ignore parse error
    }
  }, []);

  // Persist active session
  useEffect(() => {
    if (screen === 'active' && session) {
      try {
        window.localStorage.setItem(ACTIVE_EXAM_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Ignore
      }
    } else if (screen !== 'active') {
      window.localStorage.removeItem(ACTIVE_EXAM_STORAGE_KEY);
    }
  }, [screen, session]);

  // Consistent clock tick using wall-clock deadlineAt
  useEffect(() => {
    if (screen !== 'active' || !session) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (!session.untimed && current >= session.deadlineAt) {
        window.clearInterval(timer);
        handleSubmitExam(session);
      }
    }, 500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, session]);

  const filteredExams = useMemo(() => {
    if (filterMode === 'all') return TOPIK_MOCK_EXAMS;
    return TOPIK_MOCK_EXAMS.filter((e) => e.level === filterMode);
  }, [filterMode]);

  const beginExam = () => {
    const start = Date.now();
    const newSession: PersistedExamSession = {
      examId: selectedExam.id,
      startedAt: start,
      deadlineAt: start + selectedExam.durationMinutes * 60 * 1000,
      untimed: untimedPractice,
      currentIdx: 0,
      mcqAnswers: {},
      writingAnswers: {},
      flaggedIds: [],
      audioReplaysUsed: {},
    };
    setSession(newSession);
    setNowMs(start);
    setShowAnswerReview(false);
    setAiWritingFeedback({});
    setScreen('active');
    setResumePoint({
      tab: 'topik',
      label: selectedExam.title,
      detail: 'Đang làm bài thi thử TOPIK mô phỏng',
      updatedAt: start,
    });
  };

  const handleSubmitExam = (targetSession?: PersistedExamSession) => {
    const activeSess = targetSession || session;
    if (!activeSess) return;

    const exam = TOPIK_MOCK_EXAMS.find((e) => e.id === activeSess.examId) || selectedExam;
    let totalScore = 0;
    let maxScore = 0;
    let correctCount = 0;
    let wrongCount = 0;
    const weakTopicsSet = new Set<TopicId>();

    const skillScores: TopikHistoryItem['skillScores'] = {
      listening: { earned: 0, max: 0 },
      reading: { earned: 0, max: 0 },
      writing: { earned: 0, max: 0 },
    };

    for (const q of exam.questions) {
      maxScore += q.points;
      skillScores[q.skill].max += q.points;

      if (q.skill === 'writing') {
        const written = (activeSess.writingAnswers[q.id] || '').trim();
        if (written.length >= (q.minChars || 8)) {
          const refScore = Math.round(q.points * 0.7);
          totalScore += refScore;
          skillScores.writing.earned += refScore;
          correctCount += 1;
        } else {
          wrongCount += 1;
          weakTopicsSet.add(q.topic);
        }
      } else {
        const picked = activeSess.mcqAnswers[q.id];
        if (picked === q.correctIndex) {
          totalScore += q.points;
          skillScores[q.skill].earned += q.points;
          correctCount += 1;
        } else {
          wrongCount += 1;
          weakTopicsSet.add(q.topic);
        }
      }
    }

    const durationSec = Math.max(1, Math.round((Date.now() - activeSess.startedAt) / 1000));
    const resultItem: TopikHistoryItem = {
      id: `topik_res_${Date.now()}`,
      examId: exam.id,
      examTitle: exam.title,
      dateIso: new Date().toISOString(),
      level: exam.level,
      totalScore,
      maxScore,
      skillScores,
      correctCount,
      wrongCount,
      durationSec,
      weakTopics: Array.from(weakTopicsSet),
      writingResponses: activeSess.writingAnswers,
    };

    recordTopikResult(resultItem);
    setLatestResult(resultItem);
    speakWordFeedback('시험이 끝났어요. 수고했어요!', profile.soundEnabled);
    launchPastelConfetti(profile.reducedMotion);
    setScreen('result');
  };

  const reserveExamAudioReplay = (qId: string, maxReplays = 2): boolean => {
    if (!session) return false;
    const used = session.audioReplaysUsed[qId] || 0;
    if (!session.untimed && used >= maxReplays) {
      pushToast({
        title: 'Đã hết lượt nghe cho câu này',
        detail: `Trong chế độ thi tính giờ, mỗi câu nghe tối đa ${maxReplays} lần.`,
        tone: 'info',
      });
      return false;
    }
    setSession((prev) =>
      prev
        ? {
            ...prev,
            audioReplaysUsed: { ...prev.audioReplaysUsed, [qId]: used + 1 },
          }
        : prev,
    );
    return true;
  };

  const handleRequestWritingReference = async (qId: string, promptKo: string, answer: string) => {
    if (!answer.trim()) {
      pushToast({ title: 'Hãy nhập bài viết trước khi xem gợi ý', tone: 'info' });
      return;
    }
    setAiLoadingId(qId);
    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'writing_feedback',
          payload: { prompt: promptKo, answer },
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setAiWritingFeedback((prev) => ({
          ...prev,
          [qId]:
            'Chế độ ngoại tuyến: Bài viết của bạn chưa được chấm điểm tự động bằng AI. Hãy đối chiếu trực tiếp với thang tiêu chí đánh giá và bài mẫu tham khảo ở bên dưới.',
        }));
      } else {
        setAiWritingFeedback((prev) => ({ ...prev, [qId]: data.text! }));
      }
    } catch {
      setAiWritingFeedback((prev) => ({
        ...prev,
        [qId]:
          'Không kết nối được dịch vụ AI. Bài viết hiện ở trạng thái chưa chấm tự động — hãy đối chiếu với thang tiêu chí tham khảo.',
      }));
    } finally {
      setAiLoadingId(null);
    }
  };

  const formatTimer = (sec: number) => {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  // SCREEN 1: EXAM CATALOG
  if (screen === 'catalog') {
    return (
      <div className="space-y-6 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#36468A] dark:text-[#A9BAFA]">TOPIK MOCK EXAM</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
              Thi thử mô phỏng TOPIK I & TOPIK II
            </h1>
            <p className="text-sm text-[var(--km-text-muted)] mt-1">
              Luyện tập cấu trúc đề Nghe – Đọc – Viết có đồng hồ chuẩn, đánh dấu câu hỏi và phân tích kết quả theo kỹ năng.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-[var(--km-surface)] p-1.5 rounded-2xl border border-[var(--km-border)]">
            {[
              { id: 'all' as const, label: 'Tất cả đề' },
              { id: 'topik1' as const, label: 'TOPIK I' },
              { id: 'topik2' as const, label: 'TOPIK II' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setFilterMode(m.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                  filterMode === m.id ? 'bg-[#4E64C4] text-white' : 'text-[var(--km-text-muted)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Honest Disclaimer Banner */}
        <div className="p-4 rounded-2xl bg-[#F3F5FE] dark:bg-[#22273A] border border-[#CED6F8] dark:border-[#3E4A73] text-xs sm:text-sm text-[#36468A] dark:text-[#A9BAFA] flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>
            <strong>Lưu ý minh bạch:</strong> Đây là khu vực đề thi thử mô phỏng dùng cho mục đích luyện tập cá nhân, không phải ngân hàng đề thi chính thức và không thay thế kỳ thi năng lực tiếng Hàn TOPIK thật.
          </p>
        </div>

        {/* Exam Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredExams.map((exam) => (
            <article
              key={exam.id}
              className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 flex flex-col justify-between gap-4 hover:border-[#CED6F8] dark:hover:border-[#4E64C4] transition-colors"
            >
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#4E64C4] dark:text-[#A9BAFA]">
                  {exam.modeLabel} · {exam.questions.length} câu · {exam.durationMinutes} phút
                </p>
                <h2 className="text-lg font-bold text-[var(--km-text)]">{exam.title}</h2>
                <p className="text-sm text-[var(--km-text-muted)]">{exam.subtitle}</p>
                <p className="text-xs text-[var(--km-text-muted)]">
                  Kỹ năng kiểm tra: {exam.skills.map((s) => SKILL_LABELS[s]).join(' · ')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedExam(exam);
                  setScreen('briefing');
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#4E64C4] hover:bg-[#3E52AE] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Xem hướng dẫn & Bắt đầu</span>
              </button>
            </article>
          ))}
        </div>

        {/* Past Attempts Comparison */}
        {profile.topikHistory.length > 0 && (
          <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--km-text)]">So sánh lịch sử các lần thi thử</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--km-border)] text-[var(--km-text-muted)]">
                    <th className="py-2 pr-4 font-semibold">Ngày thi</th>
                    <th className="py-2 pr-4 font-semibold">Đề thi</th>
                    <th className="py-2 pr-4 font-semibold">Điểm số</th>
                    <th className="py-2 pr-4 font-semibold">Đúng / Sai</th>
                    <th className="py-2 font-semibold">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--km-border)]">
                  {profile.topikHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 text-[var(--km-text-muted)] tabular-nums">
                        {new Date(h.dateIso).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[var(--km-text)]">{h.examTitle}</td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-[#4E64C4] dark:text-[#A9BAFA] tabular-nums">
                        {h.totalScore}/{h.maxScore}
                      </td>
                      <td className="py-2.5 pr-4 font-mono tabular-nums text-[var(--km-text)]">
                        {h.correctCount} đúng · {h.wrongCount} sai
                      </td>
                      <td className="py-2.5 font-mono tabular-nums text-[var(--km-text-muted)]">
                        {formatTimer(h.durationSec)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // SCREEN 2: BRIEFING BEFORE EXAM
  if (screen === 'briefing') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pb-10">
        <button
          type="button"
          onClick={() => setScreen('catalog')}
          className="text-sm font-semibold text-[var(--km-text-muted)] hover:text-[var(--km-text)] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách đề</span>
        </button>

        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#4E64C4] dark:text-[#A9BAFA]">{selectedExam.modeLabel}</p>
            <h1 className="text-2xl font-bold text-[var(--km-text)]">{selectedExam.title}</h1>
            <p className="text-sm text-[var(--km-text-muted)]">{selectedExam.subtitle}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
              <p className="text-xs text-[var(--km-text-muted)]">Số câu hỏi</p>
              <p className="text-lg font-bold font-mono tabular-nums text-[var(--km-text)]">{selectedExam.questions.length} câu</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
              <p className="text-xs text-[var(--km-text-muted)]">Thời gian dự kiến</p>
              <p className="text-lg font-bold font-mono tabular-nums text-[var(--km-text)]">{selectedExam.durationMinutes} phút</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] col-span-2 sm:col-span-1">
              <p className="text-xs text-[var(--km-text-muted)]">Kỹ năng kiểm tra</p>
              <p className="text-sm font-bold text-[var(--km-text)] mt-0.5">
                {selectedExam.skills.map((s) => SKILL_LABELS[s]).join(', ')}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--km-text-muted)]">Hướng dẫn làm bài</p>
            <ul className="space-y-2 text-sm text-[var(--km-text-muted)] list-disc pl-5">
              {selectedExam.instructionsVi.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-[#F3F5FE] dark:bg-[#22273A] border border-[#CED6F8] dark:border-[#3E4A73] flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#36468A] dark:text-[#A9BAFA]">Chế độ thời gian</p>
              <p className="text-xs text-[var(--km-text-muted)]">
                Chọn luyện tập tự do hoặc thi tính giờ chuẩn có giới hạn lượt nghe.
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setUntimedPractice(false)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                  !untimedPractice
                    ? 'bg-[#4E64C4] border-[#4E64C4] text-white'
                    : 'bg-[var(--km-surface)] border-[#CED6F8] dark:border-[#3E4A73] text-[#36468A] dark:text-[#A9BAFA]'
                }`}
              >
                Thi tính giờ
              </button>
              <button
                type="button"
                onClick={() => setUntimedPractice(true)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                  untimedPractice
                    ? 'bg-[#4E64C4] border-[#4E64C4] text-white'
                    : 'bg-[var(--km-surface)] border-[#CED6F8] dark:border-[#3E4A73] text-[#36468A] dark:text-[#A9BAFA]'
                }`}
              >
                Không giới hạn giờ
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={beginExam}
            className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-[#4E64C4] hover:bg-[#3E52AE] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Bắt đầu thi</span>
          </button>
        </div>
      </div>
    );
  }

  // SCREEN 3: ACTIVE EXAM
  if (screen === 'active' && session) {
    const q = selectedExam.questions[session.currentIdx] || selectedExam.questions[0];
    const remainingSec = Math.max(0, Math.floor((session.deadlineAt - nowMs) / 1000));
    const elapsedSec = Math.max(0, Math.floor((nowMs - session.startedAt) / 1000));
    const answeredCount = selectedExam.questions.filter((item) =>
      item.skill === 'writing'
        ? Boolean(session.writingAnswers[item.id]?.trim())
        : session.mcqAnswers[item.id] !== undefined,
    ).length;
    const isFlagged = session.flaggedIds.includes(q.id);
    const replaysUsed = session.audioReplaysUsed[q.id] || 0;
    const maxReplays = q.maxAudioReplays || 2;

    return (
      <div className="space-y-5 pb-10">
        {/* Top Exam Status Bar */}
        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#4E64C4] dark:text-[#A9BAFA]">{selectedExam.title}</p>
            <p className="text-xs text-[var(--km-text-muted)] tabular-nums">
              Đã trả lời {answeredCount}/{selectedExam.questions.length} câu
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 rounded-xl bg-[#F3F5FE] dark:bg-[#22273A] border border-[#CED6F8] dark:border-[#3E4A73] font-mono text-sm font-bold text-[#36468A] dark:text-[#A9BAFA] tabular-nums flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {session.untimed ? `Đã làm ${formatTimer(elapsedSec)}` : `Còn ${formatTimer(remainingSec)}`}
            </span>

            <button
              type="button"
              onClick={() => handleSubmitExam()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D94F7E] hover:bg-[#C23E6B] text-white text-xs font-bold"
            >
              Nộp bài
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Question Navigator Sidebar */}
          <div className="lg:col-span-4 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--km-text)]">Danh sách câu hỏi</span>
              <span className="text-[var(--km-text-muted)] font-mono tabular-nums">
                {Math.round((answeredCount / selectedExam.questions.length) * 100)}%
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[var(--km-surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4E64C4] transition-all duration-300"
                style={{ width: `${Math.round((answeredCount / selectedExam.questions.length) * 100)}%` }}
              />
            </div>

            <div className="grid grid-cols-5 gap-2">
              {selectedExam.questions.map((item, idx) => {
                const isCurrent = idx === session.currentIdx;
                const isDone =
                  item.skill === 'writing'
                    ? Boolean(session.writingAnswers[item.id]?.trim())
                    : session.mcqAnswers[item.id] !== undefined;
                const flagged = session.flaggedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSession((p) => (p ? { ...p, currentIdx: idx } : p))}
                    className={`h-11 rounded-xl border font-mono text-xs font-bold relative transition-colors ${
                      isCurrent
                        ? 'bg-[#4E64C4] border-[#4E64C4] text-white'
                        : isDone
                        ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0]'
                        : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                    }`}
                  >
                    {item.number}
                    {flagged && (
                      <span
                        className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#D94F7E]"
                        aria-label="Đã đánh dấu xem lại"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[var(--km-text-muted)]">
              Xanh mint: Đã trả lời · Chấm hồng: Đánh dấu xem lại
            </p>
          </div>

          {/* Active Question Panel */}
          <div className="lg:col-span-8 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#4E64C4] dark:text-[#A9BAFA]">
                Câu {q.number} · Kỹ năng {SKILL_LABELS[q.skill]} · {q.points} điểm
              </span>
              <button
                type="button"
                onClick={() =>
                  setSession((prev) => {
                    if (!prev) return prev;
                    const exists = prev.flaggedIds.includes(q.id);
                    return {
                      ...prev,
                      flaggedIds: exists
                        ? prev.flaggedIds.filter((x) => x !== q.id)
                        : [...prev.flaggedIds, q.id],
                    };
                  })
                }
                className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                  isFlagged
                    ? 'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#D94F7E] text-[#9D2B54] dark:text-[#F6A5C0]'
                    : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{isFlagged ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}</span>
              </button>
            </div>

            <div className="flex items-start justify-between gap-3">
              <p className="text-base sm:text-lg font-bold text-[var(--km-text)]">{q.promptVi}</p>
              <SpeakButton
                id={`topik_prompt_${q.id}`}
                text={q.promptVi}
                lang="vi-VN"
                size="xs"
                tone="neutral"
                title="Đọc yêu cầu câu hỏi (tiếng Việt)"
              />
            </div>

            {/* Listening Player */}
            {q.skill === 'listening' && q.audioScript && (
              <div className="p-4 rounded-2xl bg-[#F3F5FE] dark:bg-[#22273A] border border-[#CED6F8] dark:border-[#3E4A73] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#36468A] dark:text-[#A9BAFA]">Audio tiếng Hàn mô phỏng</p>
                  <p className="text-xs text-[var(--km-text-muted)] tabular-nums">
                    {session.untimed
                      ? 'Chế độ luyện tập: Nghe không giới hạn'
                      : `Lượt nghe đã dùng: ${replaysUsed}/${maxReplays}`}
                  </p>
                </div>
                <SpeakButton
                  id={`topik_listen_${q.id}`}
                  text={q.audioScript}
                  lang="ko-KR"
                  size="md"
                  tone="blue"
                  label="Phát đoạn nghe"
                  onBeforePlay={() => reserveExamAudioReplay(q.id, maxReplays)}
                />
              </div>
            )}

            {/* Reading Passage */}
            {q.passageKorean && (
              <div className="p-5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] font-korean text-base leading-relaxed text-[var(--km-text)] flex items-start justify-between gap-3">
                <span>{q.passageKorean}</span>
                <SpeakButton
                  id={`topik_passage_${q.id}`}
                  text={q.passageKorean}
                  lang="ko-KR"
                  size="sm"
                  tone="blue"
                  title="Đọc đoạn văn tiếng Hàn"
                />
              </div>
            )}

            {/* MCQ Options */}
            {q.options && (
              <div className="space-y-2.5">
                {q.options.map((opt, idx) => {
                  const picked = session.mcqAnswers[q.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setSession((prev) =>
                          prev
                            ? {
                                ...prev,
                                mcqAnswers: { ...prev.mcqAnswers, [q.id]: idx },
                              }
                            : prev,
                        )
                      }
                      className={`w-full text-left min-h-[48px] px-4 py-3 rounded-2xl border text-sm transition-colors ${
                        picked
                          ? 'bg-[#F3F5FE] dark:bg-[#22273A] border-[#4E64C4] text-[#36468A] dark:text-[#A9BAFA] font-semibold'
                          : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)] hover:border-[#4E64C4]'
                      }`}
                    >
                      <span className="font-mono mr-2">{idx + 1}.</span>
                      <span className="font-korean">{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Writing Prompt & Editor */}
            {q.skill === 'writing' && (
              <div className="space-y-4">
                {q.writingPromptKo && (
                  <div className="p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] font-korean text-sm sm:text-base leading-relaxed text-[var(--km-text)] flex items-start justify-between gap-3">
                    <span>{q.writingPromptKo}</span>
                    <SpeakButton
                      id={`topik_writing_prompt_${q.id}`}
                      text={q.writingPromptKo}
                      lang="ko-KR"
                      size="sm"
                      tone="blue"
                      title="Đọc đề bài viết tiếng Hàn"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)] mb-1.5">
                    <span>Bài viết của bạn (tiếng Hàn)</span>
                    <span className="font-mono tabular-nums">
                      {(session.writingAnswers[q.id] || '').length} ký tự
                      {q.maxChars ? ` / tối đa ${q.maxChars}` : ''}
                    </span>
                  </div>
                  <textarea
                    rows={q.writingType === 'essay' ? 6 : 3}
                    value={session.writingAnswers[q.id] || ''}
                    onChange={(e) =>
                      setSession((prev) =>
                        prev
                          ? {
                              ...prev,
                              writingAnswers: { ...prev.writingAnswers, [q.id]: e.target.value },
                            }
                          : prev,
                      )
                    }
                    placeholder="Nhập câu hoặc đoạn văn tiếng Hàn của bạn vào đây..."
                    className="w-full p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] font-korean text-sm text-[var(--km-text)] placeholder:text-[var(--km-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#4E64C4]/40"
                  />
                </div>

                {q.rubricCriteria && (
                  <div className="p-4 rounded-2xl bg-[#FEF9EB] dark:bg-[#352D1E] border border-[#F5E2A8] dark:border-[#6A5730] space-y-1.5 text-xs text-[#8A5A10] dark:text-[#F6D37C]">
                    <p className="font-bold">Thang tiêu chí đánh giá tham khảo (chưa chấm tự động chính thức):</p>
                    <ul className="list-disc pl-4 space-y-1">
                      {q.rubricCriteria.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={aiLoadingId === q.id}
                    onClick={() =>
                      handleRequestWritingReference(
                        q.id,
                        q.writingPromptKo || q.promptVi,
                        session.writingAnswers[q.id] || '',
                      )
                    }
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F5F2FD] dark:bg-[#2A233A] border border-[#DDD3F8] dark:border-[#514378] text-[#5B3E96] dark:text-[#D5C6FC] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {aiLoadingId === q.id ? 'Đang tạo gợi ý...' : 'Nhận nhận xét tham khảo'}
                    </span>
                  </button>
                </div>

                {aiWritingFeedback[q.id] && (
                  <div className="p-4 rounded-2xl bg-[#F5F2FD] dark:bg-[#2A233A] border border-[#DDD3F8] dark:border-[#514378] text-xs text-[var(--km-text)] whitespace-pre-line leading-relaxed flex items-start justify-between gap-3">
                    <span>{aiWritingFeedback[q.id]}</span>
                    <SpeakButton
                      id={`topik_writing_ai_${q.id}`}
                      text={aiWritingFeedback[q.id]}
                      lang="auto"
                      size="xs"
                      tone="lavender"
                      title="Đọc nhận xét tham khảo"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Question Footer Nav */}
            <div className="flex items-center justify-between pt-3 border-t border-[var(--km-border)]">
              <button
                type="button"
                disabled={session.currentIdx === 0}
                onClick={() =>
                  setSession((p) => (p ? { ...p, currentIdx: Math.max(0, p.currentIdx - 1) } : p))
                }
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--km-border)] text-sm font-semibold text-[var(--km-text)] flex items-center gap-1.5 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>

              {session.currentIdx < selectedExam.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setSession((p) => (p ? { ...p, currentIdx: p.currentIdx + 1 } : p))
                  }
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4E64C4] text-white text-sm font-semibold flex items-center gap-1.5"
                >
                  <span>Câu tiếp</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubmitExam()}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#D94F7E] text-white text-sm font-semibold"
                >
                  Nộp bài thi thử
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // SCREEN 4: EXAM RESULT & SKILL CHART
  if (screen === 'result' && latestResult) {
    const pct = latestResult.maxScore > 0 ? Math.round((latestResult.totalScore / latestResult.maxScore) * 100) : 0;
    const skillEntries = (['listening', 'reading', 'writing'] as const).filter(
      (sk) => latestResult.skillScores[sk].max > 0,
    );

    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-10">
        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#4E64C4] dark:text-[#A9BAFA]">KẾT QUẢ THI THỬ MÔ PHỎNG</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">{latestResult.examTitle}</h1>
            </div>
            <div className="text-right">
              <p className="text-xs text-[var(--km-text-muted)]">Tổng điểm tham khảo</p>
              <p className="text-3xl font-bold font-mono text-[#4E64C4] dark:text-[#A9BAFA] tabular-nums">
                {latestResult.totalScore} / {latestResult.maxScore}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C]">
              <p className="text-xs text-[#1E6B52] dark:text-[#86E0C0]">Câu đúng / Hoàn thành</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#1E6B52] dark:text-[#86E0C0]">
                {latestResult.correctCount}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FDF2F5] dark:bg-[#3A232E] border border-[#F5D0DC] dark:border-[#6A394D]">
              <p className="text-xs text-[#9D2B54] dark:text-[#F6A5C0]">Cần cải thiện</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#9D2B54] dark:text-[#F6A5C0]">
                {latestResult.wrongCount}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F3F5FE] dark:bg-[#22273A] border border-[#CED6F8] dark:border-[#3E4A73]">
              <p className="text-xs text-[#36468A] dark:text-[#A9BAFA]">Tỷ lệ đạt</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#36468A] dark:text-[#A9BAFA]">{pct}%</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
              <p className="text-xs text-[var(--km-text-muted)]">Thời gian làm bài</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[var(--km-text)]">
                {formatTimer(latestResult.durationSec)}
              </p>
            </div>
          </div>

          {/* Skill Chart */}
          <div className="space-y-3 pt-2">
            <h2 className="text-sm font-bold text-[var(--km-text)]">Biểu đồ kết quả theo kỹ năng</h2>
            <div className="space-y-3">
              {skillEntries.map((sk) => {
                const s = latestResult.skillScores[sk];
                const ratio = s.max > 0 ? Math.round((s.earned / s.max) * 100) : 0;
                const barColor =
                  sk === 'listening'
                    ? 'bg-[#268768]'
                    : sk === 'reading'
                    ? 'bg-[#4E64C4]'
                    : 'bg-[#D94F7E]';
                return (
                  <div key={sk} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--km-text)]">
                        {SKILL_LABELS[sk]}
                        {sk === 'writing' ? ' (Điểm hoàn thành tham khảo, chưa chấm tự động)' : ''}
                      </span>
                      <span className="font-mono tabular-nums text-[var(--km-text-muted)]">
                        {s.earned}/{s.max} ({ratio}%)
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[var(--km-surface-alt)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assessment & Plan */}
          <div className="p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-[var(--km-text)]">Nhận xét năng lực & Đề xuất ôn tập</p>
              <SpeakButton
                id="topik_result_summary_vi"
                text={
                  pct >= 80
                    ? 'Bạn xử lý tốt phần lớn câu hỏi trong bài mô phỏng! Hãy tiếp tục luyện thêm đề TOPIK cấp cao hơn và viết đoạn văn ngắn hàng ngày.'
                    : 'Nền tảng từ vựng và đọc hiểu đang hình thành tốt. Hãy ưu tiên ôn các chủ đề còn sai qua Flashcard và nghe lại đoạn hội thoại ở tốc độ chậm.'
                }
                lang="vi-VN"
                size="xs"
                tone="blue"
                title="Đọc nhận xét năng lực"
              />
            </div>
            <p className="text-[var(--km-text-muted)]">
              {pct >= 80
                ? 'Bạn xử lý tốt phần lớn câu hỏi trong bài mô phỏng! Hãy tiếp tục luyện thêm đề TOPIK cấp cao hơn và viết đoạn văn ngắn hàng ngày.'
                : 'Nền tảng từ vựng và đọc hiểu đang hình thành tốt. Hãy ưu tiên ôn các chủ đề còn sai qua Flashcard và nghe lại đoạn hội thoại ở tốc độ chậm.'}
            </p>
            {latestResult.weakTopics.length > 0 && (
              <p className="text-xs text-[#9D2B54] dark:text-[#F6A5C0] font-semibold">
                Chủ đề cần cải thiện: {latestResult.weakTopics.map((t) => TOPIC_LABELS[t]).join(', ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setShowAnswerReview((s) => !s)}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#F3F5FE] dark:bg-[#22273A] border border-[#CED6F8] dark:border-[#3E4A73] text-[#36468A] dark:text-[#A9BAFA] text-sm font-semibold"
            >
              {showAnswerReview ? 'Ẩn đáp án chi tiết' : 'Xem lại bài thi & đáp án'}
            </button>
            <button
              type="button"
              onClick={beginExam}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#4E64C4] text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Làm lại đề này</span>
            </button>
            <button
              type="button"
              onClick={() => setScreen('catalog')}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--km-surface)] border border-[var(--km-border)] text-[var(--km-text)] text-sm font-semibold"
            >
              Chọn đề khác
            </button>
          </div>
        </div>

        {/* Detailed Question Review */}
        {showAnswerReview && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[var(--km-text)]">Đáp án và giải thích chi tiết</h2>
            {selectedExam.questions.map((q) => {
              const userMcq = session?.mcqAnswers[q.id];
              const userWrite = latestResult.writingResponses?.[q.id] || '';
              const isCorrect = q.skill !== 'writing' && userMcq === q.correctIndex;
              return (
                <div key={q.id} className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#4E64C4] dark:text-[#A9BAFA]">
                      Câu {q.number} · {SKILL_LABELS[q.skill]}
                    </span>
                    {q.skill !== 'writing' ? (
                      <span className={isCorrect ? 'text-[#1E6B52] dark:text-[#86E0C0]' : 'text-[#9D2B54] dark:text-[#F6A5C0]'}>
                        {isCorrect ? 'Đúng' : 'Chưa đúng'}
                      </span>
                    ) : (
                      <span className="text-[#8A5A10] dark:text-[#F6D37C]">Tự luận (Đối chiếu bài mẫu)</span>
                    )}
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-[var(--km-text)]">{q.promptVi}</p>
                    <SpeakButton
                      id={`topik_rev_prompt_${q.id}`}
                      text={q.promptVi}
                      lang="vi-VN"
                      size="xs"
                      tone="neutral"
                      title="Đọc câu hỏi"
                    />
                  </div>
                  {q.audioScript && (
                    <div className="font-korean text-xs text-[var(--km-text-muted)] bg-[var(--km-surface-alt)] p-2.5 rounded-xl flex items-start justify-between gap-2">
                      <span>Script: {q.audioScript}</span>
                      <SpeakButton
                        id={`topik_rev_script_${q.id}`}
                        text={q.audioScript}
                        lang="ko-KR"
                        size="xs"
                        tone="blue"
                        title="Nghe lại Script tiếng Hàn"
                      />
                    </div>
                  )}
                  {q.options && q.correctIndex !== undefined && (
                    <p className="text-xs text-[#1E6B52] dark:text-[#86E0C0] font-semibold">
                      Đáp án đúng: {q.options[q.correctIndex]}
                    </p>
                  )}
                  {q.skill === 'writing' && (
                    <div className="space-y-1.5 text-xs">
                      <p className="text-[var(--km-text-muted)]">
                        Bài viết của bạn: <span className="font-korean">{userWrite || '(Chưa nhập)'}</span>
                      </p>
                      {q.sampleAnswer && (
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[#1E6B52] dark:text-[#86E0C0] font-semibold">
                            Bài mẫu tham khảo: <span className="font-korean">{q.sampleAnswer}</span>
                          </p>
                          <SpeakButton
                            id={`topik_rev_sample_${q.id}`}
                            text={q.sampleAnswer}
                            lang="ko-KR"
                            size="xs"
                            tone="mint"
                            title="Đọc bài mẫu tiếng Hàn"
                          />
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-[var(--km-text-muted)]">Giải thích: {q.explanationVi}</p>
                    <SpeakButton
                      id={`topik_rev_explain_${q.id}`}
                      text={q.explanationVi}
                      lang="auto"
                      size="xs"
                      tone="neutral"
                      title="Đọc giải thích"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return null;
};
