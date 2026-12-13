// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from './analyze';
import { getChecklist } from './missing';
import { PROJECT_TYPES } from './types';

describe('Phase 5: missing decisions and checklists', () => {
  it('worked example contains all 8 points of A1 table', () => {
    const result = analyze('Build a modern website quickly.');
    expect(result.projectType.type).toBe('website');
    expect(result.guard.failed).toBe(0);

    const byTopic = (topic: string) => result.findings.find((f) => f.topic === topic);
    expect(byTopic('deliverable')).toMatchObject({ label: 'Confirmed', quote: 'website' });
    expect(byTopic('style')).toMatchObject({ label: 'Unclear', quote: 'modern' });
    expect(byTopic('deadline')).toMatchObject({ label: 'Unclear', quote: 'quickly' });

    for (const missingTopic of ['pages', 'features', 'content-owner', 'done-approval', 'platform-hosting']) {
      expect(byTopic(missingTopic)?.label).toBe('Missing');
    }
  });

  for (const type of PROJECT_TYPES) {
    it(`${type} checklist emits Missing for all decisions on empty-of-facts input`, () => {
      const result = analyze('Hello there, please help with this project.', { projectType: type });
      const checklist = getChecklist(type);
      const missingTopics = result.findings.filter((f) => f.label === 'Missing').map((f) => f.topic);
      for (const decision of checklist) {
        if (type === 'general' && decision.id === 'deliverables') {
          expect(missingTopics).toContain('deliverable');
        } else {
          expect(missingTopics).toContain(decision.id);
        }
      }
    });
  }

  it('settling a decision removes its Missing finding', () => {
    const result = analyze('Build a 5-page website.');
    expect(result.findings.some((f) => f.topic === 'pages' && f.label === 'Missing')).toBe(false);
    expect(result.findings.some((f) => f.topic === 'pages' && f.label === 'Confirmed')).toBe(true);
  });

  it('an Unclear finding suppresses its Missing twin', () => {
    const result = analyze('Build a website with a few pages.');
    const pagesFindings = result.findings.filter((f) => f.topic === 'pages');
    expect(pagesFindings).toHaveLength(1);
    expect(pagesFindings[0]?.label).toBe('Unclear');
  });

  it('override re-runs the pipeline with the overridden checklist', () => {
    const result = analyze('Build a modern website quickly.', { projectType: 'branding' });
    expect(result.projectType.type).toBe('branding');
    expect(result.projectType.overridden).toBe(true);
    expect(result.findings.some((f) => f.topic === 'deliverables-formats' && f.label === 'Missing')).toBe(true);
    expect(result.findings.some((f) => f.topic === 'pages')).toBe(false);
  });

  it('general fallback emits general-checklist notice', () => {
    const result = analyze('We need help with a new project.');
    expect(result.projectType.type).toBe('general');
    expect(result.notices.some((n) => n.code === 'general-checklist')).toBe(true);
  });

  it('cues cover decisions and produce verified verbatim quotes', () => {
    const result = analyze('Build a responsive website like https://example.com with client sign-off.');
    expect(result.guard.failed).toBe(0);
    expect(result.findings.find((f) => f.topic === 'devices')?.label).toBe('Confirmed');
    expect(result.findings.find((f) => f.topic === 'style')?.label).toBe('Confirmed');
    expect(result.findings.find((f) => f.topic === 'done-approval')?.label).toBe('Confirmed');
  });

  it('every checklist question ends with "?" and is 25 words or fewer', () => {
    for (const type of PROJECT_TYPES) {
      for (const decision of getChecklist(type)) {
        expect(decision.question.endsWith('?'), `${type}:${decision.id}`).toBe(true);
        const words = decision.question.trim().split(/\s+/);
        expect(words.length, `${type}:${decision.id} (${words.length} words)`).toBeLessThanOrEqual(25);
      }
    }
  });
});
