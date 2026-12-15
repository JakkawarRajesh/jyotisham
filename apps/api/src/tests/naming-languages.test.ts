import { describe, expect, it } from 'vitest';
import {
  NAKSHATRAS,
  NAMAKARANA_NAME_SUGGESTIONS,
  getNamakaranaNameSuggestions,
  localizeSuggestedName,
  localizeSyllable,
} from '@jyotisham/contracts';

describe('Namakarana display spellings', () => {
  const padas = NAKSHATRAS.flatMap((star) => star.padas);
  const syllables = Object.keys(NAMAKARANA_NAME_SUGGESTIONS);
  const names = syllables.flatMap(getNamakaranaNameSuggestions);

  it('preserves canonical English values and covers all 108 padas', () => {
    expect(padas).toHaveLength(108);
    expect(new Set(padas)).toEqual(new Set(syllables));
    expect(syllables.map((value) => localizeSyllable(value, 'en'))).toEqual(syllables);
    expect(names.map((value) => localizeSuggestedName(value, 'en'))).toEqual(names);
  });

  it.each(['hi', 'sa', 'te'] as const)('uses the requested script for every built-in entry in %s', (language) => {
    const script = language === 'te' ? /^\p{Script=Telugu}+$/u : /^\p{Script=Devanagari}+$/u;
    for (const syllable of syllables) {
      expect(localizeSyllable(syllable, language), syllable).toMatch(script);
      for (const name of getNamakaranaNameSuggestions(syllable)) {
        expect(localizeSuggestedName(name, language), name).toMatch(script);
      }
    }
  });

  it.each([
    ['hi', ['भे', 'भो', 'ज', 'जि'], ['जयंत', 'जानकी', 'जगदीश', 'जया']],
    ['sa', ['भे', 'भो', 'ज', 'जि'], ['जयन्त', 'जानकी', 'जगदीश', 'जया']],
    ['te', ['భే', 'భో', 'జ', 'జి'], ['జయంత్', 'జానకి', 'జగదీశ్', 'జయ']],
  ] as const)('renders Uttara Ashadha and its third-pada examples in %s', (language, expectedPadas, expectedNames) => {
    const star = NAKSHATRAS.find((entry) => entry.name === 'Uttara Ashadha')!;
    const examples = getNamakaranaNameSuggestions(star.padas[2]);
    expect(star.padas).toEqual(['Bhe', 'Bho', 'Ja', 'Ji']);
    expect(examples).toEqual(['Jayant', 'Janaki', 'Jagadish', 'Jaya']);
    expect(star.padas.map((value) => localizeSyllable(value, language))).toEqual(expectedPadas);
    expect(examples.map((value) => localizeSuggestedName(value, language))).toEqual(expectedNames);
  });

  it('leaves unknown and already localized entries intact', () => {
    expect(localizeSuggestedName('An unfamiliar name', 'hi')).toBe('An unfamiliar name');
    expect(localizeSuggestedName('जगदीश', 'hi')).toBe('जगदीश');
    expect(localizeSyllable('constructor', 'te')).toBe('constructor');
  });
});
