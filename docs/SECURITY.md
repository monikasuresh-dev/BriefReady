# Security notes

BriefReady has no server, no account and no network calls of its own, so the risks are different from a normal web app. They are (1) the pasted text and the links and codes people hand each other, which are untrusted input, (2) what is kept in the browser, and (3) what the page and the extension are allowed to load.

## What the design guarantees

- **No requests to other sites.** The web build's page policy (`index.html`, written by `config/csp.ts`) allows only the site's own files. The extension's manifest policy now does the same (`default-src 'self'`, `connect-src 'none'`). Both are exercised in the browser tests.
- **Text is shown as text.** No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function` anywhere (ESLint bans them). Pasted text can never run as code.
- **Nothing is stored unless you switch saving on.** One `localStorage` key, `briefready:projects:v2`. **Clear all data** removes it.
- **Everything read back is checked.** Saved projects, client links and reply codes are validated field by field and size-limited before they are used.
- **No secrets exist.** There are no keys, tokens or environment values in the code or in the repository history (scanned for common key formats and key files).

## Round 3 review: what was found and what changed

| # | Problem | Effect | Fix | Test |
| --- | --- | --- | --- | --- |
| 1 | The link builder and scope guard kept their state when you switched project. | A question or later message written for one client could be sent in, or saved into, another client's project. | Panes are keyed by project. | `audit-regressions` (3 tests), e2e *two clients at once* |
| 2 | A client link's hash was never checked, and the reply echoed it back. | A link edited on the way (for example a changed question) was shown to the client and its reply accepted as if unchanged. | The client page recomputes the hash and refuses a mismatch; replies carry the verified hash. | `hardening`, `audit-regressions`, e2e |
| 3 | Numeric text made the engine quadratic. | 50,000 characters such as `5k 5k 5k…` left the page on "Reviewing…" for over 50 s; others took 19–31 s. | Bounded patterns and windows, a match cap per pattern, a binary search, plus a 15 s watchdog that stops any review and says so. | `perf-adversarial`, e2e |
| 4 | Changing project type or fixing the request threw away imported client answers for good, and the reply could not be re-imported. | Silent loss of client answers. | Replies are kept and re-applied on top of every fresh review. A corrected reply is accepted; only an exact repeat is skipped. | `audit-regressions` |
| 5 | Reply values were not checked against the questions. | A hand-edited reply could create a Confirmed date "banana" or a style of "undefined, undefined…". | Answers are checked against each question's type and options; style choices must be complete and valid. Dropped answers are reported. | `hardening`, `audit-regressions` |
| 6 | Wrongly shaped saved data crashed the page on every load, and **Try again** could not recover. | A permanent white screen. | Saved data is validated (bad items dropped), and the error screen always offers **Clear saved data and reload**. | `sanitize`, e2e |
| 7 | Two tabs wrote the whole store, last writer winning. | A stale tab silently deleted projects made in another; **Clear all data** was undone by another tab. | Tabs listen for changes, pause saving and offer to reload. | `audit-regressions`, e2e |
| 8 | A topic or id named `constructor`/`__proto__` in a link or file could crash the client page or the validator. | A crafted link could break the page. | Strict id and topic names, own-key lookups only. | `hardening`, `topic-answers` |
| 9 | Links and replies were expanded with no size limit. | A short crafted code could expand to tens of megabytes (about 12 KB gave 20 MB). | Length is capped before expanding (links 8,000 characters, replies 24,000) and the result is capped at 64,000. | `hardening` |
| 10 | Exported Markdown carried client text unescaped. | Pasted HTML, links, images or line breaks became real structure when the file was previewed. | Text is collapsed to one line and `<`, `>`, `[`, `]` are escaped. | `export-safety` |
| 11 | The extension's policy only restricted scripts. | The "no network requests" promise was not enforced in the extension. | Full policy in `manifest.json`. | `extension.test.ts` |
| 12 | A `#r=` link replaced a draft that had been typed but not reviewed. | Lost work. | A new project is made instead. | `audit-regressions` |

The same review also fixed: duplicate version numbers and a button that said "Version 3" while saving "Version 2", change notes that always said "Version 1", a download that could be cancelled by revoking its file too early, a delete with no confirmation, project switching being impossible on a phone, question edits missing from the Markdown and text exports, and written answers such as "banana purple elephant" being accepted for 18 of 27 topics.

## Limits you should know about

- **Links are not signed.** Anyone can build a valid link or reply (a hash cannot authenticate, because anyone can recompute it). The check catches damage and naive tampering, not a determined impersonator. The client page now says never to type passwords or card details, and replies are described as "a message from the client, not proof of identity".
- **GitHub Pages ignores `public/_headers`.** There, only the policy inside `index.html` applies, so `frame-ancestors`, `X-Content-Type-Options` and `Referrer-Policy` are not sent. Browsers keep storage separate for pages inside another site's frame, so framing the app cannot reach saved projects, but a host that reads `_headers` (Netlify, Cloudflare Pages) is stronger.
- **Storage is shared by every page on the same origin.** On GitHub Pages the origin is `<user>.github.io`, so another project hosted under the same account could read saved projects. Keep it to pages you control, or use a custom domain.
- **Word lists are English.** Answers written mostly in another script are accepted without the word-list check.
- **Decompression is bounded, not streamed.** The size caps above limit a hostile code to a fraction of a second of work.
- **Not checked here:** Firefox packaging (`pnpm build:extension:firefox`), the Chrome Web Store, Safari, and automatic dependency updates. At review time `npm audit` reported no advisories. GitHub Actions in `.github/workflows` are pinned by tag, not by commit.

## Reporting

Please report a problem privately to the team before opening a public issue.
