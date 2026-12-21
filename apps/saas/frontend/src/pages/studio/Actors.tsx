import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Studio, RefItem } from './studio';
import { Portrait } from './Portrait';
import type { Look } from './looks';
import { size, display } from './draft';

type Actor = {
  id: string;
  name: string;
  look: Look;
  rights: string;
  reference?: string;
};
export function Actors({
  studio,
  role,
  look,
  done,
}: {
  studio: Studio;
  role: RefItem;
  look: Look;
  done: (v: RefItem) => void;
}) {
  const [name, setName] = useState(''),
    [rights, setRights] = useState('original'),
    [reference, setReference] = useState(''),
    [consent, setConsent] = useState(false);
  const [before, setBefore] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const cache = useQueryClient();
  const key = ['actors', studio.scope];
  const query = useQuery({
    queryKey: [...key, before],
    retry: false,
    gcTime: 0,
    queryFn: ({ signal }) =>
      studio.http.get<{ actors: Actor[]; next: string }>(
        '/series/actors' + (before ? '?before=' + before : ''),
        signal,
      ),
  });
  function cast(a: Actor) {
    done({
      ...role,
      actor: a.id,
      look: a.look,
      role: role.role === 'crowd' ? 'supporting' : role.role,
      voice: role.voice ?? studio.index.voices?.[0] ?? 'voice1',
    });
  }
  async function save() {
    if (busy || !consent) return;
    if (
      !name.trim() ||
      size(name.trim()) > 120 ||
      (rights === 'licensed' &&
        (!reference.trim() || size(reference.trim()) > 240))
    ) {
      setError(
        'Enter a short actor name and a permission reference for licensed work.',
      );
      return;
    }
    setBusy(true);
    try {
      const a = await studio.http.post<Actor>('/series/actors', {
        name: name.trim(),
        look,
        rights,
        reference: rights === 'licensed' ? reference.trim() : undefined,
        consent,
      });
      void cache.invalidateQueries({ queryKey: key });
      if (panel.current?.closest('dialog')?.open) cast(a);
    } catch {
      setError(
        'Couldn’t confirm the save. Check the actor list before retrying.',
      );
      void query.refetch();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div ref={panel} className="stack">
      <p>
        Choose a face for {display(role) || 'this character'}. Their name, voice
        and story stay here.
      </p>
      {query.isLoading && <p role="status">Loading actors…</p>}
      {query.isError && (
        <button type="button" onClick={() => query.refetch()}>
          Retry loading actors
        </button>
      )}
      {query.data?.actors.length === 0 && (
        <p>Your team hasn’t saved any actors yet.</p>
      )}
      {query.data?.actors.map((a) => (
        <button
          disabled={busy}
          className="past"
          type="button"
          key={a.id}
          onClick={() => cast(a)}
        >
          <Portrait look={a.look} />
          <span>
            Cast {a.name}
            <br />
            <small>
              {a.rights === 'original'
                ? 'Original design'
                : 'Licensed · ' + a.reference}
            </small>
          </span>
        </button>
      ))}
      {query.data?.next && (
        <button type="button" onClick={() => setBefore(query.data.next)}>
          More actors
        </button>
      )}
      {before && (
        <button type="button" onClick={() => setBefore('')}>
          Newest actors
        </button>
      )}
      <details className="design">
        <summary>Save this portrait as an actor</summary>
        <div
          className="stack"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.target instanceof HTMLInputElement)
              e.preventDefault();
          }}
        >
          <div className="past">
            <Portrait look={look} />
            <p>
              Choose a portrait or customize it first. Saving makes this design
              available to your team immediately.
            </p>
          </div>
          <label>
            Actor name
            <input
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Permission
            <select
              value={rights}
              onChange={(e) => {
                setRights(e.target.value);
                setConsent(false);
              }}
            >
              <option value="original">Our original fictional design</option>
              <option value="licensed">Licensed with permission</option>
            </select>
          </label>
          {rights === 'licensed' && (
            <label>
              Permission reference
              <input
                value={reference}
                placeholder="Agreement number only"
                maxLength={240}
                onChange={(e) => setReference(e.target.value)}
              />
            </label>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            I have the rights and any required consent for my team to reuse this
            likeness in movies.
          </label>
          {error && <p role="alert">{error}</p>}
          <button
            type="button"
            className="primary"
            disabled={busy || !consent}
            onClick={save}
          >
            {busy ? 'Saving…' : 'Save and cast actor'}
          </button>
        </div>
      </details>
    </div>
  );
}
