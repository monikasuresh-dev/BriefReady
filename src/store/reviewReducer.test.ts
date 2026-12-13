// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { INITIAL_REVIEW_STATE, reviewReducer } from './reviewReducer';

describe('reviewReducer', () => {
  it('autosave is off by default', () => {
    expect(INITIAL_REVIEW_STATE.autosave).toBe(false);
  });

  it('tracks edits, resets a single edit, and resets all', () => {
    let state = reviewReducer(INITIAL_REVIEW_STATE, { type: 'SUBMIT_REQUEST', request: 'Build a website.' });
    expect(state.reviewSeq).toBe(1);

    state = reviewReducer(state, { type: 'SET_EDIT', key: 'pages', value: 'Home, About' });
    expect(state.edits.pages).toBe('Home, About');

    state = reviewReducer(state, { type: 'RESET_EDIT', key: 'pages' });
    expect(state.edits.pages).toBeUndefined();

    state = reviewReducer(state, { type: 'TOGGLE_TICK', id: 'chk:1' });
    expect(state.ticks['chk:1']).toBe(true);

    state = reviewReducer(state, { type: 'RESET_ALL' });
    expect(state.request).toBe('');
    expect(state.edits).toEqual({});
    expect(state.ticks).toEqual({});
  });
});
