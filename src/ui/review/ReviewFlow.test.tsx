import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import App from '../../App';

describe('Main review & draft UI flow', () => {
  it('blocks too-short input in Composer with gentle prompt, then reviews a sample and edits brief', async () => {
    window.location.hash = '';
    const { container } = render(<App />);

    // Type 1 word -> gentle prompt, stays on intro
    const textarea = screen.getByLabelText(/Client project request/i);
    fireEvent.change(textarea, { target: { value: 'Hi' } });
    fireEvent.click(screen.getByRole('button', { name: /Review request/i }));
    expect(screen.getAllByText(/Add a little more detail/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: "Let's make it clear." })).toBeDefined();

    // Click bakery sample -> opens Review screen
    fireEvent.click(screen.getByRole('button', { name: /A bakery website/i }));
    expect(screen.getByRole('heading', { name: 'Request review' })).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Get the missing details from your client' })).toBeDefined();
    expect(screen.getByRole('button', { name: /Create client link/i })).toBeDefined();

    // Edit Pages field -> flips to Edited by you, then Reset restores
    const pagesField = screen.getByLabelText('Pages') as HTMLInputElement;
    expect(pagesField.value).toBe('5 pages');
    fireEvent.change(pagesField, { target: { value: 'Home, Menu, Contact' } });
    expect(screen.getByText('Edited by you')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Reset to generated/i }));
    expect((screen.getByLabelText('Pages') as HTMLInputElement).value).toBe('5 pages');

    // Axe check on full Review + Draft two-pane screen
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /Create client link/i }));
    expect(screen.getByRole('heading', { name: 'Client clarification link' })).toBeDefined();
  });
});
