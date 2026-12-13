# BriefReady Browser Extension (Manifest V3)

## Install (Load unpacked)

1. Run `pnpm build:extension` to build `dist-extension/`.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `dist-extension/`.

## Permissions explained

- `activeTab`: grants temporary access only to the tab you explicitly click.
- `scripting`: reads the current selection or main page text when you click **Read selected text** or **Read this page**.
- `sidePanel`: opens the BriefReady review panel beside the page.
- No `host_permissions`, no `content_scripts`, no background network calls.

## Limits & manual test checklist

- `chrome://extensions` or Chrome Web Store -> shows restricted-page notice + paste fallback.
- Built-in PDF viewer -> shows PDF notice + paste fallback.
- Google Docs / Figma -> shows canvas-editor notice + paste fallback.
- Long brief or job post -> reviews selected or main text with highlights and copyable questions.
