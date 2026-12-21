import { ArrowRight, Clapperboard } from 'lucide-react';
import { styles } from './continuity';
import { label, display } from './draft';
import { renameRole, summary } from './guide';
import type { Series, Shot } from './studio';
import './guide.css';

export function Guide({
  series,
  shots,
  setSeries,
  setShots,
  back,
  customize,
  busy,
  error,
}: {
  series: Series;
  shots: Shot[];
  setSeries: (s: Series) => void;
  setShots: (s: Shot[]) => void;
  back: () => void;
  customize: () => void;
  busy: boolean;
  error: string;
}) {
  return (
    <>
      <div className="spread">
        <h1>Review your story</h1>
        <button type="button" disabled={busy} onClick={back}>
          Back to writing
        </button>
      </div>
      <fieldset className="creation guided" disabled={busy}>
        <div className="stack">
          <label>
            Story title
            <input
              required
              maxLength={200}
              value={series.title}
              onChange={(e) => setSeries({ ...series, title: e.target.value })}
            />
          </label>
          <label>
            Visual style
            <select
              value={series.world?.style}
              onChange={(e) =>
                setSeries({
                  ...series,
                  world: { ...series.world, style: e.target.value },
                })
              }
            >
              {styles.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {(['cast', 'settings'] as const).map((group) => (
            <section className="stack" key={group}>
              <h2>{group === 'cast' ? 'Characters' : 'Locations'}</h2>
              {series[group].map((c, i) => (
                <label key={c.id}>
                  {group === 'cast'
                    ? c.role === 'main'
                      ? 'Main character'
                      : c.role === 'crowd'
                        ? 'Background group'
                        : 'Character ' + (i + 1)
                    : 'Location ' + (i + 1)}
                  <input
                    required
                    maxLength={120}
                    value={display(c)}
                    onChange={(e) => {
                      const name = e.target.value;
                      if (group === 'cast')
                        setShots(renameRole(series, shots, c.id, name));
                      setSeries({
                        ...series,
                        [group]: series[group].map((v) =>
                          v.id === c.id ? { ...v, name } : v,
                        ),
                      });
                    }}
                  />
                </label>
              ))}
            </section>
          ))}
          <button type="button" onClick={customize}>
            Customize cast, world and objects
          </button>
        </div>
        <div className="panel stack">
          <div className="stack">
            <h2 className="outline-title">
              <Clapperboard size={20} />
              Scene outline
            </h2>
            <strong>{summary(shots)}</strong>
            <p>
              Check names, places and speaking parts. Voices are assigned
              automatically. Renaming a character keeps your original script.
              Review action and dialogue next.
            </p>
          </div>
          <ol className="outline-list">
            {shots.map((shot, i) => (
              <li key={i}>
                <strong>
                  Scene {i + 1} · {label(series.settings, shot.setting)}
                </strong>
                <small>
                  {shot.day ? 'Day ' + shot.day + ' · ' : ''}
                  {shot.seconds}s
                </small>
                <p>
                  {shot.speaker
                    ? label(series.cast, shot.speaker) +
                      ' — “' +
                      shot.line +
                      '”'
                    : shot.action}
                </p>
                {shot.line.split(/\s+/).length > 20 && (
                  <small>
                    Long line. Consider splitting it before recording.
                  </small>
                )}
              </li>
            ))}
          </ol>
          <p>
            Saving a draft is free. Making pictures, voices or clips requires a
            separate price check and owner confirmation.
          </p>
          <label className="check">
            <input type="checkbox" required />
            Use these characters and locations in my story.
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary">
            {busy ? 'Saving…' : 'Continue to scenes'}
            <ArrowRight />
          </button>
        </div>
      </fieldset>
    </>
  );
}
