import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Globe2,
  Users,
  Shirt,
  Package,
  Plus,
  Copy,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { Poster } from './Posters';
import type {
  Series,
  Studio,
  World,
  Piece,
  Relationship,
  Shot,
  Placement,
} from './studio';
import { display, label } from './draft';
import { ages } from './looks';
import {
  styles,
  relations,
  peopleOptions,
  describeScene,
  keepChoices,
} from './continuity';
import './world.css';

const fields = [
  ['place', 'Place', 'Buea, Cameroon'],
  ['period', 'Time period', 'Present day'],
  ['language', 'Languages', 'English and French'],
  [
    'culture',
    'Culture and everyday details',
    'Architecture, customs, clothing, food…',
  ],
] as const;
export function WorldFields({
  value = {},
  change,
  base,
}: {
  value?: World;
  change: (x: World) => void;
  base?: World;
}) {
  return (
    <div className="stack">
      <div className="pair">
        {fields.map(([key, title, hint]) => (
          <label key={key}>
            {title}
            <input
              maxLength={400}
              placeholder={base?.[key] || hint}
              value={value[key] ?? ''}
              onChange={(e) => change({ ...value, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <label>
        Visual style
        <select
          value={value.style ?? ''}
          onChange={(e) => change({ ...value, style: e.target.value })}
        >
          <option value="">{base?.style ?? 'Follow the story'}</option>
          {styles.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

type Props = { series: Series; change: (s: Series) => void };
const titles = { variant: 'Alternate look', outfit: 'Outfit', prop: 'Object' };
function Reuse({ studio, series, change }: Props & { studio: Studio }) {
  const [source, setSource] = useState(''),
    [feedback, setFeedback] = useState('');
  const old = useQuery({
    queryKey: ['past-design', studio.scope, source],
    enabled: !!source,
    retry: false,
    gcTime: 0,
    queryFn: ({ signal }) =>
      studio.http.get<Series>('/series/' + source, signal),
  });
  if (!studio.index.series.length) return null;
  const pieces = series.pieces ?? [];
  return (
    <details className="design">
      <summary>
        <Copy />
        Reuse from another story
      </summary>
      <div className="stack">
        <label>
          Source story
          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setFeedback('');
            }}
          >
            <option value="">Choose a story</option>
            {studio.index.series.map((s) => (
              <option key={s._id} value={s._id}>
                {s.title} · {new Date(s.created).toLocaleString()}
              </option>
            ))}
          </select>
        </label>
        {old.isFetching && <p role="status">Loading…</p>}
        {old.isError ? (
          <button type="button" onClick={() => old.refetch()}>
            Try again
          </button>
        ) : (
          old.data && (
            <>
              {old.data.world && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      !series.world ||
                      window.confirm('Replace your story world?')
                    ) {
                      change({ ...series, world: old.data.world });
                      setFeedback('Story world copied.');
                    }
                  }}
                >
                  Copy story world
                </button>
              )}
              {old.data.settings.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  disabled={series.settings.length >= 50}
                  onClick={() => {
                    change({
                      ...series,
                      settings: [
                        ...series.settings,
                        { ...x, name: display(x), id: crypto.randomUUID() },
                      ],
                    });
                    setFeedback('Location added.');
                  }}
                >
                  Copy location · {display(x)}
                </button>
              ))}
              {old.data.pieces
                ?.filter((p) => p.kind !== 'variant')
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={pieces.length >= 100}
                    onClick={() => {
                      change({
                        ...series,
                        pieces: [...pieces, { ...p, id: crypto.randomUUID() }],
                      });
                      setFeedback(p.name + ' added.');
                    }}
                  >
                    Copy {titles[p.kind].toLowerCase()} · {p.name}
                  </button>
                ))}
            </>
          )
        )}
        {feedback && <p role="status">{feedback}</p>}
      </div>
    </details>
  );
}

export function Design({ series, change, studio }: Props & { studio: Studio }) {
  const people = peopleOptions(series);
  const { relationships: ties = [], pieces = [] } = series;
  function updateTie(i: number, patch: Partial<Relationship>) {
    change({
      ...series,
      relationships: ties.map((t, j) => (i === j ? { ...t, ...patch } : t)),
    });
  }
  function updatePiece(id: string, patch: Partial<Piece>) {
    change({
      ...series,
      pieces: pieces.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  }
  const peopleList = people.map((x) => (
    <option key={x.id} value={x.id}>
      {x.name}
    </option>
  ));
  return (
    <div className="stack design-box">
      <details className="design">
        <summary>
          <Globe2 />
          Story world <small>{series.world?.place || 'Optional'}</small>
        </summary>
        <div className="stack">
          <div className="landscape">
            <Poster index={2} />
            <span>Where and when?</span>
          </div>
          <p>
            Use these details throughout the movie. Each location can have its
            own time, place and style.
          </p>
          <WorldFields
            value={series.world}
            change={(world) => change({ ...series, world })}
          />
          <small>
            These details guide the scenes. They don’t change the cast or
            translate dialogue.
          </small>
        </div>
      </details>
      <details className="design">
        <summary>
          <Users />
          Relationships <small>{ties.length || 'Optional'}</small>
        </summary>
        <div className="stack">
          {people.length < 2 ? (
            <p>Add at least two individual characters to connect them.</p>
          ) : (
            <>
              {ties.map((t, i) => (
                <div className="stack entry" key={i}>
                  <div className="spread">
                    <h3>Relationship {i + 1}</h3>
                    <button
                      type="button"
                      aria-label={'Remove relationship ' + (i + 1)}
                      onClick={() =>
                        change({
                          ...series,
                          relationships: ties.filter((_, j) => i !== j),
                        })
                      }
                    >
                      <Trash2 />
                    </button>
                  </div>
                  <label>
                    First person
                    <select
                      value={t.from}
                      onChange={(e) => updateTie(i, { from: e.target.value })}
                    >
                      {peopleList}
                    </select>
                  </label>
                  <label>
                    Relationship
                    <select
                      value={t.kind}
                      onChange={(e) => updateTie(i, { kind: e.target.value })}
                    >
                      {relations.map((r) => (
                        <option key={r} value={r}>
                          is {r} of
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Second person
                    <select
                      value={t.to}
                      onChange={(e) => updateTie(i, { to: e.target.value })}
                    >
                      {peopleList}
                    </select>
                  </label>
                </div>
              ))}
              <button
                type="button"
                disabled={ties.length >= 100}
                onClick={() =>
                  change({
                    ...series,
                    relationships: [
                      ...ties,
                      { from: people[0].id, kind: 'parent', to: people[1].id },
                    ],
                  })
                }
              >
                <Plus />
                Add relationship
              </button>
            </>
          )}
        </div>
      </details>
      {(['variant', 'outfit', 'prop'] as const).map((kind) => {
        const items = pieces.filter((p) => p.kind === kind);
        const title = titles[kind];
        return (
          <details className="design" key={kind}>
            <summary>
              {kind === 'variant' ? (
                <Sparkles />
              ) : kind === 'outfit' ? (
                <Shirt />
              ) : (
                <Package />
              )}
              {title}s <small>{items.length || 'Optional'}</small>
            </summary>
            <div className="stack">
              <p>
                {kind === 'variant'
                  ? 'Keep the same character through a flashback, disguise or change of age.'
                  : kind === 'outfit'
                    ? 'Save outfits here and choose who wears them in each scene.'
                    : 'Save a recurring object and choose who holds it in each scene.'}
              </p>
              {items.map((p, i) => (
                <div className="stack entry" key={p.id}>
                  <div className="spread">
                    <h3>
                      {title} {i + 1}
                    </h3>
                    <button
                      type="button"
                      aria-label={
                        'Remove ' + title.toLowerCase() + ' ' + (i + 1)
                      }
                      onClick={() => {
                        if (
                          window.confirm(
                            'Remove this from the story and its scenes?',
                          )
                        )
                          change({
                            ...series,
                            pieces: pieces.filter((x) => x.id !== p.id),
                          });
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  {kind === 'variant' && (
                    <div className="pair">
                      <label>
                        Character
                        <select
                          value={p.character}
                          onChange={(e) =>
                            updatePiece(p.id, { character: e.target.value })
                          }
                        >
                          {peopleList}
                        </select>
                      </label>
                      <label>
                        Age in this look
                        <select
                          value={p.age ?? ''}
                          onChange={(e) =>
                            updatePiece(p.id, { age: e.target.value })
                          }
                        >
                          <option value="">Same age</option>
                          {ages.map((a) => (
                            <option key={a}>{a}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                  <label>
                    {title} name
                    <input
                      required
                      maxLength={120}
                      value={p.name}
                      placeholder={
                        {
                          variant: 'School days',
                          outfit: 'Wedding suit',
                          prop: 'Brass key',
                        }[kind]
                      }
                      onChange={(e) =>
                        updatePiece(p.id, { name: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Details
                    <textarea
                      rows={2}
                      maxLength={600}
                      value={p.description ?? ''}
                      onChange={(e) =>
                        updatePiece(p.id, { description: e.target.value })
                      }
                    />
                  </label>
                </div>
              ))}
              {kind === 'variant' && !people.length ? (
                <p>Add an individual character first.</p>
              ) : (
                <button
                  type="button"
                  disabled={pieces.length >= 100}
                  onClick={() =>
                    change({
                      ...series,
                      pieces: [
                        ...pieces,
                        {
                          kind,
                          id: crypto.randomUUID(),
                          name: '',
                          character:
                            kind === 'variant' ? people[0].id : undefined,
                        },
                      ],
                    })
                  }
                >
                  <Plus />
                  Add {title.toLowerCase()}
                </button>
              )}
            </div>
          </details>
        );
      })}
      <Reuse studio={studio} series={series} change={change} />
    </div>
  );
}

export function SceneChoices({
  series,
  shot,
  previous,
  change,
}: {
  series: Series;
  shot: Shot;
  previous?: Shot;
  change: (values: Placement[]) => void;
}) {
  const cues = describeScene(series, shot),
    items = series.pieces ?? [],
    values = shot.placements ?? [];
  if (!items.length && !cues.length) return null;
  return (
    <>
      {cues.length > 0 && <p className="cues">{cues.join(' · ')}</p>}
      {!!items.length && (
        <details className="design">
          <summary>
            <Shirt />
            Looks and objects
          </summary>
          <div className="stack">
            {previous?.placements?.length ? (
              <button
                type="button"
                onClick={() => {
                  if (
                    !values.length ||
                    window.confirm(
                      'Replace these choices with matching ones from the previous scene?',
                    )
                  )
                    change(keepChoices(series, shot.cast, previous.placements));
                }}
              >
                Copy from previous scene
              </button>
            ) : null}
            {shot.cast.map((id) =>
              (['variant', 'outfit'] as const).map((kind) => {
                const available = items.filter(
                  (p) =>
                    p.kind === kind &&
                    (kind !== 'variant' || p.character === id),
                );
                if (!available.length) return null;
                const matches = (x: Placement) =>
                  x.actor === id && available.some((p) => p.id === x.item);
                return (
                  <label key={kind + id}>
                    {label(series.cast, id)} · {titles[kind]}
                    <select
                      value={values.find(matches)?.item ?? ''}
                      onChange={(e) => {
                        const item = e.target.value;
                        const rest = values.filter(
                          (x) => !matches(x) && x.item !== item,
                        );
                        change(item ? [...rest, { actor: id, item }] : rest);
                      }}
                    >
                      <option value="">
                        Usual {kind === 'variant' ? 'look' : 'clothes'}
                      </option>
                      {available.map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          disabled={values.some(
                            (x) => x.item === p.id && x.actor !== id,
                          )}
                        >
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              }),
            )}
            {items
              .filter((p) => p.kind === 'prop')
              .map((p) => {
                const choice = values.find((x) => x.item === p.id);
                return (
                  <label key={p.id}>
                    Who has {p.name}?
                    <select
                      value={choice ? (choice.actor ?? '@scene') : ''}
                      onChange={(e) => {
                        const rest = values.filter((x) => x.item !== p.id),
                          holder = e.target.value;
                        change(
                          holder
                            ? [
                                ...rest,
                                {
                                  item: p.id,
                                  actor:
                                    holder === '@scene' ? undefined : holder,
                                },
                              ]
                            : rest,
                        );
                      }}
                    >
                      <option value="">Not in this scene</option>
                      <option value="@scene">
                        In the scene, nobody holds it
                      </option>
                      {shot.cast.map((id) => (
                        <option key={id} value={id}>
                          {label(series.cast, id)}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            <small>
              Use Scene details to change who is here. Each saved outfit can be
              worn by one character at a time.
            </small>
          </div>
        </details>
      )}
    </>
  );
}
