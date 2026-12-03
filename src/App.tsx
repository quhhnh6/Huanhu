import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Info, X } from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { DictionaryView } from './components/DictionaryView';
import { FlashcardView } from './components/FlashcardView';
import { Navbar } from './components/Navbar';
import { ProfileView } from './components/ProfileView';
import { QuizView } from './components/QuizView';
import { SpeakingListeningView } from './components/SpeakingListeningView';
import { TtsPlayerBar } from './components/SpeakButton';
import { TopikMockView } from './components/TopikMockView';
import { LearningProvider, useLearning } from './context/LearningContext';

const MainShell: React.FC = () => {
  const { activeTab, profile, toasts, dismissToast } = useLearning();
  const wallpaperSrc = profile.customImages?.homeWallpaper;
  const wallpaperOpacity = profile.customImages?.homeWallpaperOpacity ?? 30;
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  useEffect(() => {
    setWallpaperFailed(false);
  }, [wallpaperSrc]);

  const showHomeWallpaper = Boolean(activeTab === 'home' && wallpaperSrc && !wallpaperFailed);
  const scrimOpacity = Math.max(0.3, Math.min(0.9, 1 - wallpaperOpacity / 100));

  return (
    <div className="relative isolate min-h-screen bg-[var(--km-canvas)] text-[var(--km-text)] flex flex-col transition-colors duration-200">
      {showHomeWallpaper && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
        >
          <img
            src={wallpaperSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setWallpaperFailed(true)}
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-[var(--km-canvas)] transition-opacity duration-200"
            style={{ opacity: scrimOpacity }}
          />
        </div>
      )}

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 lg:pb-12">
          {activeTab === 'home' && <DashboardView />}
          {activeTab === 'dictionary' && <DictionaryView />}
          {activeTab === 'flashcards' && <FlashcardView />}
          {activeTab === 'speaking' && <SpeakingListeningView />}
          {activeTab === 'quiz' && <QuizView />}
          {activeTab === 'topik' && <TopikMockView />}
          {activeTab === 'profile' && <ProfileView />}
        </main>

        <footer className="hidden lg:block border-t border-[var(--km-border)] bg-[var(--km-surface)] py-5">
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-[var(--km-text-muted)]">
            <span>Korean Master – Korea Pastel World · Mỗi ngày một chút tiếng Hàn</span>
            <span>Lưu tiến độ cục bộ trên thiết bị</span>
          </div>
        </footer>
      </div>

      {/* Global Text-to-Speech Playback Bar */}
      <TtsPlayerBar />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`p-3.5 rounded-2xl border shadow-lg bg-[var(--km-surface)] flex items-start justify-between gap-3 ${
                t.tone === 'badge'
                  ? 'border-[#F5E2A8]'
                  : t.tone === 'success'
                  ? 'border-[#C3EBDD]'
                  : 'border-[var(--km-border)]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {t.tone === 'badge' ? (
                  <Award className="w-5 h-5 text-[#C6891B] shrink-0 mt-0.5" />
                ) : t.tone === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-[#268768] shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-5 h-5 text-[#5B3E96] shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-xs font-bold text-[var(--km-text)]">{t.title}</p>
                  {t.detail && <p className="text-xs text-[var(--km-text-muted)] mt-0.5">{t.detail}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="p-1 text-[var(--km-text-muted)] hover:text-[var(--km-text)]"
                aria-label="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <LearningProvider>
      <MainShell />
    </LearningProvider>
  );
}
