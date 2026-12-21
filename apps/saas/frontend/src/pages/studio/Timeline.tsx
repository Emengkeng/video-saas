import { Clock3, Trash2 } from 'lucide-react';
import { members } from './continuity';
import { display } from './draft';
import { timeline } from './timeline';
import type { Shot, Series } from './studio';

export function StoryTime({
  shot,
  series,
  change,
}: {
  shot: Shot;
  series: Series;
  change: (patch: Partial<Shot>) => void;
}) {
  const people = members(series.cast).filter((c) => shot.cast.includes(c.id));
  const events = shot.events ?? [];
  return (
    <details className="design story-time">
      <summary>
        <Clock3 />
        Story time <small>Day {shot.day || 1}</small>
      </summary>
      <div className="stack">
        <label>
          Day in the story
          <input
            type="number"
            min={1}
            max={999999}
            placeholder="1"
            value={shot.day ?? ''}
            onChange={(e) =>
              change({
                day: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </label>
        <p>
          For a flashback, give this scene an earlier day. Scenes on the same
          day follow screen order.
        </p>
        {events.map((event, i) => {
          const edit = (patch: Partial<typeof event>) =>
            change({
              events: events.map((v, j) => (j === i ? { ...v, ...patch } : v)),
            });
          return (
            <div key={i} className="entry stack">
              <div className="pair">
                <label>
                  Who
                  <select
                    value={event.person}
                    onChange={(e) => edit({ person: e.target.value })}
                  >
                    {people.map((c) => (
                      <option key={c.id} value={c.id}>
                        {display(c)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  What changes?
                  <select
                    value={event.kind}
                    onChange={(e) =>
                      edit({
                        kind: e.target.value === 'learn' ? 'learn' : 'use',
                      })
                    }
                  >
                    <option value="learn">Learns a fact</option>
                    <option value="use">Uses a known fact</option>
                  </select>
                </label>
              </div>
              <label>
                Fact
                <input
                  list="story-facts"
                  placeholder="The key is under the mat"
                  value={event.fact}
                  maxLength={240}
                  onChange={(e) => edit({ fact: e.target.value })}
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  change({ events: events.filter((_, j) => j !== i) })
                }
              >
                <Trash2 />
                Remove fact
              </button>
            </div>
          );
        })}
        {people.length ? (
          <>
            <p>Choose the same wording each time a fact comes up.</p>
            <button
              type="button"
              disabled={events.length >= 50}
              onClick={() =>
                change({
                  events: [
                    ...events,
                    { person: people[0].id, kind: 'learn', fact: '' },
                  ],
                })
              }
            >
              Add a fact
            </button>
          </>
        ) : (
          <p>Add a character in Scene details to track what they know.</p>
        )}
      </div>
    </details>
  );
}
export function Review({
  series,
  shots,
  update,
  selected,
}: {
  series: Series;
  shots: Shot[];
  update?: (i: number, patch: Partial<Shot>) => void;
  selected?: number;
}) {
  const rows = timeline(series, shots);
  const issues = rows.reduce((n, r) => n + r.advice.length, 0);
  if (!shots.some((s) => s.day || s.events?.length || s.placements?.length))
    return null;
  return (
    <details className="design story-time">
      <summary>
        Story order{' '}
        <small aria-live="polite">
          {issues ? issues + ' to check' : 'Checks passed'}
        </small>
      </summary>
      <div className="stack">
        <p>
          In story order, with the last known holder of each object. Only the
          facts and objects you enter are checked.
        </p>
        {rows.map(({ index, day, advice, memory, objects }) => (
          <div key={index} className="entry stack">
            <strong>
              Day {day} · Scene {index + 1}
              {index === selected ? ' · Now viewing' : ''}
            </strong>
            {memory.map((m, i) => (
              <p key={i}>{m}</p>
            ))}
            {objects.length > 0 && <p>{objects.join(' / ')}</p>}
            {advice.map((a, i) => (
              <div className="stack conflict" key={i}>
                <strong>{a.reason}</strong>
                {update ? (
                  <div className="wrap">
                    <button
                      type="button"
                      onClick={() => update(index, a.patch)}
                    >
                      {a.action}
                    </button>
                    {a.alternative && (
                      <button
                        type="button"
                        onClick={() => update(index, a.alternative!)}
                      >
                        Restore previous holder
                      </button>
                    )}
                  </div>
                ) : (
                  <p>Open a new draft to review this change.</p>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
