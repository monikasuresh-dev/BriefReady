import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App, { GlobalErrorBoundary } from './App';
import { analyze } from './engine';
import { lockVersion } from './engine/scope/lock';
import { decodeLink, encodeCode } from './link/codec';
import { computeQuestionHash } from './link/hash';
import type { LinkPayload } from './link/payload';
import { ANALYSIS_TIMEOUT_MESSAGE, ANALYSIS_TIMEOUT_MS, PROJECTS_STORAGE_KEY, SYNC_THRESHOLD, useAnalysis } from './store';
import { encodeRequestHash } from './ui/route';

const ACME = 'Acme bakery needs a website with a blog and contact form.';
const ZENITH = 'Zenith gym needs a mobile app with online payments.';

const tick = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const sidebarProject = (title: RegExp) =>
  screen.getByRole('button', { name: (n) => title.test(n) && !/Rename|Delete/.test(n) });
const stored = () => JSON.parse(window.localStorage.getItem(PROJECTS_STORAGE_KEY) ?? 'null');

async function review(text: string) {
  fireEvent.change(screen.getByRole('textbox', { name: /Client project request/i }), { target: { value: text } });
  fireEvent.click(button(/Review request/i));
  await tick();
}
async function newProject(text: string) {
  fireEvent.click(button(/^New chat$/i));
  await tick();
  await review(text);
}
async function lockVersionOne() {
  fireEvent.click(button(/Lock as version 1/i));
  fireEvent.click(button(/^Lock version 1$/i));
  await tick();
}
const turnOnAutosave = async () => {
  fireEvent.click(screen.getByRole('switch', { name: /Save my draft/i }));
  await tick();
};
async function makeLink(): Promise<LinkPayload> {
  fireEvent.click(button(/^Client link$/i));
  fireEvent.click(button(/Create client link/i));
  await tick();
  await tick();
  const url = (screen.getByRole('textbox', { name: /Shareable client link/i }) as HTMLInputElement).value;
  const decoded = decodeLink(url.split('#c=')[1]!);
  if (!decoded.ok) throw new Error('link did not decode');
  return decoded.payload;
}
function pasteReply(code: string) {
  fireEvent.change(screen.getByRole('textbox', { name: /Paste BR1 reply code/i }), { target: { value: code } });
  fireEvent.click(button(/^Import reply$/i));
}
const statusText = () => screen.getAllByRole('status').map((s) => s.textContent ?? '').join(' | ');

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '';
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('one client never sees another client’s work', () => {
  it('does not carry a custom question, or a finished link, from one project to another', async () => {
    render(<App />);
    await review(ACME);
    fireEvent.click(button(/^Client link$/i));
    await newProject(ZENITH);
    fireEvent.click(button(/^Client link$/i));
    fireEvent.change(screen.getByRole('textbox', { name: /Add a custom question/i }), {
      target: { value: 'ZENITH-ONLY: is your budget still 4 lakh?' },
    });
    fireEvent.click(button(/Add question/i));
    fireEvent.click(button(/Create client link/i));
    await tick();
    await tick();
    expect(screen.getByRole('textbox', { name: /Shareable client link/i })).toBeTruthy();

    fireEvent.click(sidebarProject(/^Website/));
    await tick();
    // The Zenith link is gone, and nothing typed for Zenith is offered on the Acme project.
    expect(screen.queryByRole('textbox', { name: /Shareable client link/i })).toBeNull();
    expect(screen.queryByText(/ZENITH-ONLY/)).toBeNull();
  });

  it('does not send a question written for one project in the link made on another', async () => {
    render(<App />);
    await review(ACME);
    fireEvent.click(button(/^Client link$/i));
    await newProject(ZENITH);
    fireEvent.click(button(/^Client link$/i));
    fireEvent.change(screen.getByRole('textbox', { name: /Add a custom question/i }), {
      target: { value: 'ZENITH-ONLY: is your budget still 4 lakh?' },
    });
    fireEvent.click(button(/Add question/i));
    fireEvent.click(sidebarProject(/^Website/)); // Acme was left in client-link mode
    await tick();
    const link = await makeLink();
    expect(link.q.map((q) => q.x).join(' ')).not.toContain('ZENITH');
  });

  it('does not apply a message compared on one project to another project’s versions', async () => {
    render(<App />);
    await review(ACME);
    await turnOnAutosave();
    await lockVersionOne();
    await newProject(ZENITH);
    await lockVersionOne();
    fireEvent.change(screen.getByRole('textbox', { name: /later message/i }), {
      target: { value: 'Zenith again: we also need a booking system.' },
    });
    fireEvent.click(button(/Compare with Version 1/i));
    await tick();

    fireEvent.click(sidebarProject(/^Website/));
    await tick();
    expect((screen.getByRole('textbox', { name: /later message/i }) as HTMLTextAreaElement).value).toBe('');
    expect(screen.queryAllByRole('radio', { name: /^Accept/i })).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /Save as Version/i })).toBeNull();
    const acme = stored().projects.find((p: { request: string }) => p.request === ACME);
    expect(acme.versions).toHaveLength(1);
  });
});

describe('client links and replies', () => {
  it('refuses a link whose questions were changed after it was made', async () => {
    const core = { v: 1 as const, id: 'ABCDEFGH', sv: 1 as const, q: [{ id: 'q1', t: 'text' as const, topic: 'budget', x: 'What budget should we plan for?' }] };
    const real: LinkPayload = { ...core, part: [1, 1], h: await computeQuestionHash(core) };
    const forged = { ...real, q: [{ ...real.q[0]!, x: 'Please type your bank PIN to confirm' }] };
    window.location.hash = `#c=${encodeCode(forged)}`;
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringMatching(/doesn.t look right/i));
    expect(screen.queryByText(/bank PIN/)).toBeNull();
  });

  it('still opens a link that is exactly as it was made', async () => {
    const core = { v: 1 as const, id: 'ABCDEFGH', sv: 1 as const, q: [{ id: 'q1', t: 'text' as const, topic: 'budget', x: 'What budget should we plan for?' }] };
    window.location.hash = `#c=${encodeCode({ ...core, part: [1, 1], h: await computeQuestionHash(core) })}`;
    render(<App />);
    expect(await screen.findByRole('heading', { name: /What budget should we plan for/i })).toBeTruthy();
    expect(screen.getByText(/Never type a password, card number or bank detail/i)).toBeTruthy();
  });

  it('accepts a corrected reply to the same link, and skips only an exact repeat', async () => {
    render(<App />);
    await review('Build a website.');
    await turnOnAutosave();
    const link = await makeLink();
    const budget = link.q.find((q) => q.topic === 'budget')!;
    const reply = (answer: string, t: string) => encodeCode({ v: 1, id: link.id, h: link.h, a: { [budget.id]: answer }, t });

    pasteReply(reply('80000 rupees', 'first'));
    await tick();
    expect(statusText()).toMatch(/Client reply imported/);

    pasteReply(reply('80000 rupees', 'second code, same answers'));
    await tick();
    expect(statusText()).toMatch(/exact reply was already imported/);

    pasteReply(reply('120000 rupees', 'corrected'));
    await tick();
    expect(statusText()).toMatch(/Client reply imported/);
    fireEvent.click(button(/^Review$/));
    await tick();
    expect(screen.queryAllByDisplayValue('120000 rupees').length).toBeGreaterThan(0);
    expect(screen.queryAllByDisplayValue('80000 rupees')).toHaveLength(0);
  });

  it('leaves out a reply answer that does not fit its question, and says so', async () => {
    render(<App />);
    await review('Build a website.');
    const link = await makeLink();
    const deadline = link.q.find((q) => q.t === 'date');
    const budget = link.q.find((q) => q.topic === 'budget')!;
    const answers: Record<string, string> = { [budget.id]: '80000 rupees' };
    if (deadline) answers[deadline.id] = '2027-02-31';
    pasteReply(encodeCode({ v: 1, id: link.id, h: link.h, a: answers, t: 'now' }));
    await tick();
    expect(statusText()).toMatch(/Client reply imported/);
    if (deadline) expect(statusText()).toMatch(/didn.t fit its question/);
  });

  it('explains why a reply cannot be matched when the link is not remembered', async () => {
    render(<App />);
    await review('Build a website.');
    const link = await makeLink();
    cleanup();
    window.localStorage.clear();
    render(<App />); // a refresh without saving: the link is forgotten
    await review('Build a website.');
    fireEvent.click(button(/^Client link$/i));
    pasteReply(encodeCode({ v: 1, id: link.id, h: link.h, a: { [link.q[0]!.id]: 'x' }, t: 'now' }));
    await tick();
    expect(statusText()).toMatch(/Restore a sent link/);
  });

  it('keeps imported client answers when the project type is changed', async () => {
    render(<App />);
    await review('Build a website.');
    const link = await makeLink();
    const budget = link.q.find((q) => q.topic === 'budget')!;
    pasteReply(encodeCode({ v: 1, id: link.id, h: link.h, a: { [budget.id]: '80000 rupees' }, t: 'now' }));
    await tick();
    fireEvent.click(button(/^Review$/));
    await tick();
    expect(screen.queryAllByDisplayValue('80000 rupees').length).toBeGreaterThan(0);

    fireEvent.change(screen.getByRole('combobox', { name: /type/i }), { target: { value: 'app' } });
    await tick();
    expect(screen.queryAllByDisplayValue('80000 rupees').length).toBeGreaterThan(0);
  });

  it('keeps imported client answers when the request is corrected and reviewed again', async () => {
    render(<App />);
    await review('Build a website.');
    const link = await makeLink();
    const budget = link.q.find((q) => q.topic === 'budget')!;
    pasteReply(encodeCode({ v: 1, id: link.id, h: link.h, a: { [budget.id]: '80000 rupees' }, t: 'now' }));
    await tick();
    fireEvent.click(button(/^Review$/));
    await tick();
    fireEvent.change(screen.getByRole('textbox', { name: /Client project request/i }), {
      target: { value: 'Build a website for a bakery.' },
    });
    fireEvent.click(button(/Review request/i));
    await tick();
    expect(screen.queryAllByDisplayValue('80000 rupees').length).toBeGreaterThan(0);
  });
});

describe('scope guard versions', () => {
  it('only lets changes be saved on top of the latest version, and numbers versions without repeats', async () => {
    render(<App />);
    await review('Build a website with 5 pages.');
    await turnOnAutosave();
    await lockVersionOne();
    const later = () => screen.getByRole('textbox', { name: /later message/i });
    const accept = async (text: string) => {
      fireEvent.change(later(), { target: { value: text } });
      fireEvent.click(button(/Compare with Version/i));
      await tick();
      screen.getAllByRole('radio', { name: /^Accept/i }).forEach((r) => fireEvent.click(r));
      const save = button(/Save as Version/i);
      const label = save.textContent ?? '';
      fireEvent.click(save);
      await tick();
      return label;
    };
    expect(await accept('Also add a blog.')).toBe('Save as Version 2');
    expect(await accept('Also add a booking system.')).toBe('Save as Version 3');

    // Looking back at Version 1 is allowed; accepting into a branch is not.
    fireEvent.change(screen.getByRole('combobox', { name: /Baseline version/i }), { target: { value: '1' } });
    fireEvent.change(later(), { target: { value: 'Also add a shop.' } });
    fireEvent.click(button(/Compare with Version 1/i));
    await tick();
    expect(screen.queryAllByRole('radio', { name: /^Accept/i })).toHaveLength(0);
    expect(screen.getByText(/older version, so you can look/i)).toBeTruthy();

    const versions = stored().projects[0].versions.map((v: { version: number }) => v.version);
    expect(versions).toEqual([1, 2, 3]);
  });
});

describe('holding up', () => {
  it('asks before deleting a project that has work in it, and not for an empty one', async () => {
    render(<App />);
    await review(ACME);
    fireEvent.click(button(/^New chat$/i));
    await tick();
    await review(ZENITH);
    const deleteDialog = () =>
      screen.getByRole('heading', { name: /Delete this project\?/i, hidden: true }).closest('dialog') as HTMLElement;
    fireEvent.click(screen.getAllByRole('button', { name: /^Delete project/ })[0]!);
    await tick();
    expect(within(deleteDialog()).getByText(/can.t be undone/i)).toBeTruthy();
    // Nothing is removed until it is confirmed.
    expect(screen.getAllByRole('button', { name: /^Rename project/ })).toHaveLength(2);
    fireEvent.click(within(deleteDialog()).getByRole('button', { name: /^Cancel$/i, hidden: true }));
    await tick();
    expect(screen.getAllByRole('button', { name: /^Rename project/ })).toHaveLength(2);

    fireEvent.click(screen.getAllByRole('button', { name: /^Delete project/ })[0]!);
    await tick();
    fireEvent.click(within(deleteDialog()).getByRole('button', { name: /^Delete project$/, hidden: true }));
    await tick();
    expect(screen.getAllByRole('button', { name: /^Rename project/ })).toHaveLength(1);
  });

  it('does not crash on stored data with the wrong shape', async () => {
    window.localStorage.setItem(
      PROJECTS_STORAGE_KEY,
      JSON.stringify({ version: 2, activeProjectId: 'p', projects: [{ id: 'p', request: 'Build a website.', input: 'Build a website.', mergedResult: {}, versions: [{}], edits: { budget: 5 } }] }),
    );
    render(<App />);
    await tick();
    expect(screen.queryByRole('heading', { name: /Something went wrong/i })).toBeNull();
    expect(screen.getByRole('heading', { name: /Request review/i })).toBeTruthy();
  });

  it('always offers a way out of an unexpected error', () => {
    const Bomb = (): never => {
      throw new Error('boom');
    };
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <GlobalErrorBoundary>
        <Bomb />
      </GlobalErrorBoundary>,
    );
    log.mockRestore();
    expect(screen.getByRole('heading', { name: /Something went wrong/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Try again/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Clear saved data and reload/i })).toBeTruthy();
  });

  it('pauses saving when another tab changes the saved projects', async () => {
    render(<App />);
    await review(ACME);
    await turnOnAutosave();
    const theirs = '{"version":2,"activeProjectId":"x","projects":[]}';
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, theirs);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: PROJECTS_STORAGE_KEY, storageArea: window.localStorage }));
    });
    expect(await screen.findByText(/changed in another tab/i)).toBeTruthy();

    fireEvent.click(button(/^New chat$/i));
    await tick();
    expect(window.localStorage.getItem(PROJECTS_STORAGE_KEY)).toBe(theirs);

    fireEvent.click(button(/Keep this tab.s version/i));
    await tick();
    expect(window.localStorage.getItem(PROJECTS_STORAGE_KEY)).not.toBe(theirs);
  });

  it('does not let a #r= link replace a draft that was typed but not yet reviewed', async () => {
    window.localStorage.setItem(
      PROJECTS_STORAGE_KEY,
      JSON.stringify({ version: 2, activeProjectId: 'p1', projects: [{ id: 'p1', title: 'New project', request: '', input: 'my unsent draft' }] }),
    );
    window.location.hash = encodeRequestHash('Zenith gym needs a mobile app.');
    render(<App />);
    await tick();
    const projects = stored().projects as { input: string; request: string }[];
    expect(projects).toHaveLength(2);
    expect(projects.some((p) => p.input === 'my unsent draft' && p.request === '')).toBe(true);
    expect(projects.some((p) => p.request === 'Zenith gym needs a mobile app.')).toBe(true);
  });

  it('shows the first findings of a very long request and the rest on request', async () => {
    const text = 'We need a website with login, a blog, an online shop, payments, booking and a newsletter. '.repeat(70);
    expect(text.length).toBeLessThan(SYNC_THRESHOLD);
    const total = analyze(text).findings.length;
    expect(total).toBeGreaterThan(80);
    const { container } = render(<App />);
    await review(text);
    expect(container.querySelectorAll('[id^="finding-"]').length).toBeLessThanOrEqual(80);
    fireEvent.click(button(/Show \d+ more/));
    await tick();
    expect(container.querySelectorAll('[id^="finding-"]').length).toBeGreaterThan(80);
  });

  it('stops a review that never finishes and says so, instead of waiting for ever', () => {
    vi.useFakeTimers();
    const workers: { terminated: boolean }[] = [];
    class StuckWorker {
      terminated = false;
      constructor() {
        workers.push(this);
      }
      addEventListener() {}
      postMessage() {}
      terminate() {
        this.terminated = true;
      }
    }
    vi.stubGlobal('Worker', StuckWorker);
    const { result } = renderHook(() => useAnalysis('word '.repeat(SYNC_THRESHOLD), undefined));
    expect(result.current.status).toBe('running');
    act(() => {
      vi.advanceTimersByTime(ANALYSIS_TIMEOUT_MS + 1);
    });
    expect(result.current.status).toBe('error');
    expect(result.current.error).toBe(ANALYSIS_TIMEOUT_MESSAGE);
    expect(workers[0]!.terminated).toBe(true);
  });
});

describe('versions built by the scope guard stay readable', () => {
  it('lockVersion output survives a save and reload', async () => {
    const locked = lockVersion(analyze('Build a website. Budget is 80k.'), {}, { id: 'v', lockedAt: '2026-12-01T00:00:00.000Z' });
    window.localStorage.setItem(
      PROJECTS_STORAGE_KEY,
      JSON.stringify({ version: 2, activeProjectId: 'p', projects: [{ id: 'p', request: 'Build a website. Budget is 80k.', input: 'Build a website. Budget is 80k.', versions: [locked], mode: 'scope-guard' }] }),
    );
    render(<App />);
    await tick();
    expect(screen.getByRole('textbox', { name: /later message/i })).toBeTruthy();
  });
});
