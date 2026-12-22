export interface IndexEntry {
  id: number;
  word: string;
  phonetic: string;
  summary: string;
  unit: number;
}

export interface CoreVibe {
  summary: string;
  imagery: string;
}

export interface UsageItem {
  chunk: string;
  sentence: string;
  translation: string;
  role: string;
}

export interface LookalikeItem {
  word: string;
  tip: string;
}

export interface SynonymItem {
  word: string;
  scenario: string;
}

export interface VocabEntry {
  id: number;
  word: string;
  phonetic: string;
  pos?: string;
  unit: number;
  core_vibe: CoreVibe;
  usages: UsageItem[];
  lookalikes: LookalikeItem[];
  synonyms: SynonymItem[];
  memory_hook: string;
}

export type ThemeMode = 'light' | 'dark';
export type AccentType = 'en-GB' | 'en-US';
export type FilterMode = 'all' | 'starred' | 'unmastered' | 'mastered';

export interface ProgressData {
  version: number;
  updatedAt: string;
  theme: ThemeMode;
  mastered: string[];
  starred: string[];
  lastUnit: number;
  lastWord: string;
}
