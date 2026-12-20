import { useRef, useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  sample,
  example,
  blankShot,
  message,
  type Studio,
  type RefItem,
  type Series,
  type Draft,
  type Board,
} from './studio';
import { Render, TakeRow } from './Render';
import lantern from './lantern.svg';

function References({
  items,
  change,
  cast = false,
}: {
  items: RefItem[];
  change: (items: RefItem[]) => void;
  cast?: boolean;
}) {
  function edit(i: number, values: Partial<RefItem>) {
    change(items.map((item, j) => (i === j ? { ...item, ...values } : item)));
  }
  const noun = cast ? 'character' : 'setting';
  return (
    <section className="stack">
      <h2>{cast ? 'Cast' : 'Settings'}</h2>
      {items.map((item, i) => (
        <div className="stack" key={i}>
          <div className="row">
            <label>
              {cast ? 'Character' : 'Setting'} ID
              <input
                required
                maxLength={128}
                pattern="[A-Za-z0-9_\x2D]+"
                value={item.id}
                placeholder={cast ? 'Mira' : 'Pass'}
                onChange={(e) => edit(i, { id: e.target.value })}
              />
            </label>
            {cast && (
              <label>
                Voice ID
                <input
                  required
                  maxLength={80}
                  pattern="[A-Za-z0-9_\x2D]+"
                  placeholder="voice1"
                  value={item.voice ?? ''}
                  onChange={(e) => edit(i, { voice: e.target.value })}
                />
              </label>
            )}
            {items.length > 1 && (
              <button
                type="button"
                aria-label={'Remove ' + noun + ' ' + (i + 1)}
                onClick={() => {
                  if (
                    window.confirm('Remove this ' + noun + ' from the draft?')
                  )
                    change(items.filter((_, j) => i !== j));
                }}
              >
                <Trash2 />
              </button>
            )}
          </div>
          <label>
            {cast ? 'Appearance' : 'Location and style'}
            <textarea
              required
              rows={2}
              maxLength={2000}
              value={item.description}
              onChange={(e) => edit(i, { description: e.target.value })}
            />
          </label>
        </div>
      ))}
      {items.length < 50 && (
        <button
          type="button"
          onClick={() => change([...items, { id: '', description: '' }])}
        >
          <Plus />
          Add {noun}
        </button>
      )}
    </section>
  );
}

export function Create({
  studio,
  original,
  board,
  seed,
}: {
  studio: Studio;
  original?: Series;
  board?: Board;
  seed?: Draft;
}) {
  const nav = useNavigate();
  const initial = original ?? board?.story.series;
  const [series, setSeries] = useState<Series>(
    initial ?? {
      id: '',
      title: '',
      cast: [{ id: '', description: '', voice: 'voice1' }],
      settings: [{ id: '', description: '' }],
    },
  );
  const [saved, setSaved] = useState(!!original);
  const [script, setScript] = useState(
    seed?.script ?? board?.story.script ?? '',
  );
  const [shots, setShots] = useState<Draft['shots']>(
    () =>
      seed?.shots ??
      (original ? [blankShot(original.settings[0].id)] : undefined) ??
      board?.board?.shots.map(
        ({ setting, cast, speaker, line, action, framing, seconds }) => ({
          setting,
          cast,
          speaker,
          line,
          action,
          framing,
          seconds,
        }),
      ) ??
      [],
  );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [manual, setManual] = useState(
    !!shots.length || studio.index.environment === 'off',
  );
  const submission = useRef({ body: '', key: '' });
  const plans = studio.index.takes.filter(
    (t) => t.request.series === series.id,
  );
  const update = (i: number, patch: Partial<Draft['shots'][number]>) =>
    setShots(shots.map((sh, j) => (i === j ? { ...sh, ...patch } : sh)));
  async function submit() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (!saved) {
        for (const group of [series.cast, series.settings])
          if (new Set(group.map((r) => r.id)).size !== group.length) {
            setError('Use distinct IDs within the cast and within settings.');
            return;
          }
        if (
          shots.some(
            (sh) =>
              !series.settings.some((s) => s.id === sh.setting) ||
              sh.cast.some((id) => !series.cast.some((c) => c.id === id)),
          ) &&
          !window.confirm(
            'Some shot references changed. Missing settings will use the first setting. Removed characters and their lines will be cleared. Continue?',
          )
        )
          return;
        const next = await studio.http.post<Series>('/series', {
          title: series.title,
          cast: series.cast,
          settings: series.settings,
          parent: series.id || undefined,
          approved: true,
        });
        setSeries(next);
        setSaved(true);
        const ids = next.cast.map((r) => r.id);
        setShots(
          shots.length
            ? shots.map((sh) => ({
                ...sh,
                setting: next.settings.some((s) => s.id === sh.setting)
                  ? sh.setting
                  : next.settings[0].id,
                cast: sh.cast.filter((id) => ids.includes(id)),
                speaker: ids.includes(sh.speaker) ? sh.speaker : '',
                line: ids.includes(sh.speaker) ? sh.line : '',
              }))
            : [blankShot(next.settings[0].id)],
        );
        await studio.refresh();
        window.scrollTo(0, 0);
      } else {
        const body = { provider: 'manual', parent: board?.id, script, shots };
        const raw = JSON.stringify(body);
        if (raw !== submission.current.body)
          submission.current = { body: raw, key: crypto.randomUUID() };
        const job = await studio.http.post<Board>(
          '/series/' + series.id + '/storyboards',
          body,
          submission.current.key,
        );
        await studio.refresh();
        nav('/studio?board=' + job.id);
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function loadPlan(id: string) {
    if (
      (script || shots.some((s) => s.action)) &&
      !window.confirm(
        'Replace the current script and shot list with this plan?',
      )
    )
      return;
    setBusy(true);
    setError('');
    try {
      const draft = await studio.http.get<Draft>(
        '/generation/' + id + '/output',
      );
      setScript(draft.script);
      setShots(draft.shots);
      setManual(true);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="stack wide"
      onSubmit={(e) => {
        e.preventDefault();
        if (!saved || manual) void submit();
      }}
    >
      <div className="spread">
        <h1>
          {saved ? series.title : initial ? 'Revise story' : 'Quick Create'}
        </h1>
        {!initial && !saved && !series.title && !script && (
          <button
            type="button"
            onClick={() => {
              setSeries(sample);
              setScript(example.script);
              setShots(example.shots);
              setManual(true);
            }}
          >
            Try an example
          </button>
        )}
      </div>
      <fieldset disabled={busy} className="creation">
        <div className="stack">
          {!saved && (
            <label>
              Story title
              <input
                required
                maxLength={200}
                placeholder="Name your story"
                value={series.title}
                onChange={(e) =>
                  setSeries({ ...series, title: e.target.value })
                }
              />
            </label>
          )}
          <label>
            Script
            <textarea
              required
              rows={9}
              maxLength={60000}
              placeholder="Open with a scene. What happens, and who speaks?"
              value={script}
              onChange={(e) => setScript(e.target.value)}
            />
          </label>
          {!saved && (
            <figure>
              <img
                src={lantern}
                alt="Two travelers exchanging a lantern under the moon"
                width="640"
                height="360"
              />
              <figcaption>Example storyboard · Borrowed Light</figcaption>
            </figure>
          )}
          {saved && (
            <>
              <p>
                Cast · {series.cast.map((x) => x.id).join(', ')}
                <br />
                Settings · {series.settings.map((x) => x.id).join(', ')}
              </p>
              <button type="button" onClick={() => setSaved(false)}>
                Revise cast and settings
              </button>
              <label>
                Planning method
                <select
                  value={manual ? 'manual' : 'plan'}
                  onChange={(e) => setManual(e.target.value === 'manual')}
                >
                  <option value="manual">Write shots manually</option>
                  {studio.index.environment !== 'off' && (
                    <option value="plan">Generate a shot plan</option>
                  )}
                </select>
              </label>
              {plans.map((t) => (
                <div key={t._id}>
                  <TakeRow studio={studio} t={t} />
                  {t.output && (
                    <button type="button" onClick={() => loadPlan(t._id)}>
                      Review generated plan
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
        <div className="stack panel">
          {!saved ? (
            <>
              <p>
                Use letters, numbers, hyphens or underscores for IDs. Voice IDs
                match your configured voices.
              </p>
              <References
                cast
                items={series.cast}
                change={(cast) => setSeries({ ...series, cast })}
              />
              <References
                items={series.settings}
                change={(settings) => setSeries({ ...series, settings })}
              />
              <label className="check">
                <input required type="checkbox" />I approve these cast and
                setting references.
              </label>
              <button className="primary">
                {busy ? 'Saving…' : 'Save references and continue'}
                <ArrowRight />
              </button>
              <p>The script is saved with your storyboard or plan request.</p>
            </>
          ) : !manual ? (
            <Render
              studio={studio}
              target={{ series: series.id, script }}
              label={series.title + ' · ' + series.id.slice(-6)}
              takes={plans}
            />
          ) : (
            <>
              <h2>Shot list</h2>
              {(shots.length ? shots : [blankShot(series.settings[0].id)]).map(
                (sh, i) => (
                  <section className="stack" key={i}>
                    <div className="spread">
                      <h3>Shot {i + 1}</h3>
                      {shots.length > 1 && (
                        <button
                          aria-label={'Remove shot ' + (i + 1)}
                          type="button"
                          onClick={() =>
                            window.confirm(
                              'Remove this shot from the draft?',
                            ) && setShots(shots.filter((_, j) => i !== j))
                          }
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>
                    <div className="pair">
                      <label>
                        Setting
                        <select
                          value={sh.setting}
                          onChange={(e) =>
                            update(i, { setting: e.target.value })
                          }
                        >
                          {series.settings.map((x) => (
                            <option key={x.id}>{x.id}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Seconds
                        <select
                          value={sh.seconds}
                          onChange={(e) =>
                            update(i, { seconds: +e.target.value })
                          }
                        >
                          {[4, 6, 8].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label>
                      Action
                      <textarea
                        required
                        rows={2}
                        maxLength={2000}
                        value={sh.action}
                        onChange={(e) => update(i, { action: e.target.value })}
                      />
                    </label>
                    <label>
                      Framing
                      <input
                        required
                        maxLength={2000}
                        value={sh.framing}
                        onChange={(e) => update(i, { framing: e.target.value })}
                      />
                    </label>
                    <div className="wrap">
                      In frame{' '}
                      {series.cast.map(({ id }) => (
                        <label key={id} className="check">
                          <input
                            type="checkbox"
                            checked={sh.cast.includes(id)}
                            onChange={(e) =>
                              update(i, {
                                cast: e.target.checked
                                  ? [...sh.cast, id]
                                  : sh.cast.filter((x) => x !== id),
                                ...(sh.speaker === id
                                  ? { speaker: '', line: '' }
                                  : {}),
                              })
                            }
                          />
                          {id}
                        </label>
                      ))}
                    </div>
                    <label>
                      Speaker
                      <select
                        value={sh.speaker}
                        onChange={(e) =>
                          update(i, {
                            speaker: e.target.value,
                            line: e.target.value ? sh.line : '',
                          })
                        }
                      >
                        <option value="">Silent</option>
                        {sh.cast.map((id) => (
                          <option key={id}>{id}</option>
                        ))}
                      </select>
                    </label>
                    {sh.speaker && (
                      <label>
                        Dialogue
                        <textarea
                          required
                          maxLength={2000}
                          value={sh.line}
                          onChange={(e) => update(i, { line: e.target.value })}
                        />
                      </label>
                    )}
                  </section>
                ),
              )}
              {shots.length < 75 && (
                <button
                  type="button"
                  onClick={() =>
                    setShots([...shots, blankShot(series.settings[0].id)])
                  }
                >
                  <Plus />
                  Add shot
                </button>
              )}
              <button className="primary">
                {busy ? 'Saving…' : 'Build storyboard'}
                <ArrowRight />
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </fieldset>
    </form>
  );
}
