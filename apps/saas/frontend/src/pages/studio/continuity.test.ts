import { expect, it } from 'vitest';
import {
  describeScene,
  keepChoices,
  worldFor,
  designError,
} from './continuity';
import { sample, example, type Series } from './studio';

const story: Series = {
  ...sample,
  world: { place: 'Buea', language: 'English', period: '2026', style: 'Anime' },
  settings: [
    ...sample.settings,
    {
      id: 'school',
      description: 'Hall',
      world: { place: 'Osaka', period: '1998', language: '' },
    },
  ],
  relationships: [{ from: 'Mira', kind: 'twin', to: 'Eli' }],
  pieces: [
    { id: 'key', kind: 'prop', name: 'Key' },
    { id: 'uniform', kind: 'outfit', name: 'Uniform' },
    {
      id: 'kid',
      kind: 'variant',
      character: 'Mira',
      age: 'child',
      name: 'School days',
    },
  ],
};
it('inherits only missing world fields without changing the original', () => {
  expect(worldFor(story, 'school')).toEqual({
    place: 'Osaka',
    period: '1998',
    language: 'English',
    style: 'Anime',
  });
  expect(worldFor(story, 'Pass')).toEqual(story.world);
  expect(designError(story)).toBe('');
});
it('keeps a held prop only while both its holder and definition are available', () => {
  const holders = [
    { item: 'key', actor: 'Eli' },
    { item: 'kid', actor: 'Mira' },
  ];
  expect(keepChoices(story, ['Mira'], holders)).toEqual([holders[1]]);
  expect(keepChoices(story, ['Eli'], holders)).toEqual([holders[0]]);
  expect(keepChoices(sample, ['Mira', 'Eli'], holders)).toEqual([]);
  expect(
    describeScene(story, { ...example.shots[0], placements: holders }),
  ).toEqual(
    expect.arrayContaining([
      'Mira is twin of Eli',
      'Eli holds Key',
      'Mira School days (child)',
    ]),
  );
});
it('rejects reversed duplicates, missing people and circular ancestry', () => {
  const link = { from: 'Eli', kind: 'twin', to: 'Mira' };
  expect(
    designError({ ...story, relationships: [...story.relationships!, link] }),
  ).toContain('duplicate');
  expect(
    designError({ ...story, relationships: [{ ...link, to: 'missing' }] }),
  ).toContain('different');
  expect(
    designError({
      ...story,
      relationships: [
        { ...link, kind: 'parent' },
        { from: 'Mira', kind: 'adoptive parent', to: 'Eli' },
      ],
    }),
  ).toContain('ancestor');
});

import { timeline, revise, timelineError } from './timeline';
import type { Shot } from './studio';
const past: Shot = {
  ...example.shots[0],
  day: 1,
  cast: ['Mira', 'Eli'],
  events: [{ person: 'Mira', kind: 'learn', fact: 'The tunnel' }],
  placements: [{ item: 'key', actor: 'Mira' }],
};
const now: Shot = {
  ...past,
  day: 3,
  events: [{ person: 'Mira', kind: 'use', fact: 'the tunnel' }],
  placements: [],
};
it('projects story order without spoilers or changes to screen order', () => {
  const shots = [now, past];
  const rows = timeline(story, shots);
  expect(rows.map((r) => r.index)).toEqual([1, 0]);
  expect(rows[1].memory).toEqual(['Mira knows The tunnel']);
  expect(rows[1].objects).toEqual(['Key · Mira']);
  expect(rows[1].advice).toEqual([]);
  expect(shots[0]).toBe(now);
  const early = timeline(story, [{ ...now, day: 1 }, past])[0];
  expect(early.memory).toEqual([]);
  expect(early.advice).toHaveLength(1);
  expect(
    timeline(story, [revise(now, early.advice[0].patch)])[0].advice,
  ).toEqual([]);
  expect(now.events?.[0].kind).toBe('use');
});
it('keeps knowledge personal and avoids suggesting an absent holder', () => {
  const later: Shot = {
    ...now,
    cast: ['Eli'],
    events: [{ person: 'Eli', kind: 'use', fact: 'The tunnel' }],
    placements: [{ item: 'key', actor: 'Eli' }],
  };
  const issues = timeline(story, [past, later])[1].advice;
  expect(issues).toHaveLength(2);
  expect(issues[1].alternative).toBeUndefined();
  const accepted = revise(later, issues[1].patch);
  expect(timeline(story, [past, accepted])[1].advice).toHaveLength(1);
  expect(revise(accepted, { placements: [] }).transfers).toEqual([]);
  expect(timelineError([{ ...now, day: 0.1 }])).toContain('Scene 1');
  expect(
    timelineError([
      { ...now, events: [{ person: 'Mira', kind: 'learn', fact: ' ' }] },
    ]),
  ).toContain('short fact');
});
it('rechecks confirmed changes when the prior holder changes', () => {
  const change = { ...now, placements: [{ item: 'key', actor: 'Eli' }] };
  const accepted = revise(
    change,
    timeline(story, [past, change])[1].advice[0].patch,
  );
  const unattended = { ...past, placements: [{ item: 'key' }] };
  const issues = timeline(story, [unattended, accepted])[1].advice;
  expect(issues).toHaveLength(1);
  expect(
    revise(accepted, issues[0].alternative!).placements?.[0].actor,
  ).toBeUndefined();
});
