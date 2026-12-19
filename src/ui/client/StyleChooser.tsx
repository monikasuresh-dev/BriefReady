import { Check, Play } from 'lucide-react';
import { useState } from 'react';
import { STYLE_CATALOGUE } from '../../link/payload';
import type { StyleChoice } from '../../link/payload';
import { Button } from '../primitives';
import { PREVIEW_CATEGORIES, SamplePage } from './SamplePage';
import type { PreviewCategory } from './SamplePage';

export interface StyleChooserProps {
  value: StyleChoice;
  onChange: (next: StyleChoice) => void;
  defaultCategory?: PreviewCategory;
}

const PALETTE_NOTES: Record<StyleChoice['palette'], string> = {
  'warm-sand': 'Warm cream & gold — friendly and welcoming',
  'crisp-studio': 'Clean white & slate — bright and modern',
  'forest-linen': 'Calm deep green — natural and trustworthy',
  'dark-espresso': 'Rich dark background — bold and upscale',
};

const HERO_NOTES: Record<StyleChoice['hero'], string> = {
  carousel: 'Cycles through 3 featured photos and offers automatically',
  'single-image': 'One clear main picture right beside your welcome headline',
  'text-only': 'Starts straight with your message — no large top photo',
};

const LAYOUT_NOTES: Record<StyleChoice['layout'], string> = {
  'card-grid': 'Neat boxes side by side — easy to compare items or services',
  list: 'Simple rows one below another — easy to read like a menu',
  alternating: 'Photo on one side and text on the other, switching left & right',
};

const NAV_NOTES: Record<StyleChoice['nav'], string> = {
  'top-bar': 'Page links across the very top (like most everyday websites)',
  'side-menu': 'Page links stacked neatly down the left edge',
};

const FONT_NOTES: Record<StyleChoice['font'], { sampleClass: string; note: string }> = {
  'editorial-serif': { sampleClass: 'font-serif', note: 'Traditional book & magazine feel' },
  'clean-sans': { sampleClass: 'font-sans', note: 'Simple, clean everyday lettering' },
  'technical-mono': { sampleClass: 'font-mono', note: 'Crisp, structured typewriter look' },
};

const MOTION_NOTES: Record<StyleChoice['motion'], string> = {
  none: 'No movement — everything stays still',
  subtle: 'Smooth, gentle fade',
  lively: 'More noticeable movement',
};

export function StyleChooser({ value, onChange, defaultCategory = 'bakery' }: StyleChooserProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [category, setCategory] = useState<PreviewCategory>(defaultCategory);

  function setAxis<K extends keyof StyleChoice>(axis: K, val: StyleChoice[K]) {
    onChange({ ...value, [axis]: val });
    setReplayKey((k) => k + 1);
  }

  const activePalette = STYLE_CATALOGUE.palette.find((p) => p.id === value.palette)?.label ?? value.palette;
  const activeHero = STYLE_CATALOGUE.hero.find((h) => h.id === value.hero)?.label ?? value.hero;
  const activeLayout = STYLE_CATALOGUE.layout.find((l) => l.id === value.layout)?.label ?? value.layout;

  return (
    <div className="space-y-4">
      <p className="text-sm text-(color:--ink-secondary)">
        Pick options on the left and watch the sample website on the right update right away — no design terms needed.
      </p>

      {/* Side-by-side layout: Options on the Left, Sticky Live Website Preview on the Right (#3, #21, #22) */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:items-start">
        {/* LEFT COLUMN: Website category + 6 plain-language choices */}
        <div className="space-y-4 lg:max-h-[68vh] lg:overflow-y-auto lg:pr-2">
          {/* Category switcher for realistic visuals */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Sample business type (for preview pictures)</legend>
            <div className="flex flex-wrap gap-1.5">
              {PREVIEW_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-transparent bg-(--bg-contrast) text-(color:--ink-on-contrast)'
                        : 'border-(color:--border-strong) bg-(--bg-surface) text-(color:--ink-primary) hover:bg-(--bg-surface-muted)'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 1. Colour mood */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">1. Colour feel</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {STYLE_CATALOGUE.palette.map((opt) => {
                const selected = value.palette === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAxis('palette', opt.id)}
                    className={`flex min-h-13 flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-all ${
                      selected
                        ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                        : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex overflow-hidden rounded-md border border-black/15" aria-hidden="true">
                          <span className="h-3.5 w-3.5" style={{ backgroundColor: opt.bg }} />
                          <span className="h-3.5 w-3.5" style={{ backgroundColor: opt.accent }} />
                          <span className="h-3.5 w-3.5" style={{ backgroundColor: opt.ink }} />
                        </span>
                        <span className="text-xs font-semibold">{opt.label}</span>
                      </div>
                      {selected ? <Check aria-hidden="true" size={15} className="text-(color:--accent-teal)" /> : null}
                    </div>
                    <span className="text-[11px] text-(color:--ink-muted)">{PALETTE_NOTES[opt.id]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Top of the page */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">2. Top of the page</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {STYLE_CATALOGUE.hero.map((opt) => {
                const selected = value.hero === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAxis('hero', opt.id)}
                    className={`flex min-h-13 flex-col items-start justify-between gap-1 rounded-xl border p-2.5 text-left transition-all ${
                      selected
                        ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                        : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{opt.label}</span>
                      {selected ? <Check aria-hidden="true" size={14} className="shrink-0 text-(color:--accent-teal)" /> : null}
                    </div>
                    <span className="text-[11px] text-(color:--ink-muted)">{HERO_NOTES[opt.id]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. How sections are arranged */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">3. How items are arranged</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {STYLE_CATALOGUE.layout.map((opt) => {
                const selected = value.layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAxis('layout', opt.id)}
                    className={`flex min-h-13 flex-col items-start justify-between gap-1 rounded-xl border p-2.5 text-left transition-all ${
                      selected
                        ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                        : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{opt.label}</span>
                      {selected ? <Check aria-hidden="true" size={14} className="shrink-0 text-(color:--accent-teal)" /> : null}
                    </div>
                    <span className="text-[11px] text-(color:--ink-muted)">{LAYOUT_NOTES[opt.id]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 4. Menu placement & 5. Lettering style */}
          <div className="grid gap-3 sm:grid-cols-2">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">4. Where the menu sits</legend>
              <div className="space-y-2">
                {STYLE_CATALOGUE.nav.map((opt) => {
                  const selected = value.nav === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setAxis('nav', opt.id)}
                      className={`flex min-h-11 w-full flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                          : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-semibold">{opt.label}</span>
                        {selected ? <Check aria-hidden="true" size={14} className="text-(color:--accent-teal)" /> : null}
                      </div>
                      <span className="text-[11px] text-(color:--ink-muted)">{NAV_NOTES[opt.id]}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">5. Lettering style</legend>
              <div className="space-y-2">
                {STYLE_CATALOGUE.font.map((opt) => {
                  const selected = value.font === opt.id;
                  const meta = FONT_NOTES[opt.id];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setAxis('font', opt.id)}
                      className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                          : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                      }`}
                    >
                      <div>
                        <div className={`text-xs font-semibold ${meta.sampleClass}`}>{opt.label}</div>
                        <div className="text-[11px] text-(color:--ink-muted)">{meta.note}</div>
                      </div>
                      {selected ? <Check aria-hidden="true" size={14} className="text-(color:--accent-teal)" /> : null}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {/* 6. Page movement */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">6. Page movement</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {STYLE_CATALOGUE.motion.map((opt) => {
                const selected = value.motion === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAxis('motion', opt.id)}
                    className={`flex min-h-11 flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                      selected
                        ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                        : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xs font-semibold">{opt.label}</span>
                      {selected ? <Check aria-hidden="true" size={14} className="text-(color:--accent-teal)" /> : null}
                    </div>
                    <span className="text-[11px] text-(color:--ink-muted)">{MOTION_NOTES[opt.id]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* RIGHT COLUMN: Sticky Live Website Preview */}
        <div className="rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3.5 sm:p-4 lg:sticky lg:top-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] tracking-wider text-(color:--ink-muted) uppercase">
                Live preview
              </span>
              <span className="rounded-full border border-(color:--border-subtle) bg-(--bg-surface) px-2.5 py-0.5 text-xs text-(color:--ink-secondary)">
                {activePalette} · {activeHero} · {activeLayout}
              </span>
            </div>
            <Button variant="ghost" onClick={() => setReplayKey((k) => k + 1)}>
              <Play aria-hidden="true" size={14} />
              <span>Replay preview</span>
            </Button>
          </div>
          <SamplePage choice={value} category={category} replayKey={replayKey} />
        </div>
      </div>
    </div>
  );
}
