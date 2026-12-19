import { describe, expect, it } from 'vitest';
import app from '../../rules/checklists/app.json';
import branding from '../../rules/checklists/branding.json';
import general from '../../rules/checklists/general.json';
import video from '../../rules/checklists/video.json';
import website from '../../rules/checklists/website.json';
import writing from '../../rules/checklists/writing.json';
import { clarificationFor } from './validate';

type Checklist = { decisions: { id: string }[] };

// Topics the client answers by choosing from a list or picking a look, never by typing.
const CHOSEN_NOT_TYPED = new Set(['deadline', 'pages', 'features', 'content-owner', 'done-approval', 'platform-hosting', 'style']);
const WRITTEN_TOPICS = [
  ...new Set(
    ([app, branding, general, video, website, writing] as Checklist[])
      .flatMap((checklist) => checklist.decisions.map((d) => d.id))
      .filter((id) => !CHOSEN_NOT_TYPED.has(id)),
  ),
].sort();

const RANDOM_WORDS = ['banana purple elephant', 'blue sky mango', 'hello there friend', 'asdf qwer zxcv'];

describe('a written answer has to answer the question', () => {
  it('covers every written-answer topic in the checklists', () => {
    expect(WRITTEN_TOPICS.length).toBeGreaterThanOrEqual(20);
  });

  describe.each(WRITTEN_TOPICS)('%s', (topic) => {
    it.each(RANDOM_WORDS)('asks again when the answer is %j', (words) => {
      expect(clarificationFor(topic, words)).not.toBeNull();
    });

    it.each(['', '   ', 'idk', 'n/a', 'whatever', 'aaaaaaaa', 'jhgfdsa'])('asks again when the answer is %j', (words) => {
      expect(clarificationFor(topic, words)).not.toBeNull();
    });
  });

  it.each([
    ['audience', 'Local families and tourists'],
    ['audience', 'Gen Z'],
    ['audience', 'people over 40'],
    ['tone', 'friendly and warm'],
    ['tone', 'Formal'],
    ['platforms', 'iOS and Android'],
    ['platforms', 'both'],
    ['accounts-login', 'yes, with email'],
    ['accounts-login', 'No login needed'],
    ['launch-route', 'Yes please'],
    ['design-supplied', 'We have Figma designs'],
    ['data-backend', 'No, please build it'],
    ['third-party', 'Razorpay and Google Maps'],
    ['third-party', 'none'],
    ['usage', 'print and packaging'],
    ['topic', 'How our bakery uses local flour'],
    ['style-references', 'Nike and Apple'],
    ['style-references', 'https://stripe.com'],
    ['user-roles', 'Customers order, shop owners manage menus'],
    ['who-provides', 'I will give photos and the logo'],
    ['approval', 'My manager'],
    ['deliverables', 'A website and 3 logo files'],
    ['core-features', 'sign up, book a slot and pay online'],
    ['sources', 'I will share notes'],
    ['length', '60 seconds'],
    ['budget', '80000 rupees'],
    ['budget', '5 lakh'],
    ['devices', 'both phone and desktop'],
    ['revisions', '3 rounds'],
  ])('accepts a real answer for %s: %j', (topic, answer) => {
    expect(clarificationFor(topic, answer)).toBeNull();
  });

  it('accepts answers written in other scripts, which an English word list cannot judge', () => {
    expect(clarificationFor('audience', 'மாணவர்கள் மற்றும் பெற்றோர்')).toBeNull();
    expect(clarificationFor('tone', 'नमस्ते दोस्ताना')).toBeNull();
    expect(clarificationFor('budget', '八万')).toBeNull();
  });

  it('does not mistake a link for gibberish', () => {
    expect(clarificationFor('style-references', 'https://stripe.com')).toBeNull();
    expect(clarificationFor('sources', 'www.example.com/notes')).toBeNull();
  });

  it('never throws for a topic named like a built-in property', () => {
    for (const topic of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf']) {
      expect(() => clarificationFor(topic, 'a real answer')).not.toThrow();
      expect(clarificationFor(topic, 'a real answer')).toBeNull();
    }
  });

  it('still treats the old matcher topic names as the same questions', () => {
    expect(clarificationFor('video-length', 'banana purple elephant')).not.toBeNull();
    expect(clarificationFor('video-length', '90 seconds')).toBeNull();
  });
});
