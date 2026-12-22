import { useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Quote,
  Scale,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import type { AccentType, VocabEntry } from '../types/vocab';
import { formatUnitNumber } from '../hooks/useVocabData';
import { speakText } from '../utils/speech';

interface WordCardProps {
  entry: VocabEntry | null;
  loading: boolean;
  error?: string;
  positionLabel: string;
  hasPrev: boolean;
  hasNext: boolean;
  isStarred: boolean;
  isMastered: boolean;
  quizMode: boolean;
  revealed: boolean;
  onToggleReveal: () => void;
  onToggleStar: () => void;
  onToggleMastered: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function WordCard({
  entry,
  loading,
  error,
  positionLabel,
  hasPrev,
  hasNext,
  isStarred,
  isMastered,
  quizMode,
  revealed,
  onToggleReveal,
  onToggleStar,
  onToggleMastered,
  onPrev,
  onNext,
}: WordCardProps) {
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  const handleSpeak = (text: string, accent: AccentType, key: string) => {
    speakText(text, accent, {
      onStart: () => setSpeakingKey(key),
      onEnd: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
      onError: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
    });
  };

  if (loading) {
    return (
      <div className="editorial-card rounded-3xl border border-hairline bg-surface p-6 sm:p-9 dark:border-obsidian-line dark:bg-obsidian-card">
        <div className="animate-pulse space-y-6">
          <div className="flex items-center justify-between">
            <div className="h-5 w-28 rounded bg-surface-muted dark:bg-obsidian-elevated" />
            <div className="flex gap-2">
              <div className="h-9 w-20 rounded-xl bg-surface-muted dark:bg-obsidian-elevated" />
              <div className="h-9 w-24 rounded-xl bg-surface-muted dark:bg-obsidian-elevated" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="h-12 w-56 rounded-lg bg-surface-muted dark:bg-obsidian-elevated" />
            <div className="h-6 w-48 rounded bg-surface-muted dark:bg-obsidian-elevated" />
          </div>
          <div className="h-28 w-full rounded-2xl bg-surface-muted dark:bg-obsidian-elevated" />
          <div className="h-40 w-full rounded-2xl bg-surface-muted dark:bg-obsidian-elevated" />
        </div>
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="editorial-card flex min-h-96 flex-col items-center justify-center rounded-3xl border border-hairline bg-surface p-8 text-center dark:border-obsidian-line dark:bg-obsidian-card">
        <p className="text-sm font-medium text-ink dark:text-alabaster">
          {error ?? '请选择一个词条开始深度记忆'}
        </p>
        <p className="mt-1.5 text-xs text-ink-subtle dark:text-alabaster-subtle">
          你可以切换左侧单元或按 / 搜索任意单词
        </p>
      </div>
    );
  }

  const isMasked = quizMode && !revealed;

  return (
    <article
      key={entry.word}
      className="editorial-card animate-card-in overflow-hidden rounded-3xl border border-hairline bg-surface dark:border-obsidian-line dark:bg-obsidian-card"
    >
      {/* Top Meta & Action Row */}
      <div className="border-b border-hairline/80 px-5 pt-5 pb-6 sm:px-9 sm:pt-7 sm:pb-7 dark:border-obsidian-line">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-medium text-ink-muted dark:bg-obsidian-elevated dark:text-alabaster-muted">
              UNIT {formatUnitNumber(entry.unit)} · #{String(entry.id).padStart(3, '0')}
            </span>
            {entry.pos && (
              <span className="rounded-md border border-hairline px-2 py-0.5 font-mono text-[11px] text-ink-subtle dark:border-obsidian-line dark:text-alabaster-subtle">
                {entry.pos}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-star-word"
              type="button"
              onClick={onToggleStar}
              aria-pressed={isStarred}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                isStarred
                  ? 'border-amber-500/35 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300'
                  : 'border-hairline bg-paper text-ink-muted hover:text-ink dark:border-obsidian-line dark:bg-obsidian dark:text-alabaster-muted dark:hover:text-alabaster'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-current' : ''}`} />
              <span>{isStarred ? '已标星' : '标星'}</span>
            </button>

            <button
              id="btn-master-word"
              type="button"
              onClick={onToggleMastered}
              aria-pressed={isMastered}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                isMastered
                  ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-hairline bg-paper text-ink-muted hover:text-ink dark:border-obsidian-line dark:bg-obsidian dark:text-alabaster-muted dark:hover:text-alabaster'
              }`}
            >
              {isMastered ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
              <span>{isMastered ? '已掌握' : '标记掌握'}</span>
            </button>
          </div>
        </div>

        {/* Headword + IPA + UK/US Pronunciation */}
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl dark:text-alabaster">
              {entry.word}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-ink-muted dark:text-alabaster-muted">
                {entry.phonetic}
              </span>

              <div className="flex items-center gap-1.5 pl-1">
                <button
                  id="btn-speak-uk"
                  type="button"
                  onClick={() => handleSpeak(entry.word, 'en-GB', 'word-uk')}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition ${
                    speakingKey === 'word-uk'
                      ? 'border-ink bg-ink text-paper dark:border-alabaster dark:bg-alabaster dark:text-obsidian'
                      : 'border-hairline bg-paper text-ink-muted hover:border-ink/30 hover:text-ink dark:border-obsidian-line dark:bg-obsidian dark:text-alabaster-muted dark:hover:border-alabaster/30 dark:hover:text-alabaster'
                  }`}
                >
                  <Volume2 className={`h-3.5 w-3.5 ${speakingKey === 'word-uk' ? 'animate-pulse' : ''}`} />
                  <span>英 UK</span>
                </button>

                <button
                  id="btn-speak-us"
                  type="button"
                  onClick={() => handleSpeak(entry.word, 'en-US', 'word-us')}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition ${
                    speakingKey === 'word-us'
                      ? 'border-ink bg-ink text-paper dark:border-alabaster dark:bg-alabaster dark:text-obsidian'
                      : 'border-hairline bg-paper text-ink-muted hover:border-ink/30 hover:text-ink dark:border-obsidian-line dark:bg-obsidian dark:text-alabaster-muted dark:hover:border-alabaster/30 dark:hover:text-alabaster'
                  }`}
                >
                  <Volume2 className={`h-3.5 w-3.5 ${speakingKey === 'word-us' ? 'animate-pulse' : ''}`} />
                  <span>美 US</span>
                </button>
              </div>
            </div>
          </div>

          {quizMode && (
            <button
              id="btn-toggle-reveal"
              type="button"
              onClick={onToggleReveal}
              className="inline-flex items-center gap-1.5 self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-surface-muted hover:text-ink sm:self-end dark:text-alabaster-muted dark:hover:bg-obsidian-elevated dark:hover:text-alabaster"
            >
              {isMasked ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{isMasked ? '展开解析' : '重新遮挡'}</span>
              <kbd className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle dark:bg-obsidian-elevated dark:text-alabaster-subtle">
                Space
              </kbd>
            </button>
          )}
        </div>
      </div>

      {/* Card Body: Either Self-Test Cover OR 5 Distinct Modules */}
      {isMasked ? (
        <div className="p-5 sm:p-9">
          <button
            id="btn-reveal-mask"
            type="button"
            onClick={onToggleReveal}
            className="group flex min-h-72 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-paper/75 px-6 py-12 text-center transition hover:border-ink/30 hover:bg-surface-muted/60 dark:border-obsidian-line dark:bg-obsidian/60 dark:hover:border-alabaster/25 dark:hover:bg-obsidian-elevated/50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-ink-muted shadow-xs transition group-hover:scale-105 group-hover:text-ink dark:bg-obsidian-card dark:text-alabaster-muted dark:group-hover:text-alabaster">
              <Eye className="h-5 w-5" />
            </div>
            <p className="mt-4 text-base font-semibold text-ink dark:text-alabaster">
              先在脑中回想 “{entry.word}” 的核心画面与常用搭配
            </p>
            <p className="mt-1.5 text-xs text-ink-muted dark:text-alabaster-muted">
              点击此处或按下{' '}
              <kbd className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink shadow-2xs dark:bg-obsidian-card dark:text-alabaster">
                Space
              </kbd>{' '}
              展开 5 大深度记忆模块
            </p>
          </button>
        </div>
      ) : (
        <div className="space-y-7 p-5 sm:space-y-8 sm:p-9">
          {/* Module 1: Core Vibe & Mental Imagery */}
          <section
            aria-label="核心感觉与大脑画面"
            className="rounded-2xl bg-amber-50/80 p-5 sm:p-6 dark:bg-amber-950/22"
          >
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-amber-900/80 uppercase dark:text-amber-300/90">
              <Sparkles className="h-3.5 w-3.5" />
              <span>核心感觉 · Core Vibe</span>
            </div>
            <p className="mt-2.5 text-lg font-semibold leading-snug text-ink sm:text-xl dark:text-alabaster">
              {entry.core_vibe.summary}
            </p>
            <p className="mt-3 border-l-2 border-amber-500/45 pl-3.5 text-sm leading-relaxed text-ink-muted dark:border-amber-400/40 dark:text-alabaster-muted">
              {entry.core_vibe.imagery}
            </p>
          </section>

          {/* Module 2: High-Frequency Chunks & Authentic Usages */}
          <section aria-label="高频词块与地道例句">
            <div className="mb-3.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-ink-subtle uppercase dark:text-alabaster-subtle">
              <Quote className="h-3.5 w-3.5" />
              <span>高频词块 & 地道例句</span>
            </div>

            <div className="divide-y divide-hairline/80 rounded-2xl border border-hairline bg-paper/45 dark:divide-obsidian-line dark:border-obsidian-line dark:bg-obsidian/45">
              {entry.usages.map((usage, idx) => {
                const speakKey = `usage-${idx}`;
                return (
                  <div key={idx} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-ink shadow-2xs ring-1 ring-hairline dark:bg-obsidian-card dark:text-alabaster dark:ring-obsidian-line">
                          {usage.chunk}
                        </span>
                        <span className="text-xs text-ink-subtle dark:text-alabaster-subtle">
                          {usage.role}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSpeak(usage.sentence, 'en-US', speakKey)}
                        title="朗读例句"
                        aria-label={`朗读例句 ${idx + 1}`}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition ${
                          speakingKey === speakKey
                            ? 'bg-ink text-paper dark:bg-alabaster dark:text-obsidian'
                            : 'text-ink-subtle hover:bg-surface-muted hover:text-ink dark:text-alabaster-subtle dark:hover:bg-obsidian-elevated dark:hover:text-alabaster'
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-ink dark:text-alabaster">
                      {usage.sentence}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-alabaster-muted">
                      {usage.translation}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Module 3: Lookalikes Warning Zone */}
          <section
            aria-label="形近词排雷"
            className="rounded-2xl border border-orange-200/80 bg-orange-50/70 p-5 sm:p-6 dark:border-red-900/45 dark:bg-red-950/20"
          >
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-orange-800 uppercase dark:text-orange-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>形近词排雷 · 谨防看花眼</span>
            </div>

            <ul className="mt-3.5 space-y-2.5">
              {entry.lookalikes.map((item, idx) => (
                <li
                  key={idx}
                  className="flex flex-col gap-1 rounded-xl bg-white/75 px-3.5 py-2.5 sm:flex-row sm:items-baseline sm:gap-3 dark:bg-obsidian-card/70"
                >
                  <span className="shrink-0 font-mono text-sm font-semibold text-red-700 dark:text-orange-300">
                    {item.word}
                  </span>
                  <span className="text-xs leading-relaxed text-ink-muted sm:text-[13px] dark:text-alabaster-muted">
                    {item.tip}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Module 4: Synonyms Comparison Table */}
          <section aria-label="近义词对比">
            <div className="mb-3.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-ink-subtle uppercase dark:text-alabaster-subtle">
              <Scale className="h-3.5 w-3.5" />
              <span>近义词辨析 · 精准选词</span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-hairline dark:border-obsidian-line">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline bg-surface-muted/65 text-[11px] font-semibold tracking-wide text-ink-subtle uppercase dark:border-obsidian-line dark:bg-obsidian-elevated/70 dark:text-alabaster-subtle">
                    <th className="w-32 px-4 py-2.5 sm:w-36">词汇</th>
                    <th className="px-4 py-2.5">使用场景与核心差别</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/75 dark:divide-obsidian-line">
                  {entry.synonyms.map((syn, idx) => {
                    const isSelf = syn.word.toLowerCase() === entry.word.toLowerCase();
                    return (
                      <tr
                        key={idx}
                        className={
                          isSelf
                            ? 'bg-amber-50/45 dark:bg-amber-950/15'
                            : 'bg-surface dark:bg-obsidian-card'
                        }
                      >
                        <td className="px-4 py-3 align-top">
                          <span
                            className={`font-serif text-sm font-semibold ${
                              isSelf
                                ? 'text-amber-900 dark:text-amber-300'
                                : 'text-ink dark:text-alabaster'
                            }`}
                          >
                            {syn.word}
                          </span>
                          {isSelf && (
                            <span className="ml-1.5 inline-block rounded bg-amber-200/70 px-1.5 py-0.2 text-[10px] font-medium text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                              本词
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs leading-relaxed text-ink-muted sm:text-[13px] dark:text-alabaster-muted">
                          {syn.scenario}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Module 5: Sticky Note Memory Hook */}
          <section
            aria-label="一句话秒记"
            className="memory-note relative rounded-2xl border border-amber-300/60 px-5 py-4 dark:border-amber-500/25"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-200/80 text-amber-900 dark:bg-amber-500/25 dark:text-amber-300">
                <Lightbulb className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-semibold tracking-wide text-amber-900/75 uppercase dark:text-amber-300/80">
                  秒记便签 · Memory Hook
                </div>
                <p className="mt-1 text-sm font-medium leading-relaxed text-amber-950 dark:text-amber-100">
                  {entry.memory_hook}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Card Footer Navigation */}
      <footer className="flex items-center justify-between border-t border-hairline/80 bg-paper/55 px-5 py-3.5 sm:px-9 dark:border-obsidian-line dark:bg-obsidian/55">
        <button
          id="btn-prev-word"
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 text-xs font-medium text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster dark:hover:bg-obsidian-elevated"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>上一个</span>
        </button>

        <div className="text-center">
          <span className="font-mono text-xs text-ink-muted dark:text-alabaster-muted">
            {positionLabel}
          </span>
          <p className="mt-0.5 hidden text-[10px] text-ink-subtle sm:block dark:text-alabaster-subtle">
            ← / → 切词 · Space 遮挡 · 1/2 朗读 · S 标星 · M 掌握
          </p>
        </div>

        <button
          id="btn-next-word"
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 text-xs font-medium text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster dark:hover:bg-obsidian-elevated"
        >
          <span>下一个</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </footer>
    </article>
  );
}
