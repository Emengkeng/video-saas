import { expect, it } from 'vitest';
import { setupStory, renameRole, summary } from './guide';
it('tracks places and story days without changing screen order', () => {
  const { shots, series } = setupStory(
    'Day 3\nINT. Home\nNía: Wait.\nDay 1\nEXT. Market\nAli: Stop.\nLocation: HOME\nNía walks in.',
    ['a', 'b'],
  );
  expect(series.settings.map((s) => s.name)).toEqual(['Home', 'Market']);
  expect(shots.map((s) => [s.day, s.setting])).toEqual([
    [3, 'place_1'],
    [1, 'place_2'],
    [1, 'place_1'],
  ]);
  expect(series.cast.map((c) => c.voice)).toEqual(['a', 'b']);
  const revised = renameRole(series, shots, shots[0].speaker, 'Mina');
  expect(revised[0].line).toBe('Wait.');
  expect(revised[0].action).toBe('Mina speaks.');
  expect(shots[0].action).toBe('Nía speaks.');
  expect(summary(shots)).toBe('3 scenes · 12s · 0 credits to draft');
});
it('does not mistake dialogue for a location or guess ancestry', () => {
  const { shots, series } = setupStory(
    '明：Day 3\n\nLocation: Kyoto\n明：Location: Paris',
    [],
  );
  expect(shots.map((s) => s.line)).toEqual(['Day 3', 'Location: Paris']);
  expect(series.settings).toHaveLength(2);
  expect(series.cast[0].look).toBeUndefined();
  expect(series.world).toEqual({ style: 'Cinematic' });
});
it('rejects oversized or empty plans without dropping text', () => {
  for (const text of [
    'Day 2',
    'Day 0\nWait.',
    Array(76).fill('Go.').join('\n\n'),
    '界'.repeat(20001),
  ])
    expect(() => setupStory(text, [])).toThrow();
});
