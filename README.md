# BriefReady

**From a vague client project request to a clear, editable brief, without guessing.**

BriefReady is a browser-only web app (plus a Manifest V3 side-panel extension) built by **Team Vedalams** for freelancers and small teams. Paste an email or chat request and it separates what the client **Confirmed**, what is **Unclear**, and which key decisions are **Missing**. From that you can export an editable brief, a deliverables checklist and ranked questions, send the client a questionnaire link, and guard the agreed scope when later messages arrive.

## What it does

| Round 3 improvement | What you do | Where |
| --- | --- | --- |
| **1. Browser extension** | Open any page that holds a client request and review it in the side panel, or send the text to the full workspace. | `extension/`, [guide](docs/EXTENSION.md) |
| **2. Client link and style chooser** | Pick the open questions, create a link, send it. The client answers step by step (dates, choices, and a live visual style chooser) and sends back a reply code. Importing it turns answers into Confirmed brief fields. | *Client link* in the sidebar |
| **3. Scope-change guard** | Lock the brief as Version 1. Paste a later message to see contradictions, new asks and possible changes with both quotes side by side. Accept changes into Version 2, 3, and so on. | *Scope guard* in the sidebar |

## Three code-enforced promises

1. **Nothing is invented.** Brief fields and checklist items come only from guard-verified *Confirmed* findings. Everything else reads *To be confirmed*.
2. **Everything is traceable.** Every Confirmed and Unclear point quotes the client's exact words at verified offsets.
3. **Private and human-led.** No server, no account, no analytics, no runtime AI. The web build blocks requests to other sites with a Content Security Policy, and nothing is saved unless you turn saving on. See [SECURITY.md](docs/SECURITY.md) for exactly what is and is not guaranteed.

## Run it

**You need:** [Node.js](https://nodejs.org) 22 or newer, and [pnpm](https://pnpm.io) 12 (the version is pinned in `package.json`; `corepack enable` or `npm install -g pnpm@12` gets it).

```bash
git clone https://github.com/monikasuresh-dev/BriefReady.git
cd BriefReady
pnpm install
pnpm dev            # http://localhost:5173
```

That is all you need to try it. Open the page and click one of the example requests.

### Try the main journey (about two minutes)

1. Click **A bakery website** (or paste any client message) and press **Review request**.
2. Open **Client link**, press **Create client link**, then **Open in new tab**. This is what your client sees.
3. Answer the questions in the new tab, choose a look, and press **Confirm and get reply code**. Copy the code.
4. Back in the first tab, paste the code under **Import client reply**. The answers appear as Confirmed fields in **Review**.
5. In **Review** press **Lock as version 1**, then open **Scope guard**, paste *"Actually we also want a shop and the budget is 2 lakh"* and compare.

> **Keep the project saved while you wait for a reply.** BriefReady forgets everything when the tab is refreshed unless you switch on *Save my draft in this browser* (the link screen offers a one-click button). A reply can only be matched to a link the project remembers. If you have lost it, download the backup file when you create a link and use **Restore a sent link** later.

### Everyday commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Local dev server with hot reload. |
| `pnpm check` | Typecheck, lint, every unit and component test, then a production build. Run this before you push. |
| `pnpm test` | Unit and component tests only (Vitest). |
| `pnpm build` | Production build into `dist/`. |
| `pnpm preview` | Serve the production build locally. |
| `pnpm e2e` | Browser end-to-end tests (Playwright). First run `pnpm exec playwright install chromium`, or set `PW_CHROMIUM_PATH` to an installed Chrome/Chromium. It builds and serves the app itself. |
| `pnpm build:extension` | Build the extension into `dist-extension/`. |

### Load the browser extension

```bash
pnpm build:extension
```

Open `chrome://extensions`, switch on **Developer mode**, choose **Load unpacked** and select the `dist-extension/` folder. Pin BriefReady, open a page with a client request and click the icon. The side panel reads the page you are on only when you click it (`activeTab`); it has no other access. Details and limits: [docs/EXTENSION.md](docs/EXTENSION.md). Rebuild after any code change.

### Deploy

The site is static. For GitHub Pages under `https://<user>.github.io/<repo>/`:

```bash
BASE_PATH=<repo> pnpm build      # upload dist/
```

The included workflow `.github/workflows/deploy.yml` does this on every push to `main`. Security headers in `public/_headers` are only used by hosts that read that file (Netlify, Cloudflare Pages); GitHub Pages ignores it. The page policy in `index.html` applies everywhere.

## What is stored, and where

| Data | Where | When |
| --- | --- | --- |
| Pasted request, edits, links, replies, versions | `localStorage` of this browser, key `briefready:projects:v2` | Only after you switch on **Save my draft in this browser**. **Clear all data** removes it. |
| The client's answers on the link page | Memory of that tab only | Gone on refresh or close. Nothing is sent anywhere until they pass you the reply code. |
| Anything else | Nowhere | There is no server. |

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `pnpm: command not found` | `corepack enable`, or `npm install -g pnpm@12`. |
| Install fails on an old Node | Use Node 22 or newer (`node --version`). |
| `pnpm e2e` cannot find a browser | `pnpm exec playwright install chromium`, or `PW_CHROMIUM_PATH=/path/to/chrome pnpm e2e`. |
| Page is blank after deploying to a sub-path | Build with `BASE_PATH=<repo name>`. |
| "Something went wrong" screen | Press **Try again**. If it comes back, press **Clear saved data and reload** (this removes saved projects from this browser). |
| A client reply says it does not match | The link was made in a session that was refreshed without saving. Use **Restore a sent link** with the backup file, or ask for a new link. |
| Extension shows "restricted page" | Browsers do not let extensions read `chrome://` pages, the Web Store, PDFs or `file://` pages. Paste the text instead. |

## Project layout

```mermaid
flowchart LR
  Input["Input<br/>(paste · samples · extension · client reply)"] --> Store["Store and Web Worker<br/>(src/store · src/worker)"]
  Store --> Engine["Pure deterministic engine<br/>(src/engine + src/rules)"]
  Engine --> Guard["Quote-verification guard<br/>(src/engine/guard.ts)"]
  Guard --> UI["Accessible UI<br/>(Review · Draft · Client link · Scope guard)"]
```

- `src/engine/`: segmentation, project-type scoring, matchers, missing-decision checklists, quote guard, brief/checklist/question generators, reply merge, scope-change detector. No DOM, no clock, no randomness.
- `src/rules/`: JSON word lists and checklists for six project types.
- `src/link/`: the `BR1.` link and reply codec (`lz-string` plus SHA-256), validation, integrity check and `.briefready.json` files.
- `src/store/`: project state, autosave, validation of saved data, the analysis hook and watchdog.
- `src/ui/`: React 19 and Tailwind v4 screens. `extension/`: the Manifest V3 extension.
- `tests/`: corpus, invariants, accessibility and end-to-end suites. Unit tests sit beside the code.

## Documentation

- [Security notes and review findings](docs/SECURITY.md)
- [Architecture and guard](docs/ARCHITECTURE.md) · [Rules guide](docs/RULES.md) · [Testing guide](docs/TESTING.md)
- [Measured test report](docs/TEST_REPORT.md) · [Disclosures and licences](DISCLOSURES.md)
- [Features matrix](docs/FEATURES.md) · [Browser extension guide](docs/EXTENSION.md) · [3-minute demo script](docs/DEMO_SCRIPT.md)
- [Round 3 submission notes](docs/ROUND3_SUBMISSION.md) · [Round 2 update](docs/PROJECT_UPDATE.md) · [Changes from the Round 1 plan](docs/CHANGES_FROM_PLAN.md)
- [Accessibility](docs/ACCESSIBILITY.md) · [Usability protocol](docs/USABILITY.md)
