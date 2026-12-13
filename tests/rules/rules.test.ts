// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { keywordPattern } from '../../src/engine/projectType';

// Hand-written validators for every rule file. A malformed file fails here, not at run time.
const RULES_DIR = join(import.meta.dirname, '../../src/rules');

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return jsonFiles(path);
    return name.endsWith('.json') ? [path] : [];
  });
}

const files = jsonFiles(RULES_DIR);

interface Walk {
  ids: string[];
  patterns: string[];
}

function walk(value: unknown, out: Walk): void {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, out);
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  const record = value as Record<string, unknown>;
  if (typeof record.id === 'string') out.ids.push(record.id);
  if (typeof record.pattern === 'string') out.patterns.push(record.pattern);
  if (Array.isArray(record.patterns)) {
    for (const p of record.patterns) if (typeof p === 'string') out.patterns.push(p);
  }
  if (typeof record.term === 'string' && 'weight' in record) out.patterns.push(keywordPattern(record.term));
  for (const child of Object.values(record)) walk(child, out);
}

describe('rule files', () => {
  it('finds at least one rule file, so an empty folder can never pass', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((file) => [file.slice(RULES_DIR.length + 1), file]))('%s is valid', (_name, file) => {
    const data: unknown = JSON.parse(readFileSync(file as string, 'utf8'));
    const found: Walk = { ids: [], patterns: [] };
    walk(data, found);
    expect(new Set(found.ids).size, 'ids must be unique').toBe(found.ids.length);
    for (const source of found.patterns) {
      expect(() => new RegExp(source, 'giu'), `pattern ${source}`).not.toThrow();
    }
  });
});

describe('project-types.json', () => {
  const data = JSON.parse(readFileSync(join(RULES_DIR, 'project-types.json'), 'utf8')) as {
    minScore: number;
    maxCountPerKeyword: number;
    types: Record<string, { id: string; term: string; weight: number }[]>;
  };
  it('has the six types and the documented limits', () => {
    expect(Object.keys(data.types).sort()).toEqual([
      'app',
      'branding',
      'general',
      'video',
      'website',
      'writing',
    ]);
    expect(data.minScore).toBe(2);
    expect(data.maxCountPerKeyword).toBe(3);
    expect(data.types.general).toEqual([]);
  });
  it('gives every keyword a term and a weight from 1 to 3', () => {
    for (const keywords of Object.values(data.types)) {
      for (const k of keywords) {
        expect(k.term.length).toBeGreaterThan(0);
        expect([1, 2, 3]).toContain(k.weight);
      }
    }
  });
});

describe('english-words.json and abbreviations.json', () => {
  it('lists at least 200 unique lowercase common words', () => {
    const { words } = JSON.parse(readFileSync(join(RULES_DIR, 'english-words.json'), 'utf8')) as {
      words: string[];
    };
    expect(words.length).toBeGreaterThanOrEqual(200);
    expect(new Set(words).size).toBe(words.length);
    expect(words.every((w) => w === w.toLowerCase())).toBe(true);
  });
  it('lists abbreviations that end with a full stop, and sentence-enders that are a subset', () => {
    const data = JSON.parse(readFileSync(join(RULES_DIR, 'abbreviations.json'), 'utf8')) as {
      abbreviations: string[];
      mayEndSentence: string[];
    };
    expect(data.abbreviations.every((a) => a.endsWith('.'))).toBe(true);
    for (const a of data.mayEndSentence) expect(data.abbreviations).toContain(a);
  });
});
