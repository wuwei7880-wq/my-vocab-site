import type { ProgressData, ThemeMode } from '../types/vocab';

const STORAGE_KEY = 'lexidepth_progress_v1';

export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function createDefaultProgress(): ProgressData {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    theme: getInitialTheme(),
    mastered: [],
    starred: [],
    lastUnit: 1,
    lastWord: '',
  };
}

export function loadProgress(): ProgressData {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    return {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : getInitialTheme(),
      mastered: Array.isArray(parsed.mastered)
        ? Array.from(new Set(parsed.mastered.filter((w): w is string => typeof w === 'string')))
        : [],
      starred: Array.isArray(parsed.starred)
        ? Array.from(new Set(parsed.starred.filter((w): w is string => typeof w === 'string')))
        : [],
      lastUnit: typeof parsed.lastUnit === 'number' && parsed.lastUnit >= 1 ? parsed.lastUnit : 1,
      lastWord: typeof parsed.lastWord === 'string' ? parsed.lastWord : '',
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(data: ProgressData): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: ProgressData = {
      ...data,
      version: 1,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportProgressJson(data: ProgressData): void {
  const payload: ProgressData = {
    ...data,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lexidepth-progress-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseImportedProgress(text: string): {
  mastered: string[];
  starred: string[];
  theme?: ThemeMode;
  lastUnit?: number;
  lastWord?: string;
} {
  const parsed = JSON.parse(text) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON 格式不正确');
  }
  const hasKnownKey = 'mastered' in parsed || 'starred' in parsed;
  if (!hasKnownKey) {
    throw new Error('未找到有效的学习进度字段（mastered / starred）');
  }

  const mastered = Array.isArray(parsed.mastered)
    ? Array.from(new Set(parsed.mastered.filter((w): w is string => typeof w === 'string')))
    : [];
  const starred = Array.isArray(parsed.starred)
    ? Array.from(new Set(parsed.starred.filter((w): w is string => typeof w === 'string')))
    : [];

  return {
    mastered,
    starred,
    theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : undefined,
    lastUnit: typeof parsed.lastUnit === 'number' && parsed.lastUnit >= 1 ? parsed.lastUnit : undefined,
    lastWord: typeof parsed.lastWord === 'string' ? parsed.lastWord : undefined,
  };
}
