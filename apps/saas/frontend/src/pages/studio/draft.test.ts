import { describe, expect, it } from 'vitest';
import { fresh, splitScenes, addItem, label, size } from './draft';
describe('Free story drafts', () => {
  it('keeps Unicode intact at the scene boundary and does not truncate long scripts', () => {
    const story = fresh('', []);
    const line = '🌊'.repeat(501);
    const scenes = splitScenes(
      line + '\n\n' + Array(76).fill('Next').join('\n\n'),
      story,
    );
    expect(scenes).toHaveLength(78);
    expect(scenes.every((x) => size(x.action) <= 2000)).toBe(true);
    expect(scenes[0].action + scenes[1].action).toBe(line);
  });
  it('preserves line breaks inside a paragraph and ignores extra blank lines', () => {
    expect(
      splitScenes('Go.\nNow!\r\n\r\n\r\nRun.', fresh('', [])).map(
        (x) => x.action,
      ),
    ).toEqual(['Go.\nNow!', 'Run.']);
  });
  it('keeps names separate from stable IDs, reuses available voices and supports older stories', () => {
    const series = fresh('A new day', ['narrator']);
    const two = addItem(series.cast, true, ['narrator']);
    expect(two.voice).toBe('narrator');
    expect(addItem([two], true, []).id).not.toBe(two.id);
    expect(label([{ ...two, name: 'Nía Belle' }], two.id)).toBe('Nía Belle');
    expect(label([{ id: 'Mira', description: 'Blue coat' }], 'Mira')).toBe(
      'Mira',
    );
  });
});
