import projectTypeData from '../rules/project-types.json';
import { foldForMatching } from './normalize';
import { compilePattern, expectArray, expectNumber, expectRecord, expectString } from './rules';
import { PROJECT_TYPES } from './types';
import type { ProjectType } from './types';

interface Keyword {
  weight: number;
  pattern: RegExp;
}

interface ProjectTypeRules {
  minScore: number;
  maxCount: number;
  keywords: Record<ProjectType, Keyword[]>;
}

/**
 * Turns a keyword such as "voice-over" or "web site" into a whole-word pattern that tolerates a plural s.
 * A space or hyphen in the keyword needs a real separator, so "web site" never matches "website" and the
 * two separate keywords are not counted twice.
 */
export function keywordPattern(term: string): string {
  const escaped = term
    .trim()
    .replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
    .replace(/[\s-]+/g, '[\\s-]+');
  return `(?<![\\p{L}\\p{N}])${escaped}s?(?![\\p{L}\\p{N}])`;
}

function loadRules(raw: unknown): ProjectTypeRules {
  const data = expectRecord(raw, 'project-types.json');
  const types = expectRecord(data.types, 'project-types.json types');
  const keywords = {} as Record<ProjectType, Keyword[]>;
  for (const type of PROJECT_TYPES) {
    keywords[type] = expectArray(types[type], `project-types.json types.${type}`).map((entry) => {
      const item = expectRecord(entry, `project-types.json ${type} keyword`);
      const id = expectString(item.id, `project-types.json ${type} id`);
      return {
        weight: expectNumber(item.weight, `${id} weight`),
        pattern: compilePattern(keywordPattern(expectString(item.term, `${id} term`)), id),
      };
    });
  }
  return {
    minScore: expectNumber(data.minScore, 'project-types.json minScore'),
    maxCount: expectNumber(data.maxCountPerKeyword, 'project-types.json maxCountPerKeyword'),
    keywords,
  };
}

const RULES = loadRules(projectTypeData);

export interface ProjectTypeResult {
  type: ProjectType;
  scores: Record<ProjectType, number>;
  overridden: boolean;
}

interface Scored {
  score: number;
  firstIndex: number;
}

function scoreType(folded: string, keywords: Keyword[]): Scored {
  let score = 0;
  let firstIndex = Number.POSITIVE_INFINITY;
  for (const keyword of keywords) {
    let count = 0;
    for (const match of folded.matchAll(keyword.pattern)) {
      count++;
      firstIndex = Math.min(firstIndex, match.index);
      if (count >= RULES.maxCount) break;
    }
    score += count * keyword.weight;
  }
  return { score, firstIndex };
}

/**
 * Weighted keyword scorer. Each keyword counts at most 3 times. A total below the minimum score gives
 * `general`. A tie goes to the type whose keyword appears first in the text.
 */
export function detectProjectType(text: string, override?: ProjectType): ProjectTypeResult {
  const folded = foldForMatching(text);
  const scores = {} as Record<ProjectType, number>;
  let best: ProjectType = 'general';
  let bestScored: Scored = { score: 0, firstIndex: Number.POSITIVE_INFINITY };

  for (const type of PROJECT_TYPES) {
    const scored = scoreType(folded, RULES.keywords[type]);
    scores[type] = scored.score;
    const wins =
      scored.score > bestScored.score ||
      (scored.score === bestScored.score && scored.score > 0 && scored.firstIndex < bestScored.firstIndex);
    if (wins) {
      best = type;
      bestScored = scored;
    }
  }

  if (override) return { type: override, scores, overridden: true };
  return { type: bestScored.score >= RULES.minScore ? best : 'general', scores, overridden: false };
}
