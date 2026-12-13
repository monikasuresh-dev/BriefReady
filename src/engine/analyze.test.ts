// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from './analyze';
import { ENGINE_VERSION, RULES_VERSION } from './types';

describe('analyze', () => {
  it('returns a valid result with the engine and rules versions', () => {
    const result = analyze('Build a modern website quickly.');
    expect(result.projectType).toMatchObject({ type: 'website', overridden: false });
    expect(result.notices).toEqual([]);
    expect(result.guard.failed).toBe(0);
    expect(result.engineVersion).toBe(ENGINE_VERSION);
    expect(result.rulesVersion).toBe(RULES_VERSION);
    expect(result.input).toBe('Build a modern website quickly.');
  });

  it('is deterministic: two runs are deep-equal', () => {
    const text = 'We need a logo; also a website, e.g. a shop.\n- Fast!';
    expect(analyze(text)).toEqual(analyze(text));
  });

  it('adds a too-short notice for tiny input', () => {
    expect(analyze('logo').notices.map((n) => n.code)).toContain('too-short');
  });

  it('truncates at the limit and says so', () => {
    const result = analyze('word '.repeat(20), { maxLength: 30 });
    expect(result.input.length).toBe(30);
    expect(result.notices.map((n) => n.code)).toContain('truncated');
  });

  it('never cuts a surrogate pair in half when truncating', () => {
    const result = analyze('ab\u{1F600}cd', { maxLength: 3 });
    expect(result.input).toBe('ab');
  });

  it('truncates 50,000+ characters at the default limit', () => {
    const result = analyze('a '.repeat(30_000));
    expect(result.input.length).toBe(50_000);
    expect(result.notices.map((n) => n.code)).toContain('truncated');
  });

  it('applies a project-type override', () => {
    const result = analyze('Build a modern website quickly.', { projectType: 'app' });
    expect(result.projectType).toMatchObject({ type: 'app', overridden: true });
  });

  it('does not throw on odd input', () => {
    for (const text of ['', ' ', '\n\n', '\u0000', '\uD800', '😀'.repeat(50), '. . . ; ;']) {
      expect(() => analyze(text)).not.toThrow();
    }
  });
});
