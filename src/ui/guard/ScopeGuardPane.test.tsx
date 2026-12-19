import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyze } from '../../engine';
import { lockVersion } from '../../engine/scope/lock';
import { ScopeGuardPane } from './ScopeGuardPane';

describe('ScopeGuardPane relative-time reminder', () => {
  it('only shows the reminder when the later message contains a relative timeframe', () => {
    const version = lockVersion(
      analyze('Build a 3-page website.'),
      {},
      {
        id: 'REMINDER',
        lockedAt: '2026-12-17T00:00:00Z',
      },
    );
    render(<ScopeGuardPane versions={[version]} onCreateVersion={() => {}} />);
    const input = screen.getByLabelText(/Paste the client's later message/i);

    fireEvent.change(input, { target: { value: 'The site needs 15 page.' } });
    expect(screen.queryByText(/Check today's date/i)).toBeNull();

    fireEvent.change(input, { target: { value: 'We need this in 6 weeks.' } });
    expect(screen.getByText(/Check today's date/i)).toBeDefined();

    fireEvent.change(input, { target: { value: 'Project notes '.repeat(36_000) } });
    expect(screen.queryByText(/Check today's date/i)).toBeNull();
  });
});

describe('ScopeGuardPane copy all questions', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows Copy all questions above the first card when multiple Ask the client questions are active and keeps individual copy buttons', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    const version = lockVersion(
      analyze('Build a 5-page website by next month with budget $2000.'),
      {},
      {
        id: 'COPY-ALL',
        lockedAt: '2026-12-17T00:00:00Z',
      },
    );
    render(<ScopeGuardPane versions={[version]} onCreateVersion={() => {}} />);

    fireEvent.change(screen.getByLabelText(/Paste the client's later message/i), {
      target: { value: 'Actually I want 3 pages and keep the budget to $800.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Compare with Version 1/i }));

    // Not shown before multiple "Ask the client" selections
    expect(screen.queryByRole('button', { name: 'Copy all questions' })).toBeNull();

    const askRadios = screen.getAllByRole('radio', { name: 'Ask the client' });
    expect(askRadios.length).toBeGreaterThanOrEqual(2);

    // Still hidden with only one "Ask the client" selected
    fireEvent.click(askRadios[0]!);
    expect(screen.queryByRole('button', { name: 'Copy all questions' })).toBeNull();

    // Shown once two or more "Ask the client" questions are generated
    fireEvent.click(askRadios[1]!);
    const copyAllButton = screen.getByRole('button', { name: 'Copy all questions' });
    const individualCopyButtons = screen.getAllByRole('button', { name: 'Copy question' });
    expect(individualCopyButtons).toHaveLength(2);

    // Appears in the DOM before the first individual "Copy question" button (above the cards)
    expect(copyAllButton.compareDocumentPosition(individualCopyButtons[0]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Extract the displayed question texts directly from the DOM
    const q1 = individualCopyButtons[0]!.closest('div')?.querySelector('span')?.textContent ?? '';
    const q2 = individualCopyButtons[1]!.closest('div')?.querySelector('span')?.textContent ?? '';

    await act(async () => {
      fireEvent.click(copyAllButton);
    });
    expect(writeText).toHaveBeenCalledWith(`1. ${q1}\n\n2. ${q2}`);

    // Individual copy still copies just that single question
    await act(async () => {
      fireEvent.click(individualCopyButtons[0]!);
    });
    expect(writeText).toHaveBeenLastCalledWith(q1);
  });
});
