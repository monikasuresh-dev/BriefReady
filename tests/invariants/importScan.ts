import { readdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

export interface ImportViolation {
  file: string;
  specifier: string;
  reason: string;
}

export interface EngineRoots {
  engine: string;
  rules: string;
}

// Matches: import x from 'a' | export * from 'a' | import 'a' | import('a') | require('a')
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"])([^'"]+)\1/g;
// Every dynamic import must be import('literal'). Anything else (a variable, 'a' + b) is computed
// and cannot be checked, so it is refused.
const ANY_DYNAMIC_IMPORT = /\bimport\s*\(/g;
const LITERAL_DYNAMIC_IMPORT = /\bimport\s*\(\s*(['"])[^'"]+\1\s*[,)]/g;

function hasComputedDynamicImport(code: string): boolean {
  const all = code.match(ANY_DYNAMIC_IMPORT)?.length ?? 0;
  const literal = code.match(LITERAL_DYNAMIC_IMPORT)?.length ?? 0;
  return all > literal;
}
// The "@engine" and "@rules" aliases are the only aliases the engine may use.
const ALLOWED_ALIAS = /^@(engine|rules)(\/|$)/;

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function isInside(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

export function findImportViolations(
  source: string,
  filePath: string,
  roots: EngineRoots,
): ImportViolation[] {
  const code = stripComments(source);
  const violations: ImportViolation[] = [];

  if (hasComputedDynamicImport(code)) {
    violations.push({
      file: filePath,
      specifier: 'import(...)',
      reason: 'dynamic import with a computed specifier cannot be checked',
    });
  }

  for (const match of code.matchAll(SPECIFIER)) {
    const specifier = match[2] ?? '';
    if (ALLOWED_ALIAS.test(specifier)) continue;

    if (specifier.startsWith('.')) {
      const resolved = resolve(dirname(filePath), specifier);
      if (!isInside(roots.engine, resolved) && !isInside(roots.rules, resolved)) {
        violations.push({
          file: filePath,
          specifier,
          reason: 'resolves outside src/engine and src/rules',
        });
      }
      continue;
    }

    violations.push({
      file: filePath,
      specifier,
      reason: 'the engine may import only its own files and src/rules, never a package or another module',
    });
  }

  return violations;
}

// Source files of the engine. Test files are skipped: they may import the test runner.
export function listEngineSourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listEngineSourceFiles(path));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      files.push(path);
    }
  }
  return files.sort();
}

export function scanEngine(roots: EngineRoots): { files: string[]; violations: ImportViolation[] } {
  const files = listEngineSourceFiles(roots.engine);
  const violations = files.flatMap((file) => findImportViolations(readFileSync(file, 'utf8'), file, roots));
  return { files, violations };
}
