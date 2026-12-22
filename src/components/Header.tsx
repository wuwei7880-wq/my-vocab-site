import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Eye,
  EyeOff,
  FolderSync,
  Menu,
  Moon,
  Search,
  Sun,
  Upload,
} from 'lucide-react';
import type { ThemeMode } from '../types/vocab';

interface HeaderProps {
  totalWords: number;
  masteredCount: number;
  starredCount: number;
  theme: ThemeMode;
  quizMode: boolean;
  activeUnit: number;
  onToggleTheme: () => void;
  onToggleQuizMode: () => void;
  onOpenSearch: () => void;
  onOpenMobileDrawer: () => void;
  onExportProgress: () => void;
  onImportFile: (file: File) => void;
}

export function Header({
  totalWords,
  masteredCount,
  starredCount,
  theme,
  quizMode,
  activeUnit,
  onToggleTheme,
  onToggleQuizMode,
  onOpenSearch,
  onOpenMobileDrawer,
  onExportProgress,
  onImportFile,
}: HeaderProps) {
  const [backupOpen, setBackupOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!backupOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setBackupOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [backupOpen]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportFile(file);
      event.target.value = '';
      setBackupOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-hairline/90 bg-paper/90 backdrop-blur-md dark:border-obsidian-line dark:bg-obsidian/88">
      <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        {/* Left: Mobile Drawer + Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            id="btn-mobile-drawer"
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label="打开单元词表"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 text-xs font-medium text-ink transition hover:bg-surface-muted lg:hidden dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster dark:hover:bg-obsidian-elevated"
          >
            <Menu className="h-4 w-4 text-ink-muted dark:text-alabaster-muted" />
            <span>U{String(activeUnit).padStart(2, '0')}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-paper dark:bg-alabaster dark:text-obsidian">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-base font-semibold tracking-tight text-ink sm:text-lg dark:text-alabaster">
                  LexiDepth
                </span>
                <span className="hidden text-xs text-ink-subtle sm:inline dark:text-alabaster-subtle">
                  深度词卡
                </span>
              </div>
              <p className="hidden text-[11px] text-ink-muted md:block dark:text-alabaster-muted">
                已掌握 {masteredCount} / {totalWords} 词 · 标星 {starredCount}
              </p>
            </div>
          </div>
        </div>

        {/* Center/Right: Search + Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Global Search Trigger */}
          <button
            id="btn-global-search"
            type="button"
            onClick={onOpenSearch}
            className="group flex h-9 items-center gap-2 rounded-lg border border-hairline bg-surface px-2.5 text-sm text-ink-muted transition hover:border-ink/25 hover:text-ink sm:w-52 sm:justify-between sm:px-3 dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster-muted dark:hover:border-alabaster/25 dark:hover:text-alabaster"
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4 shrink-0" />
              <span className="hidden text-xs sm:inline">全局搜索词库...</span>
            </span>
            <kbd className="hidden rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle sm:inline dark:bg-obsidian-elevated dark:text-alabaster-subtle">
              /
            </kbd>
          </button>

          {/* Self-test Mask Mode Toggle */}
          <button
            id="btn-quiz-mode"
            type="button"
            onClick={onToggleQuizMode}
            title="开启自测遮挡模式（点击卡片或按空格展开）"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition sm:px-3 ${
              quizMode
                ? 'border-amber-600/35 bg-amber-100/85 text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/20 dark:text-amber-200'
                : 'border-hairline bg-surface text-ink-muted hover:text-ink dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster-muted dark:hover:text-alabaster'
            }`}
          >
            {quizMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{quizMode ? '自测中' : '自测遮挡'}</span>
          </button>

          {/* Progress Backup Menu */}
          <div className="relative" ref={menuRef}>
            <button
              id="btn-progress-menu"
              type="button"
              onClick={() => setBackupOpen((prev) => !prev)}
              aria-expanded={backupOpen}
              title="导出 / 导入学习进度（JSON）"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 text-xs font-medium text-ink-muted transition hover:text-ink sm:px-3 dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster-muted dark:hover:text-alabaster"
            >
              <FolderSync className="h-3.5 w-3.5" />
              <span className="hidden md:inline">备份进度</span>
            </button>

            {backupOpen && (
              <div className="editorial-card absolute right-0 mt-2 w-60 rounded-xl border border-hairline bg-surface p-2 dark:border-obsidian-line dark:bg-obsidian-card">
                <div className="border-b border-hairline px-2.5 py-2 dark:border-obsidian-line">
                  <p className="text-xs font-semibold text-ink dark:text-alabaster">本地进度管理</p>
                  <p className="mt-0.5 text-[11px] text-ink-subtle dark:text-alabaster-subtle">
                    自动存于浏览器，可导出 JSON 跨设备同步
                  </p>
                </div>

                <div className="mt-1.5 flex flex-col gap-1">
                  <button
                    id="btn-export-progress"
                    type="button"
                    onClick={() => {
                      onExportProgress();
                      setBackupOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink transition hover:bg-surface-muted dark:text-alabaster dark:hover:bg-obsidian-elevated"
                  >
                    <Download className="h-3.5 w-3.5 text-ink-muted dark:text-alabaster-muted" />
                    <div>
                      <div>导出进度（JSON）</div>
                      <div className="text-[10px] font-normal text-ink-subtle dark:text-alabaster-subtle">
                        包含已掌握 {masteredCount} 词与标星 {starredCount} 词
                      </div>
                    </div>
                  </button>

                  <button
                    id="btn-import-progress"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink transition hover:bg-surface-muted dark:text-alabaster dark:hover:bg-obsidian-elevated"
                  >
                    <Upload className="h-3.5 w-3.5 text-ink-muted dark:text-alabaster-muted" />
                    <div>
                      <div>导入进度（JSON）</div>
                      <div className="text-[10px] font-normal text-ink-subtle dark:text-alabaster-subtle">
                        合并或恢复之前导出的备份文件
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Light/Dark Theme Toggle */}
          <button
            id="btn-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
            title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-muted transition hover:text-ink dark:border-obsidian-line dark:bg-obsidian-card dark:text-alabaster-muted dark:hover:text-alabaster"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
