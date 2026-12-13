import { Check, Play } from 'lucide-react';
import { useState } from 'react';
import { STYLE_CATALOGUE } from '../../link/payload';
import type { StyleChoice } from '../../link/payload';
import { Button } from '../primitives';
import { SamplePage } from './SamplePage';

export interface StyleChooserProps {
  value: StyleChoice;
  onChange: (next: StyleChoice) => void;
}

const PALETTE_NOTES: Record<StyleChoice['palette'], string> = {
  'warm-sand': 'Warm, approachable editorial paper feel',
  'crisp-studio': 'Bright, clean modern studio look',
  'forest-linen': 'Calm natural green with soft linen',
  'dark-espresso': 'Rich dark surface with warm gold accents',
};

const HERO_NOTES: Record<StyleChoice['hero'], string> = {
  carousel: 'Rotating slides for multiple highlights',
  'single-image': 'One strong visual beside your headline',
  'text-only': 'Bold, clean message without hero imagery',
};

const LAYOUT_NOTES: Record<StyleChoice['layout'], string> = {
  'card-grid': 'Equal cards side by side — great for services',
  list: 'Clean stacked rows — great for reading & menus',
  alternating: 'Left-right visual story sections',
};

const NAV_NOTES: Record<StyleChoice['nav'], string> = {
  'top-bar': 'Classic menu across the top of the page',
  'side-menu': 'Vertical menu along the left side',
};

const FONT_NOTES: Record<StyleChoice['font'], { sampleClass: string; note: string }> = {
  'editorial-serif': { sampleClass: 'font-serif', note: 'Classic, warm book & magazine feel' },
  'clean-sans': { sampleClass: 'font-sans', note: 'Crisp, straightforward modern interface' },
  'technical-mono': { sampleClass: 'font-mono', note: 'Structured, technical craft look' },
};

const MOTION_NOTES: Record<StyleChoice['motion'], string> = {
  none: 'Instant, still transitions',
  subtle: 'Gentle, calm fades',
  lively: 'Expressive movement on load',
};

export function StyleChooser({ value, onChange }: StyleChooserProps) {
  const [replayKey, setReplayKey] = useState(0);

  function setAxis<K extends keyof StyleChoice>(axis: K, val: StyleChoice[K]) {
    onChange({ ...value, [axis]: val });
    setReplayKey((k) => k + 1);
  }

  const activePalette = STYLE_CATALOGUE.palette.find((p) => p.id === value.palette)?.label ?? value.palette;
  const activeHero = STYLE_CATALOGUE.hero.find((h) => h.id === value.hero)?.label ?? value.hero;
  const activeLayout = STYLE_CATALOGUE.layout.find((l) => l.id === value.layout)?.label ?? value.layout;

  return (
    <div className="space-y-6">
      <p className="text-sm text-(color:--ink-secondary)">
        Tap any option below to mix and match how your site could feel. The miniature page updates live — no design jargon needed.
      </p>

      {/* Live miniature site preview */}
      <div className="rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3.5 sm:p-4">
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
            <span>Replay animation</span>
          </Button>
        </div>
        <SamplePage choice={value} replayKey={replayKey} />
      </div>

      {/* 1. Colour palette */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold">1. Colour mood</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {STYLE_CATALOGUE.palette.map((opt) => {
            const selected = value.palette === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setAxis('palette', opt.id)}
                className={`flex min-h-14 flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all ${
                  selected
                    ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                    : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex overflow-hidden rounded-md border border-black/15" aria-hidden="true">
                      <span className="h-4 w-4" style={{ backgroundColor: opt.bg }} />
                      <span className="h-4 w-4" style={{ backgroundColor: opt.accent }} />
                      <span className="h-4 w-4" style={{ backgroundColor: opt.ink }} />
                    </span>
                    <span className="text-sm font-medium">{opt.label}</span>
                  </div>
                  {selected ? <Check aria-hidden="true" size={16} className="text-(color:--accent-teal)" /> : null}
                </div>
                <span className="text-xs text-(color:--ink-muted)">{PALETTE_NOTES[opt.id]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 2. Top banner (Hero) */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold">2. Opening banner (top of page)</legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {STYLE_CATALOGUE.hero.map((opt) => {
            const selected = value.hero === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setAxis('hero', opt.id)}
                className={`flex min-h-14 flex-col items-start justify-between gap-1 rounded-xl border p-3 text-left transition-all ${
                  selected
                    ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                    : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-medium">{opt.label}</span>
                  {selected ? <Check aria-hidden="true" size={15} className="text-(color:--accent-teal)" /> : null}
                </div>
                <span className="text-xs text-(color:--ink-muted)">{HERO_NOTES[opt.id]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 3. Content layout */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold">3. Section layout</legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {STYLE_CATALOGUE.layout.map((opt) => {
            const selected = value.layout === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setAxis('layout', opt.id)}
                className={`flex min-h-14 flex-col items-start justify-between gap-1 rounded-xl border p-3 text-left transition-all ${
                  selected
                    ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                    : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-medium">{opt.label}</span>
                  {selected ? <Check aria-hidden="true" size={15} className="text-(color:--accent-teal)" /> : null}
                </div>
                <span className="text-xs text-(color:--ink-muted)">{LAYOUT_NOTES[opt.id]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 4. Navigation & 5. Font mood */}
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold">4. Menu placement</legend>
          <div className="space-y-2">
            {STYLE_CATALOGUE.nav.map((opt) => {
              const selected = value.nav === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAxis('nav', opt.id)}
                  className={`flex min-h-12 w-full flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    selected
                      ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                      : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-sm font-medium">{opt.label}</span>
                    {selected ? <Check aria-hidden="true" size={15} className="text-(color:--accent-teal)" /> : null}
                  </div>
                  <span className="text-xs text-(color:--ink-muted)">{NAV_NOTES[opt.id]}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2.5">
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
                  className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                    selected
                      ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                      : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                  }`}
                >
                  <div>
                    <div className={`text-sm font-semibold ${meta.sampleClass}`}>{opt.label}</div>
                    <div className="text-xs text-(color:--ink-muted)">{meta.note}</div>
                  </div>
                  {selected ? <Check aria-hidden="true" size={15} className="text-(color:--accent-teal)" /> : null}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {/* 6. Animation level */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold">6. Page motion</legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {STYLE_CATALOGUE.motion.map((opt) => {
            const selected = value.motion === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setAxis('motion', opt.id)}
                className={`flex min-h-12 flex-col items-start rounded-xl border p-3 text-left transition-all ${
                  selected
                    ? 'border-(color:--accent-teal) bg-(--bg-surface) ring-2 ring-(color:--accent-teal)'
                    : 'border-(color:--border-subtle) bg-(--bg-surface) hover:bg-(--bg-surface-muted)'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-medium">{opt.label}</span>
                  {selected ? <Check aria-hidden="true" size={15} className="text-(color:--accent-teal)" /> : null}
                </div>
                <span className="text-xs text-(color:--ink-muted)">{MOTION_NOTES[opt.id]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
