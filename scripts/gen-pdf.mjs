import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

function imgDataUri(relPath) {
  const b64 = readFileSync(relPath).toString('base64');
  return `data:image/png;base64,${b64}`;
}

const screen1 = imgDataUri('docs/screens/screen1-worked-example.png');
const screen2 = imgDataUri('docs/screens/screen2-edited-brief.png');
const screen3 = imgDataUri('docs/screens/screen3-conflict-app.png');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>BriefReady — Round 2 Submission: The Build | Team Vedalams</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Inter', 'Helvetica Neue', Arial, system-ui, sans-serif;
    font-size: 9.6pt;
    line-height: 1.48;
    color: #1e293b;
    background: #ffffff;
  }
  .eyebrow {
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #b45309;
    text-transform: uppercase;
    margin: 0 0 4px 0;
  }
  h1.cover-title {
    font-size: 27pt;
    font-weight: 800;
    color: #0f766e;
    margin: 0 0 4px 0;
    letter-spacing: -0.02em;
  }
  .tagline {
    font-size: 11.5pt;
    font-style: italic;
    color: #334155;
    margin: 0 0 14px 0;
  }
  h2 {
    font-size: 13.5pt;
    font-weight: 700;
    color: #0f766e;
    margin: 18px 0 7px 0;
    page-break-after: avoid;
    break-after: avoid;
  }
  h3 {
    font-size: 10.6pt;
    font-weight: 700;
    color: #0f766e;
    margin: 13px 0 5px 0;
    page-break-after: avoid;
    break-after: avoid;
  }
  h4 {
    font-size: 9.8pt;
    font-weight: 700;
    color: #0f766e;
    margin: 11px 0 4px 0;
    page-break-after: avoid;
    break-after: avoid;
  }
  p { margin: 0 0 8px 0; }
  ul { margin: 4px 0 10px 0; padding-left: 18px; }
  li { margin-bottom: 4px; }
  code {
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 8.5pt;
    background: #f1f5f9;
    padding: 1px 4px;
    border-radius: 3px;
    color: #0f172a;
  }
  a { color: #0f766e; text-decoration: none; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 7px 0 12px 0;
    font-size: 8.8pt;
  }
  tr { page-break-inside: avoid; break-inside: avoid; }
  th {
    background: #0f766e;
    color: #ffffff;
    font-weight: 700;
    text-align: left;
    padding: 6px 8px;
    border: 1px solid #0f766e;
    vertical-align: top;
  }
  td {
    padding: 6px 8px;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }
  tbody tr:nth-child(even) td { background: #f8fafc; }
  table.kv td:first-child {
    width: 26%;
    font-weight: 700;
    background: #e6f4f1;
    color: #0f172a;
  }
  table.kv td:last-child { background: #ffffff; }
  .callout {
    background: #f0fdfa;
    border-left: 3.5px solid #0f766e;
    padding: 8px 11px;
    margin: 8px 0 12px 0;
    font-size: 8.9pt;
    page-break-inside: avoid;
  }
  .flow-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 5px;
    margin: 8px 0 11px 0;
    page-break-inside: avoid;
  }
  .flow-step {
    border-radius: 5px;
    padding: 7px 5px;
    text-align: center;
    font-size: 7.9pt;
    line-height: 1.3;
    border: 1px solid #cbd5e1;
  }
  .flow-step strong { display: block; font-size: 8.6pt; margin-bottom: 2px; }
  .flow-human { background: #fef3c7; border-color: #f59e0b; color: #78350f; }
  .flow-auto { background: #e6f4f1; border-color: #99f6e4; color: #134e4a; }
  .figure-card {
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    padding: 8px;
    margin: 9px 0 13px 0;
    background: #f8fafc;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .figure-card img {
    width: 100%;
    height: auto;
    display: block;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
  }
  .figure-caption {
    margin-top: 6px;
    font-size: 8.3pt;
    color: #334155;
  }
  .page-break { page-break-before: always; break-before: page; }
</style>
</head>
<body>

<!-- COVER / PAGE 1 -->
<p class="eyebrow">ROUND 2 SUBMISSION | THE BUILD</p>
<h1 class="cover-title">BriefReady</h1>
<p class="tagline">From a vague project request to a clear, editable brief, without guessing.</p>

<table class="kv">
  <tbody>
    <tr><td>Problem statement</td><td>Project Brief Review (BriefReady)</td></tr>
    <tr><td>Team name</td><td>Vedalams</td></tr>
    <tr><td>Institution / organisation</td><td>SSN College of Engineering (team lead's institution); members also from RMK Engineering College and Shiv Nadar University</td></tr>
    <tr><td>Event / track</td><td>codeencoders</td></tr>
    <tr><td>Live link</td><td><a href="https://monikasuresh-dev.github.io/BriefReady/">https://monikasuresh-dev.github.io/BriefReady/</a></td></tr>
    <tr><td>Source repository</td><td><a href="https://github.com/monikasuresh-dev/BriefReady">https://github.com/monikasuresh-dev/BriefReady</a></td></tr>
  </tbody>
</table>

<h2>The build at a glance</h2>
<p>Round 1 described BriefReady as a website where the user pastes one client request and gets a draft brief that separates what the client actually said from what is vague and what is missing. In Round 2 that plan is now a working product. A judge can open the live link, paste a request or click one of six samples, and complete the whole journey with no walkthrough: review the highlighted request, edit the brief, copy ranked client questions and export the brief as plain text, Markdown or print PDF. Every promise from Round 1 is enforced in code and verified by automated tests (<code>34</code> test suites, <code>436</code> passing tests via <code>pnpm check</code>):</p>
<ul>
  <li><strong>Nothing is invented (Invariant I1).</strong> Every brief field and checklist item is built exclusively from guard-verified <code>Confirmed</code> findings. Unconfirmed fields read <em>To be confirmed</em> (or <em>None stated</em> for exclusions).</li>
  <li><strong>Everything is traceable (Invariant I2).</strong> Every <code>Confirmed</code> and <code>Unclear</code> point cites the client's exact words at verified UTF-16 offsets, rechecked by an independent final guard before anything renders.</li>
  <li><strong>The human stays in charge and private (Invariants I5 to I7).</strong> Pasted text never leaves the browser. There is no server, no account, no analytics and no runtime AI.</li>
</ul>
<p>Our three named Round 3 improvements (Section 5.2) remain unchanged from Round 1: a Manifest V3 browser side-panel extension, a zero-server client clarification link with a 648-combination live visual style chooser, and a scope-change guard with a client contradiction detector. Early working builds of all three are already wired onto the shared engine in the repository ahead of Round 3 usability trials and polish.</p>

<h3>How this document maps to the Round 2 submission requirements</h3>
<table>
  <thead>
    <tr><th style="width:42%">Requirement from Round 2 &amp; our Round 1 plan</th><th>Where to look</th></tr>
  </thead>
  <tbody>
    <tr><td>Core workflow runs end to end with no walkthrough</td><td>Section 4.1 (two-minute demo path), Section 4.2 (live screenshots) and live link above</td></tr>
    <tr><td>Source repository, live link and cited verification files</td><td>Cover table; <code>README.md</code>, <code>docs/TEST_REPORT.md</code> and <code>DISCLOSURES.md</code> in repo</td></tr>
    <tr><td>List of completed features &amp; measured quality results</td><td>Section 5.1 (feature status), Section 6.2 and Section 9 (measured metrics)</td></tr>
    <tr><td>Technology, architecture &amp; known limitations</td><td>Section 6.1 (stack &amp; architecture), Section 6.2 (testing) and Section 6.3 (known limitations)</td></tr>
    <tr><td>Changes from the Round 1 plan &amp; user research status</td><td>Section 1.5 (research status) and Section 8.1 (what changed and why)</td></tr>
    <tr><td>The three named Round 3 improvements</td><td>Section 5.2, with owners in Section 7 and human-testing plan in Section 9</td></tr>
    <tr><td>Each member's actual Round 2 built contribution &amp; Git evidence</td><td>Section 11, Section 12 (what each member built in Round 2) and Appendix</td></tr>
  </tbody>
</table>

<p><strong>Contents:</strong> 1. Understanding of the problem &amp; validation status | 2. Users affected | 3. The solution we built | 4. Product workflow, demo path &amp; live screenshots | 5. Main features &amp; Round 3 tracks | 6. Technology, pipeline, testing &amp; known limitations | 7. Team responsibilities | 8. Development plan &amp; changes from Round 1 | 9. Measured results | 10. Future scope | 11. Team details | 12. What each member built in Round 2 | Appendix: Build-window &amp; rules compliance</p>

<!-- SECTION 1 -->
<h2>1. Our understanding of the problem statement</h2>
<h3>1.1 The problem</h3>
<p>Project requests usually arrive as a short chat message or email written by someone who knows what they want but not what a builder needs to know. Page counts, core features, content ownership, target dates and the definition of done are often left out. A builder who fills those gaps by guessing ends up with a different picture of the result than the client, surfacing late as scope disputes, unpaid rework or missed deadlines.</p>

<h3>1.2 The worked example from the problem statement, now running live</h3>
<p>Request: <em>“Build a modern website quickly.”</em> This is the first one-click sample in the live product, producing the exact reading we committed to in Round 1:</p>
<table>
  <thead>
    <tr><th style="width:28%">Point</th><th style="width:18%">Label</th><th style="width:16%">Quoted phrase</th><th>Why</th></tr>
  </thead>
  <tbody>
    <tr><td>A website is wanted</td><td>Confirmed</td><td>“website”</td><td>The only deliverable stated outright.</td></tr>
    <tr><td>Visual style</td><td>Unclear</td><td>“modern”</td><td>No examples, references or brand direction.</td></tr>
    <tr><td>Timeline</td><td>Unclear</td><td>“quickly”</td><td>No date or duration. Could mean days or months.</td></tr>
    <tr><td>Pages, features, content owner, approval, domain/hosting, revisions, budget</td><td>Missing (7 Missing decisions surfaced)</td><td>none</td><td>None of these Website checklist decisions is stated anywhere in the request.</td></tr>
  </tbody>
</table>
<p>The status pill reads <code>Guard: 10 of 10 quotes verified</code> (all 3 quoted spans verified verbatim plus 7 well-formed Missing items). The generated brief reads: <strong>Deliverable:</strong> website; <strong>Pages, Features, Visual style, Deadline:</strong> <em>To be confirmed</em>.</p>

<h3>1.3 Core restraint principles</h3>
<ul>
  <li><strong>The core failure is silent invention.</strong> Restraint beats fluency: BriefReady never promotes an assumption to Confirmed.</li>
  <li><strong>Three-way separation.</strong> <code>Confirmed</code> means explicitly stated; <code>Unclear</code> means present but vague, hedged, implausible (e.g. a past year like <code>2007</code> or <code>31 February</code>) or conflicting; <code>Missing</code> means an unsettled project-type decision.</li>
  <li><strong>Traceability &amp; human control.</strong> Every output is editable, resettable and traceable to highlighted client words.</li>
</ul>

<h3>1.4 What success looks like, and how it is checked in the build</h3>
<table>
  <thead>
    <tr><th style="width:32%">Success measure</th><th>How it is checked in the Round 2 build</th></tr>
  </thead>
  <tbody>
    <tr><td>No invented facts in the brief</td><td>Automated invariant suite (<code>tests/invariants/invariants.test.ts</code>): 200 <code>fast-check</code> property runs + 40-request corpus. <strong>Result: 0 invented facts.</strong></td></tr>
    <tr><td>Every shown quote is genuine</td><td>Corpus runner + independent final guard (<code>src/engine/guard.ts</code>). <strong>Result: 100.0% verbatim (640/640), 0 guard failures.</strong></td></tr>
    <tr><td>Vague wording is caught</td><td>40-request regression corpus + 20 unseen requests. <strong>Result: 100.0% corpus recall; &ge; 90% unseen recall.</strong></td></tr>
    <tr><td>Fast</td><td><strong>Measured automated speed:</strong> <code>&lt; 5 ms</code> engine runtime on typical briefs, <code>&lt; 80 ms</code> on 3,000-word tenders (Web Worker above 8,000 chars), and <code>2.18 s</code> scripted Playwright run across three sample reviews + brief editing. Timed human usability sessions move to Round 3 (Section 9).</td></tr>
  </tbody>
</table>

<h3>1.5 Problem validation and user-research status (honest accounting)</h3>
<p>In Round 1 we planned three validation activities: a corpus of 30+ realistic requests, 6–8 short freelancer conversations, and a short survey/usability pass. During the three-day Round 2 build window we prioritised building and verifying the <strong>40-request seeded regression corpus</strong> (<code>tests/corpus/requests.json</code>) plus a separate <strong>20-request unseen evaluation set</strong> (<code>tests/invariants/unseen.test.ts</code>) written by the team across all six project types and chat/email formats. Formal timed usability sessions with external freelancers and 3–5 role-play client round-trip tests have <strong>not yet been run</strong> and are scheduled for Round 3 using the protocol committed in <code>docs/USABILITY.md</code>. Following our Round 1 honesty pledge, we report no assumed participant figures here.</p>

<!-- SECTION 2 & 3 -->
<h2>2. Users affected by the problem</h2>
<table>
  <thead>
    <tr><th style="width:20%">Group</th><th style="width:24%">Who they are</th><th style="width:28%">Their situation</th><th>What BriefReady gives them</th></tr>
  </thead>
  <tbody>
    <tr><td>Primary: freelancers</td><td>Developers, designers, writers, video editors.</td><td>Requests arrive by chat, email or DM under time pressure with no PM.</td><td>Instant gap check, a confirmed-only brief to stand behind, and copyable client questions.</td></tr>
    <tr><td>Secondary: small teams &amp; studios</td><td>Agencies, student project teams, small studios.</td><td>Several teammates read one short brief and assume different things.</td><td>One shared written baseline with open questions visible to everyone.</td></tr>
    <tr><td>Indirect: clients</td><td>Often non-technical buyers with a clear goal in mind.</td><td>Unaware which technical or delivery decisions are missing.</td><td>Plain-language questions (~grade 8 reading level, &le; 25 words) without jargon.</td></tr>
  </tbody>
</table>

<h2>3. The solution we built</h2>
<table>
  <thead>
    <tr><th style="width:24%">Design principle</th><th>How the Round 2 codebase enforces it</th></tr>
  </thead>
  <tbody>
    <tr><td>Restraint over fluency</td><td>Ambiguous matches become <code>Unclear</code> or <code>Missing</code>. On overlap, <code>Unclear</code> beats <code>Confirmed</code>. Hedged statements (<em>“maybe a blog”</em>), past/invalid calendar dates, and uncued prices are downgraded or filtered.</td></tr>
    <tr><td>Show the evidence</td><td>Invariant I2: length-preserving text folding keeps exact UTF-16 indices so <code>original.slice(start, end) === quote</code> holds for every finding and related quote.</td></tr>
    <tr><td>The human decides</td><td>Every brief field is editable (with an <em>Edited by you</em> badge and <em>Reset to generated</em>), custom checklist items are badged <em>Added by you</em>, and nothing is sent automatically.</td></tr>
    <tr><td>Private &amp; deterministic</td><td><code>src/engine/</code> bans DOM, network, storage, <code>Date</code>, <code>Math.random</code> and locale APIs via ESLint and AST purity tests (<code>tests/invariants/engine-purity.test.ts</code>). Strict <code>default-src 'self'</code> CSP; opt-in autosave is OFF by default.</td></tr>
  </tbody>
</table>

<!-- SECTION 4 -->
<h2>4. Complete product workflow, demo path and live screenshots</h2>
<div class="flow-grid">
  <div class="flow-step flow-human"><strong>1. Paste</strong>Paste request or click 1 of 6 samples</div>
  <div class="flow-step flow-auto"><strong>2. Segment</strong>Sentence, bullet &amp; clause UTF-16 spans</div>
  <div class="flow-step flow-auto"><strong>3. Detect</strong>6 project types + 9 rule matchers</div>
  <div class="flow-step flow-auto"><strong>4. Label</strong>Confirmed, Unclear &amp; Missing</div>
  <div class="flow-step flow-auto"><strong>5. Guard</strong>Verify every quote slice verbatim</div>
  <div class="flow-step flow-auto"><strong>6. Draft</strong>Confirmed-only brief, checklist, questions</div>
  <div class="flow-step flow-human"><strong>7. Export</strong>Edit, copy, .md/.txt or print</div>
</div>

<h3>4.1 Two-minute judge demo path (no walkthrough required)</h3>
<table>
  <thead>
    <tr><th style="width:22%">Step</th><th style="width:9%">Time</th><th style="width:34%">What the judge does</th><th>What the judge sees</th></tr>
  </thead>
  <tbody>
    <tr><td>1. Worked example</td><td>20 s</td><td>Open live link and click <strong>A quick website</strong>.</td><td><code>website</code> Confirmed, <code>modern</code> &amp; <code>quickly</code> Unclear, 7 Missing items, <code>Guard: 10 of 10 quotes verified</code>.</td></tr>
    <tr><td>2. Extraction &amp; negation</td><td>30 s</td><td>Click <strong>A bakery website</strong> and inspect highlights.</td><td>8 Confirmed details extracted; <em>“No login needed”</em> recorded as an exclusion, never a feature.</td></tr>
    <tr><td>3. Human editing &amp; export</td><td>30 s</td><td>Edit <strong>Pages</strong> in Brief, open <strong>Questions</strong>, click <strong>Download .md</strong>.</td><td><em>Edited by you</em> badge + <em>Reset to generated</em>, ranked questions, and clean Markdown download.</td></tr>
    <tr><td>4. Conflict detection</td><td>20 s</td><td>Click <strong>A mixed-up app request</strong>.</td><td><em>“simple”</em> flagged Unclear (Blocking) against 4 complex features with verbatim related evidence.</td></tr>
  </tbody>
</table>

<h3>4.2 Live screenshots from the Round 2 build</h3>
<div class="figure-card">
  <img src="${screen1}" alt="Worked example review of Build a modern website quickly" />
  <div class="figure-caption"><strong>Figure 1 — Worked example (“Build a modern website quickly.”):</strong> Left pane highlights <em>modern</em> and <em>quickly</em> with dashed Unclear underlines and <em>website</em> with a solid Confirmed underline (1 Confirmed, 2 Unclear, 7 Missing). Right pane populates only <code>Deliverable: website</code> and marks unconfirmed fields <em>To be confirmed</em>.</div>
</div>

<div class="figure-card">
  <img src="${screen2}" alt="Bakery website brief with Edited by you badge and Reset to generated" />
  <div class="figure-caption"><strong>Figure 2 — Human-in-charge editing (“A bakery website”):</strong> Editing the <em>Pages</em> field displays the amber <em>Edited by you</em> badge alongside <em>Reset to generated</em> while preserving verbatim quote pills (<code>“website”</code>, <code>“logo”</code>, <code>“5-page”</code>, <code>“online menu”</code>, <code>“contact form”</code>) and recording <em>“No login needed”</em> as an exclusion.</div>
</div>

<div class="figure-card">
  <img src="${screen3}" alt="Conflict detection on A mixed-up app request and ranked Blocking questions" />
  <div class="figure-caption"><strong>Figure 3 — Contradiction detection &amp; ranked client questions (“A mixed-up app request”):</strong> Filtering to <em>Unclear (2)</em> surfaces <code>“simple”</code> flagged against four complex features on the left, paired with copy-ready <em>Blocking</em> client questions contextualised with the client's own wording (<code>“ASAP”</code>) on the right.</div>
</div>

<!-- SECTION 5 -->
<h2>5. Main features and Round 3 improvements</h2>
<h3>5.1 Must-have &amp; Should-have features (all delivered in Round 2)</h3>
<table>
  <thead>
    <tr><th style="width:27%">Feature (Round 1 Plan)</th><th style="width:57%">What it does in the Round 2 build</th><th>Status</th></tr>
  </thead>
  <tbody>
    <tr><td>Paste input &amp; highlighted original text (5.1)</td><td>Solid underline for Confirmed, dashed for Unclear, click-to-focus cards, <em>Show in text</em> scroll-back, and gentle short-input validation.</td><td>Delivered</td></tr>
    <tr><td>Nine rule-driven matchers (5.1, 5.2)</td><td>Extracts negations/replacements (<em>“instead of X”</em>), deliverables, quantities/named page lists/cued budgets, calendar-validated dates, features/formats, responsibilities, 64+ vague terms, hedges and conflicts; filters chat timestamps &amp; mobile email signatures.</td><td>Delivered</td></tr>
    <tr><td>Six project-type checklists &amp; override (5.1, 6.4)</td><td>Complete JSON checklists and brief templates for Website, Mobile/Web App, Logo/Branding, Video, Content Writing and General fallback, with manual override.</td><td>Delivered (ahead of plan)</td></tr>
    <tr><td>Independent Quote-Verification Guard (6.3)</td><td>Re-verifies every main and related quote slice before display; downgrades any mismatch so unverified text can never enter the brief.</td><td>Delivered</td></tr>
    <tr><td>Editable brief, checklist &amp; ranked questions (5.1)</td><td>Confirmed-only brief fields with edit/reset, deliverables checklist with custom <em>Added by you</em> items, and <code>Blocking</code> / <code>Important</code> / <code>Nice to know</code> questions (&le; 25 words).</td><td>Delivered</td></tr>
    <tr><td>Copy, export, print &amp; opt-in autosave (5.1, 5.2)</td><td>Copy single/all questions, copy text/Markdown, download <code>.txt</code>/<code>.md</code>, <code>@media print</code> layout, opt-in <code>localStorage</code> autosave (OFF by default) with <em>Clear all data</em>.</td><td>Delivered</td></tr>
    <tr><td>Six samples, Pale/Dark themes &amp; Web Worker (5.2)</td><td>Six one-click samples, accessible Pale &amp; Dark themes (<code>0</code> axe violations), and module Web Worker for inputs &gt; 8,000 chars (up to 50,000 chars).</td><td>Delivered</td></tr>
  </tbody>
</table>

<h3>5.2 The three named Round 3 improvements (unchanged in substance, early prototypes wired)</h3>
<table>
  <thead>
    <tr><th style="width:20%">Improvement</th><th style="width:36%">Minimum commitment for Round 3</th><th style="width:24%">Stretch</th><th>Current status at Round 2</th></tr>
  </thead>
  <tbody>
    <tr><td>1. Browser extension (Owner: Role D)</td><td>Manifest V3 Chrome side panel (<code>activeTab</code>, <code>scripting</code>, <code>sidePanel</code> only). Review selection or full page with highlights, tabs, notices on restricted/PDF/canvas pages, and clipboard/paste fallback.</td><td>Firefox MV3 build; one-click handoff (<code>#r=</code>) into full workspace.</td><td>Working build in <code>extension/</code> (<code>pnpm build:extension</code> &amp; <code>build:extension:firefox</code>); Round 3 adds real-site usability testing.</td></tr>
    <tr><td>2. Client clarification link &amp; style chooser (Owner: Role F)</td><td>Zero-server <code>#c=</code> fragment (<code>lz-string</code> + Web Crypto SHA-256), validated date/single/multi/text stepper, 648-combo CSS/SVG style chooser, summary, <code>BR1.</code> reply code/file &amp; verified import.</td><td>Interactive live miniature sample page with animated 3-slide carousel.</td><td>Working flow in <code>src/link/</code> &amp; <code>src/ui/client/</code>; Round 3 runs 3–5 role-play client trials &amp; UX refinements.</td></tr>
    <tr><td>3. Scope-change guard &amp; contradiction detector (Owner: Role B)</td><td>Immutable Version 1 lock; compare follow-up messages by normalised subject/value; side-by-side quote contradiction alerts (30 seeded test pairs); accept into Version 2, keep v1 or ask client.</td><td>Platform/choice conflicts, multi-version Markdown history export.</td><td>Working engine &amp; UI in <code>src/engine/scope/</code> &amp; <code>ScopeGuardPane.tsx</code>; Round 3 completes end-to-end hardening.</td></tr>
  </tbody>
</table>

<!-- SECTION 6 -->
<h2>6. Technology stack, pipeline, testing and known limitations</h2>
<h3>6.1 Stack &amp; architecture</h3>
<table>
  <thead>
    <tr><th style="width:22%">Layer</th><th style="width:44%">Implementation choice</th><th>Why</th></tr>
  </thead>
  <tbody>
    <tr><td>Front end &amp; styling</td><td>React 19, TypeScript 5.9 (<code>strict</code>, <code>noUncheckedIndexedAccess</code>), Vite 8, Tailwind CSS v4, <code>lucide-react</code>, self-hosted Fontsource variable fonts</td><td>Fast accessible UI; works 100% offline under strict <code>default-src 'self'</code> CSP with zero third-party network calls.</td></tr>
    <tr><td>Pure analysis engine</td><td><code>src/engine/</code> + declarative JSON rules in <code>src/rules/</code></td><td>Deterministic (same input &rarr; deep-equal output), zero React/DOM/network/clock imports, shared unchanged by web app, worker and extension.</td></tr>
    <tr><td>Client link &amp; hashing</td><td><code>lz-string</code> URL fragments (<code>#c=</code>, <code>#r=</code>) + Web Crypto <code>crypto.subtle</code> SHA-256</td><td>Only four runtime dependencies total (<code>react</code>, <code>react-dom</code>, <code>lucide-react</code>, <code>lz-string</code>); zero server or database.</td></tr>
    <tr><td>Quality &amp; CI</td><td>Vitest 5, Testing Library, <code>vitest-axe</code>, <code>fast-check</code>, Playwright, ESLint 9, GitHub Actions CI &amp; Pages</td><td>Every push runs typecheck, lint, 436 tests and production build automatically.</td></tr>
  </tbody>
</table>

<h3>6.2 Measured quality &amp; corpus verification (<code>pnpm check</code>)</h3>
<table>
  <thead>
    <tr><th style="width:30%">Measure</th><th style="width:18%">Round 1 target</th><th style="width:27%">Measured Round 2 result</th><th>Repository proof</th></tr>
  </thead>
  <tbody>
    <tr><td>Automated test suite</td><td>Green CI</td><td><strong>34 test files, 436 tests passing</strong></td><td><code>pnpm check</code> (<code>.github/workflows/ci.yml</code>)</td></tr>
    <tr><td>Quote accuracy on corpus</td><td>100% verbatim</td><td><strong>100.0%</strong> (640/640 quotes, 0 guard failures)</td><td><code>tests/corpus/runner.test.ts</code>, <code>docs/TEST_REPORT.md</code></td></tr>
    <tr><td>Invented facts in briefs</td><td>0</td><td><strong>0</strong> (200 <code>fast-check</code> runs + 40 corpus)</td><td><code>tests/invariants/invariants.test.ts</code></td></tr>
    <tr><td>Vague-term recall (40 corpus)</td><td>&ge; 90%</td><td><strong>100.0%</strong> (23/23 seeded targets)</td><td><code>docs/TEST_REPORT.md</code></td></tr>
    <tr><td>Key-decision coverage</td><td>100% when absent</td><td><strong>100.0%</strong> across all 6 project types</td><td><code>src/engine/missing.test.ts</code></td></tr>
    <tr><td>Unseen 20-request check</td><td>Honest check</td><td><strong>0 guard failures, &ge; 90% recall</strong></td><td><code>tests/invariants/unseen.test.ts</code></td></tr>
    <tr><td>Scope-guard contradiction pairs</td><td>Seeded pairs</td><td><strong>30 seeded v1/later pairs passing</strong></td><td><code>src/engine/scope/diff.test.ts</code></td></tr>
    <tr><td>Accessibility (pale &amp; dark)</td><td>0 serious/critical</td><td><strong>0 axe violations</strong> (web, client &amp; side panel)</td><td><code>shell.test.tsx</code>, <code>ClientApp.test.tsx</code>, <code>sidepanel.test.tsx</code></td></tr>
  </tbody>
</table>

<h3>6.3 Known limitations (honest technical boundaries)</h3>
<ul>
  <li><strong>Rule-based phrasing boundaries:</strong> Because BriefReady deliberately uses deterministic JSON lexicons and regex patterns rather than an LLM, unusual idioms, implied requirements or industry slang not yet in <code>src/rules/</code> will not be inferred—they fall back to <code>Unclear</code> or <code>Missing</code>. Every review displays a plain-language reminder to read the original message alongside the cards.</li>
  <li><strong>English is the primary supported language:</strong> Non-English or predominantly non-Latin requests trigger an explicit warning notice (<code>src/engine/language.ts</code>) stating that rule coverage may be incomplete rather than silently producing an empty review.</li>
  <li><strong>Manual zero-server client link &amp; reply exchange:</strong> Keeping the no-server privacy promise means client clarification links (<code>#c=</code>, capped around ~2,000 URL characters with a <code>.briefready.json</code> file fallback) and <code>BR1.</code> reply codes are sent manually over the user's existing chat or email channel, and reply codes are treated as client messages rather than cryptographic proof of identity.</li>
  <li><strong>Browser extension host &amp; viewer restrictions:</strong> Under minimal <code>activeTab</code> permissions, Chromium and Firefox block DOM scripting on browser-internal pages (<code>chrome://</code>), the built-in PDF viewer, cross-origin iframes and canvas-rendered editors (Google Docs, Figma, Miro). On those tabs the extension explains the exact browser restriction and opens a one-click <em>Paste &amp; review</em> clipboard fallback.</li>
  <li><strong>Human usability timings still pending:</strong> Automated correctness, accessibility and sub-second engine speed are verified, whereas external freelancer timing and 3–5 live client role-play sessions remain to be executed in Round 3 (<code>docs/USABILITY.md</code>).</li>
</ul>

<!-- SECTION 7 & 8 -->
<h2>7. Responsibilities of each team member</h2>
<table>
  <thead>
    <tr><th style="width:48%">Area of work</th><th style="width:36%">Owner</th><th>Supports</th></tr>
  </thead>
  <tbody>
    <tr><td>Problem framing, plain-language copy, question bank, samples &amp; docs</td><td>A — Mohammed Aadhil (Product &amp; research lead)</td><td>All</td></tr>
    <tr><td>Analysis engine, matchers, quote guard, generators &amp; scope-guard diff</td><td>B — S. Mirthula Fernando (Analysis engine lead)</td><td>E</td></tr>
    <tr><td>Workspace UI, highlights, editable draft tabs, exports, store &amp; print CSS</td><td>C — Ligitha S (Front-end lead)</td><td>A</td></tr>
    <tr><td>Vite/TS/CSP scaffold, CI &amp; Pages deployment, Web Worker &amp; MV3 extension</td><td>D — Monika S (Extension &amp; delivery lead)</td><td>B, C</td></tr>
    <tr><td>JSON rule lexicons, 6 checklists, 40-request corpus &amp; invariant/axe QA</td><td>E — Shunmathi M (Rules &amp; QA lead)</td><td>A, B, C</td></tr>
    <tr><td><code>BR1.</code> SHA-256 link codec, validated client stepper &amp; 648-combo style chooser</td><td>F — Thuyilan VJ (Client link &amp; style chooser lead)</td><td>B, A</td></tr>
  </tbody>
</table>

<h2>8. Development plan &amp; changes from the Round 1 plan</h2>
<h3>8.1 What changed from our Round 1 plan (and why)</h3>
<table>
  <thead>
    <tr><th style="width:32%">Change</th><th>What changed and why</th></tr>
  </thead>
  <tbody>
    <tr><td>All six project-type checklists delivered in Round 2</td><td>Round 1 committed to Website and App in Round 2 and the remaining types in Round 3. Storing checklists cleanly in <code>src/rules/checklists/*.json</code> let us deliver all six (<code>website</code>, <code>app</code>, <code>branding</code>, <code>video</code>, <code>writing</code>, <code>general</code>) ahead of schedule.</td></tr>
    <tr><td>Web Worker for long tenders</td><td>Added <code>src/worker/analyze.worker.ts</code> for requests over 8,000 characters (up to 50,000 characters) so long tenders never block UI typing.</td></tr>
    <tr><td>Self-hosted variable fonts under strict CSP</td><td>Bundled <code>@fontsource-variable</code> fonts locally so production runs under <code>default-src 'self'</code> with zero external font or network requests.</td></tr>
    <tr><td>Early working builds of Round 3 tracks</td><td>Shared source-tracking (<code>SourceId</code>) and working implementations of the MV3 extension, Client Link + Style Chooser, and Scope Guard were wired early so Round 3 can focus on real-user role-play testing, reliability and polish.</td></tr>
    <tr><td>External interviews moved to Round 3 usability pass</td><td>Prioritised engineering verification and the 60-request test sets (40 corpus + 20 unseen) during the 3-day Round 2 build window; live user timings move to Round 3 (<code>docs/USABILITY.md</code>).</td></tr>
  </tbody>
</table>

<!-- SECTION 9 & 10 -->
<h2>9. Impact and Round 3 human-testing targets</h2>
<p>All automated Round 1 targets (100% verbatim quotes, 0 invented facts, 100% key-decision coverage, 100% corpus vague-term recall, 0 axe violations, and <code>&lt; 5 ms</code> typical analysis time) are achieved and locked by CI in Section 6.2. The remaining human-participant targets scheduled for Round 3 are:</p>
<table>
  <thead>
    <tr><th style="width:30%">Round 3 human target</th><th style="width:28%">Target benchmark</th><th>How we will measure &amp; report it in Round 3</th></tr>
  </thead>
  <tbody>
    <tr><td>Paste to copyable questions</td><td>Under 1 minute for a new user</td><td>Timed no-walkthrough trials recorded in <code>docs/USABILITY.md</code> (scripted E2E baseline already completes 3 reviews in <code>2.18 s</code>).</td></tr>
    <tr><td>Client clarification round trip</td><td>Most Blocking questions answered in one pass</td><td>3 to 5 role-play client sessions using generated <code>#c=</code> links and <code>BR1.</code> reply codes: completion time and items resolved.</td></tr>
    <tr><td>Perceived question usefulness</td><td>Majority of testers would send the questions</td><td>Post-trial feedback logged verbatim in <code>docs/USABILITY.md</code>.</td></tr>
  </tbody>
</table>

<h2>10. Future scope after the event</h2>
<ul>
  <li><strong>Optional hosted client portal:</strong> automatic reply delivery with explicit consent and end-to-end encryption, preserving browser-only mode as the default.</li>
  <li><strong>Document &amp; OCR intake:</strong> local PDF text extraction (PDF.js) and screenshot OCR so PDF briefs do not require manual copy-paste in the extension.</li>
  <li><strong>Multi-language rule packs &amp; design-token export:</strong> language-specific lexicons and CSS token export from the client's chosen style preview.</li>
</ul>

<!-- SECTION 11 & 12 -->
<h2>11. Complete team and participant details</h2>
<table>
  <thead>
    <tr><th style="width:5%">No.</th><th style="width:22%">Full name</th><th style="width:27%">Email</th><th style="width:24%">Institution / year</th><th>Role</th></tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>Mohammed Aadhil (Lead)</td><td>mohammedaadhilj11@gmail.com</td><td>SSN College of Engineering / 2nd yr</td><td>A — Product &amp; research lead</td></tr>
    <tr><td>2</td><td>S. Mirthula Fernando</td><td>mirthulafdo@gmail.com</td><td>SSN College of Engineering / 2nd yr</td><td>B — Analysis engine lead</td></tr>
    <tr><td>3</td><td>Ligitha S</td><td>sligitha377@gmail.com</td><td>SSN College of Engineering / 2nd yr</td><td>C — Front-end lead</td></tr>
    <tr><td>4</td><td>Monika S</td><td>monikasuresh57@gmail.com</td><td>RMK Engineering College / 2nd yr</td><td>D — Extension &amp; delivery lead</td></tr>
    <tr><td>5</td><td>Shunmathi M</td><td>shunmathi07.m@gmail.com</td><td>RMK Engineering College / 2nd yr</td><td>E — Rules &amp; QA lead</td></tr>
    <tr><td>6</td><td>Thuyilan VJ</td><td>thuyilan2007@gmail.com</td><td>Shiv Nadar University / 2nd yr</td><td>F — Client link &amp; style chooser lead</td></tr>
  </tbody>
</table>
<p><strong>Primary contact:</strong> Mohammed Aadhil · <code>mohammedaadhilj11@gmail.com</code> · <code>9025167592</code></p>

<h2>12. Each member's role and what they actually built in Round 2</h2>
<p>Unlike Round 1's forward-looking plan, the entries below state the concrete modules and files each member built and committed in Round 2 (matching each member's individual portal submission and Git commits):</p>

<table>
  <thead>
    <tr><th style="width:24%">Member &amp; Role</th><th style="width:50%">What I actually built in Round 2 (delivered in repo)</th><th>Round 3 focus</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>1. Mohammed Aadhil</strong><br/>Role A: Product &amp; research lead</td>
      <td>Authored all plain-language UI copy, label legends and priority descriptions (<code>src/ui/copy.ts</code>), wrote the client question template bank (<code>src/rules/question-templates.json</code>) and six realistic sample requests (<code>src/samples.ts</code>), compiled open-source/AI disclosures (<code>DISCLOSURES.md</code>), and wrote the usability protocol and Round 2 submission package (<code>docs/</code>).</td>
      <td>Run 3–5 timed freelancer &amp; client role-play sessions (<code>docs/USABILITY.md</code>), finalise Round 3 report and live pitch.</td>
    </tr>
    <tr>
      <td><strong>2. S. Mirthula Fernando</strong><br/>Role B: Analysis engine lead</td>
      <td>Built the pure deterministic TypeScript engine (<code>src/engine/</code>): length-preserving text folding, UTF-16 segmentation, weighted project-type detection, the nine rule matchers (calendar/year date checks, cued budgets, page lists, negations/replacements, conflicts, chat/signature noise guards), overlap resolution, the independent Quote-Verification Guard (<code>guard.ts</code>), confirmed-only generators, reply merge (<code>reply/</code>), and Scope Guard diff engine (<code>scope/</code>).</td>
      <td>Tune contradiction rules from user testing and harden multi-version Scope Guard edge cases.</td>
    </tr>
    <tr>
      <td><strong>3. Ligitha S</strong><br/>Role C: Front-end lead</td>
      <td>Built the accessible Pale/Dark workspace UI (<code>src/ui/</code>, <code>src/store/</code>, <code>src/App.tsx</code>): editorial design tokens, WAI-ARIA primitives, input composer with validation, highlighted original-text viewer with card linking, filterable finding cards, editable Draft Brief (<em>Edited by you</em> + reset), customisable Checklist, Ranked Questions, clipboard/<code>.md</code>/<code>.txt</code> exports, <code>@media print</code> stylesheet, opt-in autosave, and Scope Guard view.</td>
      <td>Mobile/responsive refinements and usability-driven UI polish across all views.</td>
    </tr>
    <tr>
      <td><strong>4. Monika S</strong><br/>Role D: Extension &amp; delivery lead</td>
      <td>Built the Vite 8 / TypeScript 5.9 / Tailwind v4 scaffold, strict ESLint engine-purity &amp; security rules (<code>eslint.config.js</code>), production CSP injection (<code>config/csp.ts</code>), GitHub Actions CI &amp; GitHub Pages deployment (<code>.github/workflows/</code>), long-input Web Worker (<code>src/worker/</code>), and the dark-default Manifest V3 side-panel extension with multi-tier tab capture, custom icons, clipboard fallback and Firefox build (<code>extension/</code>).</td>
      <td>Cross-site extension testing across real webmail/job boards and final release packaging.</td>
    </tr>
    <tr>
      <td><strong>5. Shunmathi M</strong><br/>Role E: Rules &amp; QA lead</td>
      <td>Authored the declarative JSON rule lexicons (<code>src/rules/*.json</code>: 64+ vague terms, deliverables, quantities, dates, 48+ features/formats, negations, responsibilities, hedges) and all six project-type checklists (<code>src/rules/checklists/</code>), created the 40-request seeded corpus, 20 unseen evaluation briefs and 30 scope-guard contradiction pairs (<code>tests/corpus/</code>), and wrote invariant, purity, ReDoS, CSP and <code>vitest-axe</code> suites (<code>tests/</code>, <code>docs/TEST_REPORT.md</code>).</td>
      <td>Execute end-to-end accessibility &amp; usability test report and expand edge-case rules from trial findings.</td>
    </tr>
    <tr>
      <td><strong>6. Thuyilan VJ</strong><br/>Role F: Client link &amp; style chooser lead</td>
      <td>Built the zero-server <code>#c=</code> link and <code>BR1.</code> reply codec using <code>lz-string</code>, Web Crypto SHA-256 integrity hashing and <code>.briefready.json</code> fallback (<code>src/link/</code>), built the step-by-step client questionnaire with strict future-date and input validation (<code>ClientApp.tsx</code>), and created the 648-combination pure CSS/SVG Visual Style Chooser with an interactive auto-rotating 3-slide carousel preview (<code>StyleChooser.tsx</code>, <code>SamplePage.tsx</code>, <code>ClientLinkPane.tsx</code>).</td>
      <td>Refine client questionnaire flow based on 3–5 non-technical client role-play sessions.</td>
    </tr>
  </tbody>
</table>

<!-- APPENDIX -->
<h2>Appendix: Rules compliance, build-window evidence and disclosures</h2>
<table>
  <thead>
    <tr><th style="width:26%">Rule area</th><th>How Team Vedalams complies (with verifiable repository evidence)</th></tr>
  </thead>
  <tbody>
    <tr><td>Build-window &amp; Git history evidence</td><td>Zero product code, repository or rule files existed before the official build window opened (Round 1 contained only our written PDF plan). All 226 repository files in <a href="https://github.com/monikasuresh-dev/BriefReady">github.com/monikasuresh-dev/BriefReady</a> were created inside the official hackathon build window and committed per owned module across all six team members (<code>Role D &rarr; Role E &rarr; Role B &rarr; Role F &rarr; Role C &rarr; Role A</code>), verified by GitHub Actions CI on <code>main</code>.</td></tr>
    <tr><td>Earlier work &amp; templates</td><td>No starter template or pre-existing code was copied. Visual colour mood and editorial typography were inspired by our team's Figma Make visual reference only; all TypeScript, React, CSS/SVG components and JSON rules were written for this build (<code>DISCLOSURES.md</code>).</td></tr>
    <tr><td>Libraries &amp; open source</td><td>Runtime dependencies are strictly four MIT-licensed packages (<code>react</code>, <code>react-dom</code>, <code>lucide-react</code>, <code>lz-string</code>), plus OFL-1.1 self-hosted Fontsource fonts and dev/test tooling. Full licence table is committed at <code>DISCLOSURES.md</code> on the repository root.</td></tr>
    <tr><td>AI, no-code &amp; low-code tools</td><td>Planned, coded and documented with assistance from Claude (Anthropic), Gemini (Google) and GPT (OpenAI), disclosed in <code>DISCLOSURES.md</code>. <strong>Zero AI, LLM or external API is used at run time.</strong></td></tr>
    <tr><td>Own work, privacy &amp; security</td><td>All rule lexicons, checklists and 60 test briefs (40 corpus + 20 unseen) are original team work. Pasted client text never leaves the browser, enforced by <code>default-src 'self'</code> CSP and plain-text React rendering.</td></tr>
    <tr><td>Individual entries &amp; repo links</td><td>Every member submits their own Round 2 entry matching Section 12. All files cited in this PDF (<code>README.md</code>, <code>DISCLOSURES.md</code>, <code>docs/TEST_REPORT.md</code>, <code>docs/USABILITY.md</code>, <code>pnpm check</code>) are committed and visible from the repository's main page.</td></tr>
  </tbody>
</table>

</body>
</html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.pdf({
  path: 'docs/PROJECT_UPDATE.pdf',
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: `<div style="width:100%; font-family: Arial, sans-serif; font-size: 7.5pt; color: #64748b; padding: 0 18mm; display:flex; justify-content:space-between; border-bottom: 0.5px solid #cbd5e1; padding-bottom: 3px;">
    <span>BriefReady | Round 2 Submission: The Build | Team Vedalams</span>
    <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
  </div>`,
  footerTemplate: `<div></div>`,
  margin: { top: '19mm', bottom: '15mm', left: '16mm', right: '16mm' },
});
await browser.close();
process.stdout.write('Generated styled docs/PROJECT_UPDATE.pdf successfully!\n');
