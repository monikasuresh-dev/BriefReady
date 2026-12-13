import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { changeNote } from '../../engine/scope/changeNote';
import type { ChangeDecision } from '../../engine/scope/changeNote';
import { compareToVersion } from '../../engine/scope/diff';
import type { ChangeItem, ChangeKind, ChangeSet } from '../../engine/scope/diff';
import type { LockedVersion } from '../../engine/scope/lock';
import { acceptChanges } from '../../engine/scope/version';
import { triggerDownload } from '../draft/ExportBar';
import { Button, Card, CopyButton, Disclosure, TextArea } from '../primitives';

export interface ScopeGuardPaneProps {
  versions: LockedVersion[];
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

function allVersionsMarkdown(versions: readonly LockedVersion[]): string {
  return versions
    .map((v) => {
      const header = `## Version ${v.version} (${v.lockedAt})`;
      const fields = v.brief.map((f) => `- **${f.label}:** ${f.value}`).join('\n');
      const changes =
        v.history.length > 0
          ? `\n\n### Accepted changes\n${v.history
              .map(
                (h) =>
                  `- **${h.decision}:** ${h.from} → ${h.to}${
                    h.quotes.length > 0 ? ` (${h.quotes.map((q) => `“${q}”`).join(' / ')})` : ''
                  }`,
              )
              .join('\n')}`
          : '';
      return `${header}\n\n${fields}${changes}`;
    })
    .join('\n\n---\n\n');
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
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}>
      <Icon aria-hidden="true" size={12} />
      <span>{cfg.label}</span>
    </span>
  );
}

export function ScopeGuardPane({ versions, onCreateVersion }: ScopeGuardPaneProps) {
  const currentVersion = versions[versions.length - 1];
  const v1 = versions[0];
  const [laterInput, setLaterInput] = useState('');
  const [msgIndex, setMsgIndex] = useState(1);
  const [changeSet, setChangeSet] = useState<ChangeSet | null>(null);
  const [decisions, setDecisions] = useState<Record<string, ChangeDecision>>({});
  const [parked, setParked] = useState<ChangeItem[]>([]);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (changeSet && changeSet.counts.conflict > 0) {
      alertRef.current?.focus();
    }
  }, [changeSet]);

  if (!currentVersion || !v1) return null;

  function runCompare(text: string) {
    if (!text.trim() || !currentVersion) return;
    const cs = compareToVersion(currentVersion, text, msgIndex);
    setChangeSet(cs);
    setMsgIndex((n) => n + 1);
    const defaults: Record<string, ChangeDecision> = {};
    for (const item of cs.items) {
      defaults[item.id] = item.kind === 'possible' ? 'ignore' : 'keep';
    }
    setDecisions(defaults);
  }

  function handleApplyDecisions() {
    if (!changeSet || !currentVersion) return;
    const accepted = changeSet.items.filter((i) => decisions[i.id] === 'accept');
    const kept = changeSet.items.filter((i) => decisions[i.id] === 'keep' || decisions[i.id] === 'park');
    setParked((prev) => [...prev, ...kept]);
    if (accepted.length > 0) {
      const next = acceptChanges(
        currentVersion,
        accepted,
        changeSet.laterMessage,
        changeSet.source as `later:${number}`,
        new Date().toISOString(),
      );
      onCreateVersion(next);
    }
  }

  const allVersionsMd = allVersionsMarkdown(versions);

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-semibold">Scope guard</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() =>
              triggerDownload(
                versions.length > 1 ? 'briefready-all-versions.md' : 'briefready-v1.md',
                allVersionsMd,
                'text/markdown',
              )
            }
          >
            {versions.length > 1 ? `Export all ${versions.length} versions (.md)` : 'Export version 1 (.md)'}
          </Button>
          <Button
            variant="outline"
            onClick={() => triggerDownload('briefready-v1.json', JSON.stringify(v1, null, 2), 'application/json')}
          >
            Export version 1 (.json)
          </Button>
        </div>
      </div>

      <Disclosure summary={`View version 1 (locked · ${v1.brief.length} fields)`}>
        <dl className="space-y-1 text-xs">
          {v1.brief.map((f) => (
            <div key={f.key} className="flex gap-2">
              <dt className="font-semibold">{f.label}:</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </Disclosure>

      <Card>
        <TextArea
          label="Paste the client's later message"
          value={laterInput}
          rows={4}
          onChange={(e) => setLaterInput(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" disabled={!laterInput.trim()} onClick={() => runCompare(laterInput)}>
            Compare with version {currentVersion.version}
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
          {changeSet.counts.conflict > 0 ? (
            <div
              ref={alertRef}
              role="alert"
              tabIndex={-1}
              className="flex items-start gap-3 rounded-2xl border border-(color:--accent-missing-border) bg-(--accent-missing-bg) p-4 text-sm font-medium text-(color:--accent-missing-ink) focus:outline-none"
            >
              <ShieldAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
              <span>
                This message contradicts something the client already confirmed ({changeSet.counts.conflict}). Version {currentVersion.version} has not been changed.
              </span>
            </div>
          ) : null}

          <p className="font-mono text-xs text-(color:--ink-muted)">
            {changeSet.counts.conflict} conflicts, {changeSet.counts.new} new, {changeSet.counts.changed} changed, {changeSet.counts.possible} possible
          </p>

          {changeSet.items.map((item) => {
            const currentDecision = decisions[item.id] ?? 'keep';
            const options: { value: ChangeDecision; label: string }[] =
              item.kind === 'conflict' || item.kind === 'changed'
                ? [
                    { value: 'accept', label: 'Accept the change' },
                    { value: 'keep', label: `Keep version ${currentVersion.version}` },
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

            return (
              <Card key={item.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <KindBadge kind={item.kind} />
                  <span className="font-mono text-xs text-(color:--ink-muted)">{item.label}</span>
                </div>
                <p className="mt-2 text-sm">{item.summary}</p>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 text-xs">
                    <p className="font-mono text-[10px] text-(color:--ink-muted) uppercase">Version {currentVersion.version} quote</p>
                    <p className="mt-1 italic">{item.locked ? `“${item.locked.evidence.quote}”` : 'Not stated'}</p>
                  </div>
                  <div className="rounded-xl border border-(color:--border-subtle) bg-(--bg-surface-muted) p-3 text-xs">
                    <p className="font-mono text-[10px] text-(color:--ink-muted) uppercase">Later message quote</p>
                    <p className="mt-1 italic">“{item.later.evidence.quote}”</p>
                  </div>
                </div>

                <fieldset className="mt-4 flex flex-wrap gap-3">
                  <legend className="sr-only">Decision for {item.label}</legend>
                  {options.map((opt) => (
                    <label key={opt.value} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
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
                Create version {currentVersion.version + 1}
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
            {parked.map((p) => (
              <li key={p.id}>
                <strong>{p.label}:</strong> “{p.later.evidence.quote}”
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {versions.length > 1 ? (
        <Card>
          <h2 className="font-serif text-lg font-semibold">Version history</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {versions.map((v) => (
              <li key={v.version}>
                Version {v.version} — {v.history.length} accepted changes
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
