import { createContext, useContext, useReducer } from 'react';
import type { Dispatch, ReactNode } from 'react';
import { INITIAL_REVIEW_STATE, reviewReducer } from './reviewReducer';
import type { ReviewAction, ReviewState } from './reviewReducer';

interface ReviewContextValue {
  state: ReviewState;
  dispatch: Dispatch<ReviewAction>;
}

const ReviewContext = createContext<ReviewContextValue | null>(null);

export function ReviewProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reviewReducer, INITIAL_REVIEW_STATE);
  return <ReviewContext.Provider value={{ state, dispatch }}>{children}</ReviewContext.Provider>;
}

export function useReviewStore(): ReviewContextValue {
  const ctx = useContext(ReviewContext);
  if (!ctx) throw new Error('useReviewStore must be used inside ReviewProvider');
  return ctx;
}
