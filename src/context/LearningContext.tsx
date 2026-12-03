import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { GRAMMAR_LIST } from '../data/grammar';
import { VOCABULARY_LIST } from '../data/vocabulary';
import type {
  BadgeId,
  CustomImagesConfig,
  CustomImageSlotId,
  FlashcardProgress,
  GrammarEntry,
  LearnerRank,
  LevelId,
  NavTabId,
  QuizHistoryItem,
  StudySessionResume,
  TopikHistoryItem,
  TopicId,
  UserProfileState,
  VocabEntry,
} from '../types/korean';
import { launchPastelConfetti } from '../utils/confetti';
import { setBgmPlaying, speakWordFeedback } from '../utils/soundEngine';

const PROFILE_STORAGE_KEY = 'korean_master_pastel_profile_v1';
const CUSTOM_VOCAB_KEY = 'korean_master_custom_vocab_v1';
const CUSTOM_GRAMMAR_KEY = 'korean_master_custom_grammar_v1';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface BadgeMeta {
  id: BadgeId;
  title: string;
  description: string;
  koreanTag: string;
  colorClass: string;
}

export const BADGE_CATALOG: BadgeMeta[] = [
  {
    id: 'hangul_starter',
    title: 'Hangul Starter',
    description: 'Làm quen và đọc thành thạo từ 10 ký tự Hangul trở lên.',
    koreanTag: '한글 입문',
    colorClass: 'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0]',
  },
  {
    id: 'vocabulary_lover',
    title: 'Vocabulary Lover',
    description: 'Ghi nhớ vững 15 từ vựng qua Smart Flashcard.',
    koreanTag: '단어 사랑',
    colorClass: 'bg-[#F5F2FD] dark:bg-[#2A233A] border-[#DDD3F8] dark:border-[#514378] text-[#5B3E96] dark:text-[#CFC0FA]',
  },
  {
    id: 'grammar_master',
    title: 'Grammar Master',
    description: 'Ôn tập ít nhất 5 mẫu ngữ pháp cốt lõi.',
    koreanTag: '문법 달인',
    colorClass: 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0]',
  },
  {
    id: 'listening_star',
    title: 'Listening Star',
    description: 'Hoàn thành từ 3 bài luyện nghe hiểu trở lên.',
    koreanTag: '듣기 스타',
    colorClass: 'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#F5E2A8] dark:border-[#6A5730] text-[#8A5A10] dark:text-[#F6D37C]',
  },
  {
    id: 'quiz_champion',
    title: 'Quiz Champion',
    description: 'Hoàn thành bài kiểm tra đạt độ chính xác từ 80% trở lên.',
    koreanTag: '퀴즈 왕',
    colorClass: 'bg-[#F3F5FE] dark:bg-[#22273A] border-[#CED6F8] dark:border-[#3E4A73] text-[#36468A] dark:text-[#A9BAFA]',
  },
  {
    id: 'topik_challenger',
    title: 'TOPIK Challenger',
    description: 'Hoàn thành ít nhất 1 đề thi thử TOPIK I hoặc II.',
    koreanTag: '토픽 도전자',
    colorClass: 'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0]',
  },
  {
    id: 'korean_master',
    title: 'Korean Master',
    description: 'Đạt từ 1.500 XP trở lên hoặc mở khóa 5 huy hiệu.',
    koreanTag: '한국어 마스터',
    colorClass: 'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#F5E2A8] dark:border-[#6A5730] text-[#8A5A10] dark:text-[#F6D37C]',
  },
];

export function computeLearnerRank(xp: number): {
  rank: LearnerRank;
  nextRank: LearnerRank | null;
  progressPct: number;
  nextThreshold: number;
} {
  if (xp < 200) {
    return { rank: 'Beginner', nextRank: 'Learner', progressPct: Math.round((xp / 200) * 100), nextThreshold: 200 };
  }
  if (xp < 600) {
    return {
      rank: 'Learner',
      nextRank: 'Explorer',
      progressPct: Math.round(((xp - 200) / 400) * 100),
      nextThreshold: 600,
    };
  }
  if (xp < 1300) {
    return {
      rank: 'Explorer',
      nextRank: 'Advanced',
      progressPct: Math.round(((xp - 600) / 700) * 100),
      nextThreshold: 1300,
    };
  }
  if (xp < 2500) {
    return {
      rank: 'Advanced',
      nextRank: 'Korean Master',
      progressPct: Math.round(((xp - 1300) / 1200) * 100),
      nextThreshold: 2500,
    };
  }
  return { rank: 'Korean Master', nextRank: null, progressPct: 100, nextThreshold: 2500 };
}

const DEFAULT_PROFILE: UserProfileState = {
  name: 'Bạn học tiếng Hàn',
  currentLevel: 'beginner1',
  dailyGoalWords: 10,
  xp: 40,
  streakDays: 1,
  lastStudyDate: getTodayDateKey(),
  todayWordsStudied: 0,
  todayXpEarned: 0,
  completedActivityIds: [],
  favorites: ['v_001', 'v_022', 'v_061'],
  flashcardDeckIds: ['v_001', 'v_002', 'v_005', 'v_014', 'v_022', 'v_023', 'v_056', 'v_061'],
  flashcards: {
    v_001: {
      wordId: 'v_001',
      status: 'mastered',
      intervalDays: 3,
      easeFactor: 2.5,
      repetitions: 2,
      wrongCount: 0,
      nextReviewAt: Date.now() + 3 * 86400000,
      lastReviewedAt: Date.now() - 86400000,
    },
    v_022: {
      wordId: 'v_022',
      status: 'learning',
      intervalDays: 1,
      easeFactor: 2.3,
      repetitions: 1,
      wrongCount: 0,
      nextReviewAt: Date.now(),
      lastReviewedAt: Date.now() - 43200000,
    },
  },
  learnedHangulIds: [],
  learnedGrammarIds: ['gr_1'],
  completedListeningIds: [],
  quizHistory: [],
  topikHistory: [],
  unlockedBadges: [],
  soundEnabled: true,
  bgmEnabled: false,
  reducedMotion: false,
  homeTheme: 'sakura',
  homeLayout: 'classic',
  customImages: {
    homeWallpaperOpacity: 30,
  },
  resumePoint: {
    tab: 'flashcards',
    label: 'Ôn tập Flashcard Sơ cấp',
    detail: 'Còn thẻ từ vựng mới chờ bạn lật hôm nay',
    updatedAt: Date.now(),
  },
};

export interface ToastNotice {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'info' | 'badge';
}

export interface QuizLaunchSeed {
  wordId?: string;
  topic?: TopicId | 'all';
  level?: LevelId;
}

interface LearningContextValue {
  profile: UserProfileState;
  activeTab: NavTabId;
  setActiveTab: (tab: NavTabId) => void;
  allVocabulary: VocabEntry[];
  allGrammar: GrammarEntry[];
  addCustomVocab: (entry: Omit<VocabEntry, 'id' | 'isUserAdded'>) => VocabEntry;
  addCustomGrammar: (entry: Omit<GrammarEntry, 'id' | 'isUserAdded'>) => GrammarEntry;
  updateProfileInfo: (patch: Partial<Pick<UserProfileState, 'name' | 'currentLevel' | 'dailyGoalWords' | 'soundEnabled' | 'bgmEnabled' | 'reducedMotion' | 'homeTheme' | 'homeLayout'>>) => void;
  updateCustomImage: (slot: CustomImageSlotId, url: string | undefined) => void;
  setWallpaperOpacity: (opacity: number) => void;
  resetCustomImages: (slot?: CustomImageSlotId) => void;
  awardXP: (activityId: string, amount: number, reason?: string) => boolean;
  toggleFavorite: (itemId: string) => void;
  addToFlashcards: (wordId: string) => void;
  reviewFlashcard: (wordId: string, outcome: 'mastered' | 'review', customIntervalDays?: number) => void;
  markHangulLearned: (charId: string) => void;
  markGrammarStudied: (grammarId: string) => void;
  markListeningCompleted: (exerciseId: string) => void;
  recordQuizResult: (item: QuizHistoryItem) => void;
  recordTopikResult: (item: TopikHistoryItem) => void;
  setResumePoint: (resume: StudySessionResume) => void;
  quizLaunchSeed: QuizLaunchSeed | null;
  launchQuizFromDictionary: (seed: QuizLaunchSeed) => void;
  clearQuizLaunchSeed: () => void;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;
  resetAllProgress: () => void;
  exportProgressJson: () => string;
  aiAvailable: boolean;
}

const LearningContext = createContext<LearningContextValue | null>(null);

function loadStoredProfile(): UserProfileState {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfileState>;
    const merged: UserProfileState = {
      ...DEFAULT_PROFILE,
      ...parsed,
      flashcards: parsed.flashcards || DEFAULT_PROFILE.flashcards,
      favorites: parsed.favorites || DEFAULT_PROFILE.favorites,
      flashcardDeckIds: parsed.flashcardDeckIds || DEFAULT_PROFILE.flashcardDeckIds,
      completedActivityIds: parsed.completedActivityIds || [],
      learnedHangulIds: parsed.learnedHangulIds || [],
      learnedGrammarIds: parsed.learnedGrammarIds || ['gr_1'],
      completedListeningIds: parsed.completedListeningIds || [],
      quizHistory: parsed.quizHistory || [],
      topikHistory: parsed.topikHistory || [],
      unlockedBadges: parsed.unlockedBadges || [],
      customImages: {
        ...DEFAULT_PROFILE.customImages,
        ...(parsed.customImages || {}),
      },
    };
    const today = getTodayDateKey();
    if (merged.lastStudyDate !== today) {
      const yesterday = getYesterdayDateKey();
      const keptStreak = merged.lastStudyDate === yesterday ? merged.streakDays : 0;
      return {
        ...merged,
        todayWordsStudied: 0,
        todayXpEarned: 0,
        streakDays: Math.max(1, keptStreak),
      };
    }
    return merged;
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadCustomVocab(): VocabEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_VOCAB_KEY);
    return raw ? (JSON.parse(raw) as VocabEntry[]) : [];
  } catch {
    return [];
  }
}

function loadCustomGrammar(): GrammarEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_GRAMMAR_KEY);
    return raw ? (JSON.parse(raw) as GrammarEntry[]) : [];
  } catch {
    return [];
  }
}

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfileState>(loadStoredProfile);
  const [customVocab, setCustomVocab] = useState<VocabEntry[]>(loadCustomVocab);
  const [customGrammar, setCustomGrammar] = useState<GrammarEntry[]>(loadCustomGrammar);
  const [activeTab, setActiveTabState] = useState<NavTabId>('home');
  const [quizLaunchSeed, setQuizLaunchSeed] = useState<QuizLaunchSeed | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [aiAvailable, setAiAvailable] = useState(false);

  const allVocabulary = useMemo(() => [...customVocab, ...VOCABULARY_LIST], [customVocab]);
  const allGrammar = useMemo(() => [...customGrammar, ...GRAMMAR_LIST], [customGrammar]);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : { available: false }))
      .then((d: { available?: boolean }) => setAiAvailable(Boolean(d.available)))
      .catch(() => setAiAvailable(false));
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      pushToast({
        title: 'Bộ nhớ trình duyệt gần đầy',
        detail: 'Ảnh bạn vừa tải lên khá nặng. Hãy xóa bớt ảnh hoặc dùng đường dẫn URL ảnh.',
        tone: 'info',
      });
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_VOCAB_KEY, JSON.stringify(customVocab));
    } catch {
      // Ignore
    }
  }, [customVocab]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_GRAMMAR_KEY, JSON.stringify(customGrammar));
    } catch {
      // Ignore
    }
  }, [customGrammar]);

  useEffect(() => {
    if (profile.reducedMotion) {
      document.documentElement.classList.add('reduced-motion');
    } else {
      document.documentElement.classList.remove('reduced-motion');
    }
  }, [profile.reducedMotion]);

  useEffect(() => {
    const theme = profile.homeTheme || 'sakura';
    document.documentElement.setAttribute('data-home-theme', theme);
    if (theme === 'night') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [profile.homeTheme]);

  useEffect(() => {
    document.documentElement.removeAttribute('data-ui-font');
    document.documentElement.removeAttribute('data-ko-font');
    document.documentElement.removeAttribute('data-font-scale');
  }, []);

  useEffect(() => {
    setBgmPlaying(profile.bgmEnabled);
    return () => setBgmPlaying(false);
  }, [profile.bgmEnabled]);

  const pushToast = (toast: Omit<ToastNotice, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Evaluate badge unlocks cleanly whenever profile changes
  const evaluateBadges = (next: UserProfileState): UserProfileState => {
    const unlocked = new Set<BadgeId>(next.unlockedBadges);
    const newlyUnlocked: BadgeId[] = [];

    const check = (cond: boolean, id: BadgeId) => {
      if (cond && !unlocked.has(id)) {
        unlocked.add(id);
        newlyUnlocked.push(id);
      }
    };

    const masteredCount = Object.values(next.flashcards).filter((f) => f.status === 'mastered').length;
    const highQuiz = next.quizHistory.some((q) => q.accuracy >= 80);

    check(next.learnedHangulIds.length >= 10, 'hangul_starter');
    check(masteredCount >= 15, 'vocabulary_lover');
    check(next.learnedGrammarIds.length >= 5, 'grammar_master');
    check(next.completedListeningIds.length >= 3, 'listening_star');
    check(highQuiz, 'quiz_champion');
    check(next.topikHistory.length >= 1, 'topik_challenger');
    check(next.xp >= 1500 || unlocked.size >= 5, 'korean_master');

    if (newlyUnlocked.length > 0) {
      speakWordFeedback('축하해요!', next.soundEnabled);
      launchPastelConfetti(next.reducedMotion);
      for (const bid of newlyUnlocked) {
        const meta = BADGE_CATALOG.find((b) => b.id === bid);
        if (meta) {
          pushToast({
            title: `Mở khóa huy hiệu: ${meta.title}`,
            detail: meta.description,
            tone: 'badge',
          });
        }
      }
      return { ...next, unlockedBadges: Array.from(unlocked) };
    }
    return next;
  };

  const setActiveTab = (tab: NavTabId) => {
    setActiveTabState(tab);
    window.scrollTo({ top: 0, behavior: profile.reducedMotion ? 'auto' : 'smooth' });
  };

  const updateProfileInfo = (
    patch: Partial<
      Pick<
        UserProfileState,
        | 'name'
        | 'currentLevel'
        | 'dailyGoalWords'
        | 'soundEnabled'
        | 'bgmEnabled'
        | 'reducedMotion'
        | 'homeTheme'
        | 'homeLayout'
      >
    >,
  ) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const updateCustomImage = (slot: CustomImageSlotId, url: string | undefined) => {
    setProfile((prev) => {
      const nextImages: CustomImagesConfig = { ...(prev.customImages || {}) };
      if (!url) {
        delete nextImages[slot];
      } else {
        nextImages[slot] = url;
      }
      return { ...prev, customImages: nextImages };
    });
  };

  const setWallpaperOpacity = (opacity: number) => {
    const clamped = Math.max(10, Math.min(70, Math.round(opacity)));
    setProfile((prev) => ({
      ...prev,
      customImages: {
        ...(prev.customImages || {}),
        homeWallpaperOpacity: clamped,
      },
    }));
  };

  const resetCustomImages = (slot?: CustomImageSlotId) => {
    setProfile((prev) => {
      if (!slot) {
        return {
          ...prev,
          customImages: { homeWallpaperOpacity: 30 },
        };
      }
      const nextImages: CustomImagesConfig = { ...(prev.customImages || {}) };
      delete nextImages[slot];
      return { ...prev, customImages: nextImages };
    });
  };

  const awardXP = (activityId: string, amount: number, reason?: string): boolean => {
    let awarded = false;
    setProfile((prev) => {
      if (prev.completedActivityIds.includes(activityId)) {
        return prev;
      }
      awarded = true;
      const today = getTodayDateKey();
      const yesterday = getYesterdayDateKey();
      const isNewDay = prev.lastStudyDate !== today;
      const nextStreak = isNewDay
        ? prev.lastStudyDate === yesterday
          ? prev.streakDays + 1
          : 1
        : Math.max(1, prev.streakDays);

      const next: UserProfileState = {
        ...prev,
        xp: prev.xp + amount,
        todayXpEarned: (isNewDay ? 0 : prev.todayXpEarned) + amount,
        todayWordsStudied: isNewDay ? 0 : prev.todayWordsStudied,
        streakDays: nextStreak,
        lastStudyDate: today,
        completedActivityIds: [...prev.completedActivityIds.slice(-400), activityId],
      };
      return evaluateBadges(next);
    });

    if (awarded && reason) {
      pushToast({ title: `+${amount} XP`, detail: reason, tone: 'success' });
    }
    return awarded;
  };

  const toggleFavorite = (itemId: string) => {
    setProfile((prev) => {
      const exists = prev.favorites.includes(itemId);
      const favorites = exists
        ? prev.favorites.filter((id) => id !== itemId)
        : [...prev.favorites, itemId];
      return { ...prev, favorites };
    });
  };

  const addToFlashcards = (wordId: string) => {
    setProfile((prev) => {
      const inDeck = prev.flashcardDeckIds.includes(wordId);
      const existingProgress = prev.flashcards[wordId];
      const flashcards = existingProgress
        ? prev.flashcards
        : {
            ...prev.flashcards,
            [wordId]: {
              wordId,
              status: 'learning' as const,
              intervalDays: 1,
              easeFactor: 2.5,
              repetitions: 0,
              wrongCount: 0,
              nextReviewAt: Date.now(),
              lastReviewedAt: 0,
            },
          };
      return {
        ...prev,
        flashcardDeckIds: inDeck ? prev.flashcardDeckIds : [wordId, ...prev.flashcardDeckIds],
        flashcards,
      };
    });
    pushToast({
      title: 'Đã thêm vào Smart Flashcard',
      detail: 'Bạn có thể ôn tập thẻ này trong mục Ghi nhớ.',
      tone: 'info',
    });
  };

  const reviewFlashcard = (
    wordId: string,
    outcome: 'mastered' | 'review',
    customIntervalDays?: number,
  ) => {
    const today = getTodayDateKey();
    setProfile((prev) => {
      const existing: FlashcardProgress = prev.flashcards[wordId] || {
        wordId,
        status: 'new',
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 0,
        wrongCount: 0,
        nextReviewAt: Date.now(),
        lastReviewedAt: 0,
      };

      let nextInterval = existing.intervalDays;
      let nextReps = existing.repetitions;
      let nextEase = existing.easeFactor;
      let nextWrong = existing.wrongCount;
      let nextStatus: FlashcardProgress['status'] = existing.status;

      if (outcome === 'mastered') {
        nextReps += 1;
        if (customIntervalDays) {
          nextInterval = customIntervalDays;
        } else if (nextReps === 1) {
          nextInterval = 1;
        } else if (nextReps === 2) {
          nextInterval = 3;
        } else {
          nextInterval = Math.min(30, Math.round(existing.intervalDays * existing.easeFactor));
        }
        nextEase = Math.min(2.8, existing.easeFactor + 0.1);
        nextStatus = nextReps >= 2 ? 'mastered' : 'learning';
      } else {
        nextReps = 0;
        nextInterval = customIntervalDays ?? 0.25; // Review again soon (6 hours)
        nextEase = Math.max(1.5, existing.easeFactor - 0.2);
        nextWrong += 1;
        nextStatus = 'review';
      }

      const updatedCard: FlashcardProgress = {
        wordId,
        status: nextStatus,
        intervalDays: nextInterval,
        easeFactor: nextEase,
        repetitions: nextReps,
        wrongCount: nextWrong,
        nextReviewAt: Date.now() + nextInterval * 86400000,
        lastReviewedAt: Date.now(),
      };

      const actId = `fc_${wordId}_${today}`;
      const isFirstTodayForWord = !prev.completedActivityIds.includes(actId);
      const xpGain = isFirstTodayForWord ? (outcome === 'mastered' ? 10 : 5) : 0;

      const isNewDay = prev.lastStudyDate !== today;
      const baseTodayWords = isNewDay ? 0 : prev.todayWordsStudied;

      const next: UserProfileState = {
        ...prev,
        xp: prev.xp + xpGain,
        todayXpEarned: (isNewDay ? 0 : prev.todayXpEarned) + xpGain,
        todayWordsStudied: isFirstTodayForWord ? baseTodayWords + 1 : baseTodayWords,
        lastStudyDate: today,
        completedActivityIds: isFirstTodayForWord
          ? [...prev.completedActivityIds.slice(-400), actId]
          : prev.completedActivityIds,
        flashcards: {
          ...prev.flashcards,
          [wordId]: updatedCard,
        },
        flashcardDeckIds: prev.flashcardDeckIds.includes(wordId)
          ? prev.flashcardDeckIds
          : [...prev.flashcardDeckIds, wordId],
      };

      return evaluateBadges(next);
    });
  };

  const markHangulLearned = (charId: string) => {
    setProfile((prev) => {
      if (prev.learnedHangulIds.includes(charId)) return prev;
      const actId = `hangul_${charId}`;
      const xpGain = prev.completedActivityIds.includes(actId) ? 0 : 5;
      const next: UserProfileState = {
        ...prev,
        learnedHangulIds: [...prev.learnedHangulIds, charId],
        xp: prev.xp + xpGain,
        todayXpEarned: prev.todayXpEarned + xpGain,
        completedActivityIds: xpGain ? [...prev.completedActivityIds, actId] : prev.completedActivityIds,
      };
      return evaluateBadges(next);
    });
  };

  const markGrammarStudied = (grammarId: string) => {
    setProfile((prev) => {
      const already = prev.learnedGrammarIds.includes(grammarId);
      const actId = `grammar_${grammarId}`;
      const xpGain = prev.completedActivityIds.includes(actId) ? 0 : 12;
      const next: UserProfileState = {
        ...prev,
        learnedGrammarIds: already ? prev.learnedGrammarIds : [...prev.learnedGrammarIds, grammarId],
        xp: prev.xp + xpGain,
        todayXpEarned: prev.todayXpEarned + xpGain,
        completedActivityIds: xpGain ? [...prev.completedActivityIds, actId] : prev.completedActivityIds,
      };
      return evaluateBadges(next);
    });
  };

  const markListeningCompleted = (exerciseId: string) => {
    setProfile((prev) => {
      const already = prev.completedListeningIds.includes(exerciseId);
      const actId = `listen_${exerciseId}_${getTodayDateKey()}`;
      const xpGain = prev.completedActivityIds.includes(actId) ? 0 : 15;
      const next: UserProfileState = {
        ...prev,
        completedListeningIds: already
          ? prev.completedListeningIds
          : [...prev.completedListeningIds, exerciseId],
        xp: prev.xp + xpGain,
        todayXpEarned: prev.todayXpEarned + xpGain,
        completedActivityIds: xpGain ? [...prev.completedActivityIds, actId] : prev.completedActivityIds,
      };
      return evaluateBadges(next);
    });
  };

  const recordQuizResult = (item: QuizHistoryItem) => {
    setProfile((prev) => {
      const next: UserProfileState = {
        ...prev,
        xp: prev.xp + item.xpEarned,
        todayXpEarned: prev.todayXpEarned + item.xpEarned,
        lastStudyDate: getTodayDateKey(),
        quizHistory: [item, ...prev.quizHistory].slice(0, 30),
      };
      return evaluateBadges(next);
    });
  };

  const recordTopikResult = (item: TopikHistoryItem) => {
    const xpGain = Math.max(25, Math.round(item.totalScore * 0.6));
    setProfile((prev) => {
      const next: UserProfileState = {
        ...prev,
        xp: prev.xp + xpGain,
        todayXpEarned: prev.todayXpEarned + xpGain,
        lastStudyDate: getTodayDateKey(),
        topikHistory: [item, ...prev.topikHistory].slice(0, 20),
      };
      return evaluateBadges(next);
    });
    pushToast({
      title: `Hoàn thành đề thi thử! +${xpGain} XP`,
      detail: `Điểm số: ${item.totalScore}/${item.maxScore}`,
      tone: 'success',
    });
  };

  const setResumePoint = (resume: StudySessionResume) => {
    setProfile((prev) => ({ ...prev, resumePoint: resume }));
  };

  const launchQuizFromDictionary = (seed: QuizLaunchSeed) => {
    setQuizLaunchSeed(seed);
    setActiveTab('quiz');
  };

  const clearQuizLaunchSeed = () => setQuizLaunchSeed(null);

  const addCustomVocab = (entry: Omit<VocabEntry, 'id' | 'isUserAdded'>): VocabEntry => {
    const created: VocabEntry = {
      ...entry,
      id: `custom_v_${Date.now()}`,
      isUserAdded: true,
    };
    setCustomVocab((prev) => [created, ...prev]);
    pushToast({
      title: `Đã bổ sung từ "${created.korean}"`,
      detail: 'Dữ liệu mới đã được lưu vào từ điển cá nhân trên thiết bị.',
      tone: 'success',
    });
    return created;
  };

  const addCustomGrammar = (entry: Omit<GrammarEntry, 'id' | 'isUserAdded'>): GrammarEntry => {
    const created: GrammarEntry = {
      ...entry,
      id: `custom_g_${Date.now()}`,
      isUserAdded: true,
    };
    setCustomGrammar((prev) => [created, ...prev]);
    pushToast({
      title: `Đã bổ sung ngữ pháp "${created.pattern}"`,
      detail: 'Mẫu ngữ pháp mới đã sẵn sàng trong mục Tra cứu.',
      tone: 'success',
    });
    return created;
  };

  const resetAllProgress = () => {
    setProfile({ ...DEFAULT_PROFILE, lastStudyDate: getTodayDateKey() });
    pushToast({ title: 'Đã đặt lại tiến độ học tập', tone: 'info' });
  };

  const exportProgressJson = (): string => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        schemaVersion: 1,
        storageMode: 'localStorage',
        profile,
        customVocab,
        customGrammar,
      },
      null,
      2,
    );
  };

  return (
    <LearningContext.Provider
      value={{
        profile,
        activeTab,
        setActiveTab,
        allVocabulary,
        allGrammar,
        addCustomVocab,
        addCustomGrammar,
        updateProfileInfo,
        updateCustomImage,
        setWallpaperOpacity,
        resetCustomImages,
        awardXP,
        toggleFavorite,
        addToFlashcards,
        reviewFlashcard,
        markHangulLearned,
        markGrammarStudied,
        markListeningCompleted,
        recordQuizResult,
        recordTopikResult,
        setResumePoint,
        quizLaunchSeed,
        launchQuizFromDictionary,
        clearQuizLaunchSeed,
        toasts,
        dismissToast,
        pushToast,
        resetAllProgress,
        exportProgressJson,
        aiAvailable,
      }}
    >
      {children}
    </LearningContext.Provider>
  );
};

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error('useLearning must be used inside LearningProvider');
  return ctx;
}
