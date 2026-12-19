import { useEffect, useState } from 'react';
import { STYLE_CATALOGUE } from '../../link/payload';
import type { StyleChoice } from '../../link/payload';

export type PreviewCategory = 'bakery' | 'shop' | 'business' | 'tech' | 'portfolio';

export interface PreviewCategoryMeta {
  id: PreviewCategory;
  label: string;
  brand: string;
  domain: string;
  navLinks: readonly [string, string, string];
  textHeroTag: string;
  textHeroHeadline: string;
  textHeroSub: string;
  singleHeroTag: string;
  singleHeroHeadline: string;
  singleHeroCta: string;
  slides: readonly [
    { tag: string; headline: string; cta: string; scene: 0 },
    { tag: string; headline: string; cta: string; scene: 1 },
    { tag: string; headline: string; cta: string; scene: 2 },
  ];
  cards: readonly [
    { title: string; subtitle: string; badge: string },
    { title: string; subtitle: string; badge: string },
    { title: string; subtitle: string; badge: string },
  ];
  rows: readonly [string, string, string];
  stories: readonly [
    { title: string; desc: string },
    { title: string; desc: string },
  ];
}

export const PREVIEW_CATEGORIES: readonly [PreviewCategoryMeta, ...PreviewCategoryMeta[]] = [
  {
    id: 'bakery',
    label: 'Bakery & Cafe',
    brand: 'Golden Crumb',
    domain: 'goldencrumb.shop',
    navLinks: ['Menu', 'Cakes', 'Order'],
    textHeroTag: 'Baked fresh at 6am',
    textHeroHeadline: 'Warm sourdough, flaky pastries & neighborhood coffee.',
    textHeroSub: 'Pre-order custom cakes online or stop by our corner bakery.',
    singleHeroTag: 'Morning Bake',
    singleHeroHeadline: 'Hand-rolled butter croissants & artisan loaves daily',
    singleHeroCta: 'See today’s menu',
    slides: [
      { tag: 'Fresh Pastries', headline: 'Flaky butter croissants & warm sourdough loaves', cta: 'Order pickup', scene: 0 },
      { tag: 'Custom Cakes', headline: 'Seasonal berry tarts & celebration cakes made to order', cta: 'View cakes', scene: 1 },
      { tag: 'Visit Our Cafe', headline: 'Sunny corner tables, espresso & weekend brunch', cta: 'Find our hours', scene: 2 },
    ],
    cards: [
      { title: 'Artisan Croissants', subtitle: 'Baked golden every morning', badge: '$4.50' },
      { title: 'Country Sourdough', subtitle: '24-hour natural fermentation', badge: '$9.00' },
      { title: 'Celebration Cakes', subtitle: 'Custom flavors & lettering', badge: 'From $42' },
    ],
    rows: ['Morning Pastry & Bread Menu', 'Custom Cake Pre-Orders (48h notice)', 'Catering Boxes for Office & Events'],
    stories: [
      { title: 'Stone-milled local flour', desc: 'Slow-fermented dough baked in small batches.' },
      { title: 'Roasted espresso bar', desc: 'Single-origin coffee paired with warm pastries.' },
    ],
  },
  {
    id: 'shop',
    label: 'Online Store',
    brand: 'Northwind Goods',
    domain: 'northwind.store',
    navLinks: ['Shop', 'New In', 'Cart (2)'],
    textHeroTag: 'New Season Collection',
    textHeroHeadline: 'Everyday travel bags & homeware built to last.',
    textHeroSub: 'Free 2-day shipping and easy 30-day returns on every order.',
    singleHeroTag: 'Bestseller',
    singleHeroHeadline: 'Weatherproof canvas weekender bags & timeless essentials',
    singleHeroCta: 'Shop collection',
    slides: [
      { tag: 'New Arrivals', headline: 'Handcrafted leather & canvas travel bags', cta: 'Shop bags', scene: 0 },
      { tag: 'Home & Living', headline: 'Small-batch ceramics and soft merino throws', cta: 'Explore home', scene: 1 },
      { tag: 'Gift Ready', headline: 'Signature gift wrapping & tracked express delivery', cta: 'Send a gift', scene: 2 },
    ],
    cards: [
      { title: 'Canvas Weekender', subtitle: '★★★★★ (128 reviews)', badge: '$148' },
      { title: 'Stoneware Mug Set', subtitle: '★★★★★ (94 reviews)', badge: '$36' },
      { title: 'Minimalist Watch', subtitle: '★★★★★ (62 reviews)', badge: '$185' },
    ],
    rows: ['New Arrivals · Spring & Summer', 'Bestsellers · Top Rated by Customers', 'Gift Cards & Express Delivery'],
    stories: [
      { title: 'Crafted for daily carry', desc: 'Water-resistant organic canvas with brass hardware.' },
      { title: 'Fast, plastic-free shipping', desc: 'Packed in recycled kraft boxes straight to your door.' },
    ],
  },
  {
    id: 'business',
    label: 'Business & Service',
    brand: 'Harbor & Pine',
    domain: 'harborpine.co',
    navLinks: ['Services', 'About', 'Book Call'],
    textHeroTag: 'Trusted Local Partners',
    textHeroHeadline: 'Clear advice and dependable results for growing businesses.',
    textHeroSub: 'Straightforward packages, weekly updates, and zero guesswork.',
    singleHeroTag: 'How We Help',
    singleHeroHeadline: 'Modern planning & hands-on support tailored to your team',
    singleHeroCta: 'Book a free call',
    slides: [
      { tag: 'Dedicated Team', headline: 'Practical strategy & hands-on project delivery', cta: 'Our services', scene: 0 },
      { tag: 'Clear Roadmap', headline: 'Transparent milestones with upfront fixed pricing', cta: 'See packages', scene: 1 },
      { tag: 'Easy Booking', headline: 'Schedule a 20-minute intro chat at your convenience', cta: 'Pick a time', scene: 2 },
    ],
    cards: [
      { title: 'Clear Fixed Pricing', subtitle: 'Know the full cost upfront', badge: 'Step 01' },
      { title: 'Dedicated Specialist', subtitle: 'One friendly point of contact', badge: 'Step 02' },
      { title: 'On-Time Delivery', subtitle: 'Weekly progress check-ins', badge: 'Step 03' },
    ],
    rows: ['01 · Free Initial Consultation', '02 · Tailored Action Plan & Quote', '03 · Ongoing Support & Check-ins'],
    stories: [
      { title: 'Built around your schedule', desc: 'Clear communication without complicated jargon.' },
      { title: 'Proven client results', desc: 'Over 120 local businesses supported end to end.' },
    ],
  },
  {
    id: 'tech',
    label: 'App & Software',
    brand: 'PulseFlow',
    domain: 'pulseflow.app',
    navLinks: ['Features', 'Pricing', 'Sign In'],
    textHeroTag: 'Web, iOS & Android',
    textHeroHeadline: 'Keep orders, bookings, and team tasks in one calm place.',
    textHeroSub: 'Works seamlessly across phone, tablet, and computer.',
    singleHeroTag: 'Live Dashboard',
    singleHeroHeadline: 'Track daily sales, bookings & customer updates in real time',
    singleHeroCta: 'Try live demo',
    slides: [
      { tag: 'Live Overview', headline: 'Real-time sales charts & instant booking alerts', cta: 'See dashboard', scene: 0 },
      { tag: 'Mobile & Web', headline: 'Synced automatically across Android, iOS & desktop', cta: 'Download app', scene: 1 },
      { tag: 'Safe Payments', headline: 'Built-in checkout, invoices & customer accounts', cta: 'Explore tools', scene: 2 },
    ],
    cards: [
      { title: 'Phone & Computer', subtitle: 'iOS, Android & web app', badge: 'Synced' },
      { title: 'Instant Alerts', subtitle: 'Know the moment orders arrive', badge: 'Live' },
      { title: 'Secure Accounts', subtitle: 'Easy login for staff & clients', badge: 'Protected' },
    ],
    rows: ['Live Orders & Customer Dashboard', 'One-Tap Mobile Payments & Receipts', 'Staff Roles & Daily Summary Reports'],
    stories: [
      { title: 'Everything synced on the go', desc: 'Check bookings from your phone or office screen.' },
      { title: 'Simple for your whole team', desc: 'Clean screens anyone can learn in five minutes.' },
    ],
  },
  {
    id: 'portfolio',
    label: 'Portfolio & Studio',
    brand: 'Studio Mira',
    domain: 'studiomira.art',
    navLinks: ['Projects', 'Journal', 'Inquire'],
    textHeroTag: ' Design & Photography',
    textHeroHeadline: 'Visual stories, spaces, and brand identities with warmth.',
    textHeroSub: 'Selected commissions and exhibitions from 2022 to today.',
    singleHeroTag: 'Featured Work',
    singleHeroHeadline: 'Sunlit interiors, editorial photography & thoughtful branding',
    singleHeroCta: 'Browse gallery',
    slides: [
      { tag: 'Selected Works', headline: 'Framed architectural & editorial photography series', cta: 'View gallery', scene: 0 },
      { tag: 'Brand Craft', headline: 'Tactile print, packaging & warm colour palettes', cta: 'See case study', scene: 1 },
      { tag: 'Commissions', headline: 'Available for new creative projects this season', cta: 'Get in touch', scene: 2 },
    ],
    cards: [
      { title: 'Interior Stories', subtitle: '14 architectural shoots', badge: '2026' },
      { title: 'Brand Identities', subtitle: 'Logos, print & packaging', badge: '18 works' },
      { title: 'Portrait Series', subtitle: 'Natural light studio sessions', badge: 'Featured' },
    ],
    rows: ['Selected Photography & Architecture', 'Brand Identity & Packaging Case Studies', 'Press, Exhibitions & Booking Inquiries'],
    stories: [
      { title: 'Natural light & honest texture', desc: 'Large imagery that lets every project breathe.' },
      { title: 'Curated project walkthroughs', desc: 'Before-and-after stories told clearly.' },
    ],
  },
] as const;

export interface SamplePageProps {
  choice: StyleChoice;
  category?: PreviewCategory;
  compact?: boolean;
  replayKey?: number;
}

const FONT_CLASS: Record<StyleChoice['font'], string> = {
  'editorial-serif': 'font-serif',
  'clean-sans': 'font-sans',
  'technical-mono': 'font-mono',
};

export function describeSamplePage(choice: StyleChoice): string {
  return `${choice.palette}-${choice.hero}-${choice.layout}-${choice.nav}-${choice.font}-${choice.motion}`;
}

/**
 * Rich, realistic multi-layered inline SVG photography-style scene per website category & slide.
 * 100% self-contained (strict CSP compliant, zero external network requests).
 */
function RealisticSceneSvg({
  category,
  scene = 0,
  className = 'h-24 w-full rounded-xl border border-black/10 shadow-xs',
}: {
  category: PreviewCategory;
  scene?: 0 | 1 | 2;
  className?: string;
}) {
  if (category === 'bakery') {
    if (scene === 1) {
      // Berry tart & tiered celebration cake in warm bakery display
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <defs>
            <linearGradient id="bk-bg1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff3e2" />
              <stop offset="100%" stopColor="#f2d3ac" />
            </linearGradient>
          </defs>
          <rect width="220" height="124" rx="10" fill="url(#bk-bg1)" />
          <rect x="0" y="92" width="220" height="32" fill="#c79563" opacity="0.45" />
          {/* Cake stand */}
          <ellipse cx="78" cy="94" rx="42" ry="7" fill="#fffaf3" />
          <rect x="72" y="94" width="12" height="14" rx="2" fill="#e5d5c3" />
          <ellipse cx="78" cy="109" rx="24" ry="4" fill="#d9c3ab" />
          {/* Tiered cake */}
          <rect x="46" y="64" width="64" height="28" rx="6" fill="#fff7ed" stroke="#e4c5a6" strokeWidth="1.5" />
          <path d="M46 72 Q54 79 62 72 T78 72 T94 72 T110 72" fill="none" stroke="#e11d48" strokeWidth="3" opacity="0.75" />
          <circle cx="58" cy="61" r="4.5" fill="#be123c" />
          <circle cx="71" cy="60" r="4.5" fill="#e11d48" />
          <circle cx="85" cy="60" r="4.5" fill="#be123c" />
          <circle cx="98" cy="61" r="4.5" fill="#9f1239" />
          {/* Berry tart */}
          <ellipse cx="164" cy="90" rx="36" ry="12" fill="#d97706" />
          <ellipse cx="164" cy="87" rx="31" ry="9" fill="#fef3c7" />
          <circle cx="152" cy="85" r="4.5" fill="#e11d48" />
          <circle cx="163" cy="83" r="5" fill="#be123c" />
          <circle cx="175" cy="85" r="4.5" fill="#e11d48" />
          <circle cx="159" cy="88" r="3.2" fill="#312e81" />
          <circle cx="170" cy="88" r="3.2" fill="#312e81" />
          {/* Warm pendant lamps */}
          <line x1="56" y1="0" x2="56" y2="18" stroke="#78350f" strokeWidth="1.5" />
          <path d="M44 24 Q56 10 68 24 Z" fill="#b45309" />
          <circle cx="56" cy="25" r="4" fill="#fde68a" />
          <line x1="166" y1="0" x2="166" y2="15" stroke="#78350f" strokeWidth="1.5" />
          <path d="M154 21 Q166 7 178 21 Z" fill="#b45309" />
          <circle cx="166" cy="22" r="4" fill="#fde68a" />
        </svg>
      );
    }
    if (scene === 2) {
      // Cozy cafe storefront with striped awning & bistro table
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <rect width="220" height="124" rx="10" fill="#f7ebd9" />
          <rect x="24" y="18" width="172" height="88" rx="6" fill="#fffaf2" stroke="#c29b70" strokeWidth="2" />
          {/* Window pane */}
          <rect x="38" y="44" width="84" height="46" rx="4" fill="#fde68a" opacity="0.45" stroke="#b48252" strokeWidth="1.5" />
          {/* Door */}
          <rect x="136" y="44" width="42" height="62" rx="3" fill="#78350f" />
          <rect x="142" y="50" width="30" height="26" rx="2" fill="#fde68a" opacity="0.6" />
          {/* Striped awning */}
          <path d="M18 18 H202 L210 38 H10 Z" fill="#b45309" />
          <path d="M38 18 H62 L64 38 H36 Z M86 18 H110 L110 38 H86 Z M134 18 H158 L160 38 H136 Z M182 18 H202 L208 38 H186 Z" fill="#fff7ed" />
          {/* Sidewalk & plants */}
          <rect x="0" y="106" width="220" height="18" fill="#d6c2ab" />
          <rect x="24" y="90" width="14" height="16" rx="3" fill="#9a3412" />
          <circle cx="31" cy="84" r="10" fill="#15803d" opacity="0.85" />
          <circle cx="80" cy="96" r="14" fill="none" stroke="#57534e" strokeWidth="2" />
          <line x1="66" y1="92" x2="94" y2="92" stroke="#57534e" strokeWidth="2.5" />
        </svg>
      );
    }
    // Default bakery scene 0: Artisan croissant, scored sourdough loaf & latte art cup on wooden board
    return (
      <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
        <defs>
          <linearGradient id="bk-bg0" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fdf1df" />
            <stop offset="100%" stopColor="#eac498" />
          </linearGradient>
          <linearGradient id="croissant" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="55%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
        </defs>
        <rect width="220" height="124" rx="10" fill="url(#bk-bg0)" />
        {/* Sunlit window rays */}
        <polygon points="0,0 95,0 45,124 0,124" fill="#ffffff" opacity="0.28" />
        {/* Wooden serving board */}
        <ellipse cx="102" cy="92" rx="78" ry="20" fill="#854d0e" opacity="0.22" />
        <ellipse cx="100" cy="88" rx="76" ry="18" fill="#a16207" />
        <ellipse cx="100" cy="86" rx="73" ry="16" fill="#ca8a04" opacity="0.55" />
        {/* Scored sourdough boule */}
        <path d="M36 82 C36 50 96 50 96 82 Z" fill="#b45309" />
        <path d="M40 82 C42 56 90 56 92 82 Z" fill="#d97706" />
        <path d="M52 63 Q66 57 78 65 M55 70 Q67 65 80 72" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        {/* Layered golden croissant */}
        <ellipse cx="118" cy="84" rx="30" ry="12" fill="url(#croissant)" />
        <ellipse cx="118" cy="82" rx="20" ry="11" fill="#f59e0b" />
        <path d="M103 77 Q110 88 105 92 M118 72 Q123 85 118 93 M131 76 Q128 87 132 92" stroke="#78350f" strokeWidth="1.6" fill="none" opacity="0.55" />
        {/* Ceramic espresso latte cup */}
        <ellipse cx="174" cy="66" rx="24" ry="10" fill="#e7e5e4" />
        <path d="M154 62 C154 84 194 84 194 62" fill="#fafaf9" stroke="#d6d3d1" strokeWidth="1.5" />
        <path d="M193 64 C202 64 202 75 191 75" fill="none" stroke="#fafaf9" strokeWidth="3.5" />
        <ellipse cx="174" cy="62" rx="18" ry="7" fill="#78350f" />
        <path d="M174 65 C169 61 170 58 174 60 C178 58 179 61 174 65 Z" fill="#fef3c7" />
        {/* Rising steam */}
        <path d="M169 48 Q166 40 171 33 M178 50 Q181 42 176 35" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.75" />
      </svg>
    );
  }

  if (category === 'shop') {
    if (scene === 1) {
      // Ceramic homeware & folded knitwear shelf
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <rect width="220" height="124" rx="10" fill="#f1f5f9" />
          <rect x="20" y="76" width="180" height="7" rx="3" fill="#cbd5e1" />
          {/* Ceramic vase & dried stems */}
          <path d="M56 76 C48 56 54 42 62 42 C70 42 76 56 68 76 Z" fill="#d6d3d1" />
          <path d="M62 42 Q54 24 48 18 M62 42 Q64 20 68 14" stroke="#92400e" strokeWidth="1.8" fill="none" />
          <circle cx="48" cy="18" r="3.5" fill="#d97706" />
          <circle cx="68" cy="14" r="3.5" fill="#b45309" />
          {/* Ceramic mugs */}
          <rect x="92" y="56" width="22" height="20" rx="4" fill="#0f766e" />
          <path d="M114 60 C120 60 120 70 114 70" fill="none" stroke="#0f766e" strokeWidth="2.5" />
          {/* Folded knitwear stack */}
          <rect x="132" y="64" width="52" height="12" rx="5" fill="#334155" />
          <rect x="134" y="52" width="48" height="12" rx="5" fill="#94a3b8" />
          <rect x="136" y="40" width="44" height="12" rx="5" fill="#e2e8f0" stroke="#cbd5e1" />
          <rect x="24" y="94" width="76" height="16" rx="8" fill="#0f172a" />
          <text x="62" y="105" textAnchor="middle" fill="#ffffff" fontSize="8" fontFamily="sans-serif">FREE SHIPPING</text>
        </svg>
      );
    }
    if (scene === 2) {
      // Kraft gift parcel with ribbon & delivery checkmark
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <rect width="220" height="124" rx="10" fill="#f8fafc" />
          <ellipse cx="110" cy="102" rx="56" ry="9" fill="#0f172a" opacity="0.1" />
          <rect x="64" y="38" width="92" height="62" rx="7" fill="#d6a874" stroke="#b5834d" strokeWidth="1.5" />
          <rect x="60" y="32" width="100" height="14" rx="4" fill="#e2b785" stroke="#b5834d" strokeWidth="1.5" />
          <rect x="104" y="32" width="12" height="68" fill="#0f766e" />
          <path d="M110 32 C96 16 86 26 106 32 C126 26 118 16 110 32" fill="none" stroke="#0f766e" strokeWidth="3.5" />
          <circle cx="164" cy="40" r="15" fill="#15803d" />
          <path d="M158 40 L162 44 L171 35" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    }
    // Default shop scene 0: Leather & canvas weekender bag + minimalist watch studio shot
    return (
      <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
        <defs>
          <linearGradient id="sh-bg0" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
        </defs>
        <rect width="220" height="124" rx="10" fill="url(#sh-bg0)" />
        <ellipse cx="92" cy="103" rx="58" ry="8" fill="#0f172a" opacity="0.12" />
        {/* Leather handles */}
        <path d="M68 48 C68 24 112 24 112 48" fill="none" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
        {/* Weekender bag body */}
        <rect x="42" y="44" width="96" height="56" rx="11" fill="#334155" />
        <rect x="42" y="86" width="96" height="14" rx="6" fill="#78350f" />
        <rect x="66" y="44" width="8" height="56" fill="#92400e" />
        <rect x="106" y="44" width="8" height="56" fill="#92400e" />
        <rect x="65" y="66" width="10" height="7" rx="1.5" fill="#fbbf24" />
        <rect x="105" y="66" width="10" height="7" rx="1.5" fill="#fbbf24" />
        {/* Minimalist watch beside bag */}
        <ellipse cx="172" cy="103" rx="22" ry="5" fill="#0f172a" opacity="0.12" />
        <rect x="167" y="42" width="10" height="58" rx="3" fill="#92400e" />
        <circle cx="172" cy="71" r="17" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
        <circle cx="172" cy="71" r="14" fill="#ffffff" />
        <line x1="172" y1="71" x2="172" y2="61" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="172" y1="71" x2="180" y2="74" stroke="#0f766e" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (category === 'tech') {
    if (scene === 1) {
      // Mobile + desktop synced devices
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <rect width="220" height="124" rx="10" fill="#0f172a" />
          {/* Desktop window */}
          <rect x="20" y="18" width="128" height="82" rx="7" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
          <rect x="30" y="30" width="48" height="22" rx="4" fill="#0f766e" opacity="0.45" />
          <rect x="84" y="30" width="54" height="22" rx="4" fill="#334155" />
          <rect x="30" y="58" width="108" height="32" rx="4" fill="#0f172a" />
          <polyline points="38,82 58,72 78,76 102,63 128,66" fill="none" stroke="#2dd4bf" strokeWidth="2.5" strokeLinecap="round" />
          {/* Floating mobile phone */}
          <rect x="156" y="28" width="44" height="80" rx="8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <rect x="163" y="40" width="30" height="16" rx="3" fill="#0d9488" />
          <rect x="163" y="62" width="30" height="9" rx="2" fill="#cbd5e1" />
          <rect x="163" y="75" width="30" height="9" rx="2" fill="#e2e8f0" />
          <circle cx="178" cy="98" r="3" fill="#94a3b8" />
        </svg>
      );
    }
    if (scene === 2) {
      // Checkout & verified payment shield
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <rect width="220" height="124" rx="10" fill="#ecfdf5" />
          <rect x="26" y="22" width="116" height="80" rx="8" fill="#ffffff" stroke="#a7f3d0" strokeWidth="1.5" />
          <rect x="38" y="34" width="60" height="8" rx="4" fill="#0f172a" opacity="0.75" />
          <rect x="38" y="50" width="92" height="12" rx="4" fill="#f1f5f9" />
          <rect x="38" y="70" width="92" height="18" rx="6" fill="#0f766e" />
          <path d="M174 28 L196 37 V62 C196 80 184 92 174 97 C164 92 152 80 152 62 V37 Z" fill="#0d9488" />
          <path d="M165 62 L171 68 L184 54" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    }
    // Default tech scene 0: Live analytics chart & KPI cards
    return (
      <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
        <defs>
          <linearGradient id="tc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <rect width="220" height="124" rx="10" fill="#0f172a" />
        <rect x="16" y="14" width="60" height="28" rx="6" fill="#1e293b" stroke="#334155" />
        <circle cx="28" cy="24" r="4" fill="#2dd4bf" />
        <rect x="36" y="21" width="30" height="6" rx="3" fill="#e2e8f0" />
        <rect x="24" y="32" width="24" height="4" rx="2" fill="#2dd4bf" />
        <rect x="82" y="14" width="58" height="28" rx="6" fill="#1e293b" stroke="#334155" />
        <rect x="90" y="21" width="36" height="6" rx="3" fill="#94a3b8" />
        <rect x="90" y="32" width="26" height="4" rx="2" fill="#38bdf8" />
        <rect x="146" y="14" width="58" height="28" rx="6" fill="#1e293b" stroke="#334155" />
        <rect x="154" y="21" width="34" height="6" rx="3" fill="#94a3b8" />
        <rect x="154" y="32" width="28" height="4" rx="2" fill="#a78bfa" />
        {/* Area chart */}
        <rect x="16" y="48" width="188" height="62" rx="7" fill="#1e293b" stroke="#334155" />
        <path d="M28 96 L58 84 L88 88 L122 68 L156 72 L190 56 L190 102 L28 102 Z" fill="url(#tc-area)" />
        <polyline points="28,96 58,84 88,88 122,68 156,72 190,56" fill="none" stroke="#2dd4bf" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="122" cy="68" r="3.5" fill="#ffffff" stroke="#14b8a6" strokeWidth="2" />
        <circle cx="190" cy="56" r="3.5" fill="#ffffff" stroke="#14b8a6" strokeWidth="2" />
      </svg>
    );
  }

  if (category === 'portfolio') {
    if (scene === 1) {
      // Color swatches, editorial print & camera lens
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <rect width="220" height="124" rx="10" fill="#efe8dd" />
          <rect x="24" y="22" width="76" height="82" rx="4" fill="#ffffff" stroke="#d6ccc2" />
          <rect x="32" y="30" width="60" height="44" fill="#c28e6b" />
          <circle cx="52" cy="48" r="10" fill="#fde68a" opacity="0.8" />
          <rect x="32" y="82" width="42" height="5" rx="2" fill="#44403c" />
          {/* Swatch cards */}
          <rect x="112" y="26" width="26" height="42" rx="3" fill="#ffffff" />
          <rect x="115" y="29" width="20" height="24" fill="#155e55" />
          <rect x="144" y="26" width="26" height="42" rx="3" fill="#ffffff" />
          <rect x="147" y="29" width="20" height="24" fill="#b45309" />
          {/* Camera body */}
          <rect x="122" y="76" width="66" height="30" rx="5" fill="#292524" />
          <circle cx="155" cy="91" r="11" fill="#57534e" stroke="#e7e5e4" strokeWidth="1.5" />
          <circle cx="155" cy="91" r="6" fill="#0f172a" />
        </svg>
      );
    }
    if (scene === 2) {
      // Warm architectural archway & sunlight shadow
      return (
        <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
          <rect width="220" height="124" rx="10" fill="#e7cfB4" />
          <polygon points="0,124 95,52 220,90 220,124" fill="#c89f78" />
          <path d="M74 102 V54 A36 36 0 0 1 146 54 V102 Z" fill="#fef3c7" />
          <path d="M88 102 V62 A22 22 0 0 1 132 62 V102 Z" fill="#d97706" opacity="0.35" />
          <circle cx="122" cy="46" r="9" fill="#f59e0b" opacity="0.8" />
        </svg>
      );
    }
    // Default portfolio scene 0: Gallery wall with 3 framed landscape artworks & gallery bench
    return (
      <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
        <rect width="220" height="124" rx="10" fill="#f5efe6" />
        <rect x="0" y="96" width="220" height="28" fill="#d6c7b2" />
        {/* Frame 1 */}
        <rect x="24" y="22" width="48" height="58" fill="#ffffff" stroke="#44403c" strokeWidth="2.5" />
        <rect x="31" y="29" width="34" height="44" fill="#d97706" opacity="0.35" />
        <circle cx="48" cy="45" r="10" fill="#b45309" opacity="0.75" />
        <path d="M31 73 L46 56 L65 73 Z" fill="#78350f" opacity="0.7" />
        {/* Frame 2 */}
        <rect x="86" y="18" width="52" height="64" fill="#ffffff" stroke="#44403c" strokeWidth="2.5" />
        <rect x="93" y="25" width="38" height="50" fill="#155e55" opacity="0.82" />
        <circle cx="118" cy="40" r="7" fill="#fde68a" />
        <path d="M93 75 Q112 54 131 75 Z" fill="#0f2922" />
        {/* Frame 3 */}
        <rect x="152" y="26" width="44" height="52" fill="#ffffff" stroke="#44403c" strokeWidth="2.5" />
        <rect x="158" y="32" width="32" height="40" fill="#e2c6a6" />
        <rect x="165" y="40" width="18" height="24" rx="9" fill="#9a3412" opacity="0.7" />
        {/* Gallery wood bench */}
        <rect x="66" y="96" width="88" height="6" rx="2" fill="#78350f" />
        <rect x="74" y="102" width="5" height="12" fill="#57534e" />
        <rect x="141" y="102" width="5" height="12" fill="#57534e" />
      </svg>
    );
  }

  // Default business category scenes: Sunlit office studio desk, laptop, plant & roadmap
  if (scene === 1) {
    return (
      <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
        <rect width="220" height="124" rx="10" fill="#f8fafc" />
        <rect x="22" y="20" width="176" height="84" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <line x1="54" y1="54" x2="166" y2="54" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 3" />
        <circle cx="54" cy="54" r="11" fill="#0f766e" />
        <path d="M49 54 L53 58 L60 50" fill="none" stroke="#ffffff" strokeWidth="2" />
        <circle cx="110" cy="54" r="11" fill="#0f766e" />
        <path d="M105 54 L109 58 L116 50" fill="none" stroke="#ffffff" strokeWidth="2" />
        <circle cx="166" cy="54" r="11" fill="#0284c7" />
        <rect x="36" y="74" width="36" height="7" rx="3" fill="#334155" />
        <rect x="92" y="74" width="36" height="7" rx="3" fill="#334155" />
        <rect x="148" y="74" width="36" height="7" rx="3" fill="#334155" />
      </svg>
    );
  }
  if (scene === 2) {
    return (
      <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
        <rect width="220" height="124" rx="10" fill="#eff6ff" />
        <rect x="28" y="22" width="164" height="80" rx="8" fill="#ffffff" stroke="#bfdbfe" strokeWidth="1.5" />
        <rect x="28" y="22" width="164" height="18" rx="6" fill="#1e3a8a" />
        <circle cx="62" cy="68" r="14" fill="#dbeafe" />
        <circle cx="62" cy="64" r="5" fill="#1d4ed8" />
        <path d="M52 77 C54 70 70 70 72 77" fill="#1d4ed8" />
        <rect x="90" y="54" width="84" height="10" rx="4" fill="#e2e8f0" />
        <rect x="90" y="70" width="56" height="14" rx="6" fill="#0f766e" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 220 124" className={className}>
      <rect width="220" height="124" rx="10" fill="#f5f3ee" />
      {/* Desk surface */}
      <rect x="0" y="88" width="220" height="36" fill="#d6c4ab" />
      {/* Open laptop */}
      <rect x="54" y="34" width="96" height="54" rx="5" fill="#1e293b" />
      <rect x="59" y="39" width="86" height="44" rx="3" fill="#f8fafc" />
      <rect x="66" y="46" width="36" height="14" rx="3" fill="#0f766e" opacity="0.8" />
      <rect x="108" y="46" width="30" height="14" rx="3" fill="#cbd5e1" />
      <rect x="66" y="65" width="72" height="11" rx="3" fill="#e2e8f0" />
      <path d="M44 88 H160 L154 94 H50 Z" fill="#94a3b8" />
      {/* Potted indoor plant */}
      <rect x="174" y="70" width="22" height="22" rx="4" fill="#b45309" />
      <ellipse cx="178" cy="58" rx="8" ry="13" transform="rotate(-18 178 58)" fill="#15803d" />
      <ellipse cx="192" cy="56" rx="8" ry="14" transform="rotate(16 192 56)" fill="#166534" />
      <ellipse cx="185" cy="52" rx="7" ry="14" fill="#16a34a" />
      {/* Notebook & mug */}
      <rect x="18" y="78" width="26" height="14" rx="2" fill="#fef3c7" stroke="#d97706" />
    </svg>
  );
}

export function SamplePage({
  choice,
  category = 'bakery',
  compact = false,
  replayKey = 0,
}: SamplePageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const catMeta = PREVIEW_CATEGORIES.find((c) => c.id === category) ?? PREVIEW_CATEGORIES[0];
  const palette = STYLE_CATALOGUE.palette.find((p) => p.id === choice.palette) ?? STYLE_CATALOGUE.palette[0];
  const isDark = choice.palette === 'dark-espresso';
  const heroOnAccentInk =
    choice.palette === 'forest-linen' ? '#f8fafc' : isDark ? '#1b1510' : palette.ink;
  const cardBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.78)';
  const borderCol = isDark ? 'rgba(246,234,217,0.18)' : 'rgba(15,23,42,0.14)';
  const ctaBg = palette.ink;
  const ctaInk = palette.bg;
  const fontClass = FONT_CLASS[choice.font];
  const motionStyle =
    choice.motion === 'lively'
      ? 'animate-[fadeIn_0.45s_ease-out]'
      : choice.motion === 'subtle'
        ? 'animate-[fadeIn_0.25s_ease-out]'
        : '';

  useEffect(() => {
    if (choice.hero !== 'carousel' || compact || choice.motion === 'none' || paused) return;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const intervalMs = choice.motion === 'lively' ? 2600 : 3800;
    const timer = window.setInterval(() => {
      setSlideIndex((cur) => (cur + 1) % catMeta.slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [choice.hero, choice.motion, compact, paused, catMeta.slides.length]);

  return (
    <div
      key={replayKey}
      data-testid="sample-page"
      data-style={describeSamplePage(choice)}
      style={{ backgroundColor: palette.bg, color: palette.ink, borderColor: borderCol }}
      className={`overflow-hidden rounded-2xl border shadow-sm ${fontClass} ${motionStyle}`}
    >
      {/* Miniature browser top bar */}
      {!compact ? (
        <div
          style={{ borderColor: borderCol, backgroundColor: cardBg }}
          className="flex items-center justify-between border-b px-3 py-2 text-[11px]"
        >
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full opacity-40" style={{ backgroundColor: palette.ink }} />
            <span className="h-2.5 w-2.5 rounded-full opacity-25" style={{ backgroundColor: palette.ink }} />
            <span className="h-2.5 w-2.5 rounded-full opacity-15" style={{ backgroundColor: palette.ink }} />
          </div>
          <span
            style={{ borderColor: borderCol }}
            className="rounded-full border px-3 py-0.5 font-mono text-[10px] opacity-80"
          >
            {catMeta.domain}
          </span>
          <span className="font-mono text-[10px] opacity-65">{catMeta.label}</span>
        </div>
      ) : null}

      <div className={choice.nav === 'side-menu' ? 'grid grid-cols-[106px_1fr]' : 'block'}>
        {/* Navigation */}
        {choice.nav === 'top-bar' ? (
          <div
            style={{ borderColor: borderCol }}
            className={`flex items-center justify-between border-b ${
              compact ? 'px-2.5 py-1.5 text-[10px]' : 'px-4 py-2.5 text-xs'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: palette.accent }} />
              <span>{catMeta.brand}</span>
            </div>
            <div className="flex items-center gap-3 opacity-85">
              <span>{catMeta.navLinks[0]}</span>
              <span>{catMeta.navLinks[1]}</span>
              <span
                style={{ backgroundColor: ctaBg, color: ctaInk }}
                className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
              >
                {catMeta.navLinks[2]}
              </span>
            </div>
          </div>
        ) : (
          <div
            style={{ borderColor: borderCol, backgroundColor: cardBg }}
            className={`flex flex-col justify-between border-r ${
              compact ? 'p-2 text-[10px]' : 'p-3 text-xs'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-semibold">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: palette.accent }} />
                <span className="truncate">{catMeta.brand}</span>
              </div>
              <div className="space-y-1 pt-1 text-[11px] opacity-85">
                <div
                  className="rounded px-1.5 py-0.5 font-medium"
                  style={{ backgroundColor: palette.accent, color: heroOnAccentInk }}
                >
                  Home
                </div>
                <div className="px-1.5 py-0.5">{catMeta.navLinks[0]}</div>
                <div className="px-1.5 py-0.5">{catMeta.navLinks[1]}</div>
                <div className="px-1.5 py-0.5">{catMeta.navLinks[2]}</div>
              </div>
            </div>
          </div>
        )}

        {/* Main page body */}
        <div className={compact ? 'space-y-2 p-2.5 text-[10px]' : 'space-y-3.5 p-4 text-xs'}>
          {/* Opening banner */}
          {choice.hero === 'text-only' ? (
            <div
              style={{ backgroundColor: cardBg, borderColor: borderCol }}
              className="rounded-xl border px-4 py-5 text-center"
            >
              <div className="font-mono text-[10px] tracking-widest uppercase opacity-65">
                {catMeta.textHeroTag}
              </div>
              <div className={`mt-1 font-semibold tracking-tight ${compact ? 'text-xs' : 'text-base'}`}>
                {catMeta.textHeroHeadline}
              </div>
              <div className="mx-auto mt-1 max-w-xs text-[11px] opacity-75">{catMeta.textHeroSub}</div>
              <div className="mt-3 flex justify-center gap-2">
                <span
                  style={{ backgroundColor: ctaBg, color: ctaInk }}
                  className="rounded-lg px-3 py-1 text-[10px] font-medium"
                >
                  {catMeta.singleHeroCta}
                </span>
                <span
                  style={{ borderColor: borderCol }}
                  className="rounded-lg border px-3 py-1 text-[10px]"
                >
                  Learn more
                </span>
              </div>
            </div>
          ) : choice.hero === 'single-image' ? (
            <div
              style={{ backgroundColor: palette.accent, color: heroOnAccentInk }}
              className="grid items-center gap-3 rounded-xl p-3.5 sm:grid-cols-[1.05fr_1.15fr]"
            >
              <div>
                <div className="font-mono text-[9px] tracking-wider uppercase opacity-80">
                  {catMeta.singleHeroTag}
                </div>
                <div className={`mt-0.5 font-semibold leading-snug ${compact ? 'text-xs' : 'text-sm'}`}>
                  {catMeta.singleHeroHeadline}
                </div>
                <div
                  className="mt-2.5 inline-block rounded-lg px-2.5 py-1 text-[10px] font-medium"
                  style={{ backgroundColor: ctaBg, color: ctaInk }}
                >
                  {catMeta.singleHeroCta}
                </div>
              </div>
              <RealisticSceneSvg
                category={category}
                scene={0}
                className={
                  compact
                    ? 'h-16 w-full rounded-lg border border-black/10 shadow-xs'
                    : 'h-28 w-full rounded-xl border border-black/10 shadow-xs'
                }
              />
            </div>
          ) : (
            <div
              style={{ backgroundColor: palette.accent, color: heroOnAccentInk }}
              className="overflow-hidden rounded-xl p-3.5"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-mono uppercase opacity-85">
                  Slide {slideIndex + 1} of {catMeta.slides.length} · {catMeta.slides[slideIndex]?.tag}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous preview slide"
                    onClick={() =>
                      setSlideIndex((cur) => (cur - 1 + catMeta.slides.length) % catMeta.slides.length)
                    }
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md border border-current/25 bg-black/5 font-mono text-xs font-bold hover:bg-black/15"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next preview slide"
                    onClick={() => setSlideIndex((cur) => (cur + 1) % catMeta.slides.length)}
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md border border-current/25 bg-black/5 font-mono text-xs font-bold hover:bg-black/15"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="mt-2 overflow-hidden">
                <div
                  style={{ transform: `translateX(-${slideIndex * 100}%)` }}
                  className={`flex ${
                    choice.motion === 'none'
                      ? ''
                      : choice.motion === 'lively'
                        ? 'transition-transform duration-500 ease-out'
                        : 'transition-transform duration-300 ease-out'
                  }`}
                >
                  {catMeta.slides.map((slide, idx) => (
                    <div
                      key={slide.tag}
                      aria-hidden={idx !== slideIndex}
                      className="grid w-full shrink-0 items-center gap-3 sm:grid-cols-[1.02fr_1.15fr]"
                    >
                      <div>
                        <div className={`font-semibold leading-snug ${compact ? 'text-xs' : 'text-sm'}`}>
                          {slide.headline}
                        </div>
                        <div
                          style={{ backgroundColor: ctaBg, color: ctaInk }}
                          className="mt-2 inline-block rounded-lg px-2.5 py-0.5 text-[10px] font-medium"
                        >
                          {slide.cta}
                        </div>
                      </div>
                      <RealisticSceneSvg
                        category={category}
                        scene={slide.scene}
                        className="h-24 w-full rounded-xl border border-black/10 shadow-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                {catMeta.slides.map((slide, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={slide.tag}
                      type="button"
                      aria-label={`Show preview slide ${idx + 1}`}
                      aria-pressed={active}
                      onClick={() => setSlideIndex(idx)}
                      className={`h-2 cursor-pointer rounded-full transition-all ${
                        active ? 'w-6 bg-current opacity-90' : 'w-2 bg-current opacity-35 hover:opacity-65'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Content layout */}
          {choice.layout === 'card-grid' ? (
            <div className="grid grid-cols-3 gap-2">
              {catMeta.cards.map((card, idx) => (
                <div
                  key={card.title}
                  style={{ backgroundColor: cardBg, borderColor: borderCol }}
                  className="overflow-hidden rounded-xl border p-2"
                >
                  {!compact ? (
                    <RealisticSceneSvg
                      category={category}
                      scene={idx as 0 | 1 | 2}
                      className="mb-1.5 h-12 w-full rounded-lg border border-black/5"
                    />
                  ) : null}
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-semibold">{card.title}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] opacity-70">{card.subtitle}</div>
                  <div className="mt-1 font-mono text-[10px] font-semibold opacity-90">{card.badge}</div>
                </div>
              ))}
            </div>
          ) : choice.layout === 'list' ? (
            <div className="space-y-1.5">
              {catMeta.rows.map((row) => (
                <div
                  key={row}
                  style={{ backgroundColor: cardBg, borderColor: borderCol }}
                  className="flex items-center justify-between rounded-lg border px-3 py-2"
                >
                  <span className="font-medium">{row}</span>
                  <span aria-hidden="true" className="opacity-60">
                    →
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {catMeta.stories.map((sec, idx) => (
                <div
                  key={sec.title}
                  style={{ backgroundColor: cardBg, borderColor: borderCol }}
                  className="grid grid-cols-2 items-center gap-2.5 rounded-xl border p-2.5"
                >
                  {idx % 2 === 1 ? (
                    <>
                      <div>
                        <div className="font-semibold">{sec.title}</div>
                        <div className="mt-0.5 text-[10px] opacity-75">{sec.desc}</div>
                      </div>
                      <RealisticSceneSvg
                        category={category}
                        scene={1}
                        className="h-14 w-full rounded-lg border border-black/10"
                      />
                    </>
                  ) : (
                    <>
                      <RealisticSceneSvg
                        category={category}
                        scene={0}
                        className="h-14 w-full rounded-lg border border-black/10"
                      />
                      <div>
                        <div className="font-semibold">{sec.title}</div>
                        <div className="mt-0.5 text-[10px] opacity-75">{sec.desc}</div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
