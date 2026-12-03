import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  Heart,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { LEVEL_LABELS, TOPIC_LABELS, type SrsStatus, type TopicId, type VocabEntry } from '../types/korean';
import { speakWordFeedback } from '../utils/soundEngine';
import { SpeakButton } from './SpeakButton';

type DeckCategory =
  | 'my_deck'
  | 'need_review'
  | 'current_level'
  | 'all_vocab'
  | 'first_100'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'topik1'
  | 'topik2'
  | 'conversation'
  | 'by_topic';

const DECK_OPTIONS: { id: DeckCategory; label: string }[] = [
  { id: 'my_deck', label: 'Bộ của tôi' },
  { id: 'need_review', label: 'Ưu tiên cần ôn tập' },
  { id: 'current_level', label: 'Theo trình độ hiện tại' },
  { id: 'first_100', label: '100 từ cơ bản đầu tiên' },
  { id: 'all_vocab', label: 'Kho 3.000+ từ vựng' },
  { id: 'beginner', label: 'Từ vựng sơ cấp' },
  { id: 'intermediate', label: 'Từ vựng trung cấp' },
  { id: 'advanced', label: 'Từ vựng cao cấp' },
  { id: 'topik1', label: 'Từ vựng TOPIK I' },
  { id: 'topik2', label: 'Từ vựng TOPIK II' },
  { id: 'conversation', label: 'Từ vựng giao tiếp' },
  { id: 'by_topic', label: 'Theo chủ đề' },
];

const STATUS_META: Record<SrsStatus, { label: string; colorClass: string }> = {
  new: { label: 'Từ mới', colorClass: 'text-[var(--km-text-muted)]' },
  learning: { label: 'Đang học', colorClass: 'text-[#5B3E96] dark:text-[#CBB8FA]' },
  mastered: { label: 'Đã nhớ', colorClass: 'text-[#1E6B52] dark:text-[#7CD9B8]' },
  review: { label: 'Cần ôn tập', colorClass: 'text-[#9D2B54] dark:text-[#F494B5]' },
};

export const FlashcardView: React.FC = () => {
  const {
    profile,
    allVocabulary,
    reviewFlashcard,
    toggleFavorite,
    setResumePoint,
    pushToast,
  } = useLearning();

  const [deckCategory, setDeckCategory] = useState<DeckCategory>('first_100');
  const [selectedTopic, setSelectedTopic] = useState<TopicId>('greetings');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showExampleInline, setShowExampleInline] = useState(true);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [customIntervalDays, setCustomIntervalDays] = useState<number>(3);
  const [jumpInput, setJumpInput] = useState('');

  const deckCards = useMemo<VocabEntry[]>(() => {
    let base: VocabEntry[] = [];
    switch (deckCategory) {
      case 'my_deck':
        base = allVocabulary.filter((v) => profile.flashcardDeckIds.includes(v.id));
        break;
      case 'need_review':
        base = allVocabulary.filter((v) => {
          const p = profile.flashcards[v.id];
          return p && (p.status === 'review' || p.wrongCount > 0 || p.nextReviewAt <= Date.now());
        });
        break;
      case 'current_level':
        if (profile.currentLevel === 'all') {
          base = allVocabulary;
        } else if (profile.currentLevel === 'topik1') {
          base = allVocabulary.filter(
            (v) => v.topikBand === 'TOPIK I' || v.level === 'topik1' || v.level === 'beginner1' || v.level === 'beginner2',
          );
        } else if (profile.currentLevel === 'topik2') {
          base = allVocabulary.filter(
            (v) => v.topikBand === 'TOPIK II' || v.level === 'topik2' || v.level === 'intermediate1' || v.level === 'intermediate2' || v.level === 'advanced',
          );
        } else {
          base = allVocabulary.filter((v) => v.level === profile.currentLevel);
        }
        break;
      case 'all_vocab':
        base = allVocabulary;
        break;
      case 'first_100':
        base = allVocabulary.slice(0, 100);
        break;
      case 'beginner':
        base = allVocabulary.filter((v) => v.level === 'intro' || v.level === 'beginner1' || v.level === 'beginner2');
        break;
      case 'intermediate':
        base = allVocabulary.filter((v) => v.level === 'intermediate1' || v.level === 'intermediate2');
        break;
      case 'advanced':
        base = allVocabulary.filter((v) => v.level === 'advanced');
        break;
      case 'topik1':
        base = allVocabulary.filter((v) => v.topikBand === 'TOPIK I' || v.level === 'topik1');
        break;
      case 'topik2':
        base = allVocabulary.filter((v) => v.topikBand === 'TOPIK II' || v.level === 'topik2');
        break;
      case 'conversation':
        base = allVocabulary.filter((v) =>
          ['greetings', 'food', 'shopping', 'friends', 'travel'].includes(v.topic),
        );
        break;
      case 'by_topic':
        base = allVocabulary.filter((v) => v.topic === selectedTopic);
        break;
    }

    // Smart SRS priority: wrong/review cards first, then due cards, then new
    const now = Date.now();
    const prioritized = [...base].sort((a, b) => {
      const pa = profile.flashcards[a.id];
      const pb = profile.flashcards[b.id];
      const score = (p?: typeof pa) => {
        if (!p) return 2;
        if (p.status === 'review') return 0 - p.wrongCount;
        if (p.nextReviewAt <= now) return 1;
        if (p.status === 'learning') return 2;
        return 4;
      };
      return score(pa) - score(pb);
    });

    if (shuffleSeed > 0) {
      const arr = [...prioritized];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = (i * 7 + shuffleSeed * 13) % (i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    return prioritized;
  }, [deckCategory, selectedTopic, allVocabulary, profile.currentLevel, profile.flashcardDeckIds, profile.flashcards, shuffleSeed]);

  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setJumpInput('');
  }, [deckCategory, selectedTopic]);

  const safeIndex = deckCards.length > 0 ? Math.min(currentIndex, deckCards.length - 1) : 0;
  const activeCard = deckCards[safeIndex] || null;
  const cardProgress = activeCard ? profile.flashcards[activeCard.id] : undefined;
  const cardStatus: SrsStatus = cardProgress?.status || 'new';

  // Deck counters
  const stats = useMemo(() => {
    let mastered = 0;
    let learning = 0;
    let review = 0;
    let untouched = 0;
    for (const c of deckCards) {
      const st = profile.flashcards[c.id]?.status || 'new';
      if (st === 'mastered') mastered++;
      else if (st === 'learning') learning++;
      else if (st === 'review') review++;
      else untouched++;
    }
    const studied = mastered + learning + review;
    const retentionRate = studied > 0 ? Math.round((mastered / studied) * 100) : 0;
    return {
      total: deckCards.length,
      studied,
      remaining: Math.max(0, deckCards.length - mastered),
      mastered,
      learning,
      review,
      untouched,
      retentionRate,
    };
  }, [deckCards, profile.flashcards]);

  const handleFlip = () => {
    if (activeCard) {
      speakWordFeedback(activeCard.korean, profile.soundEnabled);
    }
    setIsFlipped((f) => !f);
  };

  const handleMarkOutcome = (outcome: 'mastered' | 'review', intervalDays?: number) => {
    if (!activeCard) return;
    reviewFlashcard(activeCard.id, outcome, intervalDays);
    if (profile.soundEnabled) {
      if (!isFlipped) {
        speakWordFeedback(activeCard.korean, true);
      } else if (safeIndex < deckCards.length - 1) {
        speakWordFeedback(deckCards[safeIndex + 1].korean, true);
      }
    }
    setResumePoint({
      tab: 'flashcards',
      label: `Flashcard: ${DECK_OPTIONS.find((d) => d.id === deckCategory)?.label || 'Từ vựng'}`,
      detail: `Đang ôn từ "${activeCard.korean}" (${activeCard.vietnamese})`,
      updatedAt: Date.now(),
    });
    setIsFlipped(false);
    if (safeIndex < deckCards.length - 1) {
      setCurrentIndex(safeIndex + 1);
    } else {
      pushToast({
        title: 'Đã hoàn thành lượt thẻ trong bộ này!',
        detail: 'Bạn có thể xáo trộn thẻ hoặc chuyển sang bộ tiếp theo.',
        tone: 'success',
      });
      setCurrentIndex(0);
    }
  };

  const handleJumpToCard = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpInput, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= deckCards.length) {
      setIsFlipped(false);
      setCurrentIndex(num - 1);
      setJumpInput('');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#5B3E96] dark:text-[#CBB8FA]">SMART FLASHCARD</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
            Ghi nhớ từ vựng bằng thẻ thông minh
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Liên kết với {allVocabulary.length.toLocaleString('vi-VN')} từ vựng tiếng Hàn. Nhấn thẻ để lật mặt sau và ôn tập ngắt quãng thông minh.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShuffleSeed((s) => s + 1);
            setCurrentIndex(0);
            setIsFlipped(false);
            pushToast({ title: 'Đã xáo trộn thứ tự thẻ', tone: 'info' });
          }}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#F5F2FD] dark:bg-[#2F2840] hover:bg-[#DED4F8]/70 dark:hover:bg-[#3C3352] text-[#5B3E96] dark:text-[#D5C6FC] text-sm font-semibold flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <Shuffle className="w-4 h-4" />
          <span>Xáo trộn thẻ</span>
        </button>
      </div>

      {/* Deck Selector Tabs */}
      <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {DECK_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDeckCategory(opt.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                deckCategory === opt.id
                  ? 'bg-[#7658CA] text-white'
                  : 'bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
              }`}
            >
              {opt.id === 'all_vocab' ? `Kho ${allVocabulary.length.toLocaleString('vi-VN')} từ` : opt.label}
            </button>
          ))}
        </div>

        {deckCategory === 'by_topic' && (
          <div className="flex items-center gap-2 pt-1">
            <label htmlFor="fc-topic-select" className="text-xs font-semibold text-[var(--km-text-muted)]">
              Chọn chủ đề:
            </label>
            <select
              id="fc-topic-select"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value as TopicId)}
              className="h-9 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-xs font-medium text-[var(--km-text)]"
            >
              {(Object.keys(TOPIC_LABELS) as TopicId[]).map((t) => (
                <option key={t} value={t}>
                  {TOPIC_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-[var(--km-border)] text-xs">
          <div>
            <span className="text-[var(--km-text-muted)]">Đã học: </span>
            <strong className="text-[var(--km-text)] font-mono tabular-nums">{stats.studied}/{stats.total}</strong>
          </div>
          <div>
            <span className="text-[var(--km-text-muted)]">Còn lại: </span>
            <strong className="text-[var(--km-text)] font-mono tabular-nums">{stats.remaining}</strong>
          </div>
          <div>
            <span className="text-[var(--km-text-muted)]">Đã nhớ: </span>
            <strong className="text-[#1E6B52] dark:text-[#7CD9B8] font-mono tabular-nums">{stats.mastered}</strong>
          </div>
          <div>
            <span className="text-[var(--km-text-muted)]">Cần ôn lại: </span>
            <strong className="text-[#9D2B54] dark:text-[#F494B5] font-mono tabular-nums">{stats.review}</strong>
          </div>
          <div>
            <span className="text-[var(--km-text-muted)]">Tỷ lệ ghi nhớ: </span>
            <strong className="text-[#5B3E96] dark:text-[#CBB8FA] font-mono tabular-nums">{stats.retentionRate}%</strong>
          </div>
        </div>
      </div>

      {/* Main Flashcard Stage */}
      {!activeCard ? (
        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-10 text-center space-y-3">
          <p className="text-lg font-bold text-[var(--km-text)]">Bộ thẻ này hiện đang trống</p>
          <p className="text-sm text-[var(--km-text-muted)]">
            {deckCategory === 'need_review'
              ? 'Tuyệt vời! Hiện không có từ nào bị đánh dấu cần ôn gấp.'
              : 'Hãy thêm từ từ mục Tra cứu hoặc chọn một bộ thẻ khác ở trên.'}
          </p>
          <button
            type="button"
            onClick={() => setDeckCategory('first_100')}
            className="min-h-[42px] px-5 py-2 rounded-2xl bg-[#7658CA] text-white text-sm font-semibold"
          >
            Mở bộ 100 từ cơ bản đầu tiên
          </button>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Card Progress Bar + Quick Jump */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--km-text-muted)]">
            <span className={`font-semibold ${STATUS_META[cardStatus].colorClass}`}>
              Trạng thái: {STATUS_META[cardStatus].label}
              {cardProgress?.intervalDays ? ` · Lịch ôn: ${cardProgress.intervalDays} ngày` : ''}
            </span>
            <div className="flex items-center gap-2">
              {deckCards.length > 50 && (
                <form onSubmit={handleJumpToCard} className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={deckCards.length}
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    placeholder="Số thẻ..."
                    aria-label="Đi tới số thẻ"
                    className="w-20 h-7 px-2 rounded-lg bg-[var(--km-surface)] border border-[var(--km-border)] text-[var(--km-text)] text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="h-7 px-2 rounded-lg bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-[var(--km-text)] text-[11px] font-semibold"
                  >
                    Đi
                  </button>
                </form>
              )}
              <span className="font-mono tabular-nums">
                Thẻ {safeIndex + 1} / {deckCards.length}
              </span>
            </div>
          </div>

          {/* 3D Flip Card */}
          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              onClick={handleFlip}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleFlip();
                }
              }}
              aria-label="Lật thẻ ghi nhớ"
              className={`relative w-full min-h-[340px] sm:min-h-[370px] cursor-pointer transition-transform duration-500 transform-style-3d ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* FRONT */}
              <div className="absolute inset-0 backface-hidden bg-[var(--km-surface)] border border-[#DDD3F8] dark:border-[#493D66] rounded-3xl p-6 sm:p-8 shadow-[0_12px_32px_-16px_rgba(91,62,150,0.18)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--km-text-muted)]">
                    {LEVEL_LABELS[activeCard.level]} · {TOPIC_LABELS[activeCard.topic]}
                  </span>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(activeCard.id)}
                      className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${
                        profile.favorites.includes(activeCard.id)
                          ? 'bg-[#FDF2F5] dark:bg-[#462634] text-[#D94F7E] dark:text-[#F7A3BE]'
                          : 'bg-[var(--km-surface-alt)] text-[var(--km-text-muted)]'
                      }`}
                      aria-label="Đánh dấu yêu thích"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          profile.favorites.includes(activeCard.id) ? 'fill-current' : ''
                        }`}
                      />
                    </button>
                    <SpeakButton
                      id={`fc_front_${activeCard.id}`}
                      text={activeCard.korean}
                      lang="ko-KR"
                      size="sm"
                      tone="lavender"
                      title="Nghe phát âm tiếng Hàn"
                    />
                  </div>
                </div>

                <div className="text-center space-y-3 my-auto py-4">
                  <p className="font-korean text-4xl sm:text-5xl font-bold text-[var(--km-text)]">
                    {activeCard.korean}
                  </p>
                  <p className="text-sm text-[var(--km-text-muted)]">
                    {activeCard.romanization} · {activeCard.partOfSpeech}
                  </p>
                </div>

                <p className="text-center text-xs text-[var(--km-text-muted)]">
                  Chạm vào thẻ để xem nghĩa tiếng Việt & ví dụ
                </p>
              </div>

              {/* BACK */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#F5F2FD] dark:bg-[#282236] border border-[#DDD3F8] dark:border-[#493D66] rounded-3xl p-6 sm:p-8 shadow-[0_12px_32px_-16px_rgba(91,62,150,0.2)] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="font-korean text-lg font-bold text-[#5B3E96] dark:text-[#D5C6FC]">
                    {activeCard.korean}
                  </span>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setShowExampleInline((s) => !s)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--km-surface)] text-xs font-semibold text-[#5B3E96] dark:text-[#D5C6FC] border border-[#DDD3F8] dark:border-[#493D66]"
                    >
                      {showExampleInline ? 'Ẩn ví dụ' : 'Xem ví dụ'}
                    </button>
                    <SpeakButton
                      id={`fc_back_${activeCard.id}`}
                      text={activeCard.korean}
                      lang="ko-KR"
                      size="sm"
                      tone="lavender"
                      title="Nghe lại từ tiếng Hàn"
                    />
                  </div>
                </div>

                <div className="space-y-3 my-auto py-2">
                  <div className="flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                    <p className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
                      {activeCard.vietnamese}
                    </p>
                    <SpeakButton
                      id={`fc_back_vi_${activeCard.id}`}
                      text={activeCard.vietnamese}
                      lang="vi-VN"
                      size="xs"
                      tone="neutral"
                      title="Đọc nghĩa tiếng Việt"
                    />
                  </div>
                  {activeCard.english && (
                    <p className="text-xs text-[var(--km-text-muted)]">English: {activeCard.english}</p>
                  )}

                  {showExampleInline && activeCard.examples[0] && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="p-3.5 rounded-2xl bg-white/90 dark:bg-[#1E1A26]/90 border border-[#DDD3F8] dark:border-[#493D66] flex items-start justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <p className="font-korean text-sm font-semibold text-[var(--km-text)]">
                          {activeCard.examples[0].korean}
                        </p>
                        <p className="text-xs text-[var(--km-text-muted)]">{activeCard.examples[0].vietnamese}</p>
                      </div>
                      <SpeakButton
                        id={`fc_back_ex_${activeCard.id}`}
                        text={`${activeCard.examples[0].korean}. ${activeCard.examples[0].vietnamese}`}
                        lang="auto"
                        size="xs"
                        tone="lavender"
                        title="Đọc câu ví dụ"
                      />
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                    <p className="text-xs text-[var(--km-text-muted)] leading-relaxed">
                      Ghi chú: {activeCard.usageNote}
                    </p>
                    <SpeakButton
                      id={`fc_back_note_${activeCard.id}`}
                      text={activeCard.usageNote}
                      lang="auto"
                      size="xs"
                      tone="neutral"
                      title="Đọc ghi chú"
                    />
                  </div>
                </div>

                <p className="text-center text-xs text-[var(--km-text-muted)]">Chạm lại để úp thẻ</p>
              </div>
            </div>
          </div>

          {/* Learning Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => {
                setIsFlipped(false);
                setCurrentIndex((i) => (i > 0 ? i - 1 : deckCards.length - 1));
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[var(--km-surface)] border border-[var(--km-border)] hover:bg-[var(--km-surface-alt)] text-sm font-semibold text-[var(--km-text)] flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Thẻ trước</span>
            </button>

            <button
              type="button"
              onClick={() => handleMarkOutcome('review')}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#FDF2F5] dark:bg-[#3A232E] hover:bg-[#F7C7D8]/70 dark:hover:bg-[#4C2C3B] border border-[#F5D0DC] dark:border-[#6A394D] text-sm font-semibold text-[#9D2B54] dark:text-[#F7A3BE] flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Cần ôn lại</span>
            </button>

            <button
              type="button"
              onClick={() => handleMarkOutcome('mastered')}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#EFFAF6] dark:bg-[#1E332C] hover:bg-[#C6EDE0]/80 dark:hover:bg-[#27443B] border border-[#C3EBDD] dark:border-[#2F594C] text-sm font-semibold text-[#1E6B52] dark:text-[#86E0C0] flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Đã nhớ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsFlipped(false);
                setCurrentIndex((i) => (i + 1) % deckCards.length);
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[var(--km-surface)] border border-[var(--km-border)] hover:bg-[var(--km-surface-alt)] text-sm font-semibold text-[var(--km-text)] flex items-center justify-center gap-1.5"
            >
              <span>Tiếp theo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Custom SRS interval scheduler */}
          <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[var(--km-text-muted)]">
              <CalendarClock className="w-4 h-4 text-[#5B3E96] dark:text-[#CBB8FA]" />
              <span>Điều chỉnh lịch lặp lại cho từ đang xem:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: 'Ôn lại hôm nay', days: 0.25, outcome: 'review' as const },
                { label: '1 ngày sau', days: 1, outcome: 'mastered' as const },
                { label: '3 ngày sau', days: 3, outcome: 'mastered' as const },
                { label: '7 ngày sau', days: 7, outcome: 'mastered' as const },
              ].map((sched) => (
                <button
                  key={sched.label}
                  type="button"
                  onClick={() => {
                    setCustomIntervalDays(sched.days);
                    handleMarkOutcome(sched.outcome, sched.days);
                  }}
                  className={`px-3 py-1.5 rounded-xl border font-medium transition-colors ${
                    customIntervalDays === sched.days
                      ? 'bg-[#F5F2FD] dark:bg-[#2F2840] border-[#7658CA] text-[#5B3E96] dark:text-[#D5C6FC]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)] hover:bg-[#F5F2FD] dark:hover:bg-[#2F2840]'
                  }`}
                >
                  {sched.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
