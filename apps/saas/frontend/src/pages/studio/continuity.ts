import { display, label, size } from './draft';
import type { World, Series, Shot, Placement, RefItem } from './studio';

export const styles = [
  'Cinematic',
  '2D animation',
  '3D animation',
  'Anime',
  'Watercolor',
  'Comic book',
  'Hand drawn',
];
export const relations = [
  'parent',
  'adoptive parent',
  'stepparent',
  'sibling',
  'twin',
  'spouse',
  'grandparent',
  'guardian',
  'friend',
  'partner',
  'rival',
  'cousin',
];
export function worldFor(series: Series, id: string) {
  const base = { ...series.world };
  const local = series.settings.find((x) => x.id === id)?.world;
  for (const k of Object.keys(local ?? {}) as (keyof World)[])
    if (local?.[k]?.trim()) base[k] = local[k];
  return base;
}
export function members(cast: RefItem[]) {
  return cast.filter((x) => x.role !== 'crowd');
}
export function designError(s: Series) {
  for (const w of [s.world, ...s.settings.map((x) => x.world)]) {
    if (Object.values(w ?? {}).some((v) => size(v) > 400))
      return 'Shorten the place, period, language or cultural notes.';
  }
  const people = members(s.cast).map((x) => x.id);
  const seen = new Set<string>(),
    edges = new Map<string, string[]>();
  for (const { from, kind, to } of s.relationships ?? []) {
    if (!people.includes(from) || !people.includes(to) || from === to)
      return 'Choose two different people for each relationship.';
    const pair = [from, to];
    if (kind.endsWith('parent') || kind === 'guardian')
      edges.set(from, [...(edges.get(from) ?? []), to]);
    else pair.sort();
    const key = [kind, ...pair].join(':');
    if (seen.has(key)) return 'Remove the duplicate relationship.';
    seen.add(key);
  }
  const done = new Set<string>(),
    active = new Set<string>();
  function cycle(id: string): boolean {
    if (done.has(id)) return false;
    if (active.has(id)) return true;
    active.add(id);
    if (edges.get(id)?.some(cycle)) return true;
    active.delete(id);
    done.add(id);
    return false;
  }
  if (people.some(cycle))
    return 'Check the family tree. Someone is listed as their own ancestor.';
  const names = new Set<string>();
  for (const p of s.pieces ?? []) {
    if (!p.name.trim() || size(p.name) > 120 || size(p.description ?? '') > 600)
      return 'Give each look, outfit and object a short name and description.';
    if (p.kind === 'variant' && !people.includes(p.character ?? ''))
      return 'Choose a person for each alternate look.';
    const key = [p.kind, p.character, p.name.trim().toLowerCase()].join(':');
    if (names.has(key))
      return 'Use a different name for each look, outfit or object.';
    names.add(key);
  }
  return '';
}
export function keepChoices(
  series: Series,
  cast: string[],
  values: Placement[] = [],
) {
  return values.filter((x) => {
    const p = series.pieces?.find((v) => v.id === x.item);
    return (
      p &&
      (!x.actor || cast.includes(x.actor)) &&
      (p.kind !== 'variant' || p.character === x.actor)
    );
  });
}
export function describeScene(s: Series, sh: Shot) {
  const w = worldFor(s, sh.setting);
  const parts = [w.place, w.period, w.style, w.language, w.culture].filter(
    Boolean,
  ) as string[];
  for (const t of s.relationships ?? [])
    if (sh.cast.includes(t.from) && sh.cast.includes(t.to))
      parts.push(
        label(s.cast, t.from) + ' is ' + t.kind + ' of ' + label(s.cast, t.to),
      );
  for (const x of sh.placements ?? []) {
    const p = s.pieces?.find((v) => v.id === x.item);
    if (p)
      parts.push(
        [
          x.actor ? label(s.cast, x.actor) : '',
          p.kind === 'prop' && x.actor ? 'holds' : '',
          p.name,
          p.age ? '(' + p.age + ')' : '',
          p.description,
        ]
          .filter(Boolean)
          .join(' '),
      );
  }
  return parts;
}
export const peopleOptions = (s: Series) =>
  members(s.cast).map((x) => ({ id: x.id, name: display(x) }));
