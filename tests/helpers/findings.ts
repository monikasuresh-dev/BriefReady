import type { Finding } from '../../src/engine/types';

// Builds a finding for tests. Pass only what a test cares about.
export function makeFinding(overrides: Partial<Finding> = {}): Finding {
  return {
    id: 'test@0',
    label: 'Confirmed',
    category: 'deliverable',
    topic: 'deliverable',
    polarity: 'include',
    quote: 'website',
    start: 0,
    end: 7,
    source: 'original',
    related: [],
    reason: 'The client said this clearly.',
    priority: 'Blocking',
    ruleId: 'test',
    verified: false,
    ...overrides,
  };
}

export function quoteAt(text: string, start: number, end: number, overrides: Partial<Finding> = {}): Finding {
  return makeFinding({ quote: text.slice(start, end), start, end, id: `test@${start}`, ...overrides });
}
