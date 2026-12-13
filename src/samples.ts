export interface SampleItem {
  id: string;
  label: string;
  note: string;
  text: string;
}

export const SAMPLES: readonly SampleItem[] = [
  {
    id: 'quick-website',
    label: 'A quick website',
    note: 'One short line with a lot left out.',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'bakery',
    label: 'A bakery website',
    note: 'Mostly clear, with a few gaps.',
    text: 'We need a clean 5-page bakery website with an online menu and contact form by 15 January. No login needed. I will provide photos and logo.',
  },
  {
    id: 'mixed-app',
    label: 'A mixed-up app request',
    note: 'Wants simple, asks for a lot.',
    text: 'Can you build a simple mobile app ASAP with user accounts, live chat, online payments, admin dashboard, and blog?',
  },
  {
    id: 'logo-clear',
    label: 'A logo request',
    note: 'Clear deliverable, missing revisions and formats.',
    text: 'Hi! We need a fresh logo for our neighbourhood coffee shop. Launch is on 12 March 2027.',
  },
  {
    id: 'video-short',
    label: 'A short video request',
    note: 'Missing length, platform and footage owner.',
    text: 'Can you edit a promo video for our new product launch?',
  },
  {
    id: 'whatsapp-long',
    label: 'A WhatsApp message',
    note: 'Multi-line chat with hedges, negation and relative date.',
    text: '[10:14 AM] Maya: Hey, we need a website for our studio\n[10:15 AM] Maya: Maybe a blog and contact form. No login needed.\n[10:15 AM] Maya: Would be nice to have a photo gallery too\n[10:16 AM] Maya: Hoping to launch next week if possible!',
  },
];
