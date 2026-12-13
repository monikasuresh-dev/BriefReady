// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { analyze } from '../analyze';
import type { Finding, Label } from '../types';

interface ExpectedPoint {
  topic: string;
  label: Label;
  quote: string;
  polarity?: Finding['polarity'];
  value?: string;
  minRelated?: number;
}

interface Phase4Case {
  name: string;
  input: string;
  expect: ExpectedPoint[];
  forbidIncludeFeature?: string[];
}

function findMatching(result: ReturnType<typeof analyze>, p: ExpectedPoint): Finding | undefined {
  return result.findings.find(
    (f) =>
      f.topic === p.topic &&
      f.label === p.label &&
      f.quote === p.quote &&
      (p.polarity === undefined || f.polarity === p.polarity) &&
      (p.value === undefined || f.value === p.value),
  );
}

const CASES: Phase4Case[] = [
  // --- Negations (15 cases) ---
  { name: 'no login needed', input: 'No login needed.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'No login needed', polarity: 'exclude', value: 'login' }], forbidIncludeFeature: ['login'] },
  { name: 'without blog', input: 'A website without blog.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'without blog', polarity: 'exclude', value: 'blog' }], forbidIncludeFeature: ['blog'] },
  { name: 'do not need payments', input: 'We do not need payments.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'do not need payments', polarity: 'exclude', value: 'payments' }], forbidIncludeFeature: ['payments'] },
  { name: "don't need newsletter", input: "We don't need newsletter.", expect: [{ topic: 'features', label: 'Confirmed', quote: "don't need newsletter", polarity: 'exclude', value: 'newsletter' }] },
  { name: "doesn't need search", input: "It doesn't need search.", expect: [{ topic: 'features', label: 'Confirmed', quote: "doesn't need search", polarity: 'exclude', value: 'search' }] },
  { name: 'no need for dark mode', input: 'There is no need for dark mode.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'no need for dark mode', polarity: 'exclude', value: 'dark-mode' }] },
  { name: 'skip gallery', input: 'Please skip gallery for now.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'skip gallery', polarity: 'exclude', value: 'gallery' }] },
  { name: 'exclude live chat', input: 'Please exclude live chat.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'exclude live chat', polarity: 'exclude', value: 'live-chat' }] },
  { name: 'excluding booking', input: 'Build the site excluding booking.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'excluding booking', polarity: 'exclude', value: 'booking' }] },
  { name: "won't need chatbot", input: "We won't need chatbot.", expect: [{ topic: 'features', label: 'Confirmed', quote: "won't need chatbot", polarity: 'exclude', value: 'chatbot' }] },
  { name: 'not required checkout', input: 'Not required checkout.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'Not required checkout', polarity: 'exclude', value: 'checkout' }] },
  { name: 'no animations (unknown noun)', input: 'Keep it fast, no animations.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'no animations', polarity: 'exclude' }] },
  { name: 'no popups (unknown noun)', input: 'Please no popups on load.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'no popups on load', polarity: 'exclude' }] },
  { name: 'negation stops at comma', input: 'No login, and add a contact form.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'No login', polarity: 'exclude', value: 'login' }, { topic: 'features', label: 'Confirmed', quote: 'contact form', polarity: 'include', value: 'contact-form' }] },
  { name: 'not sure is not a negation', input: 'Not sure about a blog yet.', expect: [{ topic: 'features', label: 'Unclear', quote: 'blog', value: 'blog' }] },

  // --- Features (32 cases) ---
  { name: 'contact form', input: 'Include a contact form.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'contact form', value: 'contact-form' }] },
  { name: 'online menu', input: 'We need an online menu.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'online menu', value: 'online-menu' }] },
  { name: 'online shop', input: 'Build an online shop.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'online shop', value: 'online-shop' }] },
  { name: 'checkout', input: 'It needs a checkout page.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'checkout', value: 'checkout' }] },
  { name: 'shopping cart', input: 'Add a shopping cart.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'shopping cart', value: 'cart' }] },
  { name: 'online payments', input: 'Accept online payments.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'online payments', value: 'payments' }] },
  { name: 'stripe payments', input: 'Integrate Stripe.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'Stripe', value: 'payments' }] },
  { name: 'login', input: 'Users need login.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'login', value: 'login' }] },
  { name: 'sign up', input: 'Add sign up.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'sign up', value: 'login' }] },
  { name: 'user accounts', input: 'Need user accounts.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'user accounts', value: 'login' }] },
  { name: 'user roles', input: 'Support user roles.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'user roles', value: 'user-roles' }] },
  { name: 'admin dashboard', input: 'Include an admin dashboard.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'admin dashboard', value: 'admin-dashboard' }] },
  { name: 'cms', input: 'We want a CMS.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'CMS', value: 'cms' }] },
  { name: 'blog', input: 'Add a blog.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'blog', value: 'blog' }] },
  { name: 'newsletter', input: 'Add newsletter signup.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'newsletter', value: 'newsletter' }] },
  { name: 'booking', input: 'Customers need booking.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'booking', value: 'booking' }] },
  { name: 'appointments', input: 'Clients book appointments.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'appointments', value: 'booking' }] },
  { name: 'search', input: 'Include site search.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'site search', value: 'search' }] },
  { name: 'gallery', input: 'Show a photo gallery.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'photo gallery', value: 'gallery' }] },
  { name: 'case studies', input: 'Show our case studies.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'case studies', value: 'portfolio-feature' }] },
  { name: 'live chat', input: 'Add live chat.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'live chat', value: 'live-chat' }] },
  { name: 'chatbot', input: 'We want a chatbot.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'chatbot', value: 'chatbot' }] },
  { name: 'notifications', input: 'Send push notifications.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'push notifications', value: 'notifications' }] },
  { name: 'maps', input: 'Embed Google Maps.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'Google Maps', value: 'maps' }] },
  { name: 'multilingual', input: 'Make it multilingual.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'multilingual', value: 'multilingual' }] },
  { name: 'analytics', input: 'Set up Google Analytics.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'Google Analytics', value: 'analytics' }] },
  { name: 'seo', input: 'Include basic SEO.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'SEO', value: 'seo' }] },
  { name: 'social links', input: 'Add social media links.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'social media links', value: 'social-links' }] },
  { name: 'reviews', input: 'Display customer reviews.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'customer reviews', value: 'reviews' }] },
  { name: 'dark mode', input: 'Support dark mode.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'dark mode', value: 'dark-mode' }] },
  { name: 'file upload', input: 'Allow file upload.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'file upload', value: 'file-upload' }] },
  { name: 'api integration', input: 'We need API integration.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'API integration', value: 'api-integration' }] },

  // --- Platforms (6 cases) ---
  { name: 'wordpress', input: 'Build it on WordPress.', expect: [{ topic: 'platform-hosting', label: 'Confirmed', quote: 'WordPress', value: 'WordPress' }] },
  { name: 'shopify', input: 'Use Shopify for the store.', expect: [{ topic: 'platform-hosting', label: 'Confirmed', quote: 'Shopify', value: 'Shopify' }] },
  { name: 'ios and android', input: 'Release on iOS and Android.', expect: [{ topic: 'platform-hosting', label: 'Confirmed', quote: 'iOS', value: 'iOS' }, { topic: 'platform-hosting', label: 'Confirmed', quote: 'Android', value: 'Android' }] },
  { name: 'flutter', input: 'Build with Flutter.', expect: [{ topic: 'platform-hosting', label: 'Confirmed', quote: 'Flutter', value: 'Flutter' }] },
  { name: 'domain', input: 'We have a domain.', expect: [{ topic: 'platform-hosting', label: 'Confirmed', quote: 'domain', value: 'Domain' }] },
  { name: 'hosting', input: 'Set up hosting.', expect: [{ topic: 'platform-hosting', label: 'Confirmed', quote: 'hosting', value: 'Hosting' }] },

  // --- Obligation cues (4 cases) ---
  { name: 'must have loyalty program', input: 'The app must have a loyalty program.', expect: [{ topic: 'features', label: 'Unclear', quote: 'must have a loyalty program' }] },
  { name: 'need to support offline mode', input: 'It will need to support offline mode.', expect: [{ topic: 'features', label: 'Unclear', quote: 'need to support offline mode' }] },
  { name: 'want it to allow tipping', input: 'We want it to allow tipping.', expect: [{ topic: 'features', label: 'Unclear', quote: 'we want it to allow tipping'.replace('we', 'We') }] },
  { name: 'must have known feature does not duplicate as unknown', input: 'The site must have a contact form.', expect: [{ topic: 'features', label: 'Confirmed', quote: 'contact form', value: 'contact-form' }] },

  // --- Responsibilities (8 cases) ---
  { name: 'client provides photos and logo', input: 'I will provide photos and logo.', expect: [{ topic: 'content-owner', label: 'Confirmed', quote: 'I will provide photos and logo', value: 'client' }] },
  { name: 'we will write copy', input: 'We will write the copy.', expect: [{ topic: 'content-owner', label: 'Confirmed', quote: 'We will write the copy', value: 'client' }] },
  { name: 'i have the script', input: 'I have the script ready.', expect: [{ topic: 'footage-script', label: 'Confirmed', quote: 'I have the script', value: 'client' }] },
  { name: 'client provides music', input: 'Client provides music.', expect: [{ topic: 'music-voiceover', label: 'Confirmed', quote: 'Client provides music', value: 'client' }] },
  { name: 'our team will handle domain', input: 'Our team will handle domain.', expect: [{ topic: 'domain-hosting', label: 'Confirmed', quote: 'Our team will handle domain', value: 'client' }] },
  { name: 'developer designs logo', input: 'You will design the logo.', expect: [{ topic: 'content-owner', label: 'Confirmed', quote: 'You will design the logo', value: 'developer' }] },
  { name: 'delegated up to you', input: 'The colours are up to you.', expect: [{ topic: 'responsibility', label: 'Unclear', quote: 'up to you' }] },
  { name: 'delegated your call', input: 'Layout is your call.', expect: [{ topic: 'responsibility', label: 'Unclear', quote: 'your call' }] },

  // --- Hedges (7 cases) ---
  { name: 'maybe a blog', input: 'Add maybe a blog.', expect: [{ topic: 'features', label: 'Unclear', quote: 'blog', value: 'blog', minRelated: 1 }] },
  { name: 'blog if possible', input: 'Include a blog if possible.', expect: [{ topic: 'features', label: 'Unclear', quote: 'blog', value: 'blog', minRelated: 1 }] },
  { name: 'newsletter nice to have', input: 'A newsletter would be nice to have.', expect: [{ topic: 'features', label: 'Unclear', quote: 'newsletter', value: 'newsletter', minRelated: 1 }] },
  { name: 'optional dark mode', input: 'Dark mode is optional.', expect: [{ topic: 'features', label: 'Unclear', quote: 'Dark mode', value: 'dark-mode', minRelated: 1 }] },
  { name: 'hedged page count', input: 'Maybe 5 pages.', expect: [{ topic: 'pages', label: 'Unclear', quote: '5 pages', minRelated: 1 }] },
  { name: 'hedged date', input: 'Launch by 15 January if possible.', expect: [{ topic: 'deadline', label: 'Unclear', quote: '15 January', minRelated: 1 }] },
  { name: 'hedged deliverable', input: 'Perhaps a website.', expect: [{ topic: 'deliverable', label: 'Unclear', quote: 'website', minRelated: 1 }] },

  // --- Conflicts (6 cases) ---
  {
    name: 'contact form, shop and login but no login',
    input: 'We need a contact form, shop and login but no login.',
    expect: [
      { topic: 'scope', label: 'Unclear', quote: 'login', minRelated: 1 },
      { topic: 'features', label: 'Unclear', quote: 'login', polarity: 'include', value: 'login' },
      { topic: 'features', label: 'Unclear', quote: 'no login', polarity: 'exclude', value: 'login' },
    ],
  },
  {
    name: 'no login vs user accounts',
    input: 'No login needed. Users should have user accounts.',
    expect: [
      { topic: 'scope', label: 'Unclear', quote: 'user accounts', minRelated: 1 },
      { topic: 'features', label: 'Unclear', quote: 'No login needed', polarity: 'exclude', value: 'login' },
    ],
  },
  {
    name: 'simple with 3 complex features',
    input: 'Build a simple site with online payments, live chat, admin dashboard.',
    expect: [{ topic: 'scope', label: 'Unclear', quote: 'simple', minRelated: 3 }],
  },
  {
    name: 'conflicting page counts',
    input: 'We need 5 pages. Actually make it 3 pages.',
    expect: [
      { topic: 'scope', label: 'Unclear', quote: '5 pages', minRelated: 1 },
      { topic: 'pages', label: 'Unclear', quote: '5 pages' },
      { topic: 'pages', label: 'Unclear', quote: '3 pages' },
    ],
  },
  {
    name: 'conflicting absolute dates',
    input: 'Launch by 15 January. Actually due 20 February.',
    expect: [
      { topic: 'scope', label: 'Unclear', quote: '15 January', minRelated: 1 },
      { topic: 'deadline', label: 'Unclear', quote: '15 January' },
      { topic: 'deadline', label: 'Unclear', quote: '20 February' },
    ],
  },
  {
    name: 'repeated feature groups into related',
    input: 'Add a blog on home. Also link the blog in footer.',
    expect: [{ topic: 'features', label: 'Confirmed', quote: 'blog', value: 'blog', minRelated: 1 }],
  },

  // --- Multilingual + Acceptance Samples (4 cases) ---
  {
    name: 'tamil around english keywords',
    input: 'வணக்கம், we need a contact form and blog.',
    expect: [
      { topic: 'features', label: 'Confirmed', quote: 'contact form', value: 'contact-form' },
      { topic: 'features', label: 'Confirmed', quote: 'blog', value: 'blog' },
    ],
  },
  {
    name: 'hindi around english keywords',
    input: 'नमस्ते, we need online payments and search.',
    expect: [
      { topic: 'features', label: 'Confirmed', quote: 'online payments', value: 'payments' },
      { topic: 'features', label: 'Confirmed', quote: 'search', value: 'search' },
    ],
  },
  {
    name: 'bakery sample (full phase 4)',
    input:
      'We need a clean 5-page bakery website with an online menu and contact form by 15 January. No login needed. I will provide photos and logo.',
    expect: [
      { topic: 'deliverable', label: 'Confirmed', quote: 'website', value: 'website' },
      { topic: 'style', label: 'Unclear', quote: 'clean' },
      { topic: 'pages', label: 'Confirmed', quote: '5-page', value: '5 pages' },
      { topic: 'features', label: 'Confirmed', quote: 'online menu', value: 'online-menu' },
      { topic: 'features', label: 'Confirmed', quote: 'contact form', value: 'contact-form' },
      { topic: 'deadline', label: 'Confirmed', quote: '15 January', value: '15 January' },
      { topic: 'features', label: 'Confirmed', quote: 'No login needed', polarity: 'exclude', value: 'login' },
      { topic: 'content-owner', label: 'Confirmed', quote: 'I will provide photos and logo', value: 'client' },
    ],
    forbidIncludeFeature: ['login'],
  },
  {
    name: 'conflicting app sample (phase 4 acceptance)',
    input:
      'Can you build a simple mobile app ASAP with user accounts, live chat, online payments, admin dashboard, and blog?',
    expect: [
      { topic: 'deliverable', label: 'Confirmed', quote: 'mobile app', value: 'mobile app' },
      { topic: 'deadline', label: 'Unclear', quote: 'ASAP' },
      { topic: 'scope', label: 'Unclear', quote: 'simple', minRelated: 3 },
    ],
  },
];

describe('matchers: phase 4 (negations, features, responsibilities, hedges, conflicts)', () => {
  it('has at least 80 table-driven cases', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(80);
  });

  for (const tc of CASES) {
    it(tc.name, () => {
      const result = analyze(tc.input);
      expect(result.guard.failed).toBe(0);
      for (const expected of tc.expect) {
        const found = findMatching(result, expected);
        expect(found, `missing finding ${expected.topic}:${expected.label}:${expected.quote}`).toBeDefined();
        expect(found?.verified).toBe(true);
        expect(tc.input.slice(found!.start, found!.end)).toBe(found!.quote);
        if (expected.minRelated !== undefined) {
          expect(found!.related.length).toBeGreaterThanOrEqual(expected.minRelated);
        }
      }
      for (const forbidden of tc.forbidIncludeFeature ?? []) {
        const bad = result.findings.find(
          (f) => f.topic === 'features' && f.polarity === 'include' && f.value === forbidden,
        );
        expect(bad, `forbidden include feature ${forbidden}`).toBeUndefined();
      }
    });
  }

  it('fast-check: never throws, all quotes verified, deterministic', () => {
    const tokens = [
      'website', 'mobile app', 'simple', 'login', 'no login needed', 'blog', 'online payments',
      'live chat', 'admin dashboard', 'maybe', 'I will provide photos', 'up to you',
      'must have a custom sync', '5 pages', '3 pages', '15 January', 'ASAP', '\n', ' ',
    ];
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...tokens), { minLength: 0, maxLength: 25 }), (parts) => {
        const text = parts.join(' ');
        const r1 = analyze(text);
        const r2 = analyze(text);
        expect(r1).toEqual(r2);
        expect(r1.guard.failed).toBe(0);
      }),
      { numRuns: 100 },
    );
  });
});
