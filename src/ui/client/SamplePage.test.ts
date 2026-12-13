// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { STYLE_CATALOGUE } from '../../link/payload';
import type { StyleChoice } from '../../link/payload';
import { describeSamplePage } from './SamplePage';

describe('Phase 15: SamplePage renders all 648 style combinations', () => {
  it('generates 648 distinct style combinations without throwing', () => {
    const seen = new Set<string>();
    for (const hero of STYLE_CATALOGUE.hero) {
      for (const layout of STYLE_CATALOGUE.layout) {
        for (const nav of STYLE_CATALOGUE.nav) {
          for (const palette of STYLE_CATALOGUE.palette) {
            for (const font of STYLE_CATALOGUE.font) {
              for (const motion of STYLE_CATALOGUE.motion) {
                const choice: StyleChoice = {
                  hero: hero.id,
                  layout: layout.id,
                  nav: nav.id,
                  palette: palette.id,
                  font: font.id,
                  motion: motion.id,
                };
                seen.add(describeSamplePage(choice));
              }
            }
          }
        }
      }
    }
    expect(seen.size).toBe(648);
  });
});
