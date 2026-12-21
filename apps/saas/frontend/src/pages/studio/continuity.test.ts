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
