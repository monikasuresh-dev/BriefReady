import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

const srcDir = root('dist-extension');
const outDir = root('dist-extension-firefox');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(srcDir, outDir, { recursive: true });

const chromeManifest = JSON.parse(readFileSync(root('dist-extension/manifest.json'), 'utf8'));

const firefoxManifest = {
  manifest_version: 3,
  name: chromeManifest.name,
  version: chromeManifest.version,
  description: chromeManifest.description,
  permissions: ['activeTab', 'scripting'],
  icons: chromeManifest.icons,
  action: chromeManifest.action,
  sidebar_action: {
    default_title: 'BriefReady',
    default_panel: 'sidepanel.html',
    default_icon: chromeManifest.icons,
  },
  background: {
    scripts: ['background.js'],
    type: 'module',
  },
  browser_specific_settings: {
    gecko: {
      id: 'briefready@vedalams.local',
      strict_min_version: '121.0',
    },
  },
  content_security_policy: chromeManifest.content_security_policy,
};

writeFileSync(root('dist-extension-firefox/manifest.json'), `${JSON.stringify(firefoxManifest, null, 2)}\n`, 'utf8');
