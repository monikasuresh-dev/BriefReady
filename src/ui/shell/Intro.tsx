import { CheckCircle2, Lock, Quote } from 'lucide-react';
import type { Ref } from 'react';
import { copy } from '../copy';

export interface IntroProps {
  headingRef?: Ref<HTMLHeadingElement>;
}

const PROMISES = [
  {
    icon: CheckCircle2,
    title: 'Nothing invented',
    body: 'Only confirmed details enter the brief. Gaps stay "To be confirmed".',
  },
  {
    icon: Quote,
    title: 'Every quote verified',
    body: 'Each point cites the client’s exact words and checks character offsets.',
  },
  {
    icon: Lock,
    title: '100% in your browser',
    body: 'No server, no sign-up, and no AI guessing behind the scenes.',
  },
] as const;

// The empty state's heading block. The h1 can take focus after a state change (tabIndex -1).
export function Intro({ headingRef }: IntroProps) {
  return (
    <section aria-labelledby="intro-title" className="flex flex-col gap-4">
      <p className="font-mono text-[11px] tracking-[0.18em] text-(color:--ink-muted) uppercase">{copy.tag}</p>
      <h1
        id="intro-title"
        ref={headingRef}
        tabIndex={-1}
        className="font-serif text-[clamp(2.25rem,5vw,3.65rem)] leading-[1.05] tracking-[-0.045em] outline-none"
      >
        {copy.introTitle}
      </h1>
      <p className="max-w-2xl text-base text-(color:--ink-secondary)">{copy.introHelper}</p>

      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        {PROMISES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-(color:--border-subtle) bg-(--bg-surface)/75 p-3.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-(color:--ink-primary)">
                <Icon aria-hidden="true" size={15} className="text-(color:--accent-teal)" />
                <span>{item.title}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-(color:--ink-muted)">{item.body}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
