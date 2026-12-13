// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { findImportViolations, scanEngine, type EngineRoots } from './importScan';

const roots: EngineRoots = {
  engine: fileURLToPath(new URL('../../src/engine', import.meta.url)),
  rules: fileURLToPath(new URL('../../src/rules', import.meta.url)),
};
const engineFile = `${roots.engine}/example.ts`;

describe('invariant I9: engine purity (imports)', () => {
  it('scans at least one engine file, so an empty scan can never pass by accident', () => {
    expect(scanEngine(roots).files.length).toBeGreaterThan(0);
  });

  it('finds no import from outside src/engine or src/rules', () => {
    expect(scanEngine(roots).violations).toEqual([]);
  });
});

describe('the import scanner itself', () => {
  const bad: [string, string][] = [
    ['a package', "import React from 'react';"],
    ['a node module', "import { readFileSync } from 'node:fs';"],
    ['the UI by relative path', "import { Card } from '../ui/Card';"],
    ['the store by relative path', "import { store } from '../../store/reviewReducer';"],
    ['a re-export from another module', "export * from '../link/codec';"],
    ['a type import from a package', "import type { FC } from 'react';"],
    ['a side-effect import', "import 'lz-string';"],
    ['a dynamic import', "const m = await import('../link/codec');"],
    ['a computed dynamic import', "const m = await import('./' + name);"],
    ['a require call', "const fs = require('fs');"],
    ['a forbidden alias', "import { x } from '@ui/copy';"],
  ];

  it.each(bad)('flags %s', (_name, source) => {
    expect(findImportViolations(source, engineFile, roots).length).toBeGreaterThan(0);
  });

  const good: [string, string][] = [
    ['a sibling file', "import { guard } from './guard';"],
    ['a nested engine file', "import { vague } from './matchers/vague';"],
    ['the rules folder by relative path', "import vague from '../rules/vague-terms.json';"],
    ['the rules alias', "import vague from '@rules/vague-terms.json';"],
    ['the engine alias', "import { analyze } from '@engine/analyze';"],
    ['a commented-out import', "// import React from 'react';"],
    ['an import inside a block comment', "/* import x from 'react'; */ export const a = 1;"],
  ];

  it.each(good)('allows %s', (_name, source) => {
    expect(findImportViolations(source, engineFile, roots)).toEqual([]);
  });
});
