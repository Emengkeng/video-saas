import { Guide } from './Guide';
import { setupStory, summary, renameRole } from './guide';
import { StoryTime, Review } from './Timeline';
import { revise, timelineError } from './timeline';
import { Design, SceneChoices, WorldFields } from './World';
import { keepChoices, members, designError } from './continuity';
import { Casting } from './Casting';
import { useRef, useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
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
import { addItem, display, label, fresh, size, splitScenes } from './draft';

function Locations({
  base,
  items,
  change,
}: {
  base: Series['world'];
  items: RefItem[];
  change: (items: RefItem[]) => void;
}) {
  function edit(i: number, patch: Partial<RefItem>) {
    change(items.map((item, j) => (i === j ? { ...item, ...patch } : item)));
  }
  return (
    <section className="stack refs">
      <h2>Locations</h2>
      {items.map((x, i) => (
        <div key={x.id} className="row">
          <label>
            Location name
            <input
              required
              maxLength={120}
              value={display(x)}
              onChange={(e) => edit(i, { name: e.target.value })}
            />
          </label>
          {items.length > 1 && (
            <button
              type="button"
              aria-label={'Remove location ' + (i + 1)}
              onClick={() => {
                if (window.confirm('Remove this location from the draft?'))
                  change(items.filter((_, j) => i !== j));
              }}
            >
              <Trash2 />
            </button>
          )}
        </div>
      ))}
      <details>
        <summary>Location details and exceptions</summary>
        <div className="stack">
          {items.map((x, i) => (
            <div key={x.id} className="stack entry">
              <label>
                {display(x)} · What does it look like?
                <textarea
                  maxLength={2000}
                  rows={2}
                  value={x.description}
                  onChange={(e) => edit(i, { description: e.target.value })}
                />
              </label>
              <details className="design">
                <summary>Change world for {display(x)}</summary>
                <div className="stack">
                  <p>Leave a field blank to use your story defaults.</p>
                  <WorldFields
                    value={x.world}
                    base={base ?? {}}
                    change={(world) => edit(i, { world })}
                  />
                </div>
              </details>
            </div>
          ))}
        </div>
      </details>
      {items.length < 50 && (
        <button
          type="button"
          onClick={() =>
            change([
              ...items,
              { ...addItem(items, false, []), id: crypto.randomUUID() },
            ])
          }
        >
          <Plus />
          Add location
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
  const { state } = useLocation();
  const text =
    state?.scope === studio.scope &&
    typeof state.text === 'string' &&
    !original &&
    !board
      ? state.text
      : '';
  const voices = studio.index.voices ?? [];
  const exampleSeries = {
    ...sample,
    cast: sample.cast.map((x, i) => ({
      ...x,
      voice: voices.length ? voices[i % voices.length] : x.voice,
    })),
  };
  const initial = original ?? board?.story.series;
  const [entry] = useState(() => {
    const draft =
      initial ??
      (text === example.script
        ? exampleSeries
        : fresh(text, voices, text ? state.title : undefined));
    if (!text || initial || seed || text === example.script) return { draft };
    try {
      return { draft, plan: setupStory(text, voices, state.title) };
    } catch (e) {
      return {
        draft,
        error:
          e instanceof Error ? e.message : 'Check your script and try again.',
      };
    }
  });
  const [series, setSeries] = useState<Series>(
    entry.plan?.series ?? entry.draft,
  );
  const [saved, setSaved] = useState(!!original);
  const [script, setScript] = useState(
    seed?.script ?? board?.story.script ?? text,
  );
  const [shots, setShots] = useState<Draft['shots']>(
    () =>
      entry.plan?.shots ??
      seed?.shots ??
      (text === example.script ? example.shots : undefined) ??
      (original ? [blankShot(original.settings[0].id)] : undefined) ??
      board?.board?.shots.map(
        ({
          setting,
          cast,
          speaker,
          line,
          action,
          framing,
          seconds,
          day,
          events,
          transfers,
          placements,
        }) => ({
          day,
          events,
          transfers,
          placements,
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
  const [manual, setManual] = useState(true);
  const [beforeGuide, setBeforeGuide] = useState<Series | undefined>(
    entry.plan ? entry.draft : undefined,
  );
  const [setupError, setSetupError] = useState(entry.error ?? '');
  const [plannedScript, setPlannedScript] = useState<string | undefined>(
    entry.plan ? text : undefined,
  );
  function guide() {
    try {
      const setup = setupStory(
        script,
        voices,
        series.title === fresh(text, voices).title ? '' : series.title,
      );
      if (
        JSON.stringify(series) !==
          JSON.stringify({ ...entry.draft, title: series.title }) &&
        !window.confirm(
          'This preview starts with a fresh cast and locations. Continuing with it will replace your current setup. You can go back before accepting.',
        )
      )
        return;
      setBeforeGuide(series);
      setSeries(setup.series);
      setShots(setup.shots);
      setPlannedScript(script);
      setManual(true);
      setSetupError('');
      setError('');
      window.scrollTo(0, 0);
    } catch (e) {
      setSetupError(
        e instanceof Error ? e.message : 'Check your script and try again.',
      );
    }
  }
  function prepare() {
    const next = splitScenes(script, series);
    if (next.length > 75) {
      setError(
        'Use up to 75 scenes at a time. Split this script into shorter chapters.',
      );
      return;
    }
    setPlannedScript(undefined);
    setShots(next);
    setError('');
  }
  const submission = useRef({ body: '', key: '' });
  const plans = studio.index.takes.filter(
    (t) => t.request.series === series.id,
  );
  const update = (i: number, patch: Partial<Draft['shots'][number]>) =>
    setShots(shots.map((sh, j) => (i === j ? revise(sh, patch) : sh)));
  async function submit() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (!script.trim() || size(script) > 60000) {
        setError('Enter a story or split a long script into shorter chapters.');
        return;
      }
      if (plannedScript !== undefined && plannedScript !== script) {
        setError(
          'You changed the story. Keep the current scenes or rebuild them before continuing.',
        );
        return;
      }
      if (!saved) {
        const issue = designError(series);
        if (issue) {
          setError(issue);
          return;
        }
        if (size(series.notes ?? '') > 2000) {
          setError('Please shorten your story notes.');
          return;
        }
        if (!series.title.trim() || size(series.title) > 200) {
          setError('Please enter a shorter title.');
          return;
        }
        for (const group of [series.cast, series.settings]) {
          const names = group.map((x) => display(x).trim().toLowerCase());
          if (
            new Set(names).size !== names.length ||
            names.some((n) => !n || size(n) > 120)
          ) {
            setError(
              'Give each character and location a short, distinct name.',
            );
            return;
          }
          if (group.some((x) => size(x.description) > 2000)) {
            setError('Please shorten the character or location description.');
            return;
          }
        }
        const draft = shots.length ? shots : splitScenes(script, series);
        if (draft.length > 75) {
          setError(
            'Use up to 75 scenes at a time. Split this script into shorter chapters.',
          );
          return;
        }
        function clean(items: RefItem[]) {
          return items.map((item) => ({
            ...item,
            name: display(item).trim(),
            description: item.description.trim() || display(item).trim(),
          }));
        }
        if (
          shots.some(
            (sh) =>
              !series.settings.some((s) => s.id === sh.setting) ||
              sh.cast.some((id) => !series.cast.some((c) => c.id === id)) ||
              series.cast.some(
                (c) => c.id === sh.speaker && c.role === 'crowd',
              ),
          ) &&
          !window.confirm(
            'Scenes with missing locations will use the first location. Removed characters and lines assigned to groups will be cleared. Continue?',
          )
        )
          return;
        const next = await studio.http.post<Series>('/series', {
          title: series.title,
          notes: series.notes?.trim(),
          bibleVersion: 2,
          world: series.world,
          relationships: series.relationships,
          pieces: series.pieces,
          cast: clean(series.cast).map((x, i) => ({
            ...x,
            role: x.role ?? (i ? 'supporting' : 'main'),
            voice:
              x.role === 'crowd'
                ? undefined
                : (x.voice ?? voices[0] ?? 'voice1'),
          })),
          settings: clean(series.settings),
          parent: series.id || undefined,
          approved: true,
        });
        setBeforeGuide(undefined);
        setSeries(next);
        setSaved(true);
        const ids = next.cast.map((r) => r.id);
        const speakers = next.cast
          .filter((x) => x.role !== 'crowd')
          .map((x) => x.id);
        setShots(
          draft.length
            ? draft.map((sh) =>
                revise(sh, {
                  events: sh.events?.filter((e) => speakers.includes(e.person)),
                  transfers: sh.transfers?.filter(
                    (t) => !t.from || ids.includes(t.from),
                  ),
                  placements:
                    sh.placements &&
                    keepChoices(
                      next,
                      sh.cast.filter((id) => ids.includes(id)),
                      sh.placements,
                    ),
                  setting: next.settings.some((s) => s.id === sh.setting)
                    ? sh.setting
                    : next.settings[0].id,
                  cast: sh.cast.filter((id) => ids.includes(id)),
                  speaker: speakers.includes(sh.speaker) ? sh.speaker : '',
                  line: speakers.includes(sh.speaker) ? sh.line : '',
                }),
              )
            : [blankShot(next.settings[0].id)],
        );
        await studio.refresh();
        window.scrollTo(0, 0);
      } else {
        if (
          shots.some((sh) =>
            [sh.action, sh.framing, sh.line].some((v) => size(v) > 2000),
          )
        ) {
          setError('Please shorten long scenes or split them into two.');
          return;
        }
        const issue = timelineError(shots);
        if (issue) {
          setError(issue);
          return;
        }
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
      !window.confirm('Replace the current story and scenes with this plan?')
    )
      return;
    setBusy(true);
    setError('');
    try {
      const draft = await studio.http.get<Draft>(
        '/generation/' + id + '/output',
      );
      setScript(draft.script);
      setPlannedScript(undefined);
      setShots(draft.shots);
      setManual(true);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  if (beforeGuide)
    return (
      <form
        className="stack wide editor"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Guide
          series={series}
          shots={shots}
          setSeries={setSeries}
          setShots={setShots}
          busy={busy}
          error={error}
          back={() => {
            setSeries(beforeGuide);
            setShots([]);
            setBeforeGuide(undefined);
            setPlannedScript(undefined);
            setError('');
          }}
          customize={() => {
            setBeforeGuide(undefined);
            setError('');
          }}
        />
      </form>
    );
  return (
    <form
      className="stack wide editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (!saved || manual) void submit();
      }}
    >
      <div className="spread">
        <h1>{saved ? series.title : initial ? 'Edit story' : 'New story'}</h1>
        {!initial && !saved && !series.title && !script && (
          <button
            type="button"
            onClick={() => {
              setSeries(exampleSeries);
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
            Your story
            <textarea
              required
              rows={7}
              maxLength={60000}
              placeholder="Open with a scene. What happens, and who speaks?"
              value={script}
              onChange={(e) => {
                setScript(e.target.value);
                setSetupError('');
              }}
            />
          </label>
          {!saved && (
            <p>
              Start with an idea or paste a script. Leave a blank line between
              scenes. You can edit each scene next.
            </p>
          )}
          {!saved && !initial && !series.id && !shots.length && (
            <div className="stack">
              <button type="button" disabled={!script.trim()} onClick={guide}>
                Set up my story · Free
              </button>
              <small>
                Preview a fresh cast, locations and scenes. Use “Location:
                Market” or “Day 2” on its own line. Back to writing restores
                your current choices.
              </small>
              {setupError && <p role="alert">{setupError}</p>}
            </div>
          )}
          {plannedScript !== undefined && script !== plannedScript && (
            <div className="stack">
              <p role="status">
                Your story changed. The scenes still use the previous text.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPlannedScript(script);
                  setError('');
                }}
              >
                Keep current scenes
              </button>
              {!saved && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Discard these scene suggestions and keep the cast and locations?',
                      )
                    ) {
                      setShots([]);
                      setPlannedScript(undefined);
                      setError('');
                    }
                  }}
                >
                  Discard scene suggestions
                </button>
              )}
            </div>
          )}
          {!saved && (
            <Design series={series} change={setSeries} studio={studio} />
          )}
          {!saved ? (
            <label>
              Story notes · Optional
              <textarea
                rows={3}
                maxLength={2000}
                value={series.notes ?? ''}
                placeholder="What should stay the same? For example, it rains all night."
                onChange={(e) =>
                  setSeries({ ...series, notes: e.target.value })
                }
              />
              <small>
                Shared with the tools that plan scenes and make pictures or
                clips.
              </small>
            </label>
          ) : (
            series.notes && <p>{series.notes}</p>
          )}
          {saved && (
            <>
              <p>
                Characters · {series.cast.map(display).join(', ')}
                <br />
                Locations · {series.settings.map(display).join(', ')}
              </p>
              <button type="button" onClick={() => setSaved(false)}>
                Edit characters and locations
              </button>
              {studio.index.environment !== 'off' && (
                <label>
                  How would you like to plan your scenes?
                  <select
                    value={manual ? 'manual' : 'plan'}
                    onChange={(e) => setManual(e.target.value === 'manual')}
                  >
                    <option value="manual">Edit scenes myself · Free</option>
                    <option value="plan">
                      Let AI plan the scenes · Check price first
                    </option>
                  </select>
                </label>
              )}
              {manual && (
                <button
                  type="button"
                  disabled={!script.trim()}
                  onClick={() => {
                    if (
                      !shots.some((s) => s.action) ||
                      window.confirm(
                        'Replace your scenes with the paragraphs in your story?',
                      )
                    )
                      prepare();
                  }}
                >
                  Use one scene per paragraph
                </button>
              )}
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
              <Casting
                studio={studio}
                script={script}
                items={series.cast}
                change={(cast) => {
                  const ids = members(cast).map((x) => x.id);
                  const relationships = series.relationships?.filter(
                    (t) => ids.includes(t.from) && ids.includes(t.to),
                  );
                  const pieces = series.pieces?.filter(
                    (p) => !p.character || ids.includes(p.character),
                  );
                  if (
                    (relationships?.length !== series.relationships?.length ||
                      pieces?.length !== series.pieces?.length) &&
                    !window.confirm(
                      'This also removes relationships and alternate looks linked to this person. Continue?',
                    )
                  )
                    return;
                  if (plannedScript !== undefined) {
                    let next = shots;
                    for (const c of cast)
                      if (
                        series.cast.some(
                          (x) => x.id === c.id && display(x) !== display(c),
                        )
                      )
                        next = renameRole(series, next, c.id, display(c));
                    setShots(next);
                  }
                  setSeries({ ...series, cast, relationships, pieces });
                }}
              />
              <Locations
                base={series.world}
                items={series.settings}
                change={(settings) => setSeries({ ...series, settings })}
              />
              <label className="check">
                <input required type="checkbox" />
                Use these characters and locations in my story.
              </label>
              <button className="primary">
                {busy ? 'Saving…' : 'Continue to scenes'}
                <ArrowRight />
              </button>
              <p>
                Voices are chosen automatically. Save your scenes next to keep
                the story.
              </p>
            </>
          ) : !manual ? (
            <Render
              studio={studio}
              target={{ series: series.id, script }}
              label={series.title}
              takes={plans}
            />
          ) : (
            <>
              <h2>Your scenes</h2>
              <strong aria-live="polite">{summary(shots)}</strong>
              <Review series={series} shots={shots} update={update} />
              <datalist id="story-facts">
                {[
                  ...new Set(
                    shots.flatMap((s) => s.events?.map((e) => e.fact) ?? []),
                  ),
                ].map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
              <p>
                Edit the action and choose who speaks. Open scene details to
                change the timing, location or characters.
              </p>
              {(shots.length ? shots : [blankShot(series.settings[0].id)]).map(
                (sh, i) => (
                  <section className="stack" key={i}>
                    <div className="spread">
                      <h3>Scene {i + 1}</h3>
                      {shots.length > 1 && (
                        <button
                          aria-label={'Remove scene ' + (i + 1)}
                          type="button"
                          onClick={() =>
                            window.confirm(
                              'Remove this scene from the draft?',
                            ) && setShots(shots.filter((_, j) => i !== j))
                          }
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>
                    <label>
                      What happens?
                      <textarea
                        required
                        rows={2}
                        maxLength={2000}
                        value={sh.action}
                        onChange={(e) => update(i, { action: e.target.value })}
                      />
                    </label>
                    <StoryTime
                      series={series}
                      shot={sh}
                      change={(patch) => update(i, patch)}
                    />
                    <SceneChoices
                      series={series}
                      shot={sh}
                      previous={shots[i - 1]}
                      change={(placements) => update(i, { placements })}
                    />
                    <details>
                      <summary>
                        Scene details · {label(series.settings, sh.setting)} ·{' '}
                        {sh.seconds}s
                      </summary>
                      <div className="stack">
                        {' '}
                        <div className="pair">
                          <label>
                            Location
                            <select
                              value={sh.setting}
                              onChange={(e) =>
                                update(i, { setting: e.target.value })
                              }
                            >
                              {series.settings.map((x) => (
                                <option key={x.id} value={x.id}>
                                  {display(x)}
                                </option>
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
                          Camera view
                          <input
                            required
                            maxLength={2000}
                            value={sh.framing}
                            onChange={(e) =>
                              update(i, { framing: e.target.value })
                            }
                          />
                        </label>
                        <div className="wrap">
                          Who is here?{' '}
                          {series.cast.map(({ id }) => (
                            <label key={id} className="check">
                              <input
                                type="checkbox"
                                checked={sh.cast.includes(id)}
                                onChange={(e) =>
                                  update(i, {
                                    events: e.target.checked
                                      ? sh.events
                                      : sh.events?.filter(
                                          (v) => v.person !== id,
                                        ),
                                    placements: e.target.checked
                                      ? sh.placements
                                      : sh.placements?.filter(
                                          (x) => x.actor !== id,
                                        ),
                                    cast: e.target.checked
                                      ? [...sh.cast, id]
                                      : sh.cast.filter((x) => x !== id),
                                    ...(sh.speaker === id
                                      ? { speaker: '', line: '' }
                                      : {}),
                                  })
                                }
                              />
                              {label(series.cast, id)}
                            </label>
                          ))}
                        </div>
                      </div>
                    </details>{' '}
                    <label>
                      Who speaks?
                      <select
                        value={sh.speaker}
                        onChange={(e) =>
                          update(i, {
                            speaker: e.target.value,
                            line: e.target.value ? sh.line : '',
                          })
                        }
                      >
                        <option value="">No dialogue</option>
                        {sh.cast
                          .filter(
                            (id) =>
                              !series.cast.some(
                                (x) => x.id === id && x.role === 'crowd',
                              ),
                          )
                          .map((id) => (
                            <option key={id} value={id}>
                              {label(series.cast, id)}
                            </option>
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
                  Add scene
                </button>
              )}
              <button className="primary">
                {busy ? 'Saving…' : 'Save scenes'}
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
