import type { Label, ProjectType } from '../engine';

export type FilterOption = 'All' | Label;

export interface ReviewState {
  input: string;
  request: string;
  reviewSeq: number;
  typeOverride?: ProjectType;
  filter: FilterOption;
  edits: Record<string, string>;
  ticks: Record<string, boolean>;
  autosave: boolean;
}

export const INITIAL_REVIEW_STATE: ReviewState = {
  input: '',
  request: '',
  reviewSeq: 0,
  typeOverride: undefined,
  filter: 'All',
  edits: {},
  ticks: {},
  autosave: false,
};

export type ReviewAction =
  | { type: 'SET_INPUT'; input: string }
  | { type: 'SUBMIT_REQUEST'; request: string }
  | { type: 'SET_TYPE_OVERRIDE'; projectType?: ProjectType }
  | { type: 'SET_FILTER'; filter: FilterOption }
  | { type: 'SET_EDIT'; key: string; value: string }
  | { type: 'RESET_EDIT'; key: string }
  | { type: 'TOGGLE_TICK'; id: string }
  | { type: 'SET_AUTOSAVE'; enabled: boolean }
  | { type: 'RESTORE_DRAFT'; draft: Partial<ReviewState> }
  | { type: 'RESET_ALL' };

export function reviewReducer(state: ReviewState, action: ReviewAction): ReviewState {
  switch (action.type) {
    case 'SET_INPUT':
      return { ...state, input: action.input };
    case 'SUBMIT_REQUEST': {
      const same = action.request === state.request;
      return {
        ...state,
        input: action.request,
        request: action.request,
        reviewSeq: state.reviewSeq + 1,
        typeOverride: same ? state.typeOverride : undefined,
        filter: same ? state.filter : 'All',
        edits: same ? state.edits : {},
        ticks: same ? state.ticks : {},
      };
    }
    case 'SET_TYPE_OVERRIDE':
      return { ...state, typeOverride: action.projectType };
    case 'SET_FILTER':
      return { ...state, filter: action.filter };
    case 'SET_EDIT':
      return { ...state, edits: { ...state.edits, [action.key]: action.value } };
    case 'RESET_EDIT': {
      const next = { ...state.edits };
      delete next[action.key];
      return { ...state, edits: next };
    }
    case 'TOGGLE_TICK':
      return { ...state, ticks: { ...state.ticks, [action.id]: !state.ticks[action.id] } };
    case 'SET_AUTOSAVE':
      return { ...state, autosave: action.enabled };
    case 'RESTORE_DRAFT':
      return {
        ...state,
        input: action.draft.input ?? '',
        request: action.draft.input ?? '',
        reviewSeq: action.draft.input ? state.reviewSeq + 1 : state.reviewSeq,
        typeOverride: action.draft.typeOverride,
        edits: action.draft.edits ?? {},
        ticks: action.draft.ticks ?? {},
        autosave: true,
      };
    case 'RESET_ALL':
      return { ...INITIAL_REVIEW_STATE, autosave: state.autosave };
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}
