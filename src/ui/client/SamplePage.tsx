import { useEffect, useState } from 'react';
import { STYLE_CATALOGUE } from '../../link/payload';
import type { StyleChoice } from '../../link/payload';

export interface SamplePageProps {
  choice: StyleChoice;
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

const CAROUSEL_SLIDES = [
  {
    tag: '01 · Featured',
    headline: 'Showcase multiple highlights in a rotating banner',
    cta: 'View highlights',
    shapes: 'cards',
  },
  {
    tag: '02 · Client Stories',
    headline: 'Share recent projects and seasonal offers side by side',
    cta: 'See case studies',
    shapes: 'chart',
  },
  {
    tag: '03 · Take Action',
    headline: 'Guide visitors straight to booking or getting in touch',
    cta: 'Book a call',
    shapes: 'cta',
  },
] as const;

export function SamplePage({ choice, compact = false, replayKey = 0 }: SamplePageProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const palette = STYLE_CATALOGUE.palette.find((p) => p.id === choice.palette) ?? STYLE_CATALOGUE.palette[0];
  const isDark = choice.palette === 'dark-espresso';
  const heroOnAccentInk =
    choice.palette === 'forest-linen' ? '#f8fafc' : isDark ? '#1b1510' : palette.ink;
  const cardBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.72)';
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
      setSlideIndex((cur) => (cur + 1) % CAROUSEL_SLIDES.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [choice.hero, choice.motion, compact, paused]);

  return (
    <div
      key={replayKey}
      data-testid="sample-page"
      data-style={describeSamplePage(choice)}
      style={{ backgroundColor: palette.bg, color: palette.ink, borderColor: borderCol }}
      className={`overflow-hidden rounded-2xl border shadow-sm ${fontClass} ${motionStyle}`}
    >
      {/* Miniature browser chrome */}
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
            className="rounded-full border px-3 py-0.5 font-mono text-[10px] opacity-75"
          >
            your-project.example
          </span>
          <span className="font-mono text-[10px] opacity-60">{palette.label}</span>
        </div>
      ) : null}

      <div className={choice.nav === 'side-menu' ? 'grid grid-cols-[110px_1fr]' : 'block'}>
        {/* Navigation */}
        {choice.nav === 'top-bar' ? (
          <div
            style={{ borderColor: borderCol }}
            className={`flex items-center justify-between border-b ${compact ? 'px-2.5 py-1.5 text-[10px]' : 'px-4 py-2.5 text-xs'}`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: palette.accent }} />
              <span>Atelier Studio</span>
            </div>
            <div className="flex items-center gap-3 opacity-80">
              <span>Work</span>
              <span>About</span>
              <span
                style={{ backgroundColor: ctaBg, color: ctaInk }}
                className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
              >
                Contact
              </span>
            </div>
          </div>
        ) : (
          <div
            style={{ borderColor: borderCol, backgroundColor: cardBg }}
            className={`flex flex-col justify-between border-r ${compact ? 'p-2 text-[10px]' : 'p-3 text-xs'}`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-semibold">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: palette.accent }} />
                <span>Atelier</span>
              </div>
              <div className="space-y-1 pt-1 text-[11px] opacity-80">
                <div className="rounded px-1.5 py-0.5 font-medium" style={{ backgroundColor: palette.accent }}>
                  Overview
                </div>
                <div className="px-1.5 py-0.5">Services</div>
                <div className="px-1.5 py-0.5">Stories</div>
                <div className="px-1.5 py-0.5">Contact</div>
              </div>
            </div>
          </div>
        )}

        {/* Main page body */}
        <div className={compact ? 'space-y-2 p-2.5 text-[10px]' : 'space-y-4 p-4 text-xs'}>
          {/* Hero section */}
          {choice.hero === 'text-only' ? (
            <div
              style={{ backgroundColor: cardBg, borderColor: borderCol }}
              className="rounded-xl border px-4 py-5 text-center"
            >
              <div className="font-mono text-[10px] tracking-widest uppercase opacity-65">Crafted with care</div>
              <div className={`mt-1 font-semibold tracking-tight ${compact ? 'text-xs' : 'text-base'}`}>
                Clear ideas, built without guesswork.
              </div>
              <div className="mx-auto mt-1 max-w-xs text-[11px] opacity-75">
                A calm, typography-led opening focused on your core message.
              </div>
              <div className="mt-3 flex justify-center gap-2">
                <span
                  style={{ backgroundColor: ctaBg, color: ctaInk }}
                  className="rounded-lg px-3 py-1 text-[10px] font-medium"
                >
                  Get started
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
              className="grid items-center gap-3 rounded-xl p-3.5 sm:grid-cols-[1.2fr_1fr]"
            >
              <div>
                <div className="font-mono text-[9px] tracking-wider uppercase opacity-75">Featured</div>
                <div className={`mt-0.5 font-semibold leading-snug ${compact ? 'text-xs' : 'text-sm'}`}>
                  Thoughtful design for modern teams
                </div>
                <div className="mt-2 inline-block rounded-lg px-2.5 py-1 text-[10px] font-medium" style={{ backgroundColor: ctaBg, color: ctaInk }}>
                  Explore work
                </div>
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 140 80"
                className="h-20 w-full rounded-lg border border-black/10 bg-white/45"
              >
                <rect x="12" y="14" width="64" height="52" rx="6" fill="currentColor" opacity="0.18" />
                <circle cx="104" cy="34" r="16" fill="currentColor" opacity="0.28" />
                <rect x="88" y="56" width="34" height="8" rx="4" fill="currentColor" opacity="0.22" />
              </svg>
            </div>
          ) : (
            <div
              style={{ backgroundColor: palette.accent, color: heroOnAccentInk }}
              className="overflow-hidden rounded-xl p-3.5"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-mono uppercase opacity-80">
                  Slide {slideIndex + 1} of {CAROUSEL_SLIDES.length} ·{' '}
                  {CAROUSEL_SLIDES[slideIndex]?.tag}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous preview slide"
                    onClick={() =>
                      setSlideIndex((cur) => (cur - 1 + CAROUSEL_SLIDES.length) % CAROUSEL_SLIDES.length)
                    }
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md border border-current/25 bg-black/5 font-mono text-xs font-bold hover:bg-black/15"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next preview slide"
                    onClick={() => setSlideIndex((cur) => (cur + 1) % CAROUSEL_SLIDES.length)}
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md border border-current/25 bg-black/5 font-mono text-xs font-bold hover:bg-black/15"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="mt-1.5 overflow-hidden">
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
                  {CAROUSEL_SLIDES.map((slide, idx) => (
                    <div
                      key={slide.tag}
                      aria-hidden={idx !== slideIndex}
                      className="grid w-full shrink-0 items-center gap-3 sm:grid-cols-[1.15fr_1fr]"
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
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 140 70"
                        className="h-16 w-full rounded-lg border border-black/10 bg-white/45"
                      >
                        {slide.shapes === 'cards' ? (
                          <>
                            <rect x="10" y="10" width="52" height="50" rx="6" fill="currentColor" opacity="0.26" />
                            <rect x="68" y="14" width="42" height="42" rx="6" fill="currentColor" opacity="0.16" />
                            <rect x="116" y="18" width="14" height="34" rx="4" fill="currentColor" opacity="0.11" />
                          </>
                        ) : slide.shapes === 'chart' ? (
                          <>
                            <rect x="16" y="34" width="20" height="24" rx="4" fill="currentColor" opacity="0.22" />
                            <rect x="44" y="22" width="20" height="36" rx="4" fill="currentColor" opacity="0.3" />
                            <rect x="72" y="12" width="20" height="46" rx="4" fill="currentColor" opacity="0.38" />
                            <circle cx="114" cy="28" r="14" fill="currentColor" opacity="0.2" />
                          </>
                        ) : (
                          <>
                            <rect x="14" y="14" width="72" height="16" rx="5" fill="currentColor" opacity="0.24" />
                            <rect x="14" y="36" width="50" height="18" rx="9" fill="currentColor" opacity="0.36" />
                            <circle cx="108" cy="35" r="18" fill="currentColor" opacity="0.22" />
                          </>
                        )}
                      </svg>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                {CAROUSEL_SLIDES.map((slide, idx) => {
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
              {['Fast setup', 'Clear scope', 'Easy handoff'].map((title, idx) => (
                <div
                  key={title}
                  style={{ backgroundColor: cardBg, borderColor: borderCol }}
                  className="rounded-xl border p-2.5"
                >
                  <div
                    style={{ backgroundColor: palette.accent }}
                    className="mb-1.5 h-4 w-4 rounded-md opacity-85"
                  />
                  <div className="font-semibold">{title}</div>
                  <div className="mt-0.5 text-[10px] opacity-70">Section 0{idx + 1}</div>
                </div>
              ))}
            </div>
          ) : choice.layout === 'list' ? (
            <div className="space-y-1.5">
              {['01 · Discovery & goals', '02 · Design & feedback', '03 · Launch & support'].map((row) => (
                <div
                  key={row}
                  style={{ backgroundColor: cardBg, borderColor: borderCol }}
                  className="flex items-center justify-between rounded-lg border px-3 py-2"
                >
                  <span className="font-medium">{row}</span>
                  <span aria-hidden="true" className="opacity-60">→</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {[
                { title: 'Story-led blocks', flip: false },
                { title: 'Side-by-side visuals', flip: true },
              ].map((sec) => (
                <div
                  key={sec.title}
                  style={{ backgroundColor: cardBg, borderColor: borderCol }}
                  className="grid grid-cols-2 items-center gap-2.5 rounded-xl border p-2.5"
                >
                  {sec.flip ? (
                    <>
                      <div>
                        <div className="font-semibold">{sec.title}</div>
                        <div className="text-[10px] opacity-70">Balanced text & imagery</div>
                      </div>
                      <div className="h-9 rounded-lg opacity-70" style={{ backgroundColor: palette.accent }} />
                    </>
                  ) : (
                    <>
                      <div className="h-9 rounded-lg opacity-70" style={{ backgroundColor: palette.accent }} />
                      <div>
                        <div className="font-semibold">{sec.title}</div>
                        <div className="text-[10px] opacity-70">Alternating rhythm</div>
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
