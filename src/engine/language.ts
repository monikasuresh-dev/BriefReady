import englishData from '../rules/english-words.json';
import { tokenize } from './normalize';
import { expectArray, expectRecord, expectString } from './rules';
import type { Notice } from './types';

const ENGLISH_WORDS: ReadonlySet<string> = new Set(
  expectArray(expectRecord(englishData, 'english-words.json').words, 'english-words.json words').map((word) =>
    expectString(word, 'english-words.json word').toLowerCase(),
  ),
);

const MIN_WORDS = 3;
const MIN_CHARACTERS = 10;
const MIN_LATIN_SHARE = 0.6;
const MIN_WORDS_FOR_ENGLISH_CHECK = 12;
const MIN_ENGLISH_SHARE = 0.08;

export const TOO_SHORT_MESSAGE =
  'This request is very short, so there is little to review. Add more detail for a better result.';
export const UNSUPPORTED_MESSAGE =
  'This text does not look like English, so the review may miss things. BriefReady works best with English.';
export const NO_TEXT_MESSAGE =
  'This input has almost no readable text to review. Try pasting the full message.';
export const TRUNCATED_MESSAGE =
  'This request was very long, so only the first 50,000 characters were reviewed.';

interface LetterCounts {
  letters: number;
  latin: number;
  nonSpace: number;
}

function countLetters(text: string): LetterCounts {
  const counts: LetterCounts = { letters: 0, latin: 0, nonSpace: 0 };
  for (const char of text) {
    if (/\s/u.test(char)) continue;
    counts.nonSpace++;
    if (/\p{L}/u.test(char)) {
      counts.letters++;
      if (/\p{Script=Latin}/u.test(char)) counts.latin++;
    }
  }
  return counts;
}

/** Notices about the input itself: too short, or not English. Pure and deterministic. */
export function languageNotices(text: string): Notice[] {
  const notices: Notice[] = [];
  const tokens = tokenize(text);
  if (tokens.length < MIN_WORDS || text.trim().length < MIN_CHARACTERS) {
    notices.push({ code: 'too-short', message: TOO_SHORT_MESSAGE });
  }

  const { letters, latin, nonSpace } = countLetters(text);
  if (nonSpace > 0 && letters === 0) {
    notices.push({ code: 'unsupported-language', message: NO_TEXT_MESSAGE });
    return notices;
  }
  if (letters > 0 && latin / letters < MIN_LATIN_SHARE) {
    notices.push({ code: 'unsupported-language', message: UNSUPPORTED_MESSAGE });
    return notices;
  }
  if (tokens.length >= MIN_WORDS_FOR_ENGLISH_CHECK) {
    const english = tokens.filter((token) => ENGLISH_WORDS.has(token.text.toLowerCase())).length;
    if (english / tokens.length < MIN_ENGLISH_SHARE) {
      notices.push({ code: 'unsupported-language', message: UNSUPPORTED_MESSAGE });
    }
  }
  return notices;
}
