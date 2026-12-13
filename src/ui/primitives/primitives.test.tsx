import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import {
  Button,
  Card,
  CopyButton,
  COPIED_MESSAGE,
  COPY_FAILED_MESSAGE,
  COPY_RESET_MS,
  Dialog,
  Disclosure,
  IconButton,
  LabelChip,
  LiveRegion,
  Select,
  Switch,
  Tabs,
  TextArea,
  TextField,
  VisuallyHidden,
} from './index';

const tones = ['pale', 'dark'] as const;

function Everything() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <Button>Go</Button>
      <IconButton aria-label="Search" icon={<span>s</span>} />
      <LabelChip label="Confirmed" />
      <LabelChip label="Unclear" count={2} />
      <LabelChip label="Missing" />
      <Card>
        <p>Card</p>
      </Card>
      <Disclosure summary="More">Details</Disclosure>
      <Tabs
        label="Sections"
        tabs={[
          { id: 'a', label: 'A', content: 'one' },
          { id: 'b', label: 'B', content: 'two' },
        ]}
      />
      <Switch label="Autosave" checked={on} onChange={setOn} hint="Stored only here." />
      <TextField label="Title" hint="Short" />
      <TextArea label="Request" error="Too short" />
      <Select label="Type" options={[{ value: 'w', label: 'Website' }]} />
      <CopyButton text="x" />
      <LiveRegion message="Ready" />
      <VisuallyHidden>Hidden</VisuallyHidden>
    </div>
  );
}

describe('primitives are accessible in both tones', () => {
  it.each(tones)('has no axe violations in the %s tone', async (tone) => {
    const { container } = render(
      <div data-tone={tone}>
        <Everything />
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it('renders the dialog open without violations', async () => {
    const { baseElement } = render(
      <Dialog open title="Sure?" onClose={() => undefined}>
        <Button>Yes</Button>
      </Dialog>,
    );
    expect((await axe(baseElement)).violations).toEqual([]);
  });
});

describe('Button, IconButton and LabelChip', () => {
  it('shows the label word, not only a colour', () => {
    render(<LabelChip label="Missing" />);
    expect(screen.getByText('Missing')).toBeDefined();
  });
  it('gives the icon button its accessible name', () => {
    render(<IconButton aria-label="Dark mode" icon={<span />} />);
    expect(screen.getByRole('button', { name: 'Dark mode' })).toBeDefined();
  });
});

describe('Tabs', () => {
  const tabs = [
    { id: 'a', label: 'Brief', content: 'one' },
    { id: 'b', label: 'Checklist', content: 'two' },
    { id: 'c', label: 'Questions', content: 'three' },
  ];
  it('moves with arrow keys, wraps, and supports Home and End', () => {
    render(<Tabs label="Draft" tabs={tabs} />);
    const [first, second, third] = screen.getAllByRole('tab');
    expect(first?.getAttribute('tabindex')).toBe('0');
    expect(second?.getAttribute('tabindex')).toBe('-1');
    fireEvent.keyDown(first as HTMLElement, { key: 'ArrowRight' });
    expect(second?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second as HTMLElement, { key: 'End' });
    expect(third?.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(third as HTMLElement, { key: 'ArrowRight' });
    expect(first?.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(first as HTMLElement, { key: 'ArrowLeft' });
    expect(third?.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(third as HTMLElement, { key: 'Home' });
    expect(first?.getAttribute('aria-selected')).toBe('true');
  });
  it('shows only the selected panel', () => {
    render(<Tabs label="Draft" tabs={tabs} />);
    expect(screen.getByText('one')).toBeDefined();
    expect(screen.queryByText('two')).toBeNull();
  });
});

describe('Dialog', () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <Dialog open={open} title="Starting over" onClose={() => setOpen(false)}>
          <p>Body</p>
        </Dialog>
      </>
    );
  }
  it('closes on Escape and returns focus to the opener', () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.hasAttribute('open')).toBe(true);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(opener);
  });
});

describe('CopyButton', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('announces success and clears it after 1.8 seconds', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<CopyButton text="hello" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(writeText).toHaveBeenCalledWith('hello');
    expect(screen.getByRole('status').textContent).toBe(COPIED_MESSAGE);
    await act(async () => {
      vi.advanceTimersByTime(COPY_RESET_MS);
    });
    expect(screen.getByRole('status').textContent).toBe('');
  });
  it('shows the manual-copy message when the clipboard fails', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')) } });
    render(<CopyButton text="hello" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(screen.getByRole('status').textContent).toBe(COPY_FAILED_MESSAGE);
  });
  it('fails safely when there is no clipboard at all', async () => {
    vi.stubGlobal('navigator', {});
    render(<CopyButton text="hello" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(screen.getByRole('status').textContent).toBe(COPY_FAILED_MESSAGE);
  });
});

describe('Switch', () => {
  it('reports its state through role switch', () => {
    const onChange = vi.fn();
    render(<Switch label="Autosave" checked={false} onChange={onChange} />);
    const control = screen.getByRole('switch', { name: /Autosave/ });
    expect(control.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(control);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('fields', () => {
  it('links label, hint and error to the control', () => {
    render(<TextField label="Title" hint="Short" error="Required" />);
    const input = screen.getByLabelText('Title');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')?.split(' ').length).toBe(2);
  });
});
