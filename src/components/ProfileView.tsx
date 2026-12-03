import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Flame,
  ImagePlus,
  Link2,
  Lock,
  Palette,
  RotateCcw,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import {
  BADGE_CATALOG,
  computeLearnerRank,
  useLearning,
} from '../context/LearningContext';
import {
  LEVEL_LABELS,
  TOPIC_LABELS,
  type CustomImageSlotId,
  type HomeLayoutId,
  type HomeThemeId,
  type LevelId,
} from '../types/korean';
import {
  IMAGE_SLOT_META,
  PRESET_IMAGE_GALLERY,
  compressImageFile,
  validateImageUrl,
} from '../utils/imageTools';
import { QuizStationeryArtwork, SafeIllustration } from './PastelIllustrations';
import { SpeakButton } from './SpeakButton';

const THEME_LABELS: { id: HomeThemeId; label: string }[] = [
  { id: 'sakura', label: 'Hồng Anh Đào' },
  { id: 'lavender', label: 'Tím Oải Hương' },
  { id: 'mint', label: 'Xanh Bạc Hà' },
  { id: 'butter', label: 'Vàng Bơ Ấm' },
  { id: 'night', label: 'Đêm Dịu Mắt' },
];

const LAYOUT_LABELS: { id: HomeLayoutId; label: string }[] = [
  { id: 'classic', label: 'Đầy đủ' },
  { id: 'compact', label: 'Gọn nhẹ' },
  { id: 'bento', label: 'Bento Học Đường' },
];

export const ProfileView: React.FC = () => {
  const {
    profile,
    updateProfileInfo,
    updateCustomImage,
    setWallpaperOpacity,
    resetCustomImages,
    resetAllProgress,
    exportProgressJson,
    pushToast,
  } = useLearning();

  const [nameInput, setNameInput] = useState(profile.name);
  const [customGoalInput, setCustomGoalInput] = useState(String(profile.dailyGoalWords));
  const [studyPlanText, setStudyPlanText] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);

  // Image customization studio state
  const [selectedSlot, setSelectedSlot] = useState<CustomImageSlotId>('homeWallpaper');
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isUploadingImg, setIsUploadingImg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const rankInfo = computeLearnerRank(profile.xp);

  const masteredWordsCount = useMemo(
    () => Object.values(profile.flashcards).filter((f) => f.status === 'mastered').length,
    [profile.flashcards],
  );

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    updateProfileInfo({ name: nameInput.trim() });
    pushToast({ title: 'Đã cập nhật tên người học', tone: 'success' });
  };

  const handleDownloadBackup = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `korean-master-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Đã xuất tệp tiến độ JSON', tone: 'info' });
  };

  const handleGenerateStudyPlan = async () => {
    setPlanLoading(true);
    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'study_plan',
          payload: {
            level: LEVEL_LABELS[profile.currentLevel],
            xp: profile.xp,
            learnedWords: masteredWordsCount,
            dailyGoal: profile.dailyGoalWords,
            weakTopics: profile.topikHistory[0]?.weakTopics.map((t) => TOPIC_LABELS[t]) || [],
          },
        }),
      });
      const data = (await res.json()) as { text?: string };
      if (!res.ok || !data.text) {
        setStudyPlanText(
          `Kế hoạch gợi ý nội bộ (${LEVEL_LABELS[profile.currentLevel]} · ${profile.dailyGoalWords} từ/ngày):\n• Sáng (10 phút): Mở Smart Flashcard ôn lại từ cần nhớ trước khi học từ mới.\n• Chiều (5 phút): Vào Đọc âm nghe và đọc theo 3 câu giao tiếp.\n• Tối (10 phút): Làm Quiz 5–10 câu hoặc 1 bài đọc TOPIK để củng cố.`,
        );
      } else {
        setStudyPlanText(data.text);
      }
    } catch {
      setStudyPlanText(
        `Kế hoạch gợi ý nội bộ (${LEVEL_LABELS[profile.currentLevel]} · ${profile.dailyGoalWords} từ/ngày):\n• Sáng (10 phút): Ôn Smart Flashcard.\n• Chiều (5 phút): Luyện phát âm trong Đọc âm.\n• Tối (10 phút): Kiểm tra lại bằng Quiz 10 câu.`,
      );
    } finally {
      setPlanLoading(false);
    }
  };

  const recentQuizzes = profile.quizHistory.slice(0, 8).reverse();
  const customImages = profile.customImages || {};
  const activeSlotMeta =
    IMAGE_SLOT_META.find((s) => s.id === selectedSlot) || IMAGE_SLOT_META[0];
  const activeCustomSrc = customImages[selectedSlot];
  const effectivePreviewSrc = activeCustomSrc || activeSlotMeta.defaultPreview;
  const customizedCount = IMAGE_SLOT_META.filter((s) => Boolean(customImages[s.id])).length;
  const wallpaperOpacity = customImages.homeWallpaperOpacity ?? 30;

  const handleSelectSlot = (slotId: CustomImageSlotId) => {
    setSelectedSlot(slotId);
    const existing = customImages[slotId];
    setUrlInput(existing && !existing.startsWith('data:image/') ? existing : '');
    setUrlError(null);
  };

  const handleUploadImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingImg(true);
    setUrlError(null);
    try {
      const compressed = await compressImageFile(file, activeSlotMeta.maxDim, 0.82);
      updateCustomImage(selectedSlot, compressed);
      pushToast({
        title: `Đã cập nhật "${activeSlotMeta.label}"`,
        detail: 'Ảnh đã được nén gọn và lưu trên thiết bị.',
        tone: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể xử lý tệp ảnh vừa chọn.';
      pushToast({ title: 'Tải ảnh thất bại', detail: msg, tone: 'info' });
    } finally {
      setIsUploadingImg(false);
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateImageUrl(urlInput);
    if (!check.valid) {
      setUrlError(check.error || 'Đường dẫn ảnh không hợp lệ.');
      return;
    }
    setUrlError(null);
    updateCustomImage(selectedSlot, check.normalized);
    pushToast({
      title: `Đã áp dụng URL cho "${activeSlotMeta.label}"`,
      tone: 'success',
    });
  };

  const handlePickPreset = (presetUrl: string, presetLabel: string) => {
    setUrlError(null);
    updateCustomImage(selectedSlot, presetUrl);
    pushToast({
      title: `Đã chọn mẫu "${presetLabel}"`,
      detail: `Áp dụng cho: ${activeSlotMeta.label}`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9D2B54] dark:text-[#F6A5C0]">HỒ SƠ & TIẾN ĐỘ HỌC TẬP</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
            Bảng thành tích của {profile.name}
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Dữ liệu học tập hiện được lưu cục bộ trên trình duyệt của thiết bị này (localStorage) và sẵn sàng cấu trúc mở rộng sang tài khoản đồng bộ trực tuyến.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-[var(--km-surface)] border border-[var(--km-border)] hover:bg-[var(--km-surface-alt)] text-xs font-semibold text-[var(--km-text)] flex items-center gap-2 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Xuất dữ liệu tiến độ</span>
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5">
          <p className="text-xs text-[var(--km-text-muted)]">Cấp độ người học</p>
          <p className="text-xl font-bold text-[#5B3E96] dark:text-[#CFC0FA] mt-1">{rankInfo.rank}</p>
          <div className="h-2 w-full rounded-full bg-[var(--km-surface-alt)] mt-3 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#7658CA]"
              style={{ width: `${rankInfo.progressPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--km-text-muted)] mt-1 tabular-nums">{rankInfo.progressPct}% tới mốc kế</p>
        </div>

        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5">
          <p className="text-xs text-[var(--km-text-muted)]">Tổng điểm XP</p>
          <p className="text-2xl font-bold font-mono text-[var(--km-text)] mt-1 tabular-nums">{profile.xp}</p>
          <p className="text-xs text-[#9D2B54] dark:text-[#F6A5C0] mt-1 tabular-nums">+{profile.todayXpEarned} XP hôm nay</p>
        </div>

        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5">
          <p className="text-xs text-[var(--km-text-muted)]">Từ đã ghi nhớ</p>
          <p className="text-2xl font-bold font-mono text-[#1E6B52] dark:text-[#86E0C0] mt-1 tabular-nums">
            {masteredWordsCount}
          </p>
          <p className="text-xs text-[var(--km-text-muted)] mt-1 tabular-nums">
            {profile.learnedHangulIds.length} ký tự Hangul
          </p>
        </div>

        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5">
          <p className="text-xs text-[var(--km-text-muted)]">Bài kiểm tra & Thi thử</p>
          <p className="text-2xl font-bold font-mono text-[#36468A] dark:text-[#A9BAFA] mt-1 tabular-nums">
            {profile.quizHistory.length} / {profile.topikHistory.length}
          </p>
          <p className="text-xs text-[var(--km-text-muted)] mt-1">Quiz / Đề TOPIK</p>
        </div>

        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 col-span-2 lg:col-span-1">
          <p className="text-xs text-[var(--km-text-muted)]">Chuỗi học liên tiếp</p>
          <p className="text-2xl font-bold font-mono text-[#D94F7E] dark:text-[#F6A5C0] mt-1 tabular-nums flex items-center gap-1.5">
            <Flame className="w-5 h-5" />
            <span>{profile.streakDays} ngày</span>
          </p>
          <p className="text-xs text-[var(--km-text-muted)] mt-1 tabular-nums">
            Mục tiêu: {profile.dailyGoalWords} từ/ngày
          </p>
        </div>
      </div>

      {/* Settings & Daily Goal + Personal Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-[var(--km-text)]">Thông tin & Mục tiêu học tập</h2>

          <form onSubmit={handleSaveName} className="flex gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tên của bạn"
              className="flex-1 h-11 px-3.5 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-sm text-[var(--km-text)]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--km-accent)] hover:bg-[var(--km-accent-hover)] text-white text-sm font-semibold"
            >
              Lưu tên
            </button>
          </form>

          <div>
            <label className="text-xs font-semibold text-[var(--km-text-muted)]">Trình độ học hiện tại</label>
            <select
              value={profile.currentLevel}
              onChange={(e) => updateProfileInfo({ currentLevel: e.target.value as LevelId })}
              className="w-full h-11 mt-1.5 px-3 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-sm font-medium text-[var(--km-text)]"
            >
              {(Object.keys(LEVEL_LABELS) as LevelId[]).map((l) => (
                <option key={l} value={l}>
                  {LEVEL_LABELS[l]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--km-text-muted)] flex items-center gap-1.5">
              <Target className="w-4 h-4 text-[var(--km-accent)]" />
              <span>Mục tiêu từ mới mỗi ngày</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {[5, 10, 20].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => {
                    updateProfileInfo({ dailyGoalWords: goal });
                    setCustomGoalInput(String(goal));
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-semibold ${
                    profile.dailyGoalWords === goal
                      ? 'bg-[#FDF2F5] dark:bg-[#3A232E] border-[#D94F7E] text-[#9D2B54] dark:text-[#F6A5C0]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                  }`}
                >
                  {goal} từ / ngày
                </button>
              ))}
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={customGoalInput}
                  onChange={(e) => setCustomGoalInput(e.target.value)}
                  className="w-20 h-10 px-2.5 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-xs font-mono text-[var(--km-text)]"
                  aria-label="Tự đặt số từ mục tiêu"
                />
                <button
                  type="button"
                  onClick={() => {
                    const num = Math.max(1, Math.min(100, Number(customGoalInput) || 10));
                    updateProfileInfo({ dailyGoalWords: num });
                    pushToast({ title: `Đã đặt mục tiêu ${num} từ/ngày`, tone: 'success' });
                  }}
                  className="h-10 px-3 rounded-xl bg-[#F5F2FD] dark:bg-[#2F2840] text-[#5B3E96] dark:text-[#D5C6FC] text-xs font-semibold"
                >
                  Đặt
                </button>
              </div>
            </div>
          </div>

          {/* Theme & Layout Quick Preferences */}
          <div className="pt-3 border-t border-[var(--km-border)] space-y-2.5">
            <p className="text-xs font-semibold text-[var(--km-text-muted)] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              <span>Giao diện & Bố cục trang chủ</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {THEME_LABELS.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => updateProfileInfo({ homeTheme: th.id })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                    profile.homeTheme === th.id
                      ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] text-[var(--km-accent-ink)]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LAYOUT_LABELS.map((lo) => (
                <button
                  key={lo.id}
                  type="button"
                  onClick={() => updateProfileInfo({ homeLayout: lo.id })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                    profile.homeLayout === lo.id
                      ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] text-[var(--km-accent-ink)]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                  }`}
                >
                  Bố cục: {lo.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sound & Motion Preferences */}
          <div className="pt-3 border-t border-[var(--km-border)] space-y-2.5">
            <p className="text-xs font-semibold text-[var(--km-text-muted)]">Âm thanh & Hiệu ứng chuyển động</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateProfileInfo({ soundEnabled: !profile.soundEnabled })}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                  profile.soundEnabled
                    ? 'bg-[#EFFAF6] dark:bg-[#1E332C] border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0]'
                    : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                }`}
              >
                {profile.soundEnabled ? 'Tự động đọc từ: BẬT' : 'Tự động đọc từ: TẮT'}
              </button>
              <button
                type="button"
                onClick={() => updateProfileInfo({ bgmEnabled: !profile.bgmEnabled })}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                  profile.bgmEnabled
                    ? 'bg-[#F5F2FD] dark:bg-[#2F2840] border-[#DDD3F8] dark:border-[#514378] text-[#5B3E96] dark:text-[#D5C6FC]'
                    : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                }`}
              >
                {profile.bgmEnabled ? 'Nhạc nền nhẹ: BẬT' : 'Nhạc nền nhẹ: TẮT'}
              </button>
              <button
                type="button"
                onClick={() => updateProfileInfo({ reducedMotion: !profile.reducedMotion })}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                  profile.reducedMotion
                    ? 'bg-[#FEF9EB] dark:bg-[#352D1E] border-[#F5E2A8] dark:border-[#6A5730] text-[#8A5A10] dark:text-[#F6D37C]'
                    : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)]'
                }`}
              >
                {profile.reducedMotion ? 'Giảm hiệu ứng: BẬT' : 'Hiệu ứng mượt: BẬT'}
              </button>
            </div>
          </div>
        </div>

        {/* Progress Chart + Study Plan */}
        <div className="lg:col-span-6 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[var(--km-text)]">Biểu đồ độ chính xác Quiz gần đây</h2>
            <button
              type="button"
              onClick={handleGenerateStudyPlan}
              disabled={planLoading}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#F5F2FD] dark:bg-[#2F2840] text-[#5B3E96] dark:text-[#D5C6FC] text-xs font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{planLoading ? 'Đang lập...' : 'Gợi ý lộ trình 7 ngày'}</span>
            </button>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-center text-sm text-[var(--km-text-muted)]">
              Hoàn thành ít nhất 1 bài Kiểm tra (Quiz) để hiển thị biểu đồ tiến độ tại đây.
            </div>
          ) : (
            <div className="h-44 flex items-end gap-3 pt-4 pb-2 px-2 bg-[var(--km-surface-alt)] rounded-2xl border border-[var(--km-border)]">
              {recentQuizzes.map((q, idx) => (
                <div key={q.id} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-mono font-bold text-[#5B3E96] dark:text-[#CFC0FA] tabular-nums">
                    {q.accuracy}%
                  </span>
                  <div
                    className="w-full max-w-[36px] rounded-t-xl bg-[#D94F7E]/85 transition-all"
                    style={{ height: `${Math.max(12, q.accuracy)}%` }}
                    title={`Bài #${idx + 1}: ${q.correctCount}/${q.totalQuestions}`}
                  />
                  <span className="text-[10px] text-[var(--km-text-muted)] font-mono">#{idx + 1}</span>
                </div>
              ))}
            </div>
          )}

          {studyPlanText && (
            <div className="p-4 rounded-2xl bg-[#F5F2FD] dark:bg-[#282236] border border-[#DDD3F8] dark:border-[#493E6E] text-xs text-[var(--km-text)] whitespace-pre-line leading-relaxed flex items-start justify-between gap-3">
              <span>{studyPlanText}</span>
              <SpeakButton
                id="profile_study_plan_tts"
                text={studyPlanText}
                lang="auto"
                size="xs"
                tone="lavender"
                title="Đọc lộ trình học tập 7 ngày"
              />
            </div>
          )}

          <div className="pt-2 border-t border-[var(--km-border)] flex items-center justify-between">
            <span className="text-xs text-[var(--km-text-muted)]">Muốn bắt đầu lại từ đầu?</span>
            <button
              type="button"
              onClick={resetAllProgress}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#F5D0DC] dark:border-[#6A394D] text-xs font-semibold text-[#9D2B54] dark:text-[#F6A5C0] hover:bg-[#FDF2F5] dark:hover:bg-[#3A232E] flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại tiến độ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Custom Images & Home Wallpaper Studio */}
      <section
        aria-labelledby="image-studio-heading"
        className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#5B3E96] dark:text-[#CFC0FA]">
              TRANG TRÍ KHÔNG GIAN HỌC TẬP
            </p>
            <h2 id="image-studio-heading" className="text-lg sm:text-xl font-bold text-[var(--km-text)] flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-[var(--km-accent)]" />
              <span>Kho ảnh & Hình nền Trang chủ tùy chỉnh</span>
            </h2>
            <p className="text-xs text-[var(--km-text-muted)] mt-1">
              Thay đổi toàn bộ ảnh minh họa thẻ học tập, ảnh Mascot, ảnh bìa Hero hoặc đặt hình nền riêng cho Trang chủ ({customizedCount}/8 vị trí đã tùy chỉnh).
            </p>
          </div>

          {customizedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                resetCustomImages();
                setUrlInput('');
                setUrlError(null);
                pushToast({ title: 'Đã khôi phục toàn bộ ảnh mặc định', tone: 'info' });
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#F5D0DC] dark:border-[#6A394D] text-xs font-semibold text-[#9D2B54] dark:text-[#F6A5C0] hover:bg-[#FDF2F5] dark:hover:bg-[#3A232E] flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại tất cả ảnh</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: 8 Image Slots */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {IMAGE_SLOT_META.map((slot) => {
              const isSelected = selectedSlot === slot.id;
              const customSrc = customImages[slot.id];
              const thumbSrc = customSrc || slot.defaultPreview;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => handleSelectSlot(slot.id)}
                  className={`p-2.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                    isSelected
                      ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] ring-1 ring-[var(--km-accent)]'
                      : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] hover:border-[var(--km-accent-border)]'
                  }`}
                >
                  <div className="w-12 h-10 rounded-xl overflow-hidden bg-[var(--km-surface)] border border-[var(--km-border)] shrink-0 flex items-center justify-center">
                    {thumbSrc ? (
                      <SafeIllustration
                        src={thumbSrc}
                        alt={slot.label}
                        className="w-full h-full object-cover"
                      />
                    ) : slot.id === 'cardQuiz' ? (
                      <QuizStationeryArtwork className="w-full h-full object-cover" />
                    ) : (
                      <ImagePlus className="w-4 h-4 text-[var(--km-text-muted)]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[var(--km-text)] truncate">{slot.label}</p>
                      <span
                        className={`text-[10px] font-semibold shrink-0 ${
                          customSrc
                            ? 'text-[#1E6B52] dark:text-[#86E0C0]'
                            : 'text-[var(--km-text-muted)]'
                        }`}
                      >
                        {customSrc ? 'Đã đổi' : slot.id === 'homeWallpaper' ? 'Chưa đặt' : 'Mặc định'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--km-text-muted)] truncate">{slot.aspectHint}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Slot Editor */}
          <div className="lg:col-span-7 bg-[var(--km-surface-alt)] border border-[var(--km-border)] rounded-2xl p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--km-text)]">{activeSlotMeta.label}</h3>
                <p className="text-xs text-[var(--km-text-muted)] mt-0.5">{activeSlotMeta.description}</p>
              </div>
              {activeCustomSrc && (
                <button
                  type="button"
                  onClick={() => {
                    resetCustomImages(selectedSlot);
                    setUrlInput('');
                    setUrlError(null);
                    pushToast({ title: `Đã khôi phục mặc định: ${activeSlotMeta.label}`, tone: 'info' });
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--km-surface)] border border-[var(--km-border)] text-xs font-semibold text-[var(--km-text)] hover:text-[#9D2B54] flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục mặc định</span>
                </button>
              )}
            </div>

            {/* Live Preview */}
            <div className="rounded-2xl overflow-hidden border border-[var(--km-border)] bg-[var(--km-surface)] aspect-[16/9] max-h-56 w-full flex items-center justify-center relative">
              {effectivePreviewSrc ? (
                <SafeIllustration
                  src={effectivePreviewSrc}
                  alt={activeSlotMeta.label}
                  className="w-full h-full object-cover"
                  fallbackLabel={activeSlotMeta.label}
                />
              ) : selectedSlot === 'cardQuiz' ? (
                <QuizStationeryArtwork className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-6 space-y-1.5">
                  <ImagePlus className="w-8 h-8 text-[var(--km-text-muted)] mx-auto" />
                  <p className="text-xs font-semibold text-[var(--km-text)]">Chưa đặt hình nền Trang chủ</p>
                  <p className="text-[11px] text-[var(--km-text-muted)]">
                    Chọn ảnh từ máy, kho mẫu hoặc dán URL bên dưới để phủ nền dịu mắt cho Trang chủ.
                  </p>
                </div>
              )}
            </div>

            {/* Home Wallpaper Opacity Slider */}
            {(selectedSlot === 'homeWallpaper' || Boolean(customImages.homeWallpaper)) && (
              <div className="p-3.5 rounded-xl bg-[var(--km-surface)] border border-[var(--km-border)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="wallpaper-opacity-slider" className="font-semibold text-[var(--km-text)]">
                    Độ rõ hình nền Trang chủ (giữ chữ luôn dễ đọc)
                  </label>
                  <span className="font-mono font-bold text-[var(--km-accent-ink)] tabular-nums">
                    {wallpaperOpacity}%
                  </span>
                </div>
                <input
                  id="wallpaper-opacity-slider"
                  type="range"
                  min={10}
                  max={70}
                  step={5}
                  value={wallpaperOpacity}
                  onChange={(e) => setWallpaperOpacity(Number(e.target.value))}
                  className="w-full accent-[var(--km-accent)] cursor-pointer"
                />
              </div>
            )}

            {/* Source 1: Upload from device */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--km-text)]">1. Tải ảnh từ máy tính hoặc điện thoại</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadImageFile}
                className="sr-only"
                aria-label="Chọn tệp hình ảnh từ thiết bị"
              />
              <button
                type="button"
                disabled={isUploadingImg}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-dashed border-[var(--km-accent-border)] bg-[var(--km-surface)] hover:bg-[var(--km-accent-soft)] text-xs font-semibold text-[var(--km-accent-ink)] flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {isUploadingImg
                    ? 'Đang tối ưu & lưu ảnh...'
                    : `Chọn ảnh từ thiết bị (tự động nén gọn tối đa ${activeSlotMeta.maxDim}px)`}
                </span>
              </button>
            </div>

            {/* Source 2: Paste External URL */}
            <div className="space-y-2">
              <label htmlFor="custom-image-url-input" className="text-xs font-semibold text-[var(--km-text)] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[var(--km-accent)]" />
                <span>2. Dán đường dẫn URL ảnh (https://...)</span>
              </label>
              <form onSubmit={handleApplyUrl} className="flex flex-col sm:flex-row gap-2">
                <input
                  id="custom-image-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (urlError) setUrlError(null);
                  }}
                  placeholder="https://example.com/korea-pastel.jpg"
                  className="flex-1 h-10 px-3 rounded-xl bg-[var(--km-surface)] border border-[var(--km-border)] text-xs text-[var(--km-text)]"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--km-accent)] hover:bg-[var(--km-accent-hover)] text-white text-xs font-semibold shrink-0"
                >
                  Áp dụng URL
                </button>
              </form>
              {urlError && (
                <p className="text-[11px] font-medium text-[#9D2B54] dark:text-[#F6A5C0]">{urlError}</p>
              )}
            </div>

            {/* Source 3: Built-in Preset Gallery */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--km-text)]">3. Chọn nhanh từ bộ ảnh mẫu có sẵn</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {PRESET_IMAGE_GALLERY.map((preset) => {
                  const isCurrent = activeCustomSrc === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePickPreset(preset.url, preset.label)}
                      className={`rounded-xl border overflow-hidden text-left transition-all bg-[var(--km-surface)] ${
                        isCurrent
                          ? 'border-[var(--km-accent)] ring-1 ring-[var(--km-accent)]'
                          : 'border-[var(--km-border)] hover:border-[var(--km-accent-border)]'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--km-surface-alt)]">
                        <SafeIllustration
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2">
                        <p className="text-[11px] font-bold text-[var(--km-text)] truncate">{preset.label}</p>
                        <p className="text-[10px] text-[var(--km-text-muted)] truncate">{preset.category}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Badges Showcase */}
      <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--km-text)]">Huy hiệu thành tích ({profile.unlockedBadges.length}/7)</h2>
          <Award className="w-5 h-5 text-[var(--km-accent)]" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {BADGE_CATALOG.map((badge) => {
            const unlocked = profile.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-2xl border transition-all ${
                  unlocked
                    ? badge.colorClass
                    : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-korean text-xs font-bold">{badge.koreanTag}</span>
                  {unlocked ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 shrink-0 opacity-60" />
                  )}
                </div>
                <p className="text-sm font-bold text-[var(--km-text)]">{badge.title}</p>
                <p className="text-xs mt-1 leading-relaxed">{badge.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
