/**
 * Rule-based check that a free-text client reply actually answers its question.
 * Returns a clarification to ask when it does not, or null when it does.
 * Custom questions are open-ended, so callers must not check them.
 */
export const CUSTOM_QUESTION_PREFIX = "custom-";

const NUMBER =
  /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|hundred|thousand|lakhs?|crores?)\b/iu;
const NON_ANSWER =
  /^\W*(?:idk|dunno|not sure(?: yet)?|no idea|tbd|tbc|n\/?a|whatever|anything|test|asdf+|qwerty)\W*$/iu;
const WHO =
  /\b(?:i|we|us|me|my|our|you|your|client|developer|designer|team|agency|staff|someone|owner|freelancer|company|myself|ourselves|provide[ds]?|supply|write|writing|need help|both|split|already|have|none)\b/iu;

/** Everyday words that almost every real sentence contains, and a made-up list of random nouns does not. */
const SENTENCE_WORD =
  /\b(?:i|we|us|me|my|our|you|your|the|a|an|and|or|but|for|to|of|in|on|at|with|about|from|by|is|are|was|be|will|would|should|can|could|need|needs|want|wants|have|has|do|does|not|no|yes|maybe|both|none|all|any|some|only|just|also|like|please|more|than|that|this|these|those|it|its|so|if|when|how)\b/iu;
const FILE_OR_ITEM =
  /\b(?:web\s?sites?|sites?|apps?|logos?|posters?|flyers?|brochures?|videos?|reels?|articles?|blogs?|files?|pdfs?|png|jpe?g|svg|source|designs?|pages?|screens?|documents?|reports?|presentations?|decks?|banners?|cards?|packs?|kits?|guides?|copy|content)\b/iu;
// A brand name starts with a capital letter, or the answer is a link or @handle. (Case matters here, so no `i` flag.)
const CAPITALISED_WORD = /\p{Lu}\p{L}+/u;
const LINK_OR_HANDLE = /https?:\/\/|www\.|@\w|\.[a-z]{2,}\b/iu;

interface TopicRule {
  accepts: readonly RegExp[];
  ask: string;
}

const RULES: Readonly<Record<string, TopicRule>> = {
  budget: {
    accepts: [
      /\d[\d,.]*\s*(?:k\b|lakhs?\b|lacs?\b|crores?\b|rupees?\b|dollars?\b|inr\b|usd\b|eur\b|gbp\b|rs\b|\/-)|(?:₹|\$|€|£|\brs\.?|\binr|\busd)\s*\d|^\D{0,40}\d{3,}[\d,]*\D{0,40}$/iu,
      /\b(?:thousand|lakhs?|crores?)\b/iu,
      /\b(?:flexible|negotiable|no (?:fixed )?budget|not fixed|open to|discuss|quote|low budget|tight budget|affordable|minimal)\b/iu,
    ],
    ask: "What budget should we plan for? Please give an amount or range (for example ₹50,000 to ₹80,000), or say it is flexible.",
  },
  revisions: {
    accepts: [NUMBER, /\b(?:unlimited|revisions?|rounds?|as needed|none)\b/iu],
    ask: "How many rounds of revisions do you expect? A number is enough.",
  },
  "video-length": {
    accepts: [NUMBER, /\b(?:seconds?|minutes?|short|long|reel)\b/iu],
    ask: "How long should the video be, in seconds or minutes?",
  },
  "word-count": {
    accepts: [NUMBER, /\b(?:words?|pages?|short|long)\b/iu],
    ask: "Roughly how many words or pages do you need?",
  },
  items: {
    accepts: [
      NUMBER,
      /\b(?:items?|logos?|posters?|cards?|banners?|posts?|flyers?|set)\b/iu,
    ],
    ask: "Which items do you need, and how many of each?",
  },
  deliverable: {
    accepts: [
      /\b(?:web\s?sites?|web\s?pages?|sites?|landing|apps?|application|logos?|brand\w*|poster|flyer|brochure|video|reel|animation|article|blog|copy|content|design|dashboard|store|shop|portal|system|tool|software|banner|presentation|menu|portfolio)\b/iu,
    ],
    ask: "What exactly should we deliver (for example a website, app, logo or video)?",
  },
  "domain-hosting": {
    accepts: [
      WHO,
      /\b(?:domain|hosting|server|yes|no|not yet|wordpress|godaddy|hostinger|vercel|netlify|aws)\b/iu,
    ],
    ask: "Do you already have a domain name and hosting, or should we set them up?",
  },
  "footage-script": {
    accepts: [WHO, /\b(?:footage|script|clips?|photos?|shoot|recorded)\b/iu],
    ask: "Who will provide the footage and the script?",
  },
  "music-voiceover": {
    accepts: [
      WHO,
      /\b(?:music|voice\s?over|narration|song|track|stock|licensed|royalty|silent|no)\b/iu,
    ],
    ask: "Do you want music or a voiceover, and who will provide it?",
  },
  responsibility: {
    accepts: [WHO],
    ask: "Who will be responsible for this: you, us, or both?",
  },
  devices: {
    accepts: [
      /\b(?:phones?|mobiles?|desktops?|laptops?|tablets?|android|ios|iphone|ipad|web|browsers?|all|both)\b/iu,
    ],
    ask: "Which devices should it work on (phone, tablet, desktop)?",
  },
  "format-platform": {
    accepts: [
      /\b(?:youtube|instagram|facebook|whatsapp|linkedin|tiktok|reels?|shorts|mp4|mov|vertical|horizontal|square|landscape|portrait|web|tv)\b|\d+\s*[:x]\s*\d+/iu,
    ],
    ask: "Where will this be shown, and in which format (for example Instagram, vertical)?",
  },
  "deliverables-formats": {
    accepts: [
      /\b(?:png|jpe?g|svg|pdf|ai|eps|psd|figma|source|print|digital|vector|mp4|docx?|all)\b/iu,
    ],
    ask: "Which file formats do you need (for example PNG, SVG or PDF)?",
  },
  scope: {
    accepts: [
      /\b(?:design|look|features?|pages?|simple|minimal|clean|basic|few|only|include[ds]?|version|both|yes|no)\b/iu,
    ],
    ask: "Could you say what should and should not be included in this version?",
  },
  "accounts-login": {
    accepts: [
      /\b(?:yes|no|nope|log ?-?in|sign ?-?(?:in|up)|accounts?|users?|members?|admins?|guests?|passwords?|google|facebook|apple|email|otp|social|required|optional|needed|everyone|only)\b/iu,
    ],
    ask: "Do people need to sign in to use it? For example “yes, with email and password” or “no login needed”.",
  },
  approval: {
    accepts: [
      WHO,
      /\b(?:approve[sd]?|approval|sign[- ]?off|manager|director|boss|ceo|founder|committee|board|partner|head|lead|decides?|decision)\b/iu,
    ],
    ask: "Who gives the final approval before launch or handover? A name or role is enough.",
  },
  audience: {
    accepts: [
      /\b(?:customers?|clients?|users?|students?|kids?|children|child|teens?|teenagers?|adults?|parents?|families|family|professionals?|business(?:es)?|owners?|founders?|start-?ups?|readers?|visitors?|buyers?|shoppers?|patients?|employees?|staff|members?|public|everyone|locals?|people|women|men|girls?|boys?|seniors?|elderly|youth|developers?|beginners?|experts?|investors?|donors?|farmers?|tourists?|travell?ers?|gen ?z|millennials?|audience|age[ds]?|years?|b2b|b2c|community|fans?|followers?|subscribers?|teachers?|doctors?|artists?|designers?|gamers?|companies|company|brands?|nonprofits?|ngos?)\b/iu,
    ],
    ask: "Who is this for? For example “first-time home buyers” or “parents of young children”.",
  },
  "core-features": {
    accepts: [
      SENTENCE_WORD,
      /\b(?:log ?-?in|sign ?-?up|search|pay(?:ments?)?|book(?:ing)?|chat|upload|share|track(?:ing)?|orders?|notif\w*|messag\w*|schedul\w*|profiles?|feed|maps?|cart|checkout|dashboards?|reports?|filter|save|browse|post|comments?|rate|reviews?|calendar|reminders?|view)\b/iu,
    ],
    ask: "What should people be able to do in the first version? For example “sign up, book a slot and pay online”.",
  },
  "data-backend": {
    accepts: [
      /\b(?:yes|no|nope|backends?|apis?|servers?|databases?|firebase|supabase|existing|already|build|need|have|none|rest|graphql|cms|node|django|laravel|spring|sql|mongo\w*|postgres\w*|we|us|you|i)\b/iu,
    ],
    ask: "Do you already have a backend or API, or should we build one? For example “yes, we have an API” or “no, please build it”.",
  },
  deliverables: {
    accepts: [FILE_OR_ITEM, NUMBER],
    ask: "What exact finished items or files do you expect at the end (for example a website, 3 logo files, or a PDF)?",
  },
  "design-supplied": {
    accepts: [
      WHO,
      /\b(?:figma|wireframes?|mock-?ups?|sketch|screens?|designs?|prototype|xd|supplied?|ready|existing|yes|no)\b/iu,
    ],
    ask: "Will you supply designs (like Figma or wireframes), or should we design the screens?",
  },
  "launch-route": {
    accepts: [
      WHO,
      /\b(?:yes|no|nope|help|stores?|app ?store|play ?store|google play|publish\w*|submit|release|launch|apple|developer account|testflight|apk|web only)\b/iu,
    ],
    ask: "Do you need help publishing to the App Store or Google Play? A yes or no is fine.",
  },
  length: {
    accepts: [NUMBER, /\b(?:seconds?|minutes?|short|long|reel)\b/iu],
    ask: "How long should the video be, in seconds or minutes?",
  },
  platforms: {
    accepts: [
      /\b(?:ios|android|iphone|ipad|apple|google|web|website|browsers?|pwa|phones?|mobiles?|desktops?|windows|mac|tablets?|all|both|every|cross[- ]?platform)\b/iu,
    ],
    ask: "Which platforms should it run on: iOS, Android, the web, or all of them?",
  },
  sources: {
    accepts: [
      WHO,
      /\b(?:notes?|research|interviews?|sources?|links?|documents?|data|references?|share|provide|yes|no|existing|brief)\b/iu,
    ],
    ask: "Will you share background notes, or should we do the research and interviews?",
  },
  "style-references": {
    accepts: [CAPITALISED_WORD, LINK_OR_HANDLE, SENTENCE_WORD],
    ask: "Which logos or brands feel right to you? Please name two or three (for example “Nike and Apple”) or paste a link.",
  },
  "third-party": {
    accepts: [
      /\b(?:payments?|pay|stripe|razorpay|paypal|upi|maps?|google|sms|otp|email|whatsapp|notifications?|push|analytics|log ?-?in|oauth|social|chat|video|calendar|booking|storage|cloud|aws|firebase|api|none|no|nothing|zoom|twilio|sendgrid|shipping|delivery|invoices?|crm|auth0)\b/iu,
    ],
    ask: "Which outside services should it connect to, such as payments, maps or SMS? “None” is fine.",
  },
  tone: {
    accepts: [
      /\b(?:friendly|formal|informal|casual|professional|warm|serious|playful|technical|simple|bold|funny|humou?r\w*|witty|conversational|authoritative|inspiring|calm|energetic|polite|confident|trustworthy|luxur\w*|youthful|clear|plain|approachable|elegant|upbeat|neutral|persuasive|academic|personal|light|natural|human)\b/iu,
    ],
    ask: "What tone should the writing have? For example friendly, formal or technical.",
  },
  topic: {
    accepts: [SENTENCE_WORD, NUMBER],
    ask: "What should the writing be about? One sentence is enough, for example “how our bakery uses local flour”.",
  },
  usage: {
    accepts: [
      /\b(?:web|website|online|digital|social|print|packaging|packages?|signage|signs?|boards?|cards?|brochures?|flyers?|posters?|merch\w*|uniforms?|stationery|labels?|app|store|shop|shopfront|vehicles?|ads?|advertis\w*|everywhere|all|both|instagram|facebook|linkedin|youtube|email|letterhead)\b/iu,
    ],
    ask: "Where will the branding be used most (for example web, print, packaging or signage)?",
  },
  "user-roles": {
    accepts: [
      SENTENCE_WORD,
      /\b(?:users?|admins?|administrators?|customers?|clients?|members?|guests?|staff|managers?|teachers?|students?|parents?|drivers?|riders?|sellers?|buyers?|vendors?|owners?|doctors?|patients?|employees?|moderators?|roles?|single|everyone)\b/iu,
    ],
    ask: "Which kinds of people will use it, and what can each do? For example “customers order, shop owners manage menus”.",
  },
  "who-provides": {
    accepts: [
      WHO,
      /\b(?:photos?|logos?|text|copy|content|images?|videos?|materials?|assets?|files?|brand|everything|nothing|create|design|write)\b/iu,
    ],
    ask: "Which materials will you provide, and what should we create?",
  },
};

// A few topics are known by two names (the checklist's decision id and the id a matcher uses).
const ALIASES: Readonly<Record<string, string>> = {
  "video-length": "length",
};

function looksLikeGibberish(answer: string): boolean {
  // Links, addresses and @handles are not words ("https" has no vowel), so judge only the text around them.
  const text = answer.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+/giu, " ");
  if (text.trim() === "" && answer.trim() !== "") return false;
  const words = text.match(/\p{L}+/gu) ?? [];
  if (words.length === 0) return !/\d/u.test(text);
  const latin = words.filter((w) => /^[a-z]+$/iu.test(w) && w.length >= 4);
  const mashed = latin.filter(
    (w) =>
      !/[aeiouy]/iu.test(w) ||
      /[^aeiouy]{6,}|(.)\1{3,}|asdf|qwer|zxcv|hjkl/iu.test(w),
  );
  return latin.length > 0 && mashed.length * 2 >= latin.length;
}

/** True when the answer is written mostly in a script the word lists below cannot judge (Tamil, Hindi, Arabic, Chinese...). */
function mostlyNonLatin(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) return false;
  const latin = letters.filter((ch) => /\p{Script=Latin}/u.test(ch)).length;
  return latin * 2 < letters.length;
}

export function clarificationFor(topic: string, answer: string): string | null {
  const text = answer.trim();
  // Topic names can come from a pasted link, so only look up rules this file defines ("constructor" is not one).
  const key = Object.hasOwn(ALIASES, topic) ? (ALIASES[topic] as string) : topic;
  const rule = Object.hasOwn(RULES, key) ? RULES[key] : undefined;
  const ask = rule?.ask ?? "Could you answer this in a little more detail?";
  if (NON_ANSWER.test(text) || looksLikeGibberish(text)) return ask;
  // The word lists are English. An answer in another script cannot be judged against them, so it is accepted.
  if (rule && !mostlyNonLatin(text) && !rule.accepts.some((pattern) => pattern.test(text))) return ask;
  return null;
}
