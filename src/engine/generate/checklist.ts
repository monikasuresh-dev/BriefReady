import type { Category, ChecklistItem, Finding } from '../types';

const CATEGORY_ORDER: Readonly<Record<Category, number>> = {
  deliverable: 0,
  feature: 1,
  constraint: 2,
  responsibility: 3,
  date: 4,
  style: 5,
  decision: 6,
};

function formatChecklistText(f: Finding): string {
  const detail = f.value ?? f.quote;
  if (f.polarity === 'exclude') return `Do not include: ${detail}`;
  switch (f.category) {
    case 'deliverable':
      return `Deliver: ${detail}`;
    case 'feature':
      return `Include: ${detail}`;
    case 'responsibility':
      return f.value === 'developer' ? `Include: ${f.quote}` : `Client provides: ${f.quote}`;
    case 'date':
      return `Deliver by: ${detail}`;
    case 'constraint':
    case 'style':
    case 'decision':
      return `${f.topic}: ${detail}`;
    default: {
      const _exhaustive: never = f.category;
      return _exhaustive;
    }
  }
}

/**
 * Generates one checklist item per verified Confirmed finding (invariant I1).
 */
export function generateChecklist(findings: readonly Finding[]): ChecklistItem[] {
  const confirmed = findings
    .filter((f) => f.label === 'Confirmed' && f.verified)
    .slice()
    .sort((a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.start - b.start);

  return confirmed.map((f) => ({
    id: `chk:${f.id}`,
    text: formatChecklistText(f),
    sourceFindingId: f.id,
  }));
}
