import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  CheckCircle2,
  Flame,
  Headphones,
  Heart,
  Layers,
  LayoutGrid,
  Music,
  Palette,
  Play,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { computeLearnerRank, useLearning } from '../context/LearningContext';
import {
  LEVEL_LABELS,
  TOPIC_LABELS,
  type HomeLayoutId,
  type HomeThemeId,
  type NavTabId,
} from '../types/korean';
import { DEFAULT_IMAGE_PATHS } from '../utils/imageTools';
import {
  HangulStickersRow,
  QuizStationeryArtwork,
  SafeIllustration,
} from './PastelIllustrations';
import { SpeakButton } from './SpeakButton';

const DAILY_SENTENCES = [
  {
    korean: '매일 조금씩 공부하면 꿈에 한 걸음 더 가까워져요.',
    romanization: 'Mae-il jo-geum-ssik gong-bu-ha-myeon kku-me han geo-reum deo ga-kka-wo-jyeo-yo.',
    vietnamese: 'Mỗi ngày học một chút, bạn sẽ tiến gần hơn một bước tới ước mơ.',
  },
  {
    korean: '오늘도 한국어와 함께 따뜻한 하루 보내세요!',
    romanization: 'O-neul-do han-gu-geo-wa ham-kke tta-tteu-tan ha-ru bo-nae-se-yo!',
    vietnamese: 'Hôm nay cũng chúc bạn có một ngày ấm áp cùng tiếng Hàn nhé!',
  },
  {
    korean: '실수해도 괜찮아요. 다시 해 보면 꼭 잘할 수 있어요.',
    romanization: 'Sil-ssu-hae-do gwaen-cha-na-yo. Da-si hae bo-myeon kkok jal-hal su i-sseo-yo.',
    vietnamese: 'Sai một chút cũng không sao đâu. Thử lại lần nữa chắc chắn bạn sẽ làm tốt.',
  },
];

const HOME_THEMES: {
  id: HomeThemeId;
  label: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'sakura',
    label: 'Hồng Anh Đào',
    desc: 'Kem sữa & hồng pastel dịu mắt',
    swatches: ['#FFFBF7', '#F7C7D8', '#D94F7E'],
  },
  {
    id: 'lavender',
    label: 'Tím Oải Hương',
    desc: 'Mộng mơ phong cách Seoul',
    swatches: ['#FAF8FF', '#DED4F8', '#6E52C4'],
  },
  {
    id: 'mint',
    label: 'Xanh Bạc Hà',
    desc: 'Tươi mát, tập trung học tập',
    swatches: ['#F5FCF9', '#C6EDE0', '#268768'],
  },
  {
    id: 'butter',
    label: 'Vàng Bơ Ấm',
    desc: 'Ấm áp như quán cà phê sáng',
    swatches: ['#FFFDF4', '#FBE9AC', '#C6891B'],
  },
  {
    id: 'night',
    label: 'Đêm Dịu Mắt',
    desc: 'Nền tối học buổi đêm',
    swatches: ['#18151C', '#2C2634', '#E86A92'],
  },
];

const HOME_LAYOUTS: {
  id: HomeLayoutId;
  label: string;
  desc: string;
}[] = [
  {
    id: 'classic',
    label: 'Đầy đủ',
    desc: 'Thẻ minh họa lớn, cân bằng truyền thống',
  },
  {
    id: 'compact',
    label: 'Gọn nhẹ',
    desc: 'Tối giản khoảng trắng, vào bài nhanh',
  },
  {
    id: 'bento',
    label: 'Bento Học Đường',
    desc: 'Bố cục ô ghép hiện đại nhiều cột',
  },
];

export const DashboardView: React.FC = () => {
  const {
    profile,
    setActiveTab,
    allVocabulary,
    allGrammar,
    updateProfileInfo,
    toggleFavorite,
    addToFlashcards,
    launchQuizFromDictionary,
    pushToast,
  } = useLearning();

  const [aiGrammarTip, setAiGrammarTip] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [showThemePanel, setShowThemePanel] = useState(false);

  const dayIndex = new Date().getDate();
  const activeLayout: HomeLayoutId = profile.homeLayout || 'classic';
  const activeTheme: HomeThemeId = profile.homeTheme || 'sakura';
  const customImages = profile.customImages || {};
  const mascotSrc = customImages.mascotAvatar || DEFAULT_IMAGE_PATHS.mascotAvatar;
  const heroBannerSrc = customImages.heroBanner || DEFAULT_IMAGE_PATHS.heroBanner;

  const dailyVocab = useMemo(() => {
    const levelPool = allVocabulary.filter(
      (v) => profile.currentLevel === 'all' || v.level === profile.currentLevel,
    );
    const pool = levelPool.length > 0 ? levelPool : allVocabulary;
    return pool[dayIndex % pool.length];
  }, [allVocabulary, profile.currentLevel, dayIndex]);

  const dailySentence = DAILY_SENTENCES[dayIndex % DAILY_SENTENCES.length];

  const dailyGrammar = useMemo(() => {
    return allGrammar[dayIndex % allGrammar.length];
  }, [allGrammar, dayIndex]);

  const masteredCount = useMemo(
    () => Object.values(profile.flashcards).filter((f) => f.status === 'mastered').length,
    [profile.flashcards],
  );

  const rankInfo = computeLearnerRank(profile.xp);
  const dailyGoalPct = Math.min(
    100,
    Math.round((profile.todayWordsStudied / Math.max(1, profile.dailyGoalWords)) * 100),
  );
  const vocabTotalLabel = allVocabulary.length.toLocaleString('vi-VN');

  const handleFetchGrammarTip = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'explain_grammar',
          payload: {
            pattern: dailyGrammar.pattern,
            level: LEVEL_LABELS[profile.currentLevel],
          },
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setAiGrammarTip(
          `Giải thích nội bộ: ${dailyGrammar.explanationVi} (${dailyGrammar.usageNote})`,
        );
      } else {
        setAiGrammarTip(data.text);
      }
    } catch {
      setAiGrammarTip(
        `Giải thích nội bộ: ${dailyGrammar.explanationVi} (${dailyGrammar.usageNote})`,
      );
    } finally {
      setAiLoading(false);
    }
  };

  const featureCards: {
    id: NavTabId;
    num: string;
    title: string;
    subtitle: string;
    description: string;
    cardStyle: string;
    accentText: string;
    btnStyle: string;
    icon: React.FC<{ className?: string }>;
    imageSrc?: string;
    customArt?: React.ReactNode;
  }[] = [
    {
      id: 'dictionary',
      num: '01',
      title: 'TRA CỨU',
      subtitle: 'Từ điển tiếng Hàn',
      description: `Tra cứu nhanh ${vocabTotalLabel} từ vựng và ngữ pháp theo 20 chủ đề cùng ví dụ, phát âm và ghi chú sử dụng.`,
      cardStyle: 'bg-[#FDF2F5] dark:bg-[#2F2129] border-[#F5D0DC] dark:border-[#5D3647]',
      accentText: 'text-[#9D2B54] dark:text-[#F6A5C0]',
      btnStyle: 'bg-[#D94F7E] hover:bg-[#C23E6B] text-white',
      icon: Search,
      imageSrc: customImages.cardDictionary || DEFAULT_IMAGE_PATHS.cardDictionary,
    },
    {
      id: 'flashcards',
      num: '02',
      title: 'GHI NHỚ',
      subtitle: 'Flashcard thông minh',
      description:
        'Lật thẻ 3D mượt mà, phân loại mức độ thuộc và tự động lặp lại ngắt quãng những từ dễ quên.',
      cardStyle: 'bg-[#F5F2FD] dark:bg-[#262236] border-[#DDD3F8] dark:border-[#493E6E]',
      accentText: 'text-[#5B3E96] dark:text-[#CFC0FA]',
      btnStyle: 'bg-[#7658CA] hover:bg-[#6245B5] text-white',
      icon: Layers,
      imageSrc: customImages.cardFlashcards || DEFAULT_IMAGE_PATHS.cardFlashcards,
    },
    {
      id: 'speaking',
      num: '03',
      title: 'ĐỌC ÂM',
      subtitle: 'Luyện nghe & phát âm',
      description:
        'Học bảng chữ cái Hangul, ghép âm tiết trực tiếp, thu âm giọng đọc và luyện nghe 6 cấp độ.',
      cardStyle: 'bg-[#EFFAF6] dark:bg-[#1E2E29] border-[#C3EBDD] dark:border-[#2F594B]',
      accentText: 'text-[#1E6B52] dark:text-[#86E0C0]',
      btnStyle: 'bg-[#268768] hover:bg-[#1E6E54] text-white',
      icon: Headphones,
      imageSrc: customImages.cardSpeaking || DEFAULT_IMAGE_PATHS.cardSpeaking,
    },
    {
      id: 'quiz',
      num: '04',
      title: 'KIỂM TRA',
      subtitle: 'Quiz kiến thức tương tác',
      description:
        '10 dạng bài đa dạng: ghép thẻ, sắp xếp câu, nghe chọn đáp án, tìm lỗi sai kèm giải thích chi tiết.',
      cardStyle: 'bg-[#FEF9EB] dark:bg-[#312A1D] border-[#F5E2A8] dark:border-[#63512B]',
      accentText: 'text-[#8A5A10] dark:text-[#F6D37C]',
      btnStyle: 'bg-[#C6891B] hover:bg-[#AC7513] text-white',
      icon: CheckCircle2,
      imageSrc: customImages.cardQuiz,
      customArt: <QuizStationeryArtwork className="w-full h-full object-cover" />,
    },
    {
      id: 'topik',
      num: '05',
      title: 'THI THỬ',
      subtitle: 'Mô phỏng kỳ thi TOPIK',
      description:
        'Đề luyện tập TOPIK I & II đủ 3 kỹ năng Nghe, Đọc, Viết có đồng hồ, đánh dấu câu và biểu đồ phân tích.',
      cardStyle: 'bg-[#F3F5FE] dark:bg-[#222638] border-[#CED6F8] dark:border-[#3B466E]',
      accentText: 'text-[#36468A] dark:text-[#A9BAFA]',
      btnStyle: 'bg-[#4E64C4] hover:bg-[#3E52AE] text-white',
      icon: Award,
      imageSrc: customImages.cardTopik || DEFAULT_IMAGE_PATHS.cardTopik,
    },
  ];

  const isDailyFav = profile.favorites.includes(dailyVocab.id);

  const renderCustomizerToolbarButton = (
    <button
      type="button"
      onClick={() => setShowThemePanel((v) => !v)}
      aria-expanded={showThemePanel}
      className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
        showThemePanel
          ? 'bg-[var(--km-accent)] border-[var(--km-accent)] text-white'
          : 'bg-[var(--km-accent-soft)] border-[var(--km-accent-border)] text-[var(--km-accent-ink)]'
      }`}
      title="Đổi màu sắc & bố cục trang chủ"
    >
      <Palette className="w-4 h-4" />
      <span>Đổi giao diện</span>
    </button>
  );

  const renderThemeCustomizerPanel = showThemePanel && (
    <section
      aria-label="Tùy chỉnh giao diện trang chủ"
      className="bg-[var(--km-surface)] border border-[var(--km-accent-border)] rounded-3xl p-5 sm:p-6 shadow-[0_12px_32px_-16px_rgba(74,52,62,0.18)] space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[var(--km-accent-ink)]">TÙY CHỈNH TRANG CHỦ</p>
          <h2 className="text-base sm:text-lg font-bold text-[var(--km-text)]">
            Chọn bảng màu & bố cục hiển thị yêu thích
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowThemePanel(false)}
          className="min-h-[36px] min-w-[36px] rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-[var(--km-text-muted)] hover:text-[var(--km-text)] flex items-center justify-center"
          aria-label="Đóng bảng tùy chỉnh"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 5 Theme Options */}
        <div className="lg:col-span-7 space-y-2.5">
          <p className="text-xs font-semibold text-[var(--km-text-muted)]">Bảng màu chủ đề (5 mẫu)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {HOME_THEMES.map((t) => {
              const selected = activeTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    updateProfileInfo({ homeTheme: t.id });
                    pushToast({ title: `Đã chuyển sang giao diện ${t.label}`, tone: 'info' });
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 ${
                    selected
                      ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] ring-1 ring-[var(--km-accent)]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] hover:border-[var(--km-accent-border)]'
                  }`}
                >
                  <div className="flex -space-x-1.5 pt-0.5 shrink-0">
                    {t.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--km-text)] truncate">{t.label}</p>
                    <p className="text-[11px] text-[var(--km-text-muted)] leading-snug">{t.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Layout Options */}
        <div className="lg:col-span-5 space-y-2.5">
          <p className="text-xs font-semibold text-[var(--km-text-muted)] flex items-center gap-1.5">
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Bố cục trang chủ (3 kiểu)</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
            {HOME_LAYOUTS.map((l) => {
              const selected = activeLayout === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    updateProfileInfo({ homeLayout: l.id });
                    pushToast({ title: `Đã chọn bố cục ${l.label}`, tone: 'info' });
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    selected
                      ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] ring-1 ring-[var(--km-accent)]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] hover:border-[var(--km-accent-border)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[var(--km-text)]">{l.label}</p>
                    {selected && (
                      <span className="text-[11px] font-semibold text-[var(--km-accent-ink)]">Đang dùng</span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--km-text-muted)] mt-0.5">{l.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );

  const renderAudioToolbar = (
    <div className="flex flex-wrap items-center gap-1.5">
      {renderCustomizerToolbarButton}
      <button
        type="button"
        onClick={() => updateProfileInfo({ soundEnabled: !profile.soundEnabled })}
        className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
          profile.soundEnabled
            ? 'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0]'
            : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
        }`}
        title="Bật hoặc tắt tự động đọc từ tiếng Hàn khi học"
      >
        {profile.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        <span>Đọc từ</span>
      </button>
      <button
        type="button"
        onClick={() => updateProfileInfo({ bgmEnabled: !profile.bgmEnabled })}
        className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
          profile.bgmEnabled
            ? 'bg-[#F5F2FD] dark:bg-[#2C2540] border-[#DDD3F8] dark:border-[#514378] text-[#5B3E96] dark:text-[#D5C6FC]'
            : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
        }`}
        title="Nhạc nền thư giãn nhẹ nhàng"
      >
        <Music className="w-4 h-4" />
        <span>Nhạc nền</span>
      </button>
    </div>
  );

  const renderHeroActionButtons = (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      {profile.resumePoint ? (
        <button
          type="button"
          onClick={() => setActiveTab(profile.resumePoint!.tab)}
          className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[var(--km-accent)] hover:bg-[var(--km-accent-hover)] text-white text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Tiếp tục: {profile.resumePoint.label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setActiveTab('flashcards')}
          className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[var(--km-accent)] hover:bg-[var(--km-accent-hover)] text-white text-sm font-semibold flex items-center gap-2 transition-colors"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Bắt đầu học ngay</span>
        </button>
      )}

      <button
        type="button"
        onClick={() =>
          launchQuizFromDictionary({
            level: profile.currentLevel,
            topic: 'all',
          })
        }
        className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#FEF9EB] dark:bg-[#352D1E] hover:bg-[#FBE9AC]/70 dark:hover:bg-[#473B26] border border-[#F5E2A8] dark:border-[#6A5730] text-[#8A5A10] dark:text-[#F6D37C] text-sm font-semibold flex items-center gap-2 transition-colors"
      >
        <Zap className="w-4 h-4" />
        <span>Thử thách 5 phút</span>
      </button>
    </div>
  );

  const renderStatsBar = (
    <section
      aria-label="Tiến độ cá nhân"
      className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 sm:p-6 shadow-[0_8px_24px_-16px_rgba(74,52,62,0.08)]"
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-center">
        <div>
          <p className="text-xs text-[var(--km-text-muted)]">Người học</p>
          <p className="text-sm sm:text-base font-bold text-[var(--km-text)] truncate">{profile.name}</p>
          <p className="text-xs text-[var(--km-accent-ink)] font-medium">{LEVEL_LABELS[profile.currentLevel]}</p>
        </div>

        <div>
          <p className="text-xs text-[var(--km-text-muted)]">Cấp độ hiện tại</p>
          <p className="text-sm sm:text-base font-bold text-[#5B3E96] dark:text-[#CFC0FA]">{rankInfo.rank}</p>
          <p className="text-xs text-[var(--km-text-muted)] tabular-nums">
            {rankInfo.nextRank ? `Còn ${rankInfo.nextThreshold - profile.xp} XP lên ${rankInfo.nextRank}` : 'Cấp bậc cao nhất'}
          </p>
        </div>

        <div>
          <p className="text-xs text-[var(--km-text-muted)]">Tổng điểm XP</p>
          <p className="text-xl font-bold text-[var(--km-text)] font-mono tabular-nums">{profile.xp}</p>
          <p className="text-xs text-[var(--km-text-muted)] tabular-nums">Hôm nay +{profile.todayXpEarned} XP</p>
        </div>

        <div>
          <p className="text-xs text-[var(--km-text-muted)]">Từ đã ghi nhớ</p>
          <p className="text-xl font-bold text-[#1E6B52] dark:text-[#7CD9B8] font-mono tabular-nums">{masteredCount}</p>
          <p className="text-xs text-[var(--km-text-muted)] tabular-nums">{vocabTotalLabel} từ trong kho</p>
        </div>

        <div>
          <p className="text-xs text-[var(--km-text-muted)]">Chuỗi ngày học</p>
          <p className="text-xl font-bold text-[var(--km-accent)] font-mono tabular-nums flex items-center gap-1.5">
            <Flame className="w-5 h-5" />
            <span>{profile.streakDays} ngày</span>
          </p>
          <p className="text-xs text-[var(--km-text-muted)] tabular-nums">{profile.unlockedBadges.length}/7 huy hiệu</p>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-[var(--km-text)]">Mục tiêu hôm nay</span>
            <span className="font-mono tabular-nums text-[var(--km-text-muted)]">
              {profile.todayWordsStudied}/{profile.dailyGoalWords} từ
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--km-surface-alt)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--km-accent)] transition-all duration-300"
              style={{ width: `${dailyGoalPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--km-text-muted)] mt-1 tabular-nums">{dailyGoalPct}% hoàn thành</p>
        </div>
      </div>
    </section>
  );

  const renderDailyVocabCard = (
    <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 space-y-4 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#9D2B54] dark:text-[#F6A5C0]">
            Từ vựng hôm nay · {TOPIC_LABELS[dailyVocab.topic]}
          </span>
          <button
            type="button"
            onClick={() => toggleFavorite(dailyVocab.id)}
            className={`min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center transition-colors ${
              isDailyFav
                ? 'text-[#D94F7E] dark:text-[#F6A5C0] bg-[#FDF2F5] dark:bg-[#3A232E]'
                : 'text-[var(--km-text-muted)] hover:bg-[var(--km-surface-alt)]'
            }`}
            aria-label="Yêu thích từ vựng hôm nay"
          >
            <Heart className={`w-4 h-4 ${isDailyFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-korean text-3xl font-bold text-[var(--km-text)]">{dailyVocab.korean}</p>
            <p className="text-xs text-[var(--km-text-muted)] mt-0.5">
              {dailyVocab.romanization} · {dailyVocab.partOfSpeech}
            </p>
          </div>
          <SpeakButton
            id={`home_daily_vocab_${dailyVocab.id}`}
            text={dailyVocab.korean}
            lang="ko-KR"
            size="md"
            tone="pastel"
            title="Nghe phát âm từ hôm nay"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-base font-semibold text-[var(--km-text)]">{dailyVocab.vietnamese}</p>
          <SpeakButton
            id={`home_daily_vocab_vi_${dailyVocab.id}`}
            text={dailyVocab.vietnamese}
            lang="vi-VN"
            size="xs"
            tone="neutral"
            title="Đọc nghĩa tiếng Việt"
          />
        </div>
        {dailyVocab.examples[0] && (
          <div className="text-xs text-[var(--km-text-muted)] pt-2 border-t border-[var(--km-border)] flex items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="font-korean font-medium text-[var(--km-text)]">{dailyVocab.examples[0].korean}</p>
              <p>{dailyVocab.examples[0].vietnamese}</p>
            </div>
            <SpeakButton
              id={`home_daily_vocab_ex_${dailyVocab.id}`}
              text={`${dailyVocab.examples[0].korean}. ${dailyVocab.examples[0].vietnamese}`}
              lang="auto"
              size="xs"
              tone="pastel"
              title="Đọc câu ví dụ (Hàn – Việt)"
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-2">
        <button
          type="button"
          onClick={() => addToFlashcards(dailyVocab.id)}
          className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#F5F2FD] dark:bg-[#2F2840] hover:bg-[#DED4F8]/70 dark:hover:bg-[#3C3352] text-[#5B3E96] dark:text-[#D5C6FC] text-xs font-semibold transition-colors"
        >
          + Lưu Flashcard
        </button>
        <button
          type="button"
          onClick={() => launchQuizFromDictionary({ wordId: dailyVocab.id })}
          className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#FEF9EB] dark:bg-[#352D1E] hover:bg-[#FBE9AC]/70 dark:hover:bg-[#473B26] text-[#8A5A10] dark:text-[#F6D37C] text-xs font-semibold transition-colors"
        >
          Kiểm tra từ này
        </button>
      </div>
    </div>
  );

  const renderDailySentenceCard = (
    <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 space-y-4 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#1E6B52] dark:text-[#86E0C0]">Câu tiếng Hàn mỗi ngày</span>
          <SpeakButton
            id="home_daily_sentence_ko"
            text={dailySentence.korean}
            lang="ko-KR"
            size="sm"
            tone="mint"
            title="Đọc câu tiếng Hàn mỗi ngày"
          />
        </div>
        <p className="font-korean text-lg font-bold text-[var(--km-text)] leading-relaxed">
          “{dailySentence.korean}”
        </p>
        <p className="text-xs text-[var(--km-text-muted)]">{dailySentence.romanization}</p>
        <div className="pt-2 border-t border-[var(--km-border)] flex items-start justify-between gap-2">
          <p className="text-sm text-[var(--km-text-muted)]">{dailySentence.vietnamese}</p>
          <SpeakButton
            id="home_daily_sentence_vi"
            text={dailySentence.vietnamese}
            lang="vi-VN"
            size="xs"
            tone="neutral"
            title="Đọc bản dịch tiếng Việt"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setActiveTab('speaking')}
        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#EFFAF6] dark:bg-[#1E332C] hover:bg-[#C6EDE0]/70 dark:hover:bg-[#29473E] text-[#1E6B52] dark:text-[#86E0C0] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
      >
        <Headphones className="w-4 h-4" />
        <span>Luyện đọc câu cùng Đọc âm</span>
      </button>
    </div>
  );

  const renderDailyGrammarCard = (
    <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 space-y-4 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5B3E96] dark:text-[#CFC0FA]">
            Mẫu ngữ pháp hôm nay · {LEVEL_LABELS[dailyGrammar.level]}
          </span>
          <div className="flex items-center gap-1.5">
            <SpeakButton
              id={`home_daily_grammar_${dailyGrammar.id}`}
              text={`${dailyGrammar.pattern}. ${dailyGrammar.meaningVi}. ${dailyGrammar.explanationVi}`}
              lang="auto"
              size="xs"
              tone="lavender"
              title="Đọc mẫu ngữ pháp & giải thích"
            />
            <BookMarked className="w-4 h-4 text-[#5B3E96] dark:text-[#CFC0FA]" />
          </div>
        </div>

        <p className="font-korean text-xl font-bold text-[var(--km-text)]">{dailyGrammar.pattern}</p>
        <p className="text-sm font-semibold text-[#5B3E96] dark:text-[#CFC0FA]">{dailyGrammar.meaningVi}</p>
        <p className="text-xs text-[var(--km-text-muted)] leading-relaxed">{dailyGrammar.explanationVi}</p>

        {aiGrammarTip && (
          <div className="p-3 rounded-2xl bg-[#F5F2FD] dark:bg-[#282236] text-xs text-[var(--km-text)] leading-relaxed whitespace-pre-line flex items-start justify-between gap-2">
            <span>{aiGrammarTip}</span>
            <SpeakButton
              id={`home_daily_grammar_ai_${dailyGrammar.id}`}
              text={aiGrammarTip}
              lang="auto"
              size="xs"
              tone="lavender"
              title="Đọc giải thích chi tiết"
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleFetchGrammarTip}
          disabled={aiLoading}
          className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#F5F2FD] dark:bg-[#2F2840] hover:bg-[#DED4F8]/70 dark:hover:bg-[#3C3352] text-[#5B3E96] dark:text-[#D5C6FC] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{aiLoading ? 'Đang tải...' : 'Giải thích sâu hơn'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('dictionary')}
          className="min-h-[40px] px-3 py-2 rounded-xl border border-[var(--km-border)] hover:bg-[var(--km-surface-alt)] text-[var(--km-text)] text-xs font-semibold transition-colors"
        >
          Mở Từ điển
        </button>
      </div>
    </div>
  );

  // COMPACT LAYOUT
  if (activeLayout === 'compact') {
    return (
      <div className="space-y-6 pb-10">
        {renderThemeCustomizerPanel}

        {/* Compact Top Banner */}
        <section className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 sm:p-6 shadow-[0_8px_24px_-16px_rgba(74,52,62,0.1)] space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <SafeIllustration
                src={mascotSrc}
                alt="Mascot gấu Tori hướng dẫn học tiếng Hàn"
                className="w-12 h-12 rounded-2xl object-cover border border-[var(--km-accent-border)] shrink-0"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-korean text-xl sm:text-2xl font-bold text-[var(--km-text)] leading-snug">
                    안녕하세요! 오늘도 한국어 공부해요!
                  </h1>
                  <SpeakButton
                    id="home_hero_greeting_compact"
                    text="안녕하세요! 오늘도 한국어 공부해요! Chào bạn! Cùng học tiếng Hàn hôm nay nhé!"
                    lang="auto"
                    size="xs"
                    tone="pastel"
                    title="Đọc lời chào (Hàn – Việt)"
                  />
                </div>
                <p className="text-xs sm:text-sm text-[var(--km-text-muted)]">
                  Chào {profile.name}! Hôm nay: {profile.todayWordsStudied}/{profile.dailyGoalWords} từ · {profile.xp} XP · Chuỗi {profile.streakDays} ngày · Kho {vocabTotalLabel} từ
                </p>
              </div>
            </div>

            {renderAudioToolbar}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--km-border)]">
            {renderHeroActionButtons}
            <HangulStickersRow />
          </div>
        </section>

        {/* Compact 5-Module Grid */}
        <section aria-labelledby="main-modules-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="main-modules-heading" className="text-lg font-bold text-[var(--km-text)]">
              5 Khu vực học nhanh
            </h2>
            <span className="text-xs text-[var(--km-text-muted)]">{LEVEL_LABELS[profile.currentLevel]}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {featureCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.id}
                  className={`rounded-2xl border ${card.cardStyle} p-4 flex flex-col justify-between gap-3`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={card.accentText}>
                        {card.num}. {card.title}
                      </span>
                      <Icon className={`w-4 h-4 ${card.accentText}`} />
                    </div>
                    <h3 className="text-base font-bold text-[var(--km-text)]">{card.subtitle}</h3>
                    <p className="text-xs text-[var(--km-text-muted)] line-clamp-2">{card.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab(card.id)}
                    className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${card.btnStyle}`}
                  >
                    <span>Bắt đầu</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Compact Daily Trio */}
        <section aria-labelledby="daily-study-heading" className="space-y-3">
          <h2 id="daily-study-heading" className="text-lg font-bold text-[var(--km-text)]">
            Góc học tập mỗi ngày
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {renderDailyVocabCard}
            {renderDailySentenceCard}
            {renderDailyGrammarCard}
          </div>
        </section>
      </div>
    );
  }

  // BENTO LAYOUT
  if (activeLayout === 'bento') {
    return (
      <div className="space-y-8 pb-10">
        {renderThemeCustomizerPanel}

        {/* Bento Top Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Greeting Cell */}
          <div className="lg:col-span-7 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-[0_10px_32px_-16px_rgba(74,52,62,0.12)]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <SafeIllustration
                    src={mascotSrc}
                    alt="Mascot gấu Tori hướng dẫn học tiếng Hàn"
                    className="w-12 h-12 rounded-2xl object-cover border border-[var(--km-accent-border)] shrink-0"
                  />
                  <div>
                    <p className="text-xs font-medium text-[var(--km-text-muted)]">
                      Xin chào {profile.name} · Trợ lý Tori
                    </p>
                    <p className="text-xs text-[var(--km-accent-ink)] font-medium">
                      Kho từ vựng {vocabTotalLabel} từ · {LEVEL_LABELS[profile.currentLevel]}
                    </p>
                  </div>
                </div>
                {renderAudioToolbar}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h1 className="font-korean text-2xl sm:text-3xl font-bold text-[var(--km-text)] leading-snug">
                    안녕하세요! 오늘도 한국어 공부해요!
                  </h1>
                  <SpeakButton
                    id="home_hero_greeting_bento"
                    text="안녕하세요! 오늘도 한국어 공부해요! Chào bạn! Cùng học tiếng Hàn hôm nay nhé!"
                    lang="auto"
                    size="xs"
                    tone="pastel"
                    title="Đọc lời chào (Hàn – Việt)"
                  />
                </div>
                <p className="text-sm sm:text-base text-[var(--km-text-muted)] font-medium">
                  Chào bạn! Cùng học tiếng Hàn hôm nay nhé!
                </p>
              </div>
              <HangulStickersRow />
            </div>

            {renderHeroActionButtons}
          </div>

          {/* Bento Stats & Illustration Cells */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="col-span-2 rounded-3xl overflow-hidden border border-[var(--km-border)] bg-[var(--km-surface)] min-h-[160px] max-h-[200px]">
              <SafeIllustration
                src={heroBannerSrc}
                alt="Góc học tiếng Hàn phong cách quán cà phê Seoul pastel"
                className="w-full h-full object-cover"
                fallbackLabel="Seoul Study Corner"
              />
            </div>

            <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-4 flex flex-col justify-between">
              <p className="text-xs text-[var(--km-text-muted)]">Chuỗi học & XP</p>
              <p className="text-xl font-bold font-mono text-[var(--km-accent)] tabular-nums flex items-center gap-1.5 mt-1">
                <Flame className="w-5 h-5" />
                <span>{profile.streakDays} ngày</span>
              </p>
              <p className="text-xs text-[var(--km-text-muted)] tabular-nums mt-1">
                {profile.xp} XP · {rankInfo.rank}
              </p>
            </div>

            <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--km-text-muted)]">Mục tiêu ngày</span>
                <span className="font-mono font-bold text-[#1E6B52] dark:text-[#7CD9B8] tabular-nums">
                  {dailyGoalPct}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[var(--km-surface-alt)] overflow-hidden my-2">
                <div
                  className="h-full rounded-full bg-[var(--km-accent)] transition-all duration-300"
                  style={{ width: `${dailyGoalPct}%` }}
                />
              </div>
              <p className="text-xs text-[var(--km-text-muted)] tabular-nums">
                {masteredCount} từ đã nhớ · {profile.unlockedBadges.length}/7 huy hiệu
              </p>
            </div>
          </div>
        </section>

        {/* Bento Asymmetric 5 Feature Modules */}
        <section aria-labelledby="main-modules-heading" className="space-y-4">
          <h2 id="main-modules-heading" className="text-xl font-bold text-[var(--km-text)]">
            Bento Học Đường · 5 Khu vực chính
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            {featureCards.map((card, idx) => {
              const Icon = card.icon;
              const colSpan = idx < 2 ? 'md:col-span-3' : 'md:col-span-2';
              return (
                <article
                  key={card.id}
                  className={`${colSpan} group rounded-3xl border ${card.cardStyle} overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5`}
                >
                  <div className="p-5 flex flex-col sm:flex-row gap-4 items-center">
                    <div className="w-full sm:w-28 h-24 rounded-2xl overflow-hidden bg-white/60 dark:bg-black/20 border border-black/5 dark:border-white/10 shrink-0">
                      {card.imageSrc ? (
                        <SafeIllustration
                          src={card.imageSrc}
                          alt={`${card.title} - ${card.subtitle}`}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          fallbackLabel={card.title}
                        />
                      ) : (
                        card.customArt
                      )}
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className={card.accentText}>
                          {card.num}. {card.title}
                        </span>
                        <Icon className={`w-4 h-4 ${card.accentText}`} />
                      </div>
                      <h3 className="text-base font-bold text-[var(--km-text)]">{card.subtitle}</h3>
                      <p className="text-xs text-[var(--km-text-muted)] leading-relaxed">{card.description}</p>
                    </div>
                  </div>
                  <div className="px-5 pb-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab(card.id)}
                      className={`w-full min-h-[40px] px-4 py-2 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${card.btnStyle}`}
                    >
                      <span>Bắt đầu</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Bento Daily Trio */}
        <section aria-labelledby="daily-study-heading" className="space-y-4">
          <h2 id="daily-study-heading" className="text-xl font-bold text-[var(--km-text)]">
            Góc học tập mỗi ngày
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {renderDailyVocabCard}
            {renderDailySentenceCard}
            {renderDailyGrammarCard}
          </div>
        </section>
      </div>
    );
  }

  // CLASSIC LAYOUT (DEFAULT)
  return (
    <div className="space-y-10 pb-10">
      {renderThemeCustomizerPanel}

      {/* HERO SECTION: 2-Column Balanced Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 sm:p-8 shadow-[0_10px_32px_-16px_rgba(74,52,62,0.12)] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <SafeIllustration
                  src={mascotSrc}
                  alt="Mascot gấu Tori hướng dẫn học tiếng Hàn"
                  className="w-14 h-14 rounded-2xl object-cover border border-[var(--km-accent-border)] shrink-0"
                />
                <div>
                  <p className="text-xs font-medium text-[var(--km-text-muted)]">
                    Xin chào {profile.name} · Trợ lý học tập Tori
                  </p>
                  <p className="text-xs text-[var(--km-accent-ink)] font-medium">
                    Mỗi ngày một chút tiếng Hàn – Mỗi ngày tiến gần hơn đến ước mơ!
                  </p>
                </div>
              </div>

              {renderAudioToolbar}
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-start justify-between gap-2">
                <h1 className="font-korean text-2xl sm:text-4xl font-bold tracking-tight text-[var(--km-text)] leading-snug">
                  안녕하세요! 오늘도 한국어 공부해요!
                </h1>
                <SpeakButton
                  id="home_hero_greeting_classic"
                  text="안녕하세요! 오늘도 한국어 공부해요! Chào bạn! Cùng học tiếng Hàn hôm nay nhé!"
                  lang="auto"
                  size="sm"
                  tone="pastel"
                  title="Đọc lời chào (Hàn – Việt)"
                />
              </div>
              <p className="text-base sm:text-lg text-[var(--km-text-muted)] font-medium">
                Chào bạn! Cùng học tiếng Hàn hôm nay nhé!
              </p>
            </div>

            <HangulStickersRow />
          </div>

          {renderHeroActionButtons}
        </div>

        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[var(--km-border)] bg-[var(--km-surface)] shadow-[0_10px_32px_-16px_rgba(74,52,62,0.12)] min-h-[240px]">
          <SafeIllustration
            src={heroBannerSrc}
            alt="Góc học tiếng Hàn phong cách quán cà phê Seoul pastel"
            className="w-full h-full object-cover"
            fallbackLabel="Seoul Study Corner"
          />
        </div>
      </section>

      {/* PERSONAL LEARNER STATS BAR */}
      {renderStatsBar}

      {/* 5 MAIN FEATURE CARDS */}
      <section aria-labelledby="main-modules-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="main-modules-heading" className="text-xl sm:text-2xl font-bold text-[var(--km-text)]">
              5 Khu vực học tập toàn diện
            </h2>
            <p className="text-sm text-[var(--km-text-muted)]">
              Liên kết trực tiếp kho {vocabTotalLabel} từ vựng và tiến độ cá nhân của bạn.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.id}
                className={`group rounded-3xl border ${card.cardStyle} overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 shadow-[0_8px_24px_-16px_rgba(74,52,62,0.1)]`}
              >
                <div>
                  <div className="aspect-[16/10] w-full overflow-hidden bg-white/60 dark:bg-black/20 border-b border-black/5 dark:border-white/10">
                    {card.imageSrc ? (
                      <SafeIllustration
                        src={card.imageSrc}
                        alt={`${card.title} - ${card.subtitle}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        fallbackLabel={card.title}
                      />
                    ) : (
                      card.customArt
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={card.accentText}>
                        {card.num}. {card.title}
                      </span>
                      <Icon className={`w-4 h-4 ${card.accentText}`} />
                    </div>
                    <h3 className="text-lg font-bold text-[var(--km-text)]">{card.subtitle}</h3>
                    <p className="text-sm text-[var(--km-text-muted)] leading-relaxed">{card.description}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab(card.id)}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${card.btnStyle}`}
                  >
                    <span>Bắt đầu</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* DAILY STUDY AREA */}
      <section aria-labelledby="daily-study-heading" className="space-y-4">
        <h2 id="daily-study-heading" className="text-xl sm:text-2xl font-bold text-[var(--km-text)]">
          Góc học tập mỗi ngày
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {renderDailyVocabCard}
          {renderDailySentenceCard}
          {renderDailyGrammarCard}
        </div>
      </section>
    </div>
  );
};
