// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { detectProjectType, keywordPattern } from './projectType';

const typeOf = (text: string) => detectProjectType(text).type;

describe('detectProjectType', () => {
  const cases: [string, string, string][] = [
    ['website', 'Build a modern website quickly.', 'website'],
    ['app', 'We want a mobile app for iOS and Android.', 'app'],
    ['branding', 'Please design a logo and brand guidelines.', 'branding'],
    ['video', 'I need a 2 minute explainer video for YouTube.', 'video'],
    ['writing', 'Write a blog post and an ebook for us.', 'writing'],
    ['general', 'Help me with something for my team please.', 'general'],
  ];
  it.each(cases)('detects %s', (_name, text, expected) => {
    expect(typeOf(text)).toBe(expected);
  });

  it('falls back to general below the minimum score of 2', () => {
    const result = detectProjectType('We need to fix the pages.'); // pages = 1 point only
    expect(result.scores.website).toBe(1);
    expect(result.type).toBe('general');
  });

  it('counts each keyword at most three times', () => {
    const result = detectProjectType('website website website website website website');
    expect(result.scores.website).toBe(9);
  });

  it('sends a tie to the type whose keyword appears first', () => {
    const websiteFirst = detectProjectType('A website and a logo.'); // 3 vs 3
    const logoFirst = detectProjectType('A logo and a website.');
    expect(websiteFirst.scores.website).toBe(logoFirst.scores.branding);
    expect(websiteFirst.type).toBe('website');
    expect(logoFirst.type).toBe('branding');
  });

  it('uses an override and says so', () => {
    const result = detectProjectType('Build a modern website quickly.', 'video');
    expect(result).toMatchObject({ type: 'video', overridden: true });
    expect(result.scores.website).toBe(3);
  });

  it('is not fooled by words that merely contain a keyword', () => {
    expect(detectProjectType('We applaud the application.').scores.app).toBe(0);
  });

  it('matches hyphen and space variants and plurals', () => {
    expect(detectProjectType('web site and web-site').scores.website).toBe(6);
    expect(detectProjectType('two voice-overs and a voice over').scores.video).toBe(4);
  });

  it('builds a keyword pattern that escapes special characters', () => {
    expect(() => new RegExp(keywordPattern('c++ (dev)'), 'giu')).not.toThrow();
  });
});
