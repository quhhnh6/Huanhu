import React from 'react';
import {
  Award,
  BookOpen,
  CheckSquare,
  Headphones,
  Home,
  Layers,
  Search,
  User,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { LEVEL_LABELS, type LevelId, type NavTabId } from '../types/korean';

const NAV_ITEMS: { id: NavTabId; label: string; mobileLabel: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Trang chủ', mobileLabel: 'Trang chủ', icon: Home },
  { id: 'dictionary', label: 'Tra cứu', mobileLabel: 'Tra cứu', icon: Search },
  { id: 'flashcards', label: 'Ghi nhớ', mobileLabel: 'Thẻ từ', icon: Layers },
  { id: 'speaking', label: 'Đọc âm', mobileLabel: 'Đọc âm', icon: Headphones },
  { id: 'quiz', label: 'Kiểm tra', mobileLabel: 'Quiz', icon: CheckSquare },
  { id: 'topik', label: 'Thi thử', mobileLabel: 'TOPIK', icon: Award },
  { id: 'profile', label: 'Hồ sơ', mobileLabel: 'Hồ sơ', icon: User },
];

const LEVEL_OPTIONS: LevelId[] = [
  'intro',
  'beginner1',
  'beginner2',
  'intermediate1',
  'intermediate2',
  'advanced',
  'topik1',
  'topik2',
  'all',
];

export const Navbar: React.FC = () => {
  const { activeTab, setActiveTab, profile, updateProfileInfo } = useLearning();

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--km-canvas)]/92 backdrop-blur-md border-b border-[var(--km-border)] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-[var(--km-text)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--km-accent)] rounded-lg px-1 py-1"
          >
            <BookOpen className="w-5 h-5 text-[var(--km-accent)]" aria-hidden="true" />
            <span>Korean Master</span>
          </button>

          {/* Zone 2: Clean single-line text navigation */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--km-accent)] rounded-md px-1 ${
                    isActive
                      ? 'text-[var(--km-accent)]'
                      : 'text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute left-1 right-1 -bottom-0.5 h-0.5 rounded-full bg-[var(--km-accent)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary control — Global Level Selector */}
          <div className="flex items-center shrink-0">
            <label htmlFor="global-level-select" className="sr-only">
              Chọn trình độ học
            </label>
            <select
              id="global-level-select"
              value={profile.currentLevel}
              onChange={(e) => updateProfileInfo({ currentLevel: e.target.value as LevelId })}
              className="h-10 max-w-[190px] sm:max-w-[230px] px-3 rounded-xl bg-[var(--km-surface)] border border-[var(--km-border)] text-xs sm:text-sm font-medium text-[var(--km-text)] hover:border-[var(--km-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--km-accent)]/40 transition-colors cursor-pointer truncate"
            >
              {LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {LEVEL_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Bottom Navigation Bar (keeps <= 15% mobile height cap) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--km-surface)]/95 backdrop-blur-md border-t border-[var(--km-border)]"
        aria-label="Điều hướng di động"
      >
        <div className="grid grid-cols-7 h-16 max-w-2xl mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] px-0.5 transition-colors ${
                  isActive ? 'text-[var(--km-accent)]' : 'text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
