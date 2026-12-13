// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { languageNotices } from './language';

const codes = (text: string) => languageNotices(text).map((n) => n.code);

describe('languageNotices', () => {
  const english = 'We need a modern website for our bakery and we want it to be live by January.';
  it('gives no notice for ordinary English', () => {
    expect(codes(english)).toEqual([]);
  });

  const unsupported: [string, string][] = [
    ['Tamil', 'எங்கள் பேக்கரிக்கு ஒரு இணையதளம் வேண்டும். தயவுசெய்து விரைவாக உருவாக்கவும். நன்றி வணக்கம் உங்கள் உதவிக்கு.'],
    ['Hindi', 'हमें अपनी बेकरी के लिए एक वेबसाइट चाहिए। कृपया जल्दी बनाएं। आपकी मदद के लिए धन्यवाद।'],
    ['Arabic', 'نحتاج إلى موقع إلكتروني لمخبزنا من فضلك قم ببنائه بسرعة شكرا لك على مساعدتك'],
    ['Chinese', '我们需要为我们的面包店建一个网站，请尽快完成，谢谢你的帮助。'],
  ];
  it.each(unsupported)('flags %s text as unsupported', (_name, text) => {
    expect(codes(text)).toContain('unsupported-language');
  });

  it('does not flag English with a few Tamil or Hindi words', () => {
    const mixed =
      'We need a simple website for our shop, vanakkam, please build it by next month. நன்றி and धन्यवाद.';
    expect(codes(mixed)).not.toContain('unsupported-language');
  });

  it('flags long Latin-script text that is mostly not English', () => {
    const spanish =
      'Necesitamos un sitio web para nuestra panadería con fotos bonitas y una página de contacto muy clara por favor';
    expect(codes(spanish)).toContain('unsupported-language');
  });

  it('flags input with no letters at all', () => {
    expect(codes('\u{1F600}\u{1F600}\u{1F600}\u{1F600}')).toContain('unsupported-language');
  });

  const short: [string, string][] = [
    ['one word', 'website'],
    ['two words', 'Need logo'],
    ['under ten characters', 'a b c'],
    ['nothing', ''],
  ];
  it.each(short)('flags %s as too short', (_name, text) => {
    expect(codes(text)).toContain('too-short');
  });

  it('does not flag three real words of ten or more characters', () => {
    expect(codes('Build a website')).not.toContain('too-short');
  });
});
