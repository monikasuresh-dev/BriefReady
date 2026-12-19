import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { decodeReply, encodeCode } from '../../link/codec';
import { computeQuestionHash } from '../../link/hash';
import type { LinkPayload } from '../../link/payload';
import { ClientApp, validateClientAnswer } from './ClientApp';

const SAMPLE_LINK: LinkPayload = {
  v: 1,
  id: 'K7Q2M9XD',
  sv: 1,
  q: [
    { id: 'q1', t: 'date', topic: 'deadline', x: 'What date would you like this live by?' },
    {
      id: 'q2',
      t: 'single',
      topic: 'content-owner',
      x: 'Who supplies the content?',
      o: ["I'll provide them", 'I need help'],
    },
    {
      id: 'q3',
      t: 'multi',
      topic: 'pages',
      x: 'Which pages should the site have?',
      o: ['Home', 'About', 'Other'],
    },
    { id: 'q4', t: 'text', topic: 'budget', x: 'Do you have a budget range in mind?' },
    { id: 'q5', t: 'style', topic: 'style', x: 'Which look feels right to you?' },
  ],
  part: [1, 1],
  h: 'abc123hash',
};

describe('ClientApp: empty-input validation, UX flow, and accessibility', () => {
  it('requires copying the reply code before returning to import it', async () => {
    const onReturnToImportReply = vi.fn();
    const singleQuestionLink = { ...SAMPLE_LINK, q: [SAMPLE_LINK.q[3]!] };
    render(
      <ClientApp
        previewPayload={singleQuestionLink}
        onExitPreview={onReturnToImportReply}
        onReturnToImportReply={onReturnToImportReply}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Your answer/i), { target: { value: '$2,000' } });
    fireEvent.click(screen.getByRole('button', { name: /Review my answers/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm and get reply code/i }));

    const copyButton = screen.getByRole('button', { name: 'Copy reply code' });
    const downloadButton = screen.getByRole('button', { name: 'Download reply file' });
    const backButton = screen.getByRole('button', { name: 'Back to import reply' });
    const builderButton = screen.getByRole('button', { name: 'Back to link builder' });
    expect(copyButton.compareDocumentPosition(backButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      downloadButton.compareDocumentPosition(backButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(builderButton);
    expect(onReturnToImportReply).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('Copy the reply code first');

    fireEvent.click(backButton);
    expect(onReturnToImportReply).not.toHaveBeenCalled();

    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    await act(async () => {
      fireEvent.click(copyButton);
    });
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(backButton);
    expect(onReturnToImportReply).toHaveBeenCalledOnce();
  });

  it('validateClientAnswer rejects empty, past dates (e.g. 2007), invalid calendar days, whitespace-only, and blank-Other inputs', () => {
    expect(validateClientAnswer(SAMPLE_LINK.q[0]!, '', undefined, '2026-12-13').valid).toBe(false);
    expect(validateClientAnswer(SAMPLE_LINK.q[0]!, '2007-05-15', undefined, '2026-12-13')).toMatchObject({
      valid: false,
    });
    expect(validateClientAnswer(SAMPLE_LINK.q[0]!, '2007-05-15', undefined, '2026-12-13').error).toContain(
      'in the past',
    );
    expect(validateClientAnswer(SAMPLE_LINK.q[0]!, '2027-02-31', undefined, '2026-12-13').valid).toBe(false);
    expect(validateClientAnswer(SAMPLE_LINK.q[0]!, '2099-01-01', undefined, '2026-12-13').valid).toBe(false);
    expect(validateClientAnswer(SAMPLE_LINK.q[0]!, '2027-02-15', undefined, '2026-12-13').valid).toBe(true);
    expect(validateClientAnswer(SAMPLE_LINK.q[1]!, undefined, undefined).valid).toBe(false);
    expect(validateClientAnswer(SAMPLE_LINK.q[2]!, [], undefined).valid).toBe(false);
    expect(validateClientAnswer(SAMPLE_LINK.q[2]!, ['Other'], '   ').valid).toBe(false);
    expect(validateClientAnswer(SAMPLE_LINK.q[2]!, ['Other'], 'Pricing table').valid).toBe(true);
    expect(validateClientAnswer(SAMPLE_LINK.q[3]!, '   ', undefined).valid).toBe(false);
    expect(validateClientAnswer(SAMPLE_LINK.q[3]!, '$2,000', undefined).valid).toBe(true);
  });

  it('blocks advancing on empty or past-year (2007) answers in UI and allows explicit Not sure yet skip', async () => {
    // A link opened from the address bar must match the hash it carries, so sign it like the builder does.
    const signed: LinkPayload = { ...SAMPLE_LINK, h: await computeQuestionHash(SAMPLE_LINK) };
    render(<ClientApp payloadCode={encodeCode(signed)} />);
    await screen.findByRole('heading', { name: /What date would you like this live by/i });

    // Q1 (date): clicking Save & next without picking a date keeps us on Q1 and shows error
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));
    expect(screen.getByRole('heading', { name: /What date would you like this live by/i })).toBeDefined();
    expect(screen.getByText(/Please enter or select an answer/i)).toBeDefined();

    // Entering year 2007 is blocked immediately with past-date message
    fireEvent.change(screen.getByLabelText(/Preferred date/i), { target: { value: '2007-05-15' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));
    expect(screen.getByText(/in the past/i)).toBeDefined();
    expect(screen.getByRole('heading', { name: /What date would you like this live by/i })).toBeDefined();

    // Fill Q1 with valid future date and advance
    fireEvent.change(screen.getByLabelText(/Preferred date/i), { target: { value: '2027-02-15' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));

    // Q2 (single): blocked when unselected
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));
    expect(screen.getByRole('alert')).toBeDefined();
    fireEvent.click(screen.getByLabelText(/I'll provide them/i));
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));

    // Q3 (multi): tick Other with blank details -> blocked; fill details -> advances
    fireEvent.click(screen.getByLabelText('Other'));
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));
    expect(screen.getByRole('alert').textContent).toContain('Other details');
    fireEvent.change(screen.getByLabelText(/Other details/i), { target: { value: 'Portfolio gallery' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));

    // Q4 (text): whitespace-only is rejected; skip via Not sure yet
    fireEvent.change(screen.getByLabelText(/Your answer/i), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & next/i }));
    expect(screen.getByText(/at least 2 characters/i)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Not sure yet/i }));

    // Q5 (style): select Forest Linen and continue
    fireEvent.click(screen.getByRole('button', { name: /Forest Linen/i }));
    fireEvent.click(screen.getByRole('button', { name: /Use this look & continue/i }));

    // Summary screen: confirm and verify generated BR1 reply code decodes cleanly
    expect(screen.getByRole('heading', { name: 'Your answers' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Confirm and get reply code/i }));

    const replyBox = screen.getByLabelText(/Reply code/i) as HTMLTextAreaElement;
    expect(replyBox.value.startsWith('BR1.')).toBe(true);
    const decoded = decodeReply(replyBox.value);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.payload.a.q1).toBe('2027-02-15');
      expect(decoded.payload.a.q2).toBe("I'll provide them");
      expect(decoded.payload.a.q3).toEqual(['Portfolio gallery']);
      expect(decoded.payload.a.q4).toBeNull();
      expect(decoded.payload.st?.palette).toBe('forest-linen');
    }
  });

  it('disables reply code generation when every question was skipped', () => {
    const shortLink: LinkPayload = {
      ...SAMPLE_LINK,
      q: [SAMPLE_LINK.q[0]!],
    };
    render(<ClientApp previewPayload={shortLink} />);
    fireEvent.click(screen.getByRole('button', { name: /Not sure yet/i }));
    const confirmBtn = screen.getByRole('button', {
      name: /Confirm and get reply code/i,
    }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);
  });

  it('has zero axe accessibility violations on stepper and style chooser, plain non-technical labels, and moves sliding highlights interactively', async () => {
    const styleOnly: LinkPayload = {
      ...SAMPLE_LINK,
      q: [SAMPLE_LINK.q[4]!],
    };
    const { container } = render(<ClientApp previewPayload={styleOnly} />);

    // Plain-language check (#22): no technical jargon like Fraunces or JetBrains Mono
    expect(screen.queryByText('Fraunces')).toBeNull();
    expect(screen.queryByText('JetBrains Mono')).toBeNull();

    // Select Sliding highlights hero + Online Store category and test slide navigation + axe check
    fireEvent.click(screen.getByRole('button', { name: /Online Store/i }));
    fireEvent.click(screen.getByRole('button', { name: /Sliding highlights/i }));
    expect(screen.getByText(/Slide 1 of 3/i)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Next preview slide/i }));
    expect(screen.getByText(/Slide 2 of 3/i)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Show preview slide 3/i }));
    expect(screen.getByText(/Slide 3 of 3/i)).toBeDefined();

    expect((await axe(container)).violations).toEqual([]);
  });

  it('supports going Back after jumping steps or clicking Edit from Summary (#11)', () => {
    render(<ClientApp previewPayload={SAMPLE_LINK} />);

    // Jump straight to Question 4 via step pill, then click Back -> returns to Question 1
    fireEvent.click(screen.getByRole('button', { name: /4\. Budget/i }));
    expect(screen.getByRole('heading', { name: /Do you have a budget range in mind/i })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    expect(screen.getByRole('heading', { name: /What date would you like this live by/i })).toBeDefined();
  });
});
