import { blankShot, type Series, type RefItem, type Shot } from './studio';
export const size = (text: string) => new TextEncoder().encode(text).length;
export const display = (item: RefItem) => item.name ?? item.id;
export const label = (items: RefItem[], id: string) =>
  items.find((item) => item.id === id)?.name ?? id;
export function addItem(
  items: RefItem[],
  cast: boolean,
  voices: string[],
): RefItem {
  let n = items.length + 1;
  const prefix = cast ? 'character_' : 'place_';
  while (items.some((x) => x.id === prefix + n)) n++;
  return {
    id: prefix + n,
    name: '',
    description: '',
    ...(cast
      ? {
          voice: voices.length
            ? voices[items.length % voices.length]
            : 'voice1',
        }
      : {}),
  };
}
export function fresh(text: string, voices: string[], title?: string): Series {
  return {
    id: '',
    title:
      title ??
      Array.from(text.trim().split(/\s+/).slice(0, 6).join(' '))
        .slice(0, 45)
        .join(''),
    cast: [{ ...addItem([], true, voices), name: 'Main character' }],
    settings: [{ ...addItem([], false, voices), name: 'Main location' }],
  };
}
// Split on blank lines first. Keep long passages editable without clipping Unicode.
export function splitScenes(script: string, series: Series): Shot[] {
  const scenes: Shot[] = [];
  for (const paragraph of script.trim().split(/\n\s*\n/)) {
    let action = '',
      bytes = 0;
    function push() {
      if (!action.trim()) return;
      scenes.push({
        ...blankShot(series.settings[0].id),
        action: action.trim(),
        cast: series.cast.map((x) => x.id),
      });
    }
    for (const word of paragraph.split(/(\s+)/)) {
      const length = size(word);
      if (bytes + length > 2000) {
        push();
        action = '';
        bytes = 0;
      }
      if (length <= 2000) {
        action += word;
        bytes += length;
        continue;
      }
      for (const char of word) {
        const n = size(char);
        if (bytes + n > 2000) {
          push();
          action = '';
          bytes = 0;
        }
        action += char;
        bytes += n;
      }
    }
    push();
  }
  return scenes;
}
