import { it, expect } from 'vitest';
import { fresh, splitScenes } from './draft';
import { suggest, mentions } from './casting';
import { portraits } from './looks';
it('separates family roles, background characters and a crowd', () => {
  const script =
    'A businessman discovers his wife has a daughter and a son. A driver waits. 200 guests arrive.';
  const cast = suggest(script);
  expect(cast.map((c) => c.name)).toEqual([
    'Businessman',
    'Wife',
    'Daughter',
    'Son',
    'Driver',
    'Guests',
  ]);
  expect(cast.map((c) => c.role)).toEqual([
    'main',
    'supporting',
    'supporting',
    'supporting',
    'extra',
    'crowd',
  ]);
  expect(fresh(script, []).cast.at(-1)?.voice).toBeUndefined();
});
it('recognizes explicit multilingual speakers and reuses aliases without guessing identity', () => {
  const script = 'Nía Belle: Hello!\n小明：早上好\nNÍA BELLE: Come in.';
  const story = fresh(script, ['a', 'b']);
  expect(story.cast.map((x) => x.name)).toEqual(['Nía Belle', '小明']);
  expect(story.cast.map((x) => x.voice)).toEqual(['a', 'b']);
  expect(story.cast.some((x) => x.look)).toBe(false);
  const shots = splitScenes(script, story);
  expect(shots.map((x) => x.line)).toEqual(['Hello!', '早上好', 'Come in.']);
  expect(shots.map((x) => x.speaker)).toEqual([
    'character_1',
    'character_2',
    'character_1',
  ]);
});
it('casts individual scenes and leaves ambiguous prose editable', () => {
  const script = 'Mira meets Eli.\n\nEli waits.\n\nMira smiles.';
  const series = fresh(script, []);
  expect(series.cast.map((x) => x.role)).toEqual(['main', 'recurring']);
  expect(splitScenes(script, series).map((x) => x.cast)).toEqual([
    ['character_1', 'character_2'],
    ['character_2'],
    ['character_1'],
  ]);
  expect(mentions('Annette', 'Ann')).toBe(false);
  expect(mentions('Hello A+B', 'A+B')).toBe(true);
  expect(fresh('It rains.', []).cast[0].name).toBe('Main character');
});
it('limits suggestions and keeps all 64 visual presets distinct', () => {
  const script = Array.from(
    { length: 55 },
    (_, i) => 'Actor ' + String.fromCharCode(0x4e00 + i) + ': Hi',
  ).join('\n');
  expect(fresh(script, []).cast.length).toBe(50);
  expect(new Set(portraits.map((x) => JSON.stringify(x))).size).toBe(64);
});
