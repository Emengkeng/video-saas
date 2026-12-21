import { label, size } from './draft';
import type { Series, Shot } from './studio';

export type Advice = {
  reason: string;
  action: string;
  patch: Partial<Shot>;
  alternative?: Partial<Shot>;
};
export function timeline(series: Series, shots: Shot[]) {
  const facts = new Map<string, Map<string, string>>();
  const held = new Map<string, string>();
  const props = new Map(
    series.pieces?.filter((p) => p.kind === 'prop').map((p) => [p.id, p.name]),
  );
  const name = (id: string) => (id ? label(series.cast, id) : 'No one');
  return shots
    .map((shot, index) => ({ shot, index, day: shot.day || 1 }))
    .sort((a, b) => a.day - b.day || a.index - b.index)
    .map(({ shot, index, day }) => {
      const advice: Advice[] = [];
      const events = shot.events ?? [];
      events.forEach(({ person, kind, fact }, i) => {
        const key = fact.trim().normalize().toLowerCase();
        if (!key) return;
        const known = facts.get(person) ?? new Map<string, string>();
        if (kind === 'learn') {
          known.set(key, fact.trim());
          facts.set(person, known);
        } else if (!known.has(key)) {
          advice.push({
            reason:
              name(person) + ' uses “' + fact.trim() + '” before learning it.',
            action: 'Mark as learned here',
            patch: {
              events: events.map((e, j) =>
                j === i ? { ...e, kind: 'learn' } : e,
              ),
            },
          });
        }
      });
      for (const { item, actor = '' } of shot.placements ?? []) {
        if (!props.has(item)) continue;
        const previous = held.get(item);
        if (
          previous !== undefined &&
          previous !== actor &&
          !shot.transfers?.some((t) => t.item === item && t.from === previous)
        ) {
          const restore = !previous || shot.cast.includes(previous);
          advice.push({
            reason:
              props.get(item) +
              ' changed hands. ' +
              name(previous) +
              ' → ' +
              name(actor) +
              '.',
            action: 'Confirm change',
            patch: {
              transfers: [
                ...(shot.transfers ?? []).filter((t) => t.item !== item),
                { item, from: previous },
              ],
            },
            alternative: restore
              ? {
                  placements: shot.placements?.map((p) =>
                    p.item === item
                      ? { item, actor: previous || undefined }
                      : p,
                  ),
                }
              : undefined,
          });
        }
        held.set(item, actor);
      }
      const memory = shot.cast.flatMap((id) => {
        const known = facts.get(id);
        return known
          ? [name(id) + ' knows ' + [...known.values()].join(' · ')]
          : [];
      });
      const objects = [...held].map(
        ([id, person]) => props.get(id) + ' · ' + name(person),
      );
      return { index, day, advice, memory, objects };
    });
}

export function timelineError(shots: Shot[]) {
  for (const [i, s] of shots.entries()) {
    if (
      s.day !== undefined &&
      (!Number.isInteger(s.day) || s.day < 1 || s.day > 999999)
    )
      return 'Scene ' + (i + 1) + ' needs a whole story day from 1 to 999999.';
    if (s.events?.some((e) => !e.fact.trim() || size(e.fact) > 240))
      return (
        'Scene ' +
        (i + 1) +
        ' needs a short fact for each person. Fill it in or remove the entry.'
      );
  }
  return '';
}

// Changing the holder invalidates a previous confirmation.
export function revise(shot: Shot, patch: Partial<Shot>) {
  const next = { ...shot, ...patch };
  if (next.transfers)
    next.transfers = next.transfers.filter(({ item }) =>
      next.placements?.some(
        (p) =>
          p.item === item &&
          shot.placements?.some(
            (old) => old.item === item && p.actor === old.actor,
          ),
      ),
    );
  return next;
}
