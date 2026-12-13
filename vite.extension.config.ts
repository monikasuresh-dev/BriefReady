import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const dir = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

function copyManifest(): Plugin {
  return {
    name: 'briefready-extension-manifest',
    closeBundle() {
      mkdirSync(dir('./dist-extension/icons'), { recursive: true });
      copyFileSync(dir('./extension/manifest.json'), dir('./dist-extension/manifest.json'));
      for (const size of ['16', '48', '128']) {
        copyFileSync(
          dir(`./extension/icons/icon-${size}.png`),
          dir(`./dist-extension/icons/icon-${size}.png`),
        );
      }
    },
  };
}

export default defineConfig({
  root: dir('./extension'),
  base: './',
  plugins: [react(), tailwindcss(), copyManifest()],
  build: {
    outDir: dir('./dist-extension'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        sidepanel: dir('./extension/sidepanel.html'),
        workspace: dir('./extension/workspace.html'),
        background: dir('./extension/background.ts'),
      },
      output: {
        entryFileNames: '[name].js',
      },
    },
  },
});
