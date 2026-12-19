import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Download,
  HelpCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { markdownInline } from '../../engine';
import { changeNote } from '../../engine/scope/changeNote';
import type { ChangeDecision } from '../../engine/scope/changeNote';
import { compareToVersion } from '../../engine/scope/diff';
import type { ChangeItem, ChangeKind, ChangeSet } from '../../engine/scope/diff';
import type { LockedVersion } from '../../engine/scope/lock';
import { hasRelativeTimeframe } from '../../engine/scope/normalise';
import { acceptChanges } from '../../engine/scope/version';
import { copy } from '../copy';
import { triggerDownload } from '../draft/ExportBar';
import { Button, Card, CopyButton, Disclosure, Select, TextArea } from '../primitives';

export interface ScopeGuardPaneProps {
  versions: LockedVersion[];
  parkedItems?: ChangeItem[];
  onParkedChange?: (items: ChangeItem[]) => void;
  onBackToReview?: () => void;
  onCreateVersion: (nextVersion: LockedVersion) => void;
}

const PRESETS = [
  {
    label: 'Multiple contradictions and a blog',
    text: 'Actually I want exactly 3 pages. Also can we launch next week, add a blog, and users should log in to see orders?',
  },
  {
    label: 'Page count and date shift',
    text: 'Quick update - we actually need 8 pages and want to launch by Friday instead.',
  },
  {
    label: 'Platform swap & budget cut',
    text: 'Instead of WordPress, build it on Shopify and keep the budget to $800.',
  },
] as const;

export function singleVersionMarkdown(v: LockedVersion): string {
  const header = `# BriefReady — Locked Version ${v.version}\n\n_Locked at ${v.lockedAt}_`;
  const fields = v.brief.map((f) => `- **${f.label}:** ${markdownInline(f.value)}`).join('\n');
  const changes =
    v.history.length > 0
      ? `\n\n## Accepted Changes Up to Version ${v.version}\n${v.history
          .map(
            (h) =>
              `- **${h.decision}:** ${markdownInline(h.from)} → ${markdownInline(h.to)}${
                h.quotes.length > 0 ? ` (${h.quotes.map((q) => `“${markdownInline(q)}”`).join(' / ')})` : ''
              }`,
          )
          .join('\n')}`
      : '';
  return `${header}\n\n## Approved Brief\n\n${fields}${changes}\n`;
}

function allVersionsMarkdown(versions: readonly LockedVersion[]): string {
  return versions.map((v) => singleVersionMarkdown(v).trim()).join('\n\n---\n\n');
}

function KindBadge({ kind }: { kind: ChangeKind }) {
  const map: Record<ChangeKind, { label: string; cls: string; Icon: typeof AlertTriangle }> = {
    conflict: {
      label: 'Conflict',
      cls: 'border-(color:--accent-missing-border) bg-(--accent-missing-bg) text-(color:--accent-missing-ink)',
      Icon: AlertTriangle,
    },
    new: {
      label: 'New',
      cls: 'border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) text-(color:--accent-confirmed-ink)',
      Icon: Sparkles,
    },
    changed: {
      label: 'Changed',
      cls: 'border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink)',
      Icon: CheckCircle2,
    },
    possible: {
      label: 'Possible',
      cls: 'border-(color:--accent-unclear-border) bg-(--accent-unclear-bg) text-(color:--accent-unclear-ink)',
      Icon: HelpCircle,
    },
  };
  const cfg = map[kind];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}
    >
      <Icon aria-hidden="true" size={12} />
      <span>{cfg.label}</span>
    </span>
  );
}

/** The next free "later message" number, so a new message never reuses the id (and so the text) of one already saved in a version. */
function nextMessageIndex(versions: readonly LockedVersion[]): number {
  let next = versions.length;
  for (const version of versions) {
    for (const key of Object.keys(version.sources)) {
      const match = /^later:(\d+)$/.exec(key);
      if (match) next = Math.max(next, Number(match[1]) + 1);
    }
  }
  return next;
}

export function ScopeGuardPane({
  versions,
  parkedItems,
  onParkedChange,
  onBackToReview,
  onCreateVersion,
}: ScopeGuardPaneProps) {
  const latestVersion = versions[versions.length - 1];
  const [selectedVerNum, setSelectedVerNum] = useState<number>(latestVersion?.version ?? 1);
  const [laterInput, setLaterInput] = useState('');
  const [msgIndex, setMsgIndex] = useState(() => nextMessageIndex(versions));
  const [changeSet, setChangeSet] = useState<ChangeSet | null>(null);
  const [decisions, setDecisions] = useState<Record<string, ChangeDecision>>({});
  const [localParked, setLocalParked] = useState<ChangeItem[]>([]);
  const [savedNotice, setSavedNotice] = useState('');
  const alertRef = useRef<HTMLDivElement>(null);

  const parked = parkedItems ?? localParked;
  const setParked = (next: ChangeItem[]) => {
    setLocalParked(next);
    onParkedChange?.(next);
  };

  // Whenever a new version (e.g. Version 2) is created, automatically advance the active baseline to it!
  useEffect(() => {
    if (latestVersion) {
      setSelectedVerNum(latestVersion.version);
    }
  }, [latestVersion]);

  useEffect(() => {
    if (changeSet && changeSet.counts.conflict > 0) {
      alertRef.current?.focus();
    }
  }, [changeSet]);

  if (!latestVersion) return null;

  const activeBaseline = versions.find((v) => v.version === selectedVerNum) ?? latestVersion;
  // Changes can only be saved on top of the latest version. An older one is for looking back, not for branching.
  const latestNumber = latestVersion.version;
  const baselineIsLatest = activeBaseline.version === latestNumber;

  function runCompare(text: string, baseline: LockedVersion = activeBaseline) {
    if (!text.trim()) return;
    setSavedNotice('');
    const cs = compareToVersion(baseline, text, msgIndex);
    setChangeSet(cs);
    setMsgIndex((n) => n + 1);
    const defaults: Record<string, ChangeDecision> = {};
    for (const item of cs.items) {
      defaults[item.id] =
        item.kind === 'possible' ? 'ignore' : item.kind === 'new' ? 'park' : 'keep';
    }
    setDecisions(defaults);
  }

  function handleApplyDecisions() {
    if (!changeSet) return;
    const accepted = baselineIsLatest ? changeSet.items.filter((i) => decisions[i.id] === 'accept') : [];
    const kept = changeSet.items.filter((i) => decisions[i.id] === 'keep' || decisions[i.id] === 'park');
    // Comparing the same message twice must not list the same unresolved item twice.
    const parkedKey = (item: ChangeItem) => `${item.subject}|${item.later.evidence.quote}`;
    const alreadyParked = new Set(parked.map(parkedKey));
    const newlyParked = kept.filter((item) => !alreadyParked.has(parkedKey(item)));
    if (newlyParked.length > 0) {
      setParked([...parked, ...newlyParked]);
    }
    if (accepted.length > 0) {
      const next = acceptChanges(
        activeBaseline,
        accepted,
        changeSet.laterMessage,
        changeSet.source as `later:${number}`,
        new Date().toISOString(),
        latestNumber + 1,
      );
      onCreateVersion(next);
      setSelectedVerNum(next.version);
      setChangeSet(null);
      setLaterInput('');
      setSavedNotice(
        `Saved Version ${next.version} (${accepted.length} accepted change${accepted.length === 1 ? '' : 's'}). Future comparisons now use Version ${next.version} as the baseline.`,
      );
    } else {
      setChangeSet(null);
      setLaterInput('');
      setSavedNotice(`Kept Version ${activeBaseline.version} unchanged.`);
    }
  }

  const versionOptions = versions.map((v) => ({
    value: String(v.version),
    label:
      v.version === latestVersion.version ? `Version ${v.version} (latest approved)` : `Version ${v.version}`,
  }));

  const askQuestions = changeSet
    ? changeSet.items
        .filter((item) => decisions[item.id] === 'ask' && item.draftQuestion.trim().length > 0)
        .map((item) => item.draftQuestion)
    : [];
  const allAskQuestionsText = askQuestions.map((question, index) => `${index + 1}. ${question}`).join('\n\n');

  return (
    <div className="mt-4 space-y-4">
      {onBackToReview ? (
        <div>
          <Button variant="ghost" onClick={onBackToReview}>
            <ArrowLeft aria-hidden="true" size={14} />
            <span>Back to review</span>
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Scope guard</h1>
          <p className="text-xs text-(color:--ink-secondary)">
            Comparing follow-up messages against <strong>Version {activeBaseline.version}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          {versions.length > 1 ? (
            <div className="w-52">
              <Select
                label="Baseline version"
                value={String(activeBaseline.version)}
                options={versionOptions}
                onChange={(e) => {
                  const nextNum = Number(e.target.value);
                  setSelectedVerNum(nextNum);
                  const chosen = versions.find((v) => v.version === nextNum);
                  if (chosen && laterInput.trim()) {
                    runCompare(laterInput, chosen);
                  } else {
                    setChangeSet(null);
                  }
                }}
              />
            </div>
          ) : null}
          <Button
            variant="outline"
            onClick={() =>
              triggerDownload(
                `briefready-v${activeBaseline.version}.md`,
                singleVersionMarkdown(activeBaseline),
                'text/markdown;charset=utf-8',
              )
            }
          >
            <Download aria-hidden="true" size={14} />
            <span>Export Version {activeBaseline.version} (.md)</span>
          </Button>
          {versions.length > 1 ? (
            <Button
              variant="outline"
              onClick={() =>
                triggerDownload(
                  'briefready-all-versions.md',
                  allVersionsMarkdown(versions),
                  'text/markdown;charset=utf-8',
                )
              }
            >
              <Download aria-hidden="true" size={14} />
              <span>Export all {versions.length} versions (.md)</span>
            </Button>
          ) : null}
        </div>
      </div>

      {!baselineIsLatest ? (
        <p className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) px-4 py-2.5 text-xs text-(color:--ink-secondary)">
          You are comparing against Version {activeBaseline.version}, an older version, so you can look
          but not accept changes here. Switch the baseline to Version {latestVersion.version} (latest
          approved) to accept changes into a new version.
        </p>
      ) : null}

      {savedNotice ? (
        <p
          role="status"
          className="rounded-xl border border-(color:--accent-confirmed-border) bg-(--accent-confirmed-bg) px-4 py-2.5 text-xs font-medium text-(color:--accent-confirmed-ink)"
        >
          {savedNotice}
        </p>
      ) : null}

      <Disclosure
        summary={`View Version ${activeBaseline.version} brief (${activeBaseline.brief.length} fields)`}
      >
        <dl className="space-y-1.5 text-xs">
          {activeBaseline.brief.map((f) => (
            <div key={f.key} className="flex flex-wrap gap-2">
              <dt className="font-semibold">{f.label}:</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </Disclosure>

      <Card>
        <TextArea
          label={`Paste the client's later message (compares against Version ${activeBaseline.version})`}
          value={laterInput}
          rows={4}
          onChange={(e) => setLaterInput(e.target.value)}
        />
        {hasRelativeTimeframe(laterInput) ? (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-(color:--ink-muted)">
            <CalendarClock
              aria-hidden="true"
              size={14}
              className="mt-0.5 shrink-0 text-(color:--accent-teal)"
            />
            <span>
              Check today&apos;s date versus when the request was sent: relative timeframes like &ldquo;6
              weeks&rdquo; or &ldquo;next Friday&rdquo; shift depending on the send date.
            </span>
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" disabled={!laterInput.trim()} onClick={() => runCompare(laterInput)}>
            Compare with Version {activeBaseline.version}
          </Button>
          {PRESETS.map((p) => (
            <Button
              key={p.label}
              variant="outline"
              onClick={() => {
                setLaterInput(p.text);
                runCompare(p.text);
              }}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </Card>

      {changeSet ? (
        <div className="space-y-4">
          {changeSet.items.length === 0 ? (
            <Card muted>
              <p role="status" className="text-sm text-(color:--ink-secondary)">
                No genuinely new or modified requirements were found compared with Version{' '}
                {activeBaseline.version}
                {changeSet.unchangedCount > 0
                  ? ` (${changeSet.unchangedCount} repeated detail${changeSet.unchangedCount === 1 ? '' : 's'} matched Version ${activeBaseline.version} unchanged).`
                  : '.'}
              </p>
            </Card>
          ) : null}

          {changeSet.counts.conflict > 0 ? (
            <div
              ref={alertRef}
              role="alert"
              tabIndex={-1}
              className="flex items-start gap-3 rounded-2xl border border-(color:--accent-missing-border) bg-(--accent-missing-bg) p-4 text-sm font-medium text-(color:--accent-missing-ink) focus:outline-none"
            >
              <ShieldAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
              <span>
                This message contradicts something confirmed in Version {activeBaseline.version} (
                {changeSet.counts.conflict}). Version {activeBaseline.version} has not been changed.
              </span>
            </div>
          ) : null}

          {changeSet.items.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-(color:--ink-muted)">
                {changeSet.counts.conflict} conflicts, {changeSet.counts.new} new, {changeSet.counts.changed}{' '}
                changed, {changeSet.counts.possible} possible
                {changeSet.unchangedCount > 0 ? ` · ${changeSet.unchangedCount} unchanged ignored` : ''}
              </p>
              {askQuestions.length > 1 ? (
                <CopyButton text={allAskQuestionsText} label={copy.copyAllQuestions} />
              ) : null}
            </div>
          ) : null}

          {changeSet.items.map((item) => {
            const currentDecision = decisions[item.id] ?? 'keep';
            const allOptions: { value: ChangeDecision; label: string }[] =
              item.kind === 'conflict' || item.kind === 'changed'
                ? [
                    { value: 'accept', label: 'Accept the change' },
                    { value: 'keep', label: `Keep Version ${activeBaseline.version}` },
                    { value: 'ask', label: 'Ask the client' },
                  ]
                : item.kind === 'new'
                  ? [
                      { value: 'accept', label: 'Accept' },
                      { value: 'park', label: 'Park' },
                    ]
                  : [
                      { value: 'ask', label: 'Ask the client' },
                      { value: 'ignore', label: 'Ignore' },
                    ];
            const options = baselineIsLatest ? allOptions : allOptions.filter((o) => o.value !== 'accept');

            return (
              <Card key={item.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <KindBadge kind={item.kind} />
                  <span className="font-mono text-xs text-(color:--ink-muted)">{item.label}</span>
                </div>
                <p className="mt-2 text-sm">{item.summary}</p>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 text-xs">
                    <p className="font-mono text-[10px] text-(color:--ink-muted) uppercase">
                      Version {activeBaseline.version} quote
                    </p>
                    <p className="mt-1 italic">
                      {item.locked ? `“${item.locked.evidence.quote}”` : 'Not stated'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 text-xs">
                    <p className="font-mono text-[10px] text-(color:--ink-muted) uppercase">
                      Later message quote
                    </p>
                    <p className="mt-1 italic">“{item.later.evidence.quote}”</p>
                  </div>
                </div>

                <fieldset className="mt-4 flex flex-wrap gap-3">
                  <legend className="sr-only">Decision for {item.label}</legend>
                  {options.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="radio"
                        name={`dec-${item.id}`}
                        checked={currentDecision === opt.value}
                        onChange={() => setDecisions((prev) => ({ ...prev, [item.id]: opt.value }))}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </fieldset>

                {currentDecision === 'ask' ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-(color:--border-subtle) p-3 text-xs">
                    <span>{item.draftQuestion}</span>
                    <CopyButton text={item.draftQuestion} label="Copy question" />
                  </div>
                ) : null}
              </Card>
            );
          })}

          {changeSet.items.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={handleApplyDecisions}>
                {baselineIsLatest && changeSet.items.some((i) => decisions[i.id] === 'accept')
                  ? `Save as Version ${latestVersion.version + 1}`
                  : `Keep Version ${activeBaseline.version}`}
              </Button>
              <CopyButton text={changeNote(changeSet, decisions)} label="Copy change note" />
            </div>
          ) : null}
        </div>
      ) : null}

      {parked.length > 0 ? (
        <Card muted>
          <h2 className="font-serif text-lg font-semibold">Parked: unresolved</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {parked.map((p, idx) => (
              <li key={`${p.id}-${idx}`}>
                <strong>{p.label}:</strong> “{p.later.evidence.quote}”
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <h2 className="font-serif text-lg font-semibold">Saved versions ({versions.length})</h2>
        <div className="mt-3 space-y-3">
          {versions.map((v) => (
            <div
              key={v.version}
              className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-sm">Version {v.version}</span>
                  <span className="ml-2 font-mono text-xs text-(color:--ink-muted)">
                    {v.version === 1 ? 'Initial locked baseline' : `${v.history.length} accepted change(s)`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={() =>
                      triggerDownload(
                        `briefready-v${v.version}.md`,
                        singleVersionMarkdown(v),
                        'text/markdown;charset=utf-8',
                      )
                    }
                  >
                    <Download aria-hidden="true" size={14} />
                    <span>Export Version {v.version} (.md)</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      triggerDownload(
                        `briefready-v${v.version}.json`,
                        JSON.stringify(v, null, 2),
                        'application/json',
                      )
                    }
                  >
                    <span>Export .json</span>
                  </Button>
                </div>
              </div>
              <div className="mt-2">
                <Disclosure summary={`View Version ${v.version} complete brief`}>
                  <dl className="space-y-1 text-xs">
                    {v.brief.map((f) => (
                      <div key={f.key} className="flex flex-wrap gap-2">
                        <dt className="font-semibold">{f.label}:</dt>
                        <dd>{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Disclosure>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
