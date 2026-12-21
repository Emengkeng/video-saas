import { norm, suggest } from './casting';
import { display, fresh, size, splitScenes } from './draft';
import type { Series, Shot } from './studio';

// Only explicit screenplay headings change place or time. A year in dialogue
// or a character's name is never interpreted as a location.
export function setupStory(script: string, voices: string[], title = '') {
  if (!script.trim() || size(script) > 60000)
    throw new Error('Enter your story or split a long script into chapters.');
  const places: string[] = [];
  const blocks: { place: number; day?: number; body: string }[] = [];
  let day: number | undefined,
    place = -1;
  let lines: string[] = [];
  function flush() {
    const body = lines.join('\n').trim();
    lines = [];
    if (!body) return;
    if (place < 0) {
      places.push('Main location');
      place = 0;
    }
    blocks.push({ place, day, body });
  }
  for (const line of script.split(/\r?\n/)) {
    const where = /^\s*(?:INT\.|EXT\.|Location:|Setting:)\s*(.+?)\s*$/i.exec(
      line,
    );
    const when = /^\s*Day\s+(\d+)\s*$/i.exec(line);
    if (!where && !when) {
      lines.push(line);
      continue;
    }
    flush();
    if (when) {
      day = Number(when[1]);
      if (day < 1 || day > 999999)
        throw new Error('Use day numbers between 1 and 999999.');
    } else if (where) {
      const name = where[1].trim();
      if (!name || size(name) > 120)
        throw new Error('Use a short name for each location.');
      place = places.findIndex((p) => norm(p) === norm(name));
      if (place < 0) place = places.push(name) - 1;
      if (places.length > 50)
        throw new Error('Use at most 50 locations per chapter.');
    }
  }
  flush();
  if (!blocks.length)
    throw new Error('Add action or dialogue below the headings.');
  const text = blocks.map((b) => b.body).join('\n\n');
  if (suggest(text).length > 50)
    throw new Error(
      'More than 50 characters found. Group background roles or split this chapter.',
    );
  const series = fresh(text, voices, title.trim() || undefined);
  series.settings = places.map((name, i) => ({
    id: 'place_' + (i + 1),
    name,
    description: '',
  }));
  series.world = { style: 'Cinematic' };
  const shots: Shot[] = [];
  for (const block of blocks) {
    for (const shot of splitScenes(block.body, series)) {
      if (shots.length === 75)
        throw new Error(
          'This chapter has more than 75 scenes. Split the script at a scene break.',
        );
      const words = (shot.line || shot.action).split(/\s+/).length;
      shots.push({
        ...shot,
        setting: series.settings[block.place].id,
        day: block.day,
        seconds: words > 14 ? 8 : words > 8 ? 6 : 4,
        framing: shot.speaker ? 'Medium' : shot.framing,
      });
    }
  }
  return { series, shots };
}
export function renameRole(
  series: Series,
  shots: Shot[],
  id: string,
  name: string,
) {
  const old = series.cast.find((c) => c.id === id)!;
  return shots.map((s) =>
    s.speaker === id && s.action === display(old) + ' speaks.'
      ? { ...s, action: name + ' speaks.' }
      : s,
  );
}
export function summary(shots: Shot[]) {
  const duration = shots.reduce((total, s) => total + s.seconds, 0);
  return [
    shots.length + (shots.length === 1 ? ' scene' : ' scenes'),
    (duration >= 60 ? Math.floor(duration / 60) + 'm ' : '') +
      (duration % 60) +
      's',
    '0 credits to draft',
  ].join(' · ');
}
