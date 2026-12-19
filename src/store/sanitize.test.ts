import { beforeEach, describe, expect, it } from 'vitest';
import { analyze } from '../engine';
import { lockVersion } from '../engine/scope/lock';
import { loadProjectsStore, PROJECTS_STORAGE_KEY } from './autosave';

const save = (value: unknown) => window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(value));
const project = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  title: 'Website',
  request: 'Build a website.',
  input: 'Build a website.',
  ...over,
});
const wrap = (projects: unknown[], activeProjectId = 'p1') => ({ version: 2, activeProjectId, projects });
const first = () => {
  const { store } = loadProjectsStore();
  if (!store) throw new Error('expected a store');
  return store.projects[0]!;
};

beforeEach(() => window.localStorage.clear());

describe('saved projects are checked before they reach the screen', () => {
  it('fills in everything a minimal project leaves out', () => {
    save(wrap([project()]));
    const p = first();
    expect(p).toMatchObject({
      edits: {},
      ticks: {},
      customChecklist: [],
      questionEdits: {},
      issuedLinks: [],
      replies: [],
      importedHashes: [],
      askedTopics: [],
      customQuestions: [],
      versions: [],
      parkedScopeItems: [],
      mergedResult: null,
      mode: 'review',
    });
  });

  it('drops edit values that are not text, and keys that could change an object', () => {
    window.localStorage.setItem(
      PROJECTS_STORAGE_KEY,
      '{"version":2,"activeProjectId":"p1","projects":[{"id":"p1","request":"x","input":"x","edits":{"budget":"5k","pages":7,"__proto__":"x","constructor":"y","scope":{"a":1}},"ticks":{"a":true,"b":"yes"}}]}',
    );
    const p = first();
    expect(p.edits).toEqual({ budget: '5k' });
    expect(p.ticks).toEqual({ a: true });
    expect(Object.getPrototypeOf(p.edits)).toBe(Object.prototype);
  });

  it('treats arrays and numbers where objects belong as empty', () => {
    save(wrap([project({ edits: ['a'], ticks: 3, questionEdits: 'x', customChecklist: {}, askedTopics: 'budget' })]));
    const p = first();
    expect([p.edits, p.ticks, p.questionEdits, p.customChecklist, p.askedTopics]).toEqual([{}, {}, {}, [], []]);
  });

  it('drops a merged result that is not a real result and keeps one that is', () => {
    save(wrap([project({ mergedResult: {} })]));
    expect(first().mergedResult).toBeNull();
    window.localStorage.clear();
    const real = analyze('Build a website for our bakery. Budget is 80k.');
    save(wrap([project({ mergedResult: real })]));
    expect(first().mergedResult?.input).toBe(real.input);
  });

  it('keeps well-formed versions and drops broken ones', () => {
    const good = lockVersion(analyze('Build a website. Budget is 80k.'), {}, { id: 'v', lockedAt: '2026-12-01T00:00:00.000Z' });
    save(wrap([project({ versions: [good, { version: 'two' }, null, { ...good, findings: [{ nope: true }] }] })]));
    const versions = first().versions;
    expect(versions).toHaveLength(1);
    expect(versions[0]!.version).toBe(1);
  });

  it('puts a scope-guard project back in review when none of its versions survived', () => {
    save(wrap([project({ mode: 'scope-guard', versions: [{ broken: true }] })]));
    expect(first().mode).toBe('review');
  });

  it('keeps an issued link only if its questions are ones the client page would accept', () => {
    const goodQuestions = [{ id: 'q1', t: 'text', topic: 'budget', x: 'Do you have a budget?' }];
    save(
      wrap([
        project({
          issuedLinks: [
            { id: 'ABCDEFGH', hash: 'h', questions: goodQuestions, createdAt: 'now' },
            { id: 'IJKLMNOP', hash: 'h', questions: [{ id: '__proto__', t: 'text', topic: 'x', x: 'y' }], createdAt: 'now' },
            { id: 'QRSTUVWX', hash: 'h', questions: 'not a list' },
          ],
        }),
      ]),
    );
    expect(first().issuedLinks.map((l) => l.id)).toEqual(['ABCDEFGH']);
  });

  it('removes duplicate project ids and falls back to the first project when the active one is gone', () => {
    save(wrap([project({ id: 'a' }), project({ id: 'a', title: 'copy' }), project({ id: 'b' })], 'missing'));
    const { store } = loadProjectsStore();
    expect(store?.projects.map((p) => p.id)).toEqual(['a', 'b']);
    expect(store?.activeProjectId).toBe('a');
  });

  it('skips a project with no usable id instead of failing the whole save', () => {
    save(wrap([{ nonsense: true }, 42, null, project({ id: 'ok' })], 'ok'));
    expect(loadProjectsStore().store?.projects.map((p) => p.id)).toEqual(['ok']);
  });

  it('reports an error, not a crash, for text that is not JSON', () => {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, '{not json');
    expect(loadProjectsStore()).toEqual({ store: null, error: true });
  });
});
