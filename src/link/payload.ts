export type QuestionType = 'date' | 'single' | 'multi' | 'text' | 'style';

export interface LinkQuestion {
  id: string;
  t: QuestionType;
  topic: string;
  x: string;
  o?: string[];
}

export interface LinkPayload {
  v: 1;
  id: string;
  sv: 1;
  q: LinkQuestion[];
  part: [number, number];
  h: string;
}

export interface StyleChoice {
  hero: 'carousel' | 'single-image' | 'text-only';
  layout: 'card-grid' | 'list' | 'alternating';
  nav: 'top-bar' | 'side-menu';
  palette: 'warm-sand' | 'crisp-studio' | 'forest-linen' | 'dark-espresso';
  font: 'editorial-serif' | 'clean-sans' | 'technical-mono';
  motion: 'none' | 'subtle' | 'lively';
}

export const DEFAULT_STYLE_CHOICE: StyleChoice = {
  hero: 'single-image',
  layout: 'card-grid',
  nav: 'top-bar',
  palette: 'warm-sand',
  font: 'editorial-serif',
  motion: 'subtle',
};

export const STYLE_CATALOGUE = {
  hero: [
    { id: 'carousel', label: 'Sliding highlights' },
    { id: 'single-image', label: 'One main picture' },
    { id: 'text-only', label: 'Words first' },
  ],
  layout: [
    { id: 'card-grid', label: 'Side-by-side boxes' },
    { id: 'list', label: 'Simple top-to-bottom list' },
    { id: 'alternating', label: 'Photo & story rows' },
  ],
  nav: [
    { id: 'top-bar', label: 'Menu across the top' },
    { id: 'side-menu', label: 'Menu on the left' },
  ],
  palette: [
    { id: 'warm-sand', label: 'Warm Sand', bg: '#f4e7d4', accent: '#e4c194', ink: '#1a140f' },
    { id: 'crisp-studio', label: 'Crisp Studio', bg: '#f8fafc', accent: '#cbd5e1', ink: '#0f172a' },
    { id: 'forest-linen', label: 'Forest Linen', bg: '#eff5f2', accent: '#155e55', ink: '#102824' },
    { id: 'dark-espresso', label: 'Dark Espresso', bg: '#1b1510', accent: '#e4c194', ink: '#f6ead9' },
  ],
  font: [
    { id: 'editorial-serif', label: 'Classic & warm' },
    { id: 'clean-sans', label: 'Clean & modern' },
    { id: 'technical-mono', label: 'Crisp & structured' },
  ],
  motion: [
    { id: 'none', label: 'Still' },
    { id: 'subtle', label: 'Gentle fade' },
    { id: 'lively', label: 'Playful movement' },
  ],
} as const;

export type ReplyAnswer = string | string[] | null;

export interface ReplyPayload {
  v: 1;
  id: string;
  h: string;
  a: Record<string, ReplyAnswer>;
  st?: StyleChoice;
  t: string;
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      const v = (value as Record<string, unknown>)[k];
      if (v !== undefined) out[k] = sortKeys(v);
    }
    return out;
  }
  return value;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

export function canonicalQuestionCore(payload: Pick<LinkPayload, 'v' | 'id' | 'sv' | 'q'>): string {
  return canonicalJson({ v: payload.v, id: payload.id, sv: payload.sv, q: payload.q });
}
