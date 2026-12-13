import { conflicts } from './conflicts';
import { dates } from './dates';
import { deliverables } from './deliverables';
import { features } from './features';
import { hedges } from './hedges';
import { negations } from './negations';
import { quantities } from './quantities';
import { responsibilities } from './responsibilities';
import type { Matcher } from './types';
import { vagueTerms } from './vagueTerms';

// The matchers, in the fixed order of A5 step 4: negations, deliverables, quantities, dates, features,
// responsibilities, vague terms, hedges, conflicts.
export const MATCHERS: readonly Matcher[] = [
  negations,
  deliverables,
  quantities,
  dates,
  features,
  responsibilities,
  vagueTerms,
  hedges,
  conflicts,
];
export type { MatchContext, Matcher } from './types';
