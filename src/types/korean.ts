export type LevelId =
  | 'intro'
  | 'beginner1'
  | 'beginner2'
  | 'intermediate1'
  | 'intermediate2'
  | 'advanced'
  | 'topik1'
  | 'topik2'
  | 'all';

export type NavTabId =
  | 'home'
  | 'dictionary'
  | 'flashcards'
  | 'speaking'
  | 'quiz'
  | 'topik'
  | 'profile';

export type TopicId =
  | 'greetings'
  | 'family'
  | 'school'
  | 'friends'
  | 'food'
  | 'shopping'
  | 'travel'
  | 'transport'
  | 'health'
  | 'work'
  | 'entertainment'
  | 'culture'
  | 'emotions'
  | 'weather'
  | 'technology'
  | 'society'
  | 'economy'
  | 'education'
  | 'environment'
  | 'idioms';

export type PartOfSpeech =
  | 'Danh từ'
  | 'Động từ'
  | 'Tính từ'
  | 'Phó từ'
  | 'Cụm từ'
  | 'Thán từ'
  | 'Tiểu từ'
  | 'Ngữ pháp';

export interface ExampleSentence {
  korean: string;
  romanization: string;
  vietnamese: string;
}

export interface VocabEntry {
  id: string;
  korean: string;
  romanization: string;
  vietnamese: string;
  english?: string;
  partOfSpeech: PartOfSpeech;
  pronunciationGuide: string;
  examples: ExampleSentence[];
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  level: Exclude<LevelId, 'all'>;
  topikBand: 'Cơ bản' | 'TOPIK I' | 'TOPIK II';
  topic: TopicId;
  usageNote: string;
  isUserAdded?: boolean;
}

export interface GrammarEntry {
  id: string;
  pattern: string;
  romanization: string;
  meaningVi: string;
  meaningEn?: string;
  level: Exclude<LevelId, 'all'>;
  topikBand: 'Cơ bản' | 'TOPIK I' | 'TOPIK II';
  topic: TopicId;
  structure: string;
  explanationVi: string;
  examples: ExampleSentence[];
  similarPatterns: string[];
  usageNote: string;
  isUserAdded?: boolean;
}

export interface HangulChar {
  id: string;
  char: string;
  name: string;
  romanization: string;
  vietnameseSound: string;
  category:
    | 'basic_vowel'
    | 'compound_vowel'
    | 'basic_consonant'
    | 'double_consonant'
    | 'batchim';
  exampleWord: string;
  exampleRoman: string;
  exampleMeaning: string;
  strokeTip: string;
}

export interface PronunciationRule {
  id: string;
  title: string;
  koreanTitle: string;
  summaryVi: string;
  formula: string;
  examples: {
    written: string;
    spoken: string;
    romanization: string;
    meaningVi: string;
  }[];
}

export interface SpeakingPhrase {
  id: string;
  korean: string;
  romanization: string;
  vietnamese: string;
  level: Exclude<LevelId, 'all'>;
  topic: TopicId;
  category: 'word' | 'phrase' | 'sentence' | 'dialogue';
  pronunciationTip: string;
}

export interface ListeningExercise {
  id: string;
  title: string;
  mode:
    | 'single_word'
    | 'phrase'
    | 'short_sentence'
    | 'dialogue'
    | 'paragraph'
    | 'topik_listening';
  level: Exclude<LevelId, 'all'>;
  topic: TopicId;
  audioScript: string;
  speakerLines?: { speaker: string; text: string; vi: string }[];
  translationVi: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export type QuizQuestionType =
  | 'ko_to_vi'
  | 'vi_to_ko'
  | 'fill_blank'
  | 'grammar_choice'
  | 'sentence_order'
  | 'usage_choice'
  | 'listening_mcq'
  | 'reading_comprehension'
  | 'error_spotting'
  | 'matching_pairs';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  level: Exclude<LevelId, 'all'>;
  topic: TopicId;
  promptVi: string;
  koreanPrompt?: string;
  audioText?: string;
  readingPassage?: string;
  options?: string[];
  correctIndex?: number;
  wordTiles?: string[];
  correctSentence?: string;
  matchingPairs?: { id: string; korean: string; vietnamese: string }[];
  explanationVi: string;
  sourceRef?: string;
}

export interface TopikQuestion {
  id: string;
  number: number;
  skill: 'listening' | 'reading' | 'writing';
  level: 'topik1' | 'topik2';
  topic: TopicId;
  promptVi: string;
  passageKorean?: string;
  audioScript?: string;
  maxAudioReplays?: number;
  options?: string[];
  correctIndex?: number;
  writingType?: 'sentence_completion' | 'essay';
  writingPromptKo?: string;
  minChars?: number;
  maxChars?: number;
  rubricCriteria?: string[];
  sampleAnswer?: string;
  explanationVi: string;
  points: number;
}

export interface TopikMockExam {
  id: string;
  title: string;
  subtitle: string;
  level: 'topik1' | 'topik2';
  modeLabel: string;
  skills: ('listening' | 'reading' | 'writing')[];
  durationMinutes: number;
  instructionsVi: string[];
  questions: TopikQuestion[];
}

export type SrsStatus = 'new' | 'learning' | 'mastered' | 'review';

export interface FlashcardProgress {
  wordId: string;
  status: SrsStatus;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  wrongCount: number;
  nextReviewAt: number;
  lastReviewedAt: number;
}

export interface QuizHistoryItem {
  id: string;
  dateIso: string;
  level: LevelId;
  topic: TopicId | 'all';
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  durationSec: number;
  xpEarned: number;
}

export interface TopikHistoryItem {
  id: string;
  examId: string;
  examTitle: string;
  dateIso: string;
  level: 'topik1' | 'topik2';
  totalScore: number;
  maxScore: number;
  skillScores: {
    listening: { earned: number; max: number };
    reading: { earned: number; max: number };
    writing: { earned: number; max: number };
  };
  correctCount: number;
  wrongCount: number;
  durationSec: number;
  weakTopics: TopicId[];
  writingResponses?: Record<string, string>;
}

export interface StudySessionResume {
  tab: NavTabId;
  label: string;
  detail: string;
  updatedAt: number;
}

export type BadgeId =
  | 'hangul_starter'
  | 'vocabulary_lover'
  | 'grammar_master'
  | 'listening_star'
  | 'quiz_champion'
  | 'topik_challenger'
  | 'korean_master';

export type LearnerRank =
  | 'Beginner'
  | 'Learner'
  | 'Explorer'
  | 'Advanced'
  | 'Korean Master';

export type HomeThemeId = 'sakura' | 'lavender' | 'mint' | 'butter' | 'night';

export type HomeLayoutId = 'classic' | 'compact' | 'bento';

export type CustomImageSlotId =
  | 'homeWallpaper'
  | 'mascotAvatar'
  | 'heroBanner'
  | 'cardDictionary'
  | 'cardFlashcards'
  | 'cardSpeaking'
  | 'cardQuiz'
  | 'cardTopik';

export interface CustomImagesConfig {
  homeWallpaper?: string;
  homeWallpaperOpacity?: number;
  mascotAvatar?: string;
  heroBanner?: string;
  cardDictionary?: string;
  cardFlashcards?: string;
  cardSpeaking?: string;
  cardQuiz?: string;
  cardTopik?: string;
}

export interface UserProfileState {
  name: string;
  currentLevel: LevelId;
  dailyGoalWords: number;
  xp: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  todayWordsStudied: number;
  todayXpEarned: number;
  completedActivityIds: string[];
  favorites: string[]; // word/grammar IDs
  flashcardDeckIds: string[]; // custom added or all tracked
  flashcards: Record<string, FlashcardProgress>;
  learnedHangulIds: string[];
  learnedGrammarIds: string[];
  completedListeningIds: string[];
  quizHistory: QuizHistoryItem[];
  topikHistory: TopikHistoryItem[];
  unlockedBadges: BadgeId[];
  soundEnabled: boolean;
  bgmEnabled: boolean;
  reducedMotion: boolean;
  homeTheme: HomeThemeId;
  homeLayout: HomeLayoutId;
  customImages: CustomImagesConfig;
  resumePoint: StudySessionResume | null;
}

export const LEVEL_LABELS: Record<LevelId, string> = {
  intro: 'Nhập môn (Hangul)',
  beginner1: 'Sơ cấp 1',
  beginner2: 'Sơ cấp 2',
  intermediate1: 'Trung cấp 1',
  intermediate2: 'Trung cấp 2',
  advanced: 'Cao cấp',
  topik1: 'TOPIK I',
  topik2: 'TOPIK II',
  all: 'Tổng hợp tất cả trình độ',
};

export const TOPIC_LABELS: Record<TopicId, string> = {
  greetings: 'Chào hỏi',
  family: 'Gia đình',
  school: 'Trường học',
  friends: 'Bạn bè',
  food: 'Ăn uống',
  shopping: 'Mua sắm',
  travel: 'Du lịch',
  transport: 'Giao thông',
  health: 'Sức khỏe',
  work: 'Công việc',
  entertainment: 'Giải trí',
  culture: 'Văn hóa Hàn Quốc',
  emotions: 'Cảm xúc',
  weather: 'Thời tiết',
  technology: 'Công nghệ',
  society: 'Xã hội',
  economy: 'Kinh tế',
  education: 'Giáo dục',
  environment: 'Môi trường',
  idioms: 'Thành ngữ & Biểu đạt',
};
