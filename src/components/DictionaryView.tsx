import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Heart,
  Layers,
  Plus,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import {
  LEVEL_LABELS,
  TOPIC_LABELS,
  type GrammarEntry,
  type LevelId,
  type PartOfSpeech,
  type TopicId,
  type VocabEntry,
} from '../types/korean';
import { SpeakButton } from './SpeakButton';

const ALL_TOPICS = Object.keys(TOPIC_LABELS) as TopicId[];
const PARTS_OF_SPEECH: PartOfSpeech[] = [
  'Danh từ',
  'Động từ',
  'Tính từ',
  'Phó từ',
  'Cụm từ',
  'Thán từ',
  'Tiểu từ',
  'Ngữ pháp',
];

type DictionaryResult =
  | { kind: 'vocab'; item: VocabEntry }
  | { kind: 'grammar'; item: GrammarEntry };

export const DictionaryView: React.FC = () => {
  const {
    profile,
    allVocabulary,
    allGrammar,
    toggleFavorite,
    addToFlashcards,
    launchQuizFromDictionary,
    addCustomVocab,
    markGrammarStudied,
    pushToast,
    setResumePoint,
    aiAvailable,
  } = useLearning();

  const [query, setQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState<LevelId>('all');
  const [filterTopic, setFilterTopic] = useState<TopicId | 'all'>('all');
  const [filterPos, setFilterPos] = useState<PartOfSpeech | 'all'>('all');
  const [filterTopik, setFilterTopik] = useState<'all' | 'Cơ bản' | 'TOPIK I' | 'TOPIK II'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [selectedId, setSelectedId] = useState<string>(allVocabulary[0]?.id || '');
  const [visibleLimit, setVisibleLimit] = useState<number>(60);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showExamplesModal, setShowExamplesModal] = useState(false);
  const [aiExamples, setAiExamples] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState(false);

  // Add custom entry modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKorean, setNewKorean] = useState('');
  const [newRoman, setNewRoman] = useState('');
  const [newVi, setNewVi] = useState('');
  const [newEn, setNewEn] = useState('');
  const [newPos, setNewPos] = useState<PartOfSpeech>('Danh từ');
  const [newLevel, setNewLevel] = useState<Exclude<LevelId, 'all'>>('beginner1');
  const [newTopic, setNewTopic] = useState<TopicId>('greetings');
  const [newExampleKo, setNewExampleKo] = useState('');
  const [newExampleVi, setNewExampleVi] = useState('');
  const [newNote, setNewNote] = useState('');

  const combinedItems = useMemo<DictionaryResult[]>(() => {
    const vItems: DictionaryResult[] = allVocabulary.map((item) => ({ kind: 'vocab', item }));
    const gItems: DictionaryResult[] = allGrammar.map((item) => ({ kind: 'grammar', item }));
    return [...vItems, ...gItems];
  }, [allVocabulary, allGrammar]);

  const matchesLevelFilter = (itemLevel: Exclude<LevelId, 'all'>) => {
    if (filterLevel === 'all') return true;
    if (filterLevel === 'topik1') {
      return itemLevel === 'intro' || itemLevel === 'beginner1' || itemLevel === 'beginner2' || itemLevel === 'topik1';
    }
    if (filterLevel === 'topik2') {
      return itemLevel === 'intermediate1' || itemLevel === 'intermediate2' || itemLevel === 'advanced' || itemLevel === 'topik2';
    }
    return itemLevel === filterLevel;
  };

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedItems.filter((entry) => {
      const item = entry.item;
      if (!matchesLevelFilter(item.level)) return false;
      if (filterTopic !== 'all' && item.topic !== filterTopic) return false;
      if (filterTopik !== 'all' && item.topikBand !== filterTopik) return false;
      if (onlyFavorites && !profile.favorites.includes(item.id)) return false;

      if (filterPos !== 'all') {
        if (entry.kind === 'grammar' && filterPos !== 'Ngữ pháp') return false;
        if (entry.kind === 'vocab' && entry.item.partOfSpeech !== filterPos) return false;
      }

      if (!q) return true;
      if (entry.kind === 'vocab') {
        const v = entry.item;
        return (
          v.korean.toLowerCase().includes(q) ||
          v.romanization.toLowerCase().includes(q) ||
          v.vietnamese.toLowerCase().includes(q) ||
          (v.english || '').toLowerCase().includes(q) ||
          v.collocations.some((c) => c.toLowerCase().includes(q)) ||
          v.examples.some(
            (ex) => ex.korean.toLowerCase().includes(q) || ex.vietnamese.toLowerCase().includes(q),
          )
        );
      } else {
        const g = entry.item;
        return (
          g.pattern.toLowerCase().includes(q) ||
          g.romanization.toLowerCase().includes(q) ||
          g.meaningVi.toLowerCase().includes(q) ||
          (g.meaningEn || '').toLowerCase().includes(q) ||
          g.explanationVi.toLowerCase().includes(q) ||
          g.examples.some(
            (ex) => ex.korean.toLowerCase().includes(q) || ex.vietnamese.toLowerCase().includes(q),
          )
        );
      }
    });
  }, [combinedItems, query, filterLevel, filterTopic, filterPos, filterTopik, onlyFavorites, profile.favorites]);

  // Keyword autocomplete suggestions
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list: { id: string; label: string; sub: string }[] = [];
    for (const entry of combinedItems) {
      if (list.length >= 6) break;
      if (entry.kind === 'vocab') {
        const v = entry.item;
        if (
          v.korean.toLowerCase().includes(q) ||
          v.vietnamese.toLowerCase().includes(q) ||
          (v.english || '').toLowerCase().includes(q)
        ) {
          list.push({ id: v.id, label: v.korean, sub: v.vietnamese });
        }
      } else {
        const g = entry.item;
        if (g.pattern.toLowerCase().includes(q) || g.meaningVi.toLowerCase().includes(q)) {
          list.push({ id: g.id, label: g.pattern, sub: g.meaningVi });
        }
      }
    }
    return list;
  }, [combinedItems, query]);

  const visibleResults = useMemo(
    () => filteredResults.slice(0, visibleLimit),
    [filteredResults, visibleLimit],
  );

  const selectedEntry = useMemo(() => {
    return (
      filteredResults.find((r) => r.item.id === selectedId) ||
      combinedItems.find((r) => r.item.id === selectedId) ||
      filteredResults[0] ||
      null
    );
  }, [filteredResults, combinedItems, selectedId]);

  const handleSelectEntry = (entry: DictionaryResult) => {
    setSelectedId(entry.item.id);
    if (entry.kind === 'grammar') {
      markGrammarStudied(entry.item.id);
    }
    setResumePoint({
      tab: 'dictionary',
      label: entry.kind === 'vocab' ? `Tra từ: ${entry.item.korean}` : `Ngữ pháp: ${entry.item.pattern}`,
      detail: entry.kind === 'vocab' ? entry.item.vietnamese : entry.item.meaningVi,
      updatedAt: Date.now(),
    });
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      pushToast({ title: `Đã sao chép "${text}"`, tone: 'info' });
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      pushToast({ title: 'Không thể sao chép tự động trên trình duyệt này', tone: 'info' });
    }
  };

  const handleGenerateExamples = async (term: string, meaning: string, id: string, levelLabel: string) => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate_examples',
          payload: { term, meaning, level: levelLabel },
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setAiExamples((prev) => ({
          ...prev,
          [id]: data.error || 'Chưa kết nối dịch vụ AI. Bạn có thể xem các câu ví dụ đã được biên soạn sẵn ở trên.',
        }));
      } else {
        setAiExamples((prev) => ({ ...prev, [id]: data.text! }));
      }
    } catch {
      setAiExamples((prev) => ({
        ...prev,
        [id]: 'Không kết nối được máy chủ AI. Đang hiển thị ví dụ mẫu nội bộ.',
      }));
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKorean.trim() || !newVi.trim()) return;
    const created = addCustomVocab({
      korean: newKorean.trim(),
      romanization: newRoman.trim() || 'Chưa có phiên âm',
      vietnamese: newVi.trim(),
      english: newEn.trim() || undefined,
      partOfSpeech: newPos,
      pronunciationGuide: 'Mục từ do người học bổ sung',
      examples: newExampleKo.trim()
        ? [
            {
              korean: newExampleKo.trim(),
              romanization: '',
              vietnamese: newExampleVi.trim() || 'Chưa có bản dịch',
            },
          ]
        : [],
      synonyms: [],
      antonyms: [],
      collocations: [],
      level: newLevel,
      topikBand: newLevel === 'topik1' || newLevel === 'beginner1' || newLevel === 'beginner2' ? 'TOPIK I' : newLevel === 'intro' ? 'Cơ bản' : 'TOPIK II',
      topic: newTopic,
      usageNote: newNote.trim() || 'Mục từ bổ sung cá nhân.',
    });
    setSelectedId(created.id);
    setShowAddModal(false);
    setNewKorean('');
    setNewRoman('');
    setNewVi('');
    setNewEn('');
    setNewExampleKo('');
    setNewExampleVi('');
    setNewNote('');
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[var(--km-accent-ink)]">KOREAN DICTIONARY</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
            Tra cứu Từ vựng & Ngữ pháp tiếng Hàn
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Kho dữ liệu biên soạn sẵn ({allVocabulary.length.toLocaleString('vi-VN')} từ vựng · {allGrammar.length} mẫu ngữ pháp) lưu cục bộ, cho phép tìm nhanh theo 20 chủ đề và bổ sung thêm mục từ mới.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[var(--km-accent)] hover:bg-[var(--km-accent-hover)] text-white text-sm font-semibold flex items-center gap-2 transition-colors shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Bổ sung mục từ mới</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-[var(--km-text-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(60);
            }}
            placeholder="Tìm tiếng Hàn, nghĩa tiếng Việt, tiếng Anh, cụm từ, ví dụ hoặc mẫu ngữ pháp..."
            className="w-full h-12 pl-11 pr-10 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-sm text-[var(--km-text)] placeholder:text-[var(--km-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--km-accent)]/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setVisibleLimit(60);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[var(--km-text-muted)] hover:text-[var(--km-text)]"
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live suggestions */}
        {suggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--km-text-muted)] font-medium">Gợi ý nhanh:</span>
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedId(s.id);
                  setQuery(s.label);
                  setVisibleLimit(60);
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--km-accent-soft)] hover:opacity-90 text-[var(--km-accent-ink)] font-medium transition-colors"
              >
                <span className="font-korean font-semibold">{s.label}</span> · {s.sub}
              </button>
            ))}
          </div>
        )}

        {/* Filter Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <select
            aria-label="Lọc theo trình độ"
            value={filterLevel}
            onChange={(e) => {
              setFilterLevel(e.target.value as LevelId);
              setVisibleLimit(60);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-xs font-medium text-[var(--km-text)]"
          >
            <option value="all">Tất cả trình độ</option>
            {(Object.keys(LEVEL_LABELS) as LevelId[])
              .filter((k) => k !== 'all')
              .map((lvl) => (
                <option key={lvl} value={lvl}>
                  {LEVEL_LABELS[lvl]}
                </option>
              ))}
          </select>

          <select
            aria-label="Lọc theo chủ đề"
            value={filterTopic}
            onChange={(e) => {
              setFilterTopic(e.target.value as TopicId | 'all');
              setVisibleLimit(60);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-xs font-medium text-[var(--km-text)]"
          >
            <option value="all">Tất cả 20 chủ đề</option>
            {ALL_TOPICS.map((t) => (
              <option key={t} value={t}>
                {TOPIC_LABELS[t]}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo từ loại"
            value={filterPos}
            onChange={(e) => {
              setFilterPos(e.target.value as PartOfSpeech | 'all');
              setVisibleLimit(60);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-xs font-medium text-[var(--km-text)]"
          >
            <option value="all">Mọi từ loại & ngữ pháp</option>
            {PARTS_OF_SPEECH.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo TOPIK"
            value={filterTopik}
            onChange={(e) => {
              setFilterTopik(e.target.value as 'all' | 'Cơ bản' | 'TOPIK I' | 'TOPIK II');
              setVisibleLimit(60);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-xs font-medium text-[var(--km-text)]"
          >
            <option value="all">Mọi cấp TOPIK</option>
            <option value="Cơ bản">Nhập môn / Cơ bản</option>
            <option value="TOPIK I">TOPIK I</option>
            <option value="TOPIK II">TOPIK II</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setOnlyFavorites((prev) => !prev);
              setVisibleLimit(60);
            }}
            className={`h-10 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors col-span-2 sm:col-span-1 ${
              onlyFavorites
                ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] text-[var(--km-accent-ink)]'
                : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
            <span>Yêu thích ({profile.favorites.length})</span>
          </button>
        </div>
      </div>

      {/* Results Split View */}
      {filteredResults.length === 0 ? (
        <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-8 text-center space-y-4">
          <BookOpen className="w-10 h-10 text-[var(--km-accent)] mx-auto opacity-80" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-[var(--km-text)]">
              Chưa có dữ liệu khớp trong kho từ điển hiện tại
            </h2>
            <p className="text-sm text-[var(--km-text-muted)]">
              Ứng dụng chỉ hiển thị dữ liệu đã được biên soạn hoặc do bạn bổ sung (không tạo thông tin từ điển giả). Bạn có thể thử bỏ bộ lọc hoặc tự thêm mục từ mới ngay!
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilterLevel('all');
                setFilterTopic('all');
                setFilterPos('all');
                setFilterTopik('all');
                setOnlyFavorites(false);
                setVisibleLimit(60);
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--km-border)] text-sm font-medium text-[var(--km-text)] hover:bg-[var(--km-surface-alt)]"
            >
              Xóa bộ lọc
            </button>
            <button
              type="button"
              onClick={() => {
                setNewKorean(query);
                setShowAddModal(true);
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--km-accent)] text-white text-sm font-semibold hover:bg-[var(--km-accent-hover)]"
            >
              + Bổ sung "{query || 'từ mới'}" vào từ điển
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Result List */}
          <div className="lg:col-span-5 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--km-border)] flex items-center justify-between text-xs text-[var(--km-text-muted)]">
              <span className="font-semibold text-[var(--km-text)] tabular-nums">
                {filteredResults.length.toLocaleString('vi-VN')} kết quả tìm thấy
              </span>
              <span className="tabular-nums">
                Hiển thị {visibleResults.length}/{filteredResults.length.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="max-h-[560px] overflow-y-auto divide-y divide-[var(--km-border)]">
              {visibleResults.map((entry) => {
                const isSelected = selectedEntry?.item.id === entry.item.id;
                const isFav = profile.favorites.includes(entry.item.id);
                const head = entry.kind === 'vocab' ? entry.item.korean : entry.item.pattern;
                const meaning = entry.kind === 'vocab' ? entry.item.vietnamese : entry.item.meaningVi;
                const posLabel = entry.kind === 'vocab' ? entry.item.partOfSpeech : 'Ngữ pháp';
                return (
                  <button
                    key={entry.item.id}
                    type="button"
                    onClick={() => handleSelectEntry(entry)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-[var(--km-accent-soft)]' : 'hover:bg-[var(--km-surface-alt)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-korean text-base font-bold text-[var(--km-text)] truncate">
                          {head}
                        </span>
                        {entry.item.isUserAdded && (
                          <span className="text-[11px] font-medium text-[#5B3E96] dark:text-[#CBB8FA]">· Tự thêm</span>
                        )}
                      </div>
                      <p className="text-sm text-[var(--km-text-muted)] truncate">{meaning}</p>
                      <p className="text-xs text-[var(--km-text-muted)] mt-0.5">
                        {posLabel} · {LEVEL_LABELS[entry.item.level]} · {TOPIC_LABELS[entry.item.topic]}
                      </p>
                    </div>
                    {isFav && <Heart className="w-4 h-4 text-[var(--km-accent)] fill-current shrink-0 mt-1" />}
                  </button>
                );
              })}

              {filteredResults.length > visibleResults.length && (
                <div className="p-3 bg-[var(--km-surface-alt)] text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + 80)}
                    className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[var(--km-surface)] border border-[var(--km-border)] hover:border-[var(--km-accent)] text-xs font-semibold text-[var(--km-accent-ink)] transition-colors"
                  >
                    Xem thêm 80 mục từ ({(filteredResults.length - visibleResults.length).toLocaleString('vi-VN')} từ còn lại)
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Detailed Entry Card */}
          <div className="lg:col-span-7 bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl p-5 sm:p-7 space-y-5">
            {selectedEntry && selectedEntry.kind === 'vocab' && (() => {
              const v = selectedEntry.item;
              const isFav = profile.favorites.includes(v.id);
              const inDeck = profile.flashcardDeckIds.includes(v.id);
              return (
                <>
                  <div className="space-y-2">
                    <p className="text-xs text-[var(--km-text-muted)]">
                      {v.partOfSpeech} · {LEVEL_LABELS[v.level]} · {v.topikBand} · {TOPIC_LABELS[v.topic]}
                    </p>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="font-korean text-3xl sm:text-4xl font-bold text-[var(--km-text)]">
                          {v.korean}
                        </h2>
                        <p className="text-sm text-[var(--km-text-muted)] mt-1">
                          Phiên âm: <span className="font-medium text-[var(--km-text)]">{v.romanization}</span> · Phát âm: {v.pronunciationGuide}
                        </p>
                      </div>
                      <SpeakButton
                        id={`dict_vocab_${v.id}`}
                        text={v.korean}
                        lang="ko-KR"
                        size="md"
                        tone="pastel"
                        label="Nghe phát âm"
                      />
                    </div>

                    <div className="pt-2 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xl font-bold text-[var(--km-accent-ink)]">{v.vietnamese}</p>
                        {v.english && (
                          <p className="text-sm text-[var(--km-text-muted)]">Tiếng Anh: {v.english}</p>
                        )}
                      </div>
                      <SpeakButton
                        id={`dict_vocab_vi_${v.id}`}
                        text={v.vietnamese}
                        lang="vi-VN"
                        size="xs"
                        tone="neutral"
                        title="Đọc nghĩa tiếng Việt"
                      />
                    </div>
                  </div>

                  {/* Interactive Action Bar */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--km-border)]">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(v.id)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        isFav
                          ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] text-[var(--km-accent-ink)]'
                          : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)] hover:bg-[var(--km-accent-soft)]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      <span>{isFav ? 'Đã yêu thích' : 'Thêm vào yêu thích'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => addToFlashcards(v.id)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        inDeck
                          ? 'bg-[#F5F2FD] dark:bg-[#2E2542] border-[#DDD3F8] dark:border-[#53427A] text-[#5B3E96] dark:text-[#D1C1FA]'
                          : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)] hover:bg-[#F5F2FD] dark:hover:bg-[#2E2542]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{inDeck ? 'Đã có trong Flashcard' : 'Thêm vào bộ Flashcard'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => launchQuizFromDictionary({ wordId: v.id, topic: v.topic })}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FEF9EB] dark:bg-[#3A2E1A] border border-[#F5E2A8] dark:border-[#6A5226] text-[#8A5A10] dark:text-[#F6D380] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-colors"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Tạo bài kiểm tra</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowExamplesModal((s) => !s)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EFFAF6] dark:bg-[#19332B] border border-[#C3EBDD] dark:border-[#2C6452] text-[#1E6B52] dark:text-[#8EE0C2] text-xs font-semibold hover:opacity-90 transition-colors"
                    >
                      {showExamplesModal ? 'Thu gọn ví dụ' : 'Xem ví dụ'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(v.korean, v.id)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-[var(--km-text-muted)] hover:text-[var(--km-text)] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      {copiedId === v.id ? <Check className="w-3.5 h-3.5 text-[#1E6B52] dark:text-[#8EE0C2]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Sao chép từ</span>
                    </button>
                  </div>

                  {/* Usage Note & Relations */}
                  <div className="space-y-4 pt-2">
                    <div className="p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[var(--km-text-muted)]">Ghi chú cách sử dụng</p>
                        <p className="text-sm text-[var(--km-text)] leading-relaxed">{v.usageNote}</p>
                      </div>
                      <SpeakButton
                        id={`dict_vocab_note_${v.id}`}
                        text={v.usageNote}
                        lang="auto"
                        size="xs"
                        tone="neutral"
                        title="Đọc ghi chú cách sử dụng"
                      />
                    </div>

                    {(v.synonyms.length > 0 || v.antonyms.length > 0 || v.collocations.length > 0) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        {v.synonyms.length > 0 && (
                          <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
                            <p className="text-xs font-semibold text-[var(--km-text-muted)] mb-1">Từ đồng nghĩa</p>
                            <p className="font-korean text-[var(--km-text)]">{v.synonyms.join(' · ')}</p>
                          </div>
                        )}
                        {v.antonyms.length > 0 && (
                          <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
                            <p className="text-xs font-semibold text-[var(--km-text-muted)] mb-1">Từ trái nghĩa</p>
                            <p className="font-korean text-[var(--km-text)]">{v.antonyms.join(' · ')}</p>
                          </div>
                        )}
                        {v.collocations.length > 0 && (
                          <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
                            <p className="text-xs font-semibold text-[var(--km-text-muted)] mb-1">Cách kết hợp từ thông dụng</p>
                            <p className="font-korean text-[var(--km-text)]">{v.collocations.join(' · ')}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Examples */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-[var(--km-text-muted)]">Câu ví dụ minh họa</p>
                        <button
                          type="button"
                          onClick={() => handleGenerateExamples(v.korean, v.vietnamese, v.id, LEVEL_LABELS[v.level])}
                          disabled={aiLoading}
                          className="text-xs font-semibold text-[#5B3E96] dark:text-[#CBB8FA] hover:underline flex items-center gap-1 disabled:opacity-60"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{aiLoading ? 'Đang tạo...' : aiAvailable ? 'Tạo thêm ví dụ AI' : 'Kiểm tra gợi ý thêm'}</span>
                        </button>
                      </div>

                      {v.examples.length === 0 ? (
                        <p className="text-sm text-[var(--km-text-muted)]">Chưa có câu ví dụ cho mục từ này.</p>
                      ) : (
                        v.examples.map((ex, i) => (
                          <div
                            key={i}
                            className="p-4 rounded-2xl bg-[var(--km-accent-soft)] border border-[var(--km-accent-border)] flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <p className="font-korean text-base font-semibold text-[var(--km-text)]">{ex.korean}</p>
                              {ex.romanization && (
                                <p className="text-xs text-[var(--km-text-muted)]">{ex.romanization}</p>
                              )}
                              <p className="text-sm text-[var(--km-text-muted)]">{ex.vietnamese}</p>
                            </div>
                            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                              <SpeakButton
                                id={`dict_vocab_ex_ko_${v.id}_${i}`}
                                text={ex.korean}
                                lang="ko-KR"
                                size="sm"
                                tone="pastel"
                                title="Đọc câu ví dụ tiếng Hàn"
                              />
                              <SpeakButton
                                id={`dict_vocab_ex_vi_${v.id}_${i}`}
                                text={ex.vietnamese}
                                lang="vi-VN"
                                size="xs"
                                tone="neutral"
                                title="Đọc nghĩa tiếng Việt"
                              />
                            </div>
                          </div>
                        ))
                      )}

                      {aiExamples[v.id] && (
                        <div className="p-4 rounded-2xl bg-[#F5F2FD] dark:bg-[#2E2542] border border-[#DDD3F8] dark:border-[#53427A] text-xs text-[var(--km-text)] whitespace-pre-line leading-relaxed flex items-start justify-between gap-3">
                          <span>{aiExamples[v.id]}</span>
                          <SpeakButton
                            id={`dict_vocab_ai_${v.id}`}
                            text={aiExamples[v.id]}
                            lang="auto"
                            size="xs"
                            tone="lavender"
                            title="Đọc gợi ý AI"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}

            {selectedEntry && selectedEntry.kind === 'grammar' && (() => {
              const g = selectedEntry.item;
              const isFav = profile.favorites.includes(g.id);
              return (
                <>
                  <div className="space-y-2">
                    <p className="text-xs text-[var(--km-text-muted)]">
                      Mẫu ngữ pháp · {LEVEL_LABELS[g.level]} · {g.topikBand} · {TOPIC_LABELS[g.topic]}
                    </p>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="font-korean text-2xl sm:text-3xl font-bold text-[var(--km-text)]">
                          {g.pattern}
                        </h2>
                        <p className="text-sm text-[var(--km-text-muted)] mt-1">Phiên âm: {g.romanization}</p>
                      </div>
                      <SpeakButton
                        id={`dict_grammar_main_${g.id}`}
                        text={g.examples[0]?.korean || g.pattern}
                        lang="ko-KR"
                        size="md"
                        tone="lavender"
                        label="Nghe ví dụ mẫu"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <p className="text-lg font-bold text-[#5B3E96] dark:text-[#D1C1FA]">{g.meaningVi}</p>
                      <SpeakButton
                        id={`dict_grammar_vi_${g.id}`}
                        text={g.meaningVi}
                        lang="vi-VN"
                        size="xs"
                        tone="neutral"
                        title="Đọc nghĩa tiếng Việt"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--km-border)]">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(g.id)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                        isFav
                          ? 'bg-[var(--km-accent-soft)] border-[var(--km-accent)] text-[var(--km-accent-ink)]'
                          : 'bg-[var(--km-surface-alt)] border-[var(--km-border)] text-[var(--km-text)]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      <span>{isFav ? 'Đã yêu thích' : 'Yêu thích'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => launchQuizFromDictionary({ level: g.level, topic: g.topic })}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FEF9EB] dark:bg-[#3A2E1A] border border-[#F5E2A8] dark:border-[#6A5226] text-[#8A5A10] dark:text-[#F6D380] text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Luyện Quiz chủ đề này</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(g.pattern, g.id)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] text-[var(--km-text-muted)] text-xs font-semibold flex items-center gap-1.5"
                    >
                      {copiedId === g.id ? <Check className="w-3.5 h-3.5 text-[#1E6B52] dark:text-[#8EE0C2]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Sao chép mẫu</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-[#F5F2FD]/60 dark:bg-[#2E2542] border border-[#DDD3F8] dark:border-[#53427A] space-y-1">
                      <p className="text-xs font-semibold text-[#5B3E96] dark:text-[#D1C1FA]">Cấu trúc kết hợp</p>
                      <p className="font-korean text-sm font-semibold text-[var(--km-text)]">{g.structure}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)] flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[var(--km-text-muted)]">Giải thích & Ghi chú</p>
                        <p className="text-sm text-[var(--km-text)] leading-relaxed">{g.explanationVi}</p>
                        <p className="text-xs text-[var(--km-text-muted)] pt-1">Lưu ý: {g.usageNote}</p>
                      </div>
                      <SpeakButton
                        id={`dict_grammar_explain_${g.id}`}
                        text={`${g.explanationVi}. Lưu ý: ${g.usageNote}`}
                        lang="auto"
                        size="xs"
                        tone="lavender"
                        title="Đọc giải thích & ghi chú"
                      />
                    </div>

                    {g.similarPatterns.length > 0 && (
                      <div className="p-3.5 rounded-2xl bg-[var(--km-surface-alt)] border border-[var(--km-border)]">
                        <p className="text-xs font-semibold text-[var(--km-text-muted)] mb-1">Cấu trúc liên quan</p>
                        <p className="font-korean text-sm text-[var(--km-text)]">{g.similarPatterns.join(' · ')}</p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[var(--km-text-muted)]">Ví dụ áp dụng</p>
                      {g.examples.map((ex, i) => (
                        <div
                          key={i}
                          className="p-4 rounded-2xl bg-[#EFFAF6]/70 dark:bg-[#19332B] border border-[#C3EBDD] dark:border-[#2C6452] flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <p className="font-korean text-base font-semibold text-[var(--km-text)]">{ex.korean}</p>
                            <p className="text-xs text-[var(--km-text-muted)]">{ex.romanization}</p>
                            <p className="text-sm text-[var(--km-text-muted)]">{ex.vietnamese}</p>
                          </div>
                          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                            <SpeakButton
                              id={`dict_grammar_ex_ko_${g.id}_${i}`}
                              text={ex.korean}
                              lang="ko-KR"
                              size="sm"
                              tone="mint"
                              title="Đọc ví dụ tiếng Hàn"
                            />
                            <SpeakButton
                              id={`dict_grammar_ex_vi_${g.id}_${i}`}
                              text={ex.vietnamese}
                              lang="vi-VN"
                              size="xs"
                              tone="neutral"
                              title="Đọc nghĩa tiếng Việt"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal: Add New Custom Vocabulary */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--km-surface)] border border-[var(--km-border)] rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-[var(--km-text)]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--km-text)]">Bổ sung từ vựng mới vào Từ điển</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl hover:bg-[var(--km-surface-alt)] text-[var(--km-text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">Từ tiếng Hàn *</label>
                  <input
                    required
                    value={newKorean}
                    onChange={(e) => setNewKorean(e.target.value)}
                    placeholder="Ví dụ: 딸기우유"
                    className="w-full h-10 mt-1 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm font-korean text-[var(--km-text)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">Phiên âm Romanization</label>
                  <input
                    value={newRoman}
                    onChange={(e) => setNewRoman(e.target.value)}
                    placeholder="Ví dụ: ttal-gi-u-yu"
                    className="w-full h-10 mt-1 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm text-[var(--km-text)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">Nghĩa tiếng Việt *</label>
                  <input
                    required
                    value={newVi}
                    onChange={(e) => setNewVi(e.target.value)}
                    placeholder="Ví dụ: Sữa dâu"
                    className="w-full h-10 mt-1 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm text-[var(--km-text)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">Nghĩa tiếng Anh (tùy chọn)</label>
                  <input
                    value={newEn}
                    onChange={(e) => setNewEn(e.target.value)}
                    placeholder="Strawberry milk"
                    className="w-full h-10 mt-1 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm text-[var(--km-text)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">Từ loại</label>
                  <select
                    value={newPos}
                    onChange={(e) => setNewPos(e.target.value as PartOfSpeech)}
                    className="w-full h-10 mt-1 px-2 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-xs text-[var(--km-text)]"
                  >
                    {PARTS_OF_SPEECH.filter((p) => p !== 'Ngữ pháp').map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">Trình độ</label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as Exclude<LevelId, 'all'>)}
                    className="w-full h-10 mt-1 px-2 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-xs text-[var(--km-text)]"
                  >
                    {(Object.keys(LEVEL_LABELS) as LevelId[])
                      .filter((k) => k !== 'all')
                      .map((l) => (
                        <option key={l} value={l}>
                          {LEVEL_LABELS[l]}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--km-text-muted)]">Chủ đề</label>
                  <select
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value as TopicId)}
                    className="w-full h-10 mt-1 px-2 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-xs text-[var(--km-text)]"
                  >
                    {ALL_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {TOPIC_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--km-text-muted)]">Ví dụ tiếng Hàn</label>
                <input
                  value={newExampleKo}
                  onChange={(e) => setNewExampleKo(e.target.value)}
                  placeholder="편의점에서 딸기우유를 샀어요."
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm font-korean text-[var(--km-text)]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--km-text-muted)]">Dịch ví dụ tiếng Việt</label>
                <input
                  value={newExampleVi}
                  onChange={(e) => setNewExampleVi(e.target.value)}
                  placeholder="Tôi đã mua sữa dâu ở cửa hàng tiện lợi."
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm text-[var(--km-text)]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--km-text-muted)]">Ghi chú cách dùng</label>
                <input
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Ghi chú ngắn gọn..."
                  className="w-full h-10 mt-1 px-3 rounded-xl border border-[var(--km-border)] bg-[var(--km-surface-alt)] text-sm text-[var(--km-text)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--km-border)] text-sm font-medium text-[var(--km-text-muted)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--km-accent)] hover:bg-[var(--km-accent-hover)] text-white text-sm font-semibold"
                >
                  Lưu mục từ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
