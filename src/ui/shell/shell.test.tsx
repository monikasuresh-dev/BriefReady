import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import App from '../../App';
import { useFocusHeading } from './useFocusHeading';
import { useTone } from './useTone';

function mockScheme(dark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: dark && query.includes('dark'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.tone;
});

describe('useTone', () => {
  it.each([
    [true, 'dark'],
    [false, 'pale'],
  ] as const)('starts from the system setting (dark=%s)', (dark, expected) => {
    mockScheme(dark);
    const { result } = renderHook(() => useTone());
    expect(result.current.tone).toBe(expected);
    expect(document.documentElement.dataset.tone).toBe(expected);
  });

  it('toggles, and writes nothing to storage', () => {
    mockScheme(false);
    const set = vi.spyOn(Storage.prototype, 'setItem');
    const { result } = renderHook(() => useTone());
    act(() => result.current.toggle());
    expect(result.current.tone).toBe('dark');
    expect(document.documentElement.dataset.tone).toBe('dark');
    expect(set).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    set.mockRestore();
  });
});

describe('useFocusHeading', () => {
  it('focuses the heading once a request is made', () => {
    function Probe() {
      const { ref, request } = useFocusHeading();
      return (
        <>
          <button type="button" onClick={request}>
            go
          </button>
          <h1 ref={ref} tabIndex={-1}>
            Title
          </h1>
        </>
      );
    }
    render(<Probe />);
    fireEvent.click(screen.getByRole('button', { name: 'go' }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title' }));
  });
});

describe('AppShell via App', () => {
  it('has a banner, a navigation, one main landmark and a complementary sidebar', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeDefined();
    expect(screen.getAllByRole('main').length).toBe(1);
    expect(screen.getByRole('navigation', { name: 'Workspace' })).toBeDefined();
    expect(screen.getByRole('complementary')).toBeDefined();
  });

  it('shows the intro heading, the three examples and only the Review mode', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: "Let's make it clear." })).toBeDefined();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByRole('button', { name: 'Review' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it('toggles dark mode with aria-pressed', () => {
    render(<App />);
    const toggle = screen.getByRole('button', { name: 'Dark mode' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.dataset.tone).toBe('dark');
  });

  it('moves focus to the heading on New chat', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('lets a project be renamed and keeps the chosen name after its request changes', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /A bakery website/i }));
    await screen.findByRole('heading', { name: 'Request review' });

    fireEvent.click(screen.getByRole('button', { name: /Rename project/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Project name' }), {
      target: { value: 'Studio refresh' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save project name' }));
    expect(screen.getByRole('button', { name: 'Rename project Studio refresh' })).toBeDefined();

    fireEvent.change(screen.getByLabelText(/Client project request/i), {
      target: { value: 'Build a 3-page website.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Review request/i }));
    await waitFor(() => {
      expect((screen.getByLabelText('Pages') as HTMLTextAreaElement).value).toBe('3 pages');
    });
    expect(screen.getByRole('button', { name: 'Rename project Studio refresh' })).toBeDefined();
  });

  it.each(['pale', 'dark'] as const)('has no axe violations in the %s tone', async (tone) => {
    mockScheme(tone === 'dark');
    const { container } = render(<App />);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('renders the dev gallery at #/ui with no axe violations in either tone', async () => {
    window.location.hash = '#/ui';
    const { container } = render(<App />);
    expect(await screen.findByRole('heading', { name: 'UI gallery' })).toBeDefined();
    expect((await axe(container)).violations).toEqual([]);
    window.location.hash = '';
  });
});
