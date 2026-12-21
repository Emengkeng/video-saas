import { Actors } from './Actors';
import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Plus, Trash2, Pencil, ScanFace } from 'lucide-react';
import { type RefItem, type Studio, type Series } from './studio';
import { display, addItem } from './draft';
import { suggestedCast, norm, suggest } from './casting';
import { portraits, options, roleNames, type Look } from './looks';
import { Portrait } from './Portrait';
import './casting.css';

function Picker({
  actor,
  studio,
  apply,
}: {
  actor: RefItem;
  studio: Studio;
  apply: (value: RefItem) => void;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [look, change] = useState<Look>(actor.look ?? portraits[2]);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const [source, setSource] = useState('');
  const [mode, setMode] = useState('Portraits');
  const previous = useQuery({
    queryKey: ['past-cast', studio.scope, source],
    enabled: open && !!source && mode === 'My stories',
    retry: false,
    gcTime: 0,
    queryFn: ({ signal }) =>
      studio.http.get<Series>('/series/' + source, signal),
  });
  const gallery = portraits.filter((x) => !filter || x.age === filter);
  function done(value: RefItem) {
    apply(value);
    dialog.current?.close();
  }
  return (
    <>
      <button
        type="button"
        className="face"
        aria-label={'Choose look for ' + (display(actor) || 'new character')}
        onClick={() => {
          change(actor.look ?? portraits[2]);
          const picked = portraits.findIndex(
            (x) =>
              actor.look &&
              Object.keys(x).every(
                (k) => x[k as keyof Look] === actor.look?.[k as keyof Look],
              ),
          );
          setPage(picked < 0 ? 0 : Math.floor(picked / 8));
          setFilter('');
          setMode(actor.look && picked < 0 ? 'Customize' : 'Portraits');
          setSource('');
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <Portrait look={actor.look} group={actor.role === 'crowd'} />
        <span>
          <Pencil />
        </span>
      </button>
      <dialog
        onClose={() => setOpen(false)}
        ref={dialog}
        aria-label="Character studio"
        className="picker"
      >
        {open && (
          <div className="stack">
            <div className="spread">
              <h2>{display(actor) || 'New character'}</h2>
              <button
                type="button"
                aria-label="Close character studio"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <div className="tabs">
              {['Portraits', 'Customize', 'My stories', 'Actors'].map((m) => (
                <button
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  key={m}
                >
                  {m}
                </button>
              ))}
            </div>
            {mode === 'Actors' ? (
              <Actors role={actor} studio={studio} look={look} done={done} />
            ) : mode === 'My stories' ? (
              <>
                {!studio.index.series.length ? (
                  <p>
                    Your characters will appear here after you save your first
                    cast.
                  </p>
                ) : (
                  <label>
                    Copy a character from
                    <select
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                    >
                      <option value="">Choose a story</option>
                      {studio.index.series.map((s) => (
                        <option value={s._id} key={s._id}>
                          {s.title} · {new Date(s.created).toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {previous.isFetching && <p role="status">Loading cast…</p>}
                {previous.isError && (
                  <p role="alert">
                    Couldn’t open this story.{' '}
                    <button type="button" onClick={() => previous.refetch()}>
                      Try again
                    </button>
                  </p>
                )}
                {previous.data?.cast.map((c) => (
                  <button
                    className="past"
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          'Replace this character with a copy of ' +
                            display(c) +
                            '?',
                        )
                      )
                        done({ ...c, id: actor.id, name: display(c) });
                    }}
                  >
                    <Portrait look={c.look} group={c.role === 'crowd'} /> Copy{' '}
                    {display(c)}
                  </button>
                ))}
              </>
            ) : (
              <>
                {mode === 'Portraits' ? (
                  <>
                    <div className="spread">
                      <label>
                        Age group
                        <select
                          value={filter}
                          onChange={(e) => {
                            setFilter(e.target.value);
                            const first = portraits.find(
                              (x) => x.age === e.target.value,
                            );
                            if (first && look.age !== e.target.value)
                              change(first);
                            setPage(0);
                          }}
                        >
                          <option value="">All ages</option>
                          {options.age.map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="wrap">
                        <button
                          type="button"
                          disabled={!page}
                          onClick={() => {
                            setPage(page - 1);
                            change(gallery[(page - 1) * 8]);
                          }}
                        >
                          Back
                        </button>
                        <small>
                          {page + 1} / {Math.ceil(gallery.length / 8)}
                        </small>
                        <button
                          type="button"
                          disabled={(page + 1) * 8 >= gallery.length}
                          onClick={() => {
                            setPage(page + 1);
                            change(gallery[(page + 1) * 8]);
                          }}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                    <div className="gallery">
                      {gallery.slice(page * 8, page * 8 + 8).map((x, i) => (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={
                            Object.keys(options).every(
                              (k) =>
                                x[k as keyof Look] === look[k as keyof Look],
                            ) && look.glasses === x.glasses
                          }
                          aria-label={[
                            x.age,
                            x.skin,
                            x.color,
                            x.hair,
                            x.outfit,
                            x.glasses ? 'glasses' : '',
                          ].join(' ')}
                          onClick={() => change(x)}
                        >
                          <Portrait look={x} />
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="custom">
                    <Portrait look={look} />
                    <div className="stack">
                      {(Object.keys(options) as (keyof typeof options)[]).map(
                        (key) => (
                          <label key={key}>
                            {
                              {
                                skin: 'Skin tone',
                                age: 'Age group',
                                color: 'Hair color',
                                hair: 'Hairstyle',
                                outfit: 'Clothing color',
                              }[key]
                            }
                            <select
                              value={look[key]}
                              onChange={(e) =>
                                change({ ...look, [key]: e.target.value })
                              }
                            >
                              {options[key].map((v) => (
                                <option key={v} value={v}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          </label>
                        ),
                      )}
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={look.glasses}
                          onChange={(e) =>
                            change({ ...look, glasses: e.target.checked })
                          }
                        />
                        Glasses
                      </label>
                    </div>
                  </div>
                )}
                <p>
                  These drawings guide the appearance. Movie frames may look
                  different.
                </p>
                <div className="spread">
                  <button
                    type="button"
                    onClick={() =>
                      done({ ...actor, actor: undefined, look: undefined })
                    }
                  >
                    Use description only
                  </button>
                  <button
                    type="button"
                    className="primary"
                    onClick={() =>
                      done({
                        ...actor,
                        actor: Object.keys(look).every(
                          (k) =>
                            look[k as keyof Look] ===
                            actor.look?.[k as keyof Look],
                        )
                          ? actor.actor
                          : undefined,
                        look,
                        role:
                          actor.role === 'crowd' ? 'supporting' : actor.role,
                        voice:
                          actor.voice ?? studio.index.voices?.[0] ?? 'voice1',
                      })
                    }
                  >
                    Use this look
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}

export function Casting({
  studio,
  items,
  script,
  change,
}: {
  studio: Studio;
  items: RefItem[];
  script: string;
  change: (items: RefItem[]) => void;
}) {
  const voices = studio.index.voices ?? [];
  const [feedback, report] = useState('');
  function update(i: number, actor: RefItem) {
    change(items.map((x, j) => (j === i ? actor : x)));
  }
  function scan() {
    const proposed = suggestedCast(script, voices);
    const fresh = proposed.filter(
      (x) => !items.some((y) => norm(display(x)) === norm(display(y))),
    );
    if (!fresh.length) {
      report(
        'No new names found. Add a character or use “Name: dialogue” in your script.',
      );
      return;
    }
    const placeholder =
      items.length === 1 &&
      items[0].name === 'Main character' &&
      !items[0].look &&
      !items[0].description;
    const next = placeholder ? [] : [...items];
    const before = next.length;
    for (const x of fresh) {
      if (next.length === 50) break;
      next.push({ ...x, id: crypto.randomUUID() });
    }
    change(next);
    report(
      next.length -
        before +
        ' added. Review the names and roles.' +
        (next.length - before < fresh.length ? ' The cast is full.' : ''),
    );
  }
  return (
    <section className="stack casting">
      <div className="spread">
        <h2>Characters</h2>
        <button type="button" disabled={!script.trim()} onClick={scan}>
          <ScanFace />
          Find characters
        </button>
      </div>
      <p>
        Check the suggested names and roles. Tap a portrait to choose a look or
        reuse a character or actor.
      </p>
      {feedback && <p role="status">{feedback}</p>}
      {items.length === 50 && suggest(script).length > 50 && (
        <p role="alert">
          Only 50 entries fit in a cast. Group background characters or split
          the story.
        </p>
      )}
      {items.map((item, i) => (
        <div className="person" key={item.id}>
          <Picker actor={item} studio={studio} apply={(v) => update(i, v)} />
          <div className="stack">
            <label>
              Character name
              <input
                required
                maxLength={120}
                placeholder="Character name"
                value={display(item)}
                onChange={(e) => update(i, { ...item, name: e.target.value })}
              />
            </label>
            <label>
              Role
              <select
                value={item.role ?? (i ? 'supporting' : 'main')}
                onChange={(e) => {
                  const role = e.target.value as RefItem['role'];
                  if (
                    role === 'crowd' &&
                    item.look &&
                    !window.confirm(
                      'This removes the individual portrait. Continue?',
                    )
                  )
                    return;
                  update(i, {
                    ...item,
                    role,
                    actor: role === 'crowd' ? undefined : item.actor,
                    look: role === 'crowd' ? undefined : item.look,
                    voice:
                      role === 'crowd'
                        ? undefined
                        : (item.voice ?? voices[0] ?? 'voice1'),
                  });
                }}
              >
                {Object.entries(roleNames).map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {items.length > 1 && (
            <button
              type="button"
              aria-label={'Remove character ' + (i + 1)}
              onClick={() => {
                if (window.confirm('Remove this character from the draft?'))
                  change(items.filter((_, j) => i !== j));
              }}
            >
              <Trash2 />
            </button>
          )}
        </div>
      ))}
      <details>
        <summary>Describe the characters · Optional</summary>
        <div className="stack">
          {items.map((item, i) => (
            <label key={item.id}>
              {display(item)} appearance
              <textarea
                rows={2}
                maxLength={2000}
                value={item.description}
                placeholder="Clothes, features or other details"
                onChange={(e) =>
                  update(i, { ...item, description: e.target.value })
                }
              />
            </label>
          ))}
        </div>
      </details>
      {items.length < 50 && (
        <button
          type="button"
          onClick={() =>
            change([
              ...items,
              {
                ...addItem(items, true, voices),
                id: crypto.randomUUID(),
                role: 'supporting',
              },
            ])
          }
        >
          <Plus />
          Add character
        </button>
      )}
    </section>
  );
}
