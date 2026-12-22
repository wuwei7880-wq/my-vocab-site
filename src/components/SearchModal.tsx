import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, Star, X } from 'lucide-react';
import type { IndexEntry } from '../types/vocab';
import { formatUnitNumber } from '../hooks/useVocabData';

interface SearchModalProps {
  open: boolean;
  indexList: IndexEntry[];
  masteredSet: Set<string>;
  starredSet: Set<string>;
  onClose: () => void;
  onSelectEntry: (entry: IndexEntry) => void;
}

export function SearchModal({
  open,
  indexList,
  masteredSet,
  starredSet,
  onClose,
  onSelectEntry,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return indexList.slice(0, 30);

    const exact: IndexEntry[] = [];
    const prefix: IndexEntry[] = [];
    const contains: IndexEntry[] = [];
    const summaryMatch: IndexEntry[] = [];

    for (const item of indexList) {
      const w = item.word.toLowerCase();
      if (w === q) {
        exact.push(item);
      } else if (w.startsWith(q)) {
        prefix.push(item);
      } else if (w.includes(q)) {
        contains.push(item);
      } else if (item.summary.toLowerCase().includes(q)) {
        summaryMatch.push(item);
      }
      if (exact.length + prefix.length + contains.length + summaryMatch.length >= 60) {
        break;
      }
    }

    return [...exact, ...prefix, ...contains, ...summaryMatch].slice(0, 40);
  }, [indexList, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      onSelectEntry(results[activeIdx]);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 px-4 pt-[10vh] backdrop-blur-xs dark:bg-black/65"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="全局词汇搜索"
    >
      <div
        className="editorial-card w-full max-w-xl overflow-hidden rounded-2xl border border-hairline bg-surface dark:border-obsidian-line dark:bg-obsidian-card"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3.5 dark:border-obsidian-line">
          <Search className="h-4 w-4 shrink-0 text-ink-subtle dark:text-alabaster-subtle" />
          <input
            ref={inputRef}
            id="input-global-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`搜索全部 ${indexList.length} 词（支持英文拼写或中文核心义）...`}
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle dark:text-alabaster dark:placeholder:text-alabaster-subtle"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-1 text-ink-subtle hover:bg-surface-muted hover:text-ink dark:text-alabaster-subtle dark:hover:bg-obsidian-elevated dark:hover:text-alabaster"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle dark:bg-obsidian-elevated dark:text-alabaster-subtle">
            ESC
          </kbd>
        </div>

        <div className="thin-scrollbar max-h-[58vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-12 text-center text-sm text-ink-muted dark:text-alabaster-muted">
              没有找到与 “{query}” 匹配的词条
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((entry, idx) => {
                const isActive = idx === activeIdx;
                const isMastered = masteredSet.has(entry.word);
                const isStarred = starredSet.has(entry.word);

                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        onSelectEntry(entry);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        isActive
                          ? 'bg-surface-muted dark:bg-obsidian-elevated'
                          : 'hover:bg-surface-muted/60 dark:hover:bg-obsidian-elevated/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-base font-semibold text-ink dark:text-alabaster">
                            {entry.word}
                          </span>
                          <span className="font-mono text-xs text-ink-subtle dark:text-alabaster-subtle">
                            {entry.phonetic}
                          </span>
                          {isStarred && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />}
                          {isMastered && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-ink-muted dark:text-alabaster-muted">
                          {entry.summary}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-subtle dark:bg-obsidian dark:text-alabaster-subtle">
                        U{formatUnitNumber(entry.unit)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline px-4 py-2 text-[11px] text-ink-subtle dark:border-obsidian-line dark:text-alabaster-subtle">
          <span>基于轻量索引 index.json 即时检索</span>
          <span>↑↓ 选择 · Enter 跳转</span>
        </div>
      </div>
    </div>
  );
}
