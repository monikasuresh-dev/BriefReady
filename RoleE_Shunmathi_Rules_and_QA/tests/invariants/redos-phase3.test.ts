// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine/analyze';

describe('ReDoS: phase 3 matchers stay fast on adversarial input', () => {
  it('100,000 adversarial characters resolve well under budget', () => {
    const adversarial = `${'a'.repeat(50_000)} 5${' '.repeat(50_000)}pages`;
    const start = Date.now();
    analyze(adversarial, { maxLength: 100_000 });
    expect(Date.now() - start).toBeLessThan(2000);
  });

  it('a long run of vague-term-like words stays fast', () => {
    const adversarial = 'modern '.repeat(20_000);
    const start = Date.now();
    analyze(adversarial, { maxLength: 100_000 });
    expect(Date.now() - start).toBeLessThan(2000);
  });
});
