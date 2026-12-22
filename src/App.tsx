import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Star } from 'lucide-react';
import { Header } from './components/Header';
import { SearchModal } from './components/SearchModal';
import { UnitSidebar } from './components/UnitSidebar';
import { WordCard } from './components/WordCard';
import { useVocabData } from './hooks/useVocabData';
import type { FilterMode, IndexEntry, ProgressData } from './types/vocab';
import { speakText, stopSpeaking } from './utils/speech';
import {
  exportProgressJson,
  loadProgress,
  parseImportedProgress,
  saveProgress,
} from './utils/storage';

export function App() {
  const [progress, setProgress] = useState<ProgressData>(() => loadProgress());
  const [activeUnit, setActiveUnit] = useState<number>(() => progress.lastUnit || 1);
  const [activeWord, setActiveWord] = useState<string>(() => progress.lastWord || '');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [quizMode, setQuizMode] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const {
    indexList,
    indexLoading,
    indexError,
    unitsMeta,
    unitCache,
    loadingUnits,
    unitErrors,
    loadUnit,
  } = useVocabData();

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [progress.theme]);

  // Persist progress to localStorage
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const masteredSet = useMemo(() => new Set(progress.mastered), [progress.mastered]);
  const starredSet = useMemo(() => new Set(progress.starred), [progress.starred]);

  // Initialize activeUnit & activeWord once index.json loads
  useEffect(() => {
    if (indexLoading || unitsMeta.length === 0) return;

    const unitExists = unitsMeta.some((u) => u.unit === activeUnit);
    const resolvedUnit = unitExists ? activeUnit : unitsMeta[0].unit;
    if (resolvedUnit !== activeUnit) {
      setActiveUnit(resolvedUnit);
    }

    const wordsInUnit = unitsMeta.find((u) => u.unit === resolvedUnit)?.words ?? [];
    if (wordsInUnit.length > 0 && !wordsInUnit.some((w) => w.word === activeWord)) {
      setActiveWord(wordsInUnit[0].word);
    }
  }, [indexLoading, unitsMeta, activeUnit, activeWord]);

  // Lazily load unit-XX.json whenever activeUnit changes
  useEffect(() => {
    if (indexLoading || unitsMeta.length === 0) return;
    if (unitsMeta.some((u) => u.unit === activeUnit)) {
      void loadUnit(activeUnit);
    }
  }, [activeUnit, indexLoading, unitsMeta, loadUnit]);

  // Save last visited unit & word
  useEffect(() => {
    if (!activeWord) return;
    setProgress((prev) => {
      if (prev.lastUnit === activeUnit && prev.lastWord === activeWord) return prev;
      return { ...prev, lastUnit: activeUnit, lastWord: activeWord };
    });
  }, [activeUnit, activeWord]);

  // Reset reveal mask & stop ongoing speech when word changes
  useEffect(() => {
    setRevealed(false);
    stopSpeaking();
  }, [activeWord, activeUnit]);

  const currentUnitIndexWords = useMemo(() => {
    return unitsMeta.find((u) => u.unit === activeUnit)?.words ?? [];
  }, [unitsMeta, activeUnit]);

  const filteredWords = useMemo(() => {
    return currentUnitIndexWords.filter((item) => {
      if (filterMode === 'starred') return starredSet.has(item.word);
      if (filterMode === 'mastered') return masteredSet.has(item.word);
      if (filterMode === 'unmastered') return !masteredSet.has(item.word);
      return true;
    });
  }, [currentUnitIndexWords, filterMode, masteredSet, starredSet]);

  // Keep activeWord inside filtered list when filter changes
  useEffect(() => {
    if (filteredWords.length === 0) return;
    if (!filteredWords.some((w) => w.word === activeWord)) {
      setActiveWord(filteredWords[0].word);
    }
  }, [filteredWords, activeWord]);

  const currentIdx = useMemo(
    () => filteredWords.findIndex((w) => w.word === activeWord),
    [filteredWords, activeWord]
  );

  const activeEntry = useMemo(() => {
    const unitEntries = unitCache[activeUnit];
    if (!unitEntries || !activeWord) return null;
    return unitEntries.find((e) => e.word === activeWord) ?? null;
  }, [unitCache, activeUnit, activeWord]);

  const handleSelectUnit = useCallback(
    (unit: number) => {
      setActiveUnit(unit);
      setFilterMode('all');
      const unitWords = unitsMeta.find((u) => u.unit === unit)?.words ?? [];
      if (unitWords.length > 0) {
        setActiveWord(unitWords[0].word);
      }
    },
    [unitsMeta]
  );

  const handleSelectSearchEntry = useCallback((entry: IndexEntry) => {
    setFilterMode('all');
    setActiveUnit(entry.unit);
    setActiveWord(entry.word);
  }, []);

  const handlePrev = useCallback(() => {
    if (currentIdx > 0) {
      setActiveWord(filteredWords[currentIdx - 1].word);
    }
  }, [currentIdx, filteredWords]);

  const handleNext = useCallback(() => {
    if (currentIdx >= 0 && currentIdx < filteredWords.length - 1) {
      setActiveWord(filteredWords[currentIdx + 1].word);
    }
  }, [currentIdx, filteredWords]);

  const handleToggleStar = useCallback(() => {
    if (!activeWord) return;
    setProgress((prev) => {
      const exists = prev.starred.includes(activeWord);
      const starred = exists
        ? prev.starred.filter((w) => w !== activeWord)
        : [...prev.starred, activeWord];
      return { ...prev, starred };
    });
  }, [activeWord]);

  const handleToggleMastered = useCallback(() => {
    if (!activeWord) return;
    setProgress((prev) => {
      const exists = prev.mastered.includes(activeWord);
      const mastered = exists
        ? prev.mastered.filter((w) => w !== activeWord)
        : [...prev.mastered, activeWord];
      return { ...prev, mastered };
    });
  }, [activeWord]);

  const handleToggleTheme = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleToggleQuizMode = useCallback(() => {
    setQuizMode((prev) => {
      const next = !prev;
      setRevealed(false);
      showToast(next ? '已开启自测遮挡：点击卡片或按空格展开解析' : '已关闭自测遮挡模式');
      return next;
    });
  }, [showToast]);

  const handleExportProgress = useCallback(() => {
    exportProgressJson(progress);
    showToast('已导出学习进度 JSON 文件');
  }, [progress, showToast]);

  const handleImportFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result ?? '');
          const imported = parseImportedProgress(text);
          setProgress((prev) => ({
            ...prev,
            mastered: Array.from(new Set([...prev.mastered, ...imported.mastered])),
            starred: Array.from(new Set([...prev.starred, ...imported.starred])),
            theme: imported.theme ?? prev.theme,
            lastUnit: imported.lastUnit ?? prev.lastUnit,
            lastWord: imported.lastWord ?? prev.lastWord,
          }));
          showToast(
            `进度导入成功：合并已掌握 ${imported.mastered.length} 词、标星 ${imported.starred.length} 词`
          );
        } catch (err) {
          showToast(err instanceof Error ? `导入失败：${err.message}` : '导入失败：无效的 JSON 文件');
        }
      };
      reader.readAsText(file, 'utf-8');
    },
    [showToast]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Cmd+K or Ctrl+K always opens search
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (searchOpen) return;

      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable) return;

      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ' && quizMode) {
        e.preventDefault();
        setRevealed((prev) => !prev);
      } else if (e.key === '1' && activeWord) {
        e.preventDefault();
        speakText(activeWord, 'en-GB');
      } else if (e.key === '2' && activeWord) {
        e.preventDefault();
        speakText(activeWord, 'en-US');
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleToggleStar();
      } else if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleToggleMastered();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    searchOpen,
    quizMode,
    activeWord,
    handleNext,
    handlePrev,
    handleToggleStar,
    handleToggleMastered,
  ]);

  const positionLabel =
    filteredWords.length > 0 && currentIdx >= 0
      ? `${currentIdx + 1} / ${filteredWords.length}`
      : '0 / 0';

  const isUnitLoading = indexLoading || Boolean(loadingUnits[activeUnit]);

  return (
    <div className="min-h-dvh bg-paper text-ink dark:bg-obsidian dark:text-alabaster">
      <Header
        totalWords={indexList.length}
        masteredCount={progress.mastered.length}
        starredCount={progress.starred.length}
        theme={progress.theme}
        quizMode={quizMode}
        activeUnit={activeUnit}
        onToggleTheme={handleToggleTheme}
        onToggleQuizMode={handleToggleQuizMode}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        onExportProgress={handleExportProgress}
        onImportFile={handleImportFile}
      />

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
        {indexError ? (
          <div className="editorial-card mx-auto max-w-lg rounded-2xl border border-red-200 bg-surface p-8 text-center dark:border-red-900/40 dark:bg-obsidian-card">
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">词库索引加载失败</p>
            <p className="mt-1 text-xs text-ink-muted dark:text-alabaster-muted">{indexError}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[276px_minmax(0,1fr)]">
            <UnitSidebar
              unitsMeta={unitsMeta}
              activeUnit={activeUnit}
              activeWord={activeWord}
              filterMode={filterMode}
              filteredWords={filteredWords}
              masteredSet={masteredSet}
              starredSet={starredSet}
              quizMode={quizMode}
              mobileOpen={mobileDrawerOpen}
              onSelectUnit={handleSelectUnit}
              onSelectWord={setActiveWord}
              onChangeFilter={setFilterMode}
              onCloseMobile={() => setMobileDrawerOpen(false)}
            />

            <div className="min-w-0 space-y-4">
              {/* Mobile Quick Word Strip */}
              {filteredWords.length > 0 && (
                <div className="thin-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:hidden">
                  {filteredWords.map((item) => {
                    const selected = item.word === activeWord;
                    const mastered = masteredSet.has(item.word);
                    const starred = starredSet.has(item.word);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveWord(item.word)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? 'border-ink bg-ink text-paper dark:border-alabaster dark:bg-alabaster dark:text-obsidian'
                            : 'border-hairline bg-surface text-ink-muted dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster-muted'
                        }`}
                      >
                        <span>{item.word}</span>
                        {starred && <Star className="h-3 w-3 fill-amber-400 text-amber-500" />}
                        {mastered && <Check className="h-3 w-3 text-emerald-500" />}
                      </button>
                    );
                  })}
                </div>
              )}

              <WordCard
                entry={filteredWords.length > 0 ? activeEntry : null}
                loading={isUnitLoading && filteredWords.length > 0}
                error={
                  filteredWords.length === 0
                    ? '当前筛选条件下没有词条，可切换为“全部”查看'
                    : unitErrors[activeUnit]
                }
                positionLabel={positionLabel}
                hasPrev={currentIdx > 0}
                hasNext={currentIdx >= 0 && currentIdx < filteredWords.length - 1}
                isStarred={Boolean(activeWord && starredSet.has(activeWord))}
                isMastered={Boolean(activeWord && masteredSet.has(activeWord))}
                quizMode={quizMode}
                revealed={revealed}
                onToggleReveal={() => setRevealed((prev) => !prev)}
                onToggleStar={handleToggleStar}
                onToggleMastered={handleToggleMastered}
                onPrev={handlePrev}
                onNext={handleNext}
              />
            </div>
          </div>
        )}
      </main>

      <SearchModal
        open={searchOpen}
        indexList={indexList}
        masteredSet={masteredSet}
        starredSet={starredSet}
        onClose={() => setSearchOpen(false)}
        onSelectEntry={handleSelectSearchEntry}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed top-18 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-xs font-medium text-paper shadow-lg dark:bg-alabaster dark:text-obsidian"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
