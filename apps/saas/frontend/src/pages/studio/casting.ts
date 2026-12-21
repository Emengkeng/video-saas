import type { RefItem } from './studio';
type Role = NonNullable<RefItem['role']>;
type Candidate = { name: string; role: Role };
const relatives = new Set(
  'mother mom mum father dad daughter son grandmother grandfather brother sister husband wife aunt uncle cousin grandma grandpa baby businessman businesswoman driver waiter doctor nurse guard teacher keeper farmer king queen princess prince'.split(
    ' ',
  ),
);
const groups = new Set(
  'guests crowd crowds villagers dancers passengers students soldiers workers children parents siblings friends fans family audience staff shoppers people tourists'.split(
    ' ',
  ),
);
const ignored = new Set(
  'a an the as when at in after before while during on later once now one two three we i he she they you her his their its our then there it but this that and suddenly meanwhile into from across scene chapter act int ext cut fade morning night day evening new old here finally again next back outside inside some another'.split(
    ' ',
  ),
);
const verbs = new Set(
  'meets walks sees wakes asks says runs enters waits looks finds leaves turns replies calls comes speaks tells goes smiles lives takes stands gives is was has loves returns arrives sits opens sings steps follows dances discovers watches holds hears hands brings drives'.split(
    ' ',
  ),
);
const cue =
  /^([\p{L}][\p{L}\p{M}'’.-]*(?:[ \t]+[\p{L}][\p{L}\p{M}'’.-]*){0,3})\s*[:：]\s*(.+)$/u;
export function speech(line: string) {
  const m = cue.exec(line.trim());
  if (
    !m ||
    /^(scene|cut to|location|chapter|time|title|int|ext|setting|note|narration)$/i.test(
      m[1],
    )
  )
    return;
  return { name: m[1], line: m[2].trim() };
}
export const norm = (v: string) => v.normalize('NFC').toLowerCase();
export function mentions(text: string, name: string) {
  if (!name.trim()) return false;
  const n = norm(name);
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(n))
    return norm(text).includes(n);
  return new RegExp(
    '(?<![\\p{L}\\p{M}\\p{N}])' +
      n.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&') +
      '(?![\\p{L}\\p{M}\\p{N}])',
    'u',
  ).test(norm(text));
}
// Local suggestions only. Never infer a person's appearance from a name.
export function suggest(text: string): Candidate[] {
  const map = new Map<
    string,
    {
      name: string;
      count: number;
      kind: 'person' | 'group' | 'extra';
      spoken: boolean;
    }
  >();
  function add(
    name: string,
    kind: 'person' | 'group' | 'extra',
    spoken = false,
  ) {
    const k = norm(name);
    if (!k || name.length > 120 || new TextEncoder().encode(name).length > 120)
      return;
    const prev = map.get(k);
    if (prev) {
      prev.count++;
      if (spoken) {
        prev.spoken = true;
        prev.kind = 'person';
      }
      return;
    }
    if (map.size >= 300) return;
    map.set(k, { name, count: 1, spoken, kind });
  }
  for (const line of text.normalize('NFC').split(/\r?\n/)) {
    const s = speech(line);
    if (s) {
      add(s.name, 'person', true);
      continue;
    }
    if (/^\s*(INT|EXT)\./i.test(line)) continue;
    const words = line.match(/[\p{L}\p{M}’'-]+|[.!?。！？]/gu) ?? [];
    words.forEach((raw, i) => {
      const word = raw.replace(/['’]s$/, '');
      const k = norm(word),
        prev = norm(words[i - 1] ?? ''),
        next = words[i + 1] ?? '';
      if (ignored.has(k) || !/\p{L}/u.test(k)) return;
      const title = word[0].toUpperCase() + word.slice(1);
      if (groups.has(k)) {
        add(title, 'group');
        return;
      }
      if (relatives.has(k)) {
        if (ignored.has(norm(next)) || !/^\p{Lu}|^(named|called)$/u.test(next))
          add(title, /^(driver|waiter|guard)$/.test(k) ? 'extra' : 'person');
        return;
      }
      if (
        /^\p{Lu}/u.test(word) &&
        (verbs.has(next) ||
          next === 'and' ||
          raw !== word ||
          /^(named|called|meets|with|and|sees|tells|finds|loves|calls|asks|follows|gives|visits)$/.test(
            prev,
          ) ||
          relatives.has(prev))
      )
        add(word, 'person');
    });
  }
  const sorted = [...map.values()].sort(
    (a, b) =>
      Number(b.spoken) - Number(a.spoken) ||
      Number(a.kind !== 'person') - Number(b.kind !== 'person') ||
      b.count - a.count,
  );
  return sorted.map(({ name, kind, count }, i) => ({
    name,
    role:
      kind === 'group'
        ? 'crowd'
        : i === 0
          ? 'main'
          : count > 1
            ? 'recurring'
            : kind === 'extra'
              ? 'extra'
              : 'supporting',
  }));
}
export function suggestedCast(text: string, voices: string[]): RefItem[] {
  return suggest(text)
    .slice(0, 50)
    .map(({ name, role }, i) => ({
      id: 'character_' + (i + 1),
      name,
      role,
      description: '',
      ...(role === 'crowd'
        ? {}
        : { voice: voices.length ? voices[i % voices.length] : 'voice1' }),
    }));
}
