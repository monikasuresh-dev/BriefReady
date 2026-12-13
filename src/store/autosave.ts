import type { ProjectType } from '../engine';

export const STORAGE_KEY = 'briefready:v1';

export interface SavedDraft {
  input: string;
  typeOverride?: ProjectType;
  edits: Record<string, string>;
  ticks: Record<string, boolean>;
}

export function loadDraft(): { draft: SavedDraft | null; error: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { draft: null, error: false };
    const parsed = JSON.parse(raw) as SavedDraft;
    if (typeof parsed !== 'object' || parsed === null || typeof parsed.input !== 'string') {
      return { draft: null, error: false };
    }
    return { draft: parsed, error: false };
  } catch {
    return { draft: null, error: true };
  }
}

export function saveDraft(draft: SavedDraft): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearAllSavedData(): boolean {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('briefready:')) keys.push(k);
    }
    for (const k of keys) window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}
