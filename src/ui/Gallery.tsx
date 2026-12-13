import { useState } from 'react';
import { Search } from 'lucide-react';
import {
  Button,
  Card,
  CopyButton,
  Dialog,
  Disclosure,
  IconButton,
  LabelChip,
  LiveRegion,
  Select,
  Switch,
  Tabs,
  TextArea,
  TextField,
} from './primitives';

function Panel({ tone }: { tone: 'pale' | 'dark' }) {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  return (
    <section
      data-tone={tone}
      aria-label={`Primitives, ${tone} tone`}
      className="flex flex-col gap-4 bg-(--bg-page) p-6 text-(color:--ink-primary)"
    >
      <h2 className="font-serif text-2xl">{tone === 'dark' ? 'Dark tone' : 'Pale tone'}</h2>
      <div className="flex flex-wrap gap-2">
        <Button>Primary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <IconButton aria-label="Search" icon={<Search size={18} />} />
      </div>
      <div className="flex flex-wrap gap-2">
        <LabelChip label="Confirmed" />
        <LabelChip label="Unclear" />
        <LabelChip label="Missing" />
      </div>
      <Card>
        <p className="text-sm">A card on the surface colour.</p>
      </Card>
      <Disclosure summary="What do the labels mean?">Confirmed, Unclear and Missing.</Disclosure>
      <Tabs
        label="Draft sections"
        tabs={[
          { id: 'brief', label: 'Brief', content: <p className="text-sm">Brief content</p> },
          { id: 'checklist', label: 'Checklist', content: <p className="text-sm">Checklist content</p> },
          { id: 'questions', label: 'Questions', content: <p className="text-sm">Questions content</p> },
        ]}
      />
      <Switch label="Save my draft" checked={on} onChange={setOn} hint="Stored only on this device." />
      <TextField label="Title" hint="A short name" />
      <TextArea label="Request" error="Add a little more detail." />
      <Select
        label="Project type"
        options={[
          { value: 'website', label: 'Website' },
          { value: 'app', label: 'App' },
        ]}
      />
      <CopyButton text="Hello" label="Copy text" />
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog
        open={open}
        title="Starting over will remove your edits. Continue?"
        onClose={() => setOpen(false)}
      >
        <Button onClick={() => setOpen(false)}>Close</Button>
      </Dialog>
      <LiveRegion message="" />
    </section>
  );
}

// Dev only (#/ui): every primitive, in both tones.
export default function Gallery() {
  return (
    <main>
      <h1 className="p-6 font-serif text-3xl">UI gallery</h1>
      <Panel tone="pale" />
      <Panel tone="dark" />
    </main>
  );
}
