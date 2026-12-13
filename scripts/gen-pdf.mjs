import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const md = readFileSync('docs/PROJECT_UPDATE.md', 'utf8');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
body { font-family: system-ui, sans-serif; max-width: 720px; margin: 40px auto; line-height: 1.5; color: #111; }
pre { white-space: pre-wrap; font-family: inherit; }
</style></head><body><pre>${md.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html);
await page.pdf({ path: 'docs/PROJECT_UPDATE.pdf', format: 'A4', margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' } });
await browser.close();
