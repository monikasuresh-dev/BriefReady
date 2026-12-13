import type { Segment } from '../segment';
import type { Finding, ProjectType } from '../types';

// What a matcher receives. `folded` has the same length as `text`, so any offset found in it is valid
// in `text`. `prior` holds the findings of the matchers that ran before this one (fixed order, A5 step 4).
export interface MatchContext {
  text: string;
  folded: string;
  segments: readonly Segment[];
  projectType: ProjectType;
  prior: readonly Finding[];
}

export type Matcher = (context: MatchContext) => Finding[];
