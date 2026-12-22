import { Check, ChevronDown, Star, X } from 'lucide-react';
import type { FilterMode, IndexEntry } from '../types/vocab';
import { formatUnitNumber } from '../hooks/useVocabData';

interface UnitMeta {
  unit: number;
  words: IndexEntry[];
}

interface UnitSidebarProps {
  unitsMeta: UnitMeta[];
  activeUnit: number;
  activeWord: string;
  filterMode: FilterMode;
  filteredWords: IndexEntry[];
  masteredSet: Set<string>;
  starredSet: Set<string>;
  quizMode: boolean;
  mobileOpen: boolean;
  onSelectUnit: (unit: number) => void;
  onSelectWord: (word: string) => void;
  onChangeFilter: (mode: FilterMode) => void;
  onCloseMobile: () => void;
}

const FILTER_OPTIONS: { value: FilterMode; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'unmastered', label: '未掌握' },
  { value: 'starred', label: '标星' },
  { value: 'mastered', label: '已掌握' },
];

export function UnitSidebar({
  unitsMeta,
  activeUnit,
  activeWord,
  filterMode,
  filteredWords,
  masteredSet,
  starredSet,
  quizMode,
  mobileOpen,
  onSelectUnit,
  onSelectWord,
  onChangeFilter,
  onCloseMobile,
}: UnitSidebarProps) {
  const currentUnitMeta = unitsMeta.find((u) => u.unit === activeUnit);
  const unitWords = currentUnitMeta?.words ?? [];
  const unitMasteredCount = unitWords.filter((w) => masteredSet.has(w.word)).length;
  const progressPct = unitWords.length > 0 ? Math.round((unitMasteredCount / unitWords.length) * 100) : 0;

  const sidebarBody = (
    <div className="flex h-full flex-col">
      {/* Unit Selector */}
      <div className="border-b border-hairline p-4 dark:border-obsidian-line">
        <div className="flex items-center justify-between">
          <label
            htmlFor="select-unit"
            className="text-[11px] font-semibold tracking-wider text-ink-subtle uppercase dark:text-alabaster-subtle"
          >
            学习单元 · 每 50 词分包
          </label>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="关闭侧栏"
            className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted lg:hidden dark:text-alabaster-muted dark:hover:bg-obsidian-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mt-2">
          <select
            id="select-unit"
            value={activeUnit}
            onChange={(e) => onSelectUnit(Number(e.target.value))}
            className="w-full appearance-none rounded-xl border border-hairline bg-paper px-3 py-2 pr-8 text-sm font-semibold text-ink outline-none transition focus:border-ink/40 dark:border-obsidian-line dark:bg-obsidian dark:text-alabaster dark:focus:border-alabaster/40"
          >
            {unitsMeta.map((u) => {
              const done = u.words.filter((w) => masteredSet.has(w.word)).length;
              return (
                <option key={u.unit} value={u.unit}>
                  Unit {formatUnitNumber(u.unit)}（{u.words.length} 词 · 已掌握 {done}）
                </option>
              );
            })}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-ink-subtle dark:text-alabaster-subtle" />
        </div>

        {/* Unit Mastery Bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-ink-muted dark:text-alabaster-muted">
            <span>本单元掌握度</span>
            <span className="font-mono">
              {unitMasteredCount}/{unitWords.length} ({progressPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted dark:bg-obsidian-elevated">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-surface-muted/80 p-1 dark:bg-obsidian">
          {FILTER_OPTIONS.map((opt) => {
            const active = filterMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeFilter(opt.value)}
                className={`rounded-md py-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-surface text-ink shadow-xs dark:bg-obsidian-elevated dark:text-alabaster'
                    : 'text-ink-muted hover:text-ink dark:text-alabaster-muted dark:hover:text-alabaster'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Word List */}
      <div className="thin-scrollbar flex-1 overflow-y-auto p-2.5">
        {filteredWords.length === 0 ? (
          <div className="px-3 py-10 text-center text-xs text-ink-subtle dark:text-alabaster-subtle">
            当前筛选条件下暂无词条
          </div>
        ) : (
          <ul className="space-y-1">
            {filteredWords.map((item) => {
              const isSelected = item.word === activeWord;
              const isMastered = masteredSet.has(item.word);
              const isStarred = starredSet.has(item.word);

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWord(item.word);
                      onCloseMobile();
                    }}
                    className={`group flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                      isSelected
                        ? 'bg-ink text-paper dark:bg-alabaster dark:text-obsidian'
                        : 'text-ink hover:bg-surface-muted/90 dark:text-alabaster dark:hover:bg-obsidian-elevated/80'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-serif text-[15px] font-semibold leading-snug">
                          {item.word}
                        </span>
                        <span
                          className={`font-mono text-[10px] ${
                            isSelected
                              ? 'text-paper/65 dark:text-obsidian/65'
                              : 'text-ink-subtle dark:text-alabaster-subtle'
                          }`}
                        >
                          #{String(item.id).padStart(3, '0')}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 truncate text-[11px] ${
                          isSelected
                            ? 'text-paper/75 dark:text-obsidian/75'
                            : 'text-ink-muted dark:text-alabaster-muted'
                        }`}
                      >
                        {quizMode ? '自测遮挡中 · 点击右侧展开' : item.summary}
                      </p>
                    </div>

                    <div className="mt-0.5 flex shrink-0 items-center gap-1">
                      {isStarred && (
                        <Star
                          className={`h-3.5 w-3.5 ${
                            isSelected
                              ? 'fill-amber-300 text-amber-300 dark:fill-amber-600 dark:text-amber-600'
                              : 'fill-amber-400 text-amber-500'
                          }`}
                        />
                      )}
                      {isMastered && (
                        <Check
                          className={`h-3.5 w-3.5 ${
                            isSelected
                              ? 'text-emerald-300 dark:text-emerald-700'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        />
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer note about sharding */}
      <div className="border-t border-hairline px-4 py-2.5 text-[11px] text-ink-subtle dark:border-obsidian-line dark:text-alabaster-subtle">
        按需加载分片 · 已就绪 {unitsMeta.length} 个单元
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block">
        <div className="editorial-card sticky top-21 h-[calc(100dvh-6.5rem)] overflow-hidden rounded-2xl border border-hairline bg-surface dark:border-obsidian-line dark:bg-obsidian-card">
          {sidebarBody}
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-ink/40 backdrop-blur-xs lg:hidden dark:bg-black/65"
          onClick={onCloseMobile}
        >
          <div
            className="h-full w-80 max-w-[86vw] border-r border-hairline bg-surface shadow-2xl dark:border-obsidian-line dark:bg-obsidian-card"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
