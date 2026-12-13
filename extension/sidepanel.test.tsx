import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { SidePanelApp } from './sidepanel';

afterEach(() => {
  cleanup();
});

describe('Extension SidePanelApp organized UI and accessibility', () => {
  it('renders organized capture controls, validates empty review, loads samples, filters findings, and switches tabs', () => {
    render(<SidePanelApp />);

    expect(screen.getByRole('button', { name: /read full page/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /read selection/i })).toBeTruthy();

    // Empty manual submission shows friendly validation error
    fireEvent.click(screen.getByRole('button', { name: /review request/i }));
    expect(screen.getByText(/paste or type a client request before reviewing/i)).toBeTruthy();

    // Load a sample in 1 click and verify organized summary & 3 tabs render
    fireEvent.click(screen.getByRole('button', { name: /try sample/i }));
    expect(screen.getByText(/quotes verified/i)).toBeTruthy();

    // Tabs: Review, Questions, Brief
    const questionsTab = screen.getByRole('tab', { name: /questions/i });
    const briefTab = screen.getByRole('tab', { name: /^brief$/i });
    expect(questionsTab).toBeTruthy();
    expect(briefTab).toBeTruthy();

    // Filter findings via scoreboard tile
    const confirmedTile = screen.getByRole('button', { name: /confirmed/i });
    fireEvent.click(confirmedTile);
    expect(confirmedTile.getAttribute('aria-pressed')).toBe('true');

    // Switch to Questions tab and Brief tab
    fireEvent.click(questionsTab);
    expect(screen.getByText(/copy all questions/i)).toBeTruthy();

    fireEvent.click(briefTab);
    expect(screen.getByText(/confirmed-only draft brief/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /open in full workspace/i })).toBeTruthy();
  });

  it('defaults to dark mode and has zero axe accessibility violations in dark and pale themes', async () => {
    const { container } = render(<SidePanelApp />);
    fireEvent.click(screen.getByRole('button', { name: /try sample/i }));

    expect(document.documentElement.dataset.tone).toBe('dark');
    const darkResults = await axe(container);
    expect(darkResults.violations).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /switch to light mode/i }));
    expect(document.documentElement.dataset.tone).toBe('pale');
    const paleResults = await axe(container);
    expect(paleResults.violations).toEqual([]);
  });
});
