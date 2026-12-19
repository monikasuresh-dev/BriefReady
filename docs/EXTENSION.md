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

- `chrome://extensions` or Chrome Web Store -> displays a restricted-page notice with a paste fallback because Chrome prevents normal script injection on these pages.
- Built-in PDF viewer -> displays a PDF limitation notice with a paste fallback when direct text extraction is unavailable.
- Google Docs / Figma -> displays a canvas-editor limitation notice with a paste fallback when document content cannot be accessed through the page DOM.
- Long brief or job post -> extracts available selected or main-page text, runs it through the BriefReady analysis engine, and displays findings, highlights, and copyable clarification questions.
- Empty text selection -> displays a notice asking the user to select text before using **Read selected text**.
- Local file URLs -> requires the appropriate Chrome file access permission before webpage content can be extracted.
- Cross-origin frames -> content that cannot be accessed due to browser security restrictions is excluded from extraction.