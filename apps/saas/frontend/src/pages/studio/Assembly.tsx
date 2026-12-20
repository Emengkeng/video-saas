import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueries } from '@tanstack/react-query';
import {
  message,
  stamp,
  waiting,
  locked,
  type Studio,
  type Take,
  type Board,
  type Index,
  type Quote,
} from './studio';
import { SaveFile } from './Render';

type ExportRow = {
  id: string;
  request: { episode: number; title: string };
  done: number;
  count: number;
  seconds: number;
  state: string;
  error: string;
  expires: string;
};
type Pick = { video: string; voice: string; sync: string };
type Batch = {
  ids: string[];
  credits: number;
  items: (Quote & { request: { shot: number } })[];
};
type Sync = { shot: number; video: string; audio: string };

function Purchase({
  studio,
  board,
  sync,
  done,
  commercial,
}: {
  studio: Studio;
  board: string;
  sync?: Sync;
  done: () => Promise<unknown>;
  commercial: boolean;
}) {
  const [limit, setLimit] = useState('500');
  const [quote, setQuote] = useState<Batch>();
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!quote) return;
    const dialog = modal.current!,
      button = opener.current;
    dialog.showModal();
    dialog.querySelector('h2')?.focus();
    return () => {
      dialog.close();
      button?.focus();
    };
  }, [quote]);
  async function review() {
    setBusy(true);
    setError('');
    try {
      const data = {
        board,
        ...sync,
        kind: sync ? 'lipsync' : 'voice',
        mode: 'balanced',
        commercial,
        maxCredits: Number(limit),
      };
      const key = crypto.randomUUID();
      let offer: Batch;
      if (sync) {
        const q = await studio.http.post<Batch['items'][number]>(
          '/generation/quotes',
          data,
          key,
        );
        offer = { credits: q.reservationCredits, items: [q], ids: [q.id] };
      } else
        offer = await studio.http.post<Batch>(
          '/generation/dialogue',
          data,
          key,
        );
      if (
        offer.items.some(
          (i) =>
            i.environment !== studio.index.environment || i.status !== 'quoted',
        )
      ) {
        setError(
          'Refresh this episode to check the current pricing environment.',
        );
        return;
      }
      setQuote(offer);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function buy(q: Batch) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (sync)
        await studio.http.post('/generation/' + q.ids[0] + '/confirm', {
          credits: q.credits,
        });
      else
        await studio.http.post('/generation/reserve', {
          ids: q.ids,
          credits: q.credits,
        });
      await done();
      setQuote(undefined);
    } catch (e) {
      setError(
        message(e) + ' Check take history before requesting another quote.',
      );
      await done();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <label>
          Credit limit
          <input
            type="number"
            min={1}
            max={2000000000}
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            disabled={busy}
          />
        </label>
        <button
          ref={opener}
          disabled={
            busy ||
            studio.stale ||
            !Number.isInteger(+limit) ||
            +limit < 1 ||
            +limit > 2e9
          }
          onClick={review}
        >
          {sync ? 'Quote lip-sync' : 'Quote all dialogue'}
        </button>
      </div>
      {!quote && error && <p role="alert">{error}</p>}
      <dialog
        ref={modal}
        aria-label="Generation approval"
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else setQuote(undefined);
        }}
      >
        {quote && (
          <div className="stack">
            <h2 tabIndex={-1}>
              {studio.index.environment === 'live'
                ? 'Live purchase'
                : 'Simulation'}{' '}
              · {sync ? 'Lip-sync' : 'Dialogue'}
            </h2>
            <p>
              Board {board.slice(-6)} · Balanced ·{' '}
              {commercial ? 'Commercial' : 'Personal use'}
            </p>
            <p>
              {sync
                ? 'The selected video and voice will go to the sync provider.'
                : 'This generates every spoken line again, including any existing takes.'}{' '}
              Each shot settles separately.
            </p>
            {quote.items.map((item) => (
              <section key={item.id}>
                <strong>
                  Shot {item.request.shot + 1} · up to {item.reservationCredits}{' '}
                  credits
                </strong>
                {item.routes.map((r) => (
                  <p key={r.id}>
                    {r.model} · {r.credits} credits
                  </p>
                ))}
              </section>
            ))}
            <p>
              Available {studio.index.available} credits · Expires{' '}
              {new Date(quote.items[0].expiresAt).toLocaleTimeString()}
            </p>
            {error && <p role="alert">{error}</p>}
            {quote.credits > (studio.index.available ?? 0) ? (
              <p role="alert">Insufficient credits</p>
            ) : (
              <button
                className="primary"
                disabled={busy || studio.stale}
                onClick={() => buy(quote)}
              >
                Approve up to {quote.credits} credits
              </button>
            )}
            <button disabled={busy} onClick={() => setQuote(undefined)}>
              Cancel
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}

export function Exports({ studio }: { studio: Studio }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const rows = useQuery({
    queryKey: ['exports', studio.scope],
    gcTime: 0,
    retry: false,
    queryFn: ({ signal }) => studio.http.get<ExportRow[]>('/exports', signal),
    refetchInterval: (q) =>
      Array.isArray(q.state.data) &&
      q.state.data.some((j) =>
        ['queued', 'rendering', 'deleting'].includes(j.state),
      )
        ? 2000
        : false,
  });
  async function change(id: string, remove: boolean) {
    if (
      remove &&
      !window.confirm(
        'Delete this movie, captions and checkpoints? Source takes are kept.',
      )
    )
      return;
    setBusy(true);
    setError('');
    try {
      if (remove) await studio.http.remove('/exports/' + id);
      else await studio.http.post('/exports/' + id + '/retry', {});
      await rows.refetch();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  if (rows.error)
    return <button onClick={() => rows.refetch()}>Reload exports</button>;
  if (!Array.isArray(rows.data) || !rows.data.length) return null;
  return (
    <section className="stack">
      <h2>Episode exports</h2>
      {error && <p role="alert">{error}</p>}
      {rows.data.map((j) => (
        <div className="spread record" key={j.id}>
          <div>
            <h3>
              {j.request.title} · Episode {j.request.episode}
            </h3>
            <p role="status">
              {j.state} · {j.done}/{j.count} shots · {stamp(j.seconds)}
            </p>
            <p>Expires {new Date(j.expires).toLocaleString()}</p>
            {j.error && <p role="alert">{j.error}</p>}
          </div>
          <div className="wrap">
            {j.state === 'completed' &&
              ['movie', 'captions'].map((asset) => (
                <div key={asset}>
                  {asset === 'movie' ? 'MP4' : 'SRT'}{' '}
                  <SaveFile
                    studio={studio}
                    path={'/exports/' + j.id + '/' + asset}
                    name={j.id + (asset === 'movie' ? '.mp4' : '.srt')}
                  />
                </div>
              ))}
            {j.state === 'failed' && (
              <button disabled={busy} onClick={() => change(j.id, false)}>
                Retry assembly
              </button>
            )}
            {['failed', 'completed'].includes(j.state) && (
              <button disabled={busy} onClick={() => change(j.id, true)}>
                Delete export
              </button>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

export function Assembly({ studio, job }: { studio: Studio; job: Board }) {
  const { http, index } = studio;
  const [boards, setBoards] = useState([job.id]);
  const [choices, setChoices] = useState<Record<string, Pick>>({});
  const [name, setName] = useState(job.story.series.title),
    [episode, setEpisode] = useState('1');
  const [commercial, setCommercial] = useState(true),
    [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [created, setCreated] = useState('');
  const key = useRef({ edit: '', id: '' });
  const sources = useQueries({
    queries: boards.map((id) => ({
      queryKey: ['sources', studio.scope, id],
      gcTime: 0,
      retry: false,
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const [board, library] = await Promise.all([
          http.get<Board>('/productions/' + id, signal),
          http.get<Index>('/series?board=' + id, signal),
        ]);
        return { board, takes: library.takes };
      },
      refetchInterval: (q: { state: { data?: { takes: Take[] } } }) =>
        q.state.data?.takes.some((t) => waiting(t.state)) ? 2000 : false,
    })),
  });
  const available = index.jobs.filter(
    (row) =>
      row.approved &&
      row.story?.series._id === job.story.series.id &&
      !boards.includes(row._id),
  );
  const length = sources.reduce(
    (sum, q) => sum + (q.data?.board.board?.seconds ?? 0),
    0,
  );
  const chapters = boards.map((board, b) => ({
    board,
    shots:
      sources[b].data?.board.board?.shots.map(
        (_, i) => choices[board + i] ?? { video: '', voice: '', sync: '' },
      ) ?? [],
  }));
  const ready = sources.every(
    (q, b) =>
      !q.error &&
      q.data?.board.board?.shots.every((sh, i) => {
        const pick = chapters[b].shots[i];
        return pick.video && (!sh.speaker || pick.voice);
      }),
  );
  async function assemble() {
    if (!ready || busy || !rights) return;
    const input = {
      title: name,
      episode: Number(episode),
      chapters,
      commercial,
      rightsConfirmed: rights,
    };
    const edit = JSON.stringify(input);
    if (key.current.edit !== edit)
      key.current = { edit, id: crypto.randomUUID() };
    setBusy(true);
    setError('');
    try {
      const result = await http.post<ExportRow>(
        '/exports',
        input,
        key.current.id,
      );
      setCreated(result.id);
      setRights(false);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack wide">
      <div className="spread">
        <h1>Assemble episode</h1>
        <Link to={'/studio?board=' + job.id}>Back to storyboard</Link>
      </div>
      <div className="pair">
        <label>
          Title
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setRights(false);
            }}
          />
        </label>
        <label>
          Episode
          <input
            type="number"
            min="1"
            value={episode}
            onChange={(e) => {
              setEpisode(e.target.value);
              setRights(false);
            }}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={commercial}
          onChange={(e) => {
            setRights(false);
            setCommercial(e.target.checked);
          }}
        />
        Commercial use
      </label>
      <p>
        Select each source explicitly. New takes never replace your choices.
        Return to the storyboard to generate missing footage. Assembly replaces
        the original soundtrack with dialogue or silence.
      </p>
      {sources.map((q, b) => {
        const chapter = boards[b],
          data = q.data;
        if (q.error)
          return (
            <button key={chapter} onClick={() => q.refetch()}>
              Reload chapter {b + 1}
            </button>
          );
        if (!data?.board.board) return <p key={chapter}>Loading chapter…</p>;
        const dialogue = data.board.board.shots.some((sh) => sh.speaker);
        const refresh = async () => {
          await Promise.all([q.refetch(), studio.refresh()]);
        };
        return (
          <section className="stack" key={chapter}>
            <div className="spread">
              <h2>
                Chapter {b + 1} · {chapter.slice(-6)}
              </h2>
              {b > 0 && (
                <button
                  onClick={() => {
                    setBoards(boards.filter((id) => id !== chapter));
                    setRights(false);
                  }}
                >
                  Remove chapter
                </button>
              )}
            </div>
            {dialogue &&
              (data.takes.some(
                (t) => t.request.kind === 'voice' && locked(t),
              ) ? (
                <p role="status">Dialogue pending or under review</p>
              ) : (
                <Purchase
                  key={'voices' + commercial}
                  studio={studio}
                  done={refresh}
                  board={chapter}
                  commercial={commercial}
                />
              ))}
            {data.board.board.shots.map((sh, i) => {
              const ref = chapter + i,
                pick = chapters[b].shots[i];
              const takes = data.takes.filter((t) => t.request.shot === i);
              function change(patch: Partial<Pick>) {
                setChoices({
                  ...choices,
                  [ref]: { ...pick, sync: '', ...patch },
                });
                setRights(false);
              }
              function selector(
                field: keyof Pick,
                kind: string,
                title: string,
              ) {
                const items = takes.filter(
                  (t: Take) =>
                    t.output &&
                    t.request.kind === kind &&
                    (field !== 'sync' ||
                      (t.request.video === pick.video &&
                        t.request.audio === pick.voice)),
                );
                return (
                  <label>
                    {title}
                    <select
                      value={pick[field]}
                      onChange={(e) => change({ [field]: e.target.value })}
                    >
                      <option value="">
                        {field === 'sync'
                          ? 'Use original video'
                          : items.length
                            ? 'Choose take'
                            : 'No take yet'}
                      </option>
                      {items.map((t) => (
                        <option value={t._id} key={t._id}>
                          {t.selected?.model} · {t._id.slice(-6)}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              }
              return (
                <article key={ref} className="panel stack">
                  <div className="spread">
                    <h3>
                      Shot {i + 1} · {sh.seconds}s
                    </h3>
                    <Link
                      to={'/studio?board=' + chapter + '&shot=' + i}
                      target="_blank"
                      rel="noopener"
                    >
                      Open shot in new tab
                    </Link>
                  </div>
                  <p>{sh.action}</p>
                  {sh.speaker && (
                    <p>
                      {sh.speaker} — {sh.line}
                    </p>
                  )}
                  <div className="pair sources">
                    {selector('video', 'video', 'Video')}
                    {sh.speaker && selector('voice', 'voice', 'Voice')}
                  </div>
                  {takes
                    .filter((t) => waiting(t.state) || t.state === 'review')
                    .map((t) => (
                      <p key={t._id} role="status">
                        {t.request.kind} · {t.state}
                      </p>
                    ))}
                  {pick.video && pick.voice && (
                    <>
                      {selector('sync', 'lipsync', 'Lip-sync version')}
                      {!takes.some(
                        (t) => t.request.kind === 'lipsync' && locked(t),
                      ) && (
                        <Purchase
                          key={pick.video + pick.voice + commercial}
                          board={chapter}
                          commercial={commercial}
                          done={refresh}
                          studio={studio}
                          sync={{
                            shot: i,
                            video: pick.video,
                            audio: pick.voice,
                          }}
                        />
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </section>
        );
      })}
      {available.length > 0 && (
        <label>
          Append approved chapter
          <select
            value=""
            onChange={(e) => {
              setBoards([...boards, e.target.value]);
              setRights(false);
            }}
          >
            <option value="">Choose another storyboard</option>
            {available.map((row) => (
              <option key={row._id} value={row._id}>
                {row._id.slice(-6)} · {row.board?.seconds}s
              </option>
            ))}
          </select>
        </label>
      )}
      <h2>
        {stamp(length)} · {boards.length}{' '}
        {boards.length === 1 ? 'chapter' : 'chapters'}
      </h2>
      {!ready && <p>Select a video for each shot and a voice for each line.</p>}
      {length > 3600 && (
        <p role="alert">Split episodes longer than 60 minutes.</p>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={rights}
          onChange={(e) => setRights(e.target.checked)}
        />
        I approve this edit and have permission to use its media and voices.
      </label>
      <button
        className="primary"
        disabled={
          busy ||
          studio.stale ||
          !rights ||
          !ready ||
          length > 3600 ||
          !name.trim() ||
          !Number.isInteger(+episode) ||
          +episode < 1 ||
          +episode > 10000
        }
        onClick={assemble}
      >
        Assemble MP4 and captions · 0 credits
      </button>
      {error && <p role="alert">{error}</p>}
      {created && (
        <p role="status">
          Export {created.slice(-6)} queued.{' '}
          <Link to="/studio">Track and download</Link>
        </p>
      )}
    </div>
  );
}
