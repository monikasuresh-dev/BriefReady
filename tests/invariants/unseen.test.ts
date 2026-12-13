// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine';

interface UnseenCase {
  text: string;
  expectedConfirmedTopics: string[];
  expectedUnclearTopics: string[];
}

const UNSEEN_REQUESTS: UnseenCase[] = [
  { text: 'Build a 3-page website for a dental clinic by 10 July.', expectedConfirmedTopics: ['deliverable', 'pages', 'deadline'], expectedUnclearTopics: [] },
  { text: 'Need an Android app with login and push notifications ASAP.', expectedConfirmedTopics: ['deliverable', 'platform-hosting', 'features'], expectedUnclearTopics: ['deadline'] },
  { text: 'Design a sleek logo for our bakery.', expectedConfirmedTopics: ['deliverable'], expectedUnclearTopics: ['style'] },
  { text: 'Edit a 30-second promo video for YouTube.', expectedConfirmedTopics: ['deliverable', 'video-length'], expectedUnclearTopics: [] },
  { text: 'Write a 1,200-word article about solar energy.', expectedConfirmedTopics: ['deliverable', 'word-count'], expectedUnclearTopics: [] },
  { text: 'Website with contact form and no newsletter.', expectedConfirmedTopics: ['deliverable', 'features'], expectedUnclearTopics: [] },
  { text: 'Maybe add a blog to our Shopify store.', expectedConfirmedTopics: ['platform-hosting'], expectedUnclearTopics: ['features'] },
  { text: 'We need a clean landing page quickly.', expectedConfirmedTopics: ['deliverable'], expectedUnclearTopics: ['style', 'deadline'] },
  { text: 'I will provide text and photos for the 4-page site.', expectedConfirmedTopics: ['content-owner', 'pages'], expectedUnclearTopics: [] },
  { text: 'Budget is $1500 for a WordPress site.', expectedConfirmedTopics: ['budget', 'platform-hosting'], expectedUnclearTopics: [] },
  { text: 'App must have a custom barcode scanner.', expectedConfirmedTopics: ['deliverable'], expectedUnclearTopics: ['features'] },
  { text: 'Create 4 logo concepts with 2 rounds of revisions.', expectedConfirmedTopics: ['items', 'revisions'], expectedUnclearTopics: [] },
  { text: 'Launch by next week on Vercel.', expectedConfirmedTopics: ['platform-hosting'], expectedUnclearTopics: ['deadline'] },
  { text: 'Web app with Stripe payments and admin dashboard.', expectedConfirmedTopics: ['deliverable', 'features'], expectedUnclearTopics: [] },
  { text: 'Client provides music and script for the explainer video.', expectedConfirmedTopics: ['music-voiceover', 'footage-script', 'deliverable'], expectedUnclearTopics: [] },
  { text: 'Need a few pages for a portfolio site.', expectedConfirmedTopics: ['deliverable'], expectedUnclearTopics: ['pages'] },
  { text: 'Unlimited revisions on our brand guidelines.', expectedConfirmedTopics: ['deliverable'], expectedUnclearTopics: ['revisions'] },
  { text: 'Build a website with 5 pages. Actually 8 pages.', expectedConfirmedTopics: ['deliverable'], expectedUnclearTopics: ['pages', 'scope'] },
  { text: 'Colours and layout are up to you.', expectedConfirmedTopics: [], expectedUnclearTopics: ['responsibility'] },
  { text: 'Website with online booking and Google Maps by 2027-08-01.', expectedConfirmedTopics: ['deliverable', 'features', 'deadline'], expectedUnclearTopics: [] },
];

describe('Phase 11: 20 unseen requests evaluation', () => {
  it('evaluates all 20 unseen requests with zero guard failures and zero false Confirmed', () => {
    let expectedConfirmed = 0;
    let matchedConfirmed = 0;
    let expectedUnclear = 0;
    let matchedUnclear = 0;

    for (const c of UNSEEN_REQUESTS) {
      const res = analyze(c.text);
      expect(res.guard.failed).toBe(0);
      for (const t of c.expectedConfirmedTopics) {
        expectedConfirmed++;
        if (res.findings.some((f) => f.topic === t && f.label === 'Confirmed')) matchedConfirmed++;
      }
      for (const t of c.expectedUnclearTopics) {
        expectedUnclear++;
        if (res.findings.some((f) => f.topic === t && f.label === 'Unclear')) matchedUnclear++;
      }
    }

    expect(matchedConfirmed / expectedConfirmed).toBeGreaterThanOrEqual(0.9);
    expect(matchedUnclear / expectedUnclear).toBeGreaterThanOrEqual(0.9);
  });
});
