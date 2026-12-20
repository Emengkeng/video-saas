import { Assembly, Exports } from './Assembly';
import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Image as Frame,
} from 'lucide-react';
import { useTenant } from '../../contexts/TenantContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  client,
  stamp,
  message,
  waiting,
  type Studio,
  type Take,
  type Board,
  type Index,
  type Series,
} from './studio';
import { Render, SaveFile, TakeRow } from './Render';
import { Create } from './Create';
import lantern from './lantern.svg';
import './studio.css';

function Preview({ studio, take }: { studio: Studio; take: Take }) {
  const [url, setUrl] = useState(''),
    [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let src = '';
    studio.http
      .blob('/generation/' + take._id + '/output', controller.signal)
      .then((b) => {
        if (!controller.signal.aborted) {
          src = URL.createObjectURL(b);
          setUrl(src);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(message(e));
      });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [studio.http, take._id]);
  if (error) return <p role="alert">{error}</p>;
  if (!url) return <p role="status">Loading preview…</p>;
  if (take.request.kind === 'image')
    return <img src={url} alt="Selected shot take" width="640" height="360" />;
  if (take.request.kind === 'voice') return <audio controls src={url} />;
  return <video controls playsInline src={url} />;
}
function Stage({ studio, job, n }: { studio: Studio; job: Board; n: number }) {
  const [chosen, setChosen] = useState('');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [, setParams] = useSearchParams();
  const board = job.board!,
    shots = board.shots;
  const index = Number.isInteger(n) && n >= 0 && n < shots.length ? n : 0;
  const sh = shots[index];
  const select = (i: number) => {
    setChosen('');
    setParams({ board: job.id, shot: String(i) }, { replace: true });
  };
  const takes = studio.index.takes.filter(
    (t) => t.request.board === job.id && t.request.shot === index,
  );
  const outputs = takes.filter((t) => t.output);
  const current = outputs.find((t) => t._id === chosen) ?? outputs[0];
  async function approve() {
    if (
      !window.confirm(
        'Approve this storyboard for generation? Future edits create a new revision.',
      )
    )
      return;
    setBusy(true);
    try {
      await studio.http.post('/productions/' + job.id + '/approve', {});
      await studio.refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const label =
    'Shot ' + (index + 1) + ' · revision ' + sh.revision.slice(0, 8);
  return (
    <div className="stack wide">
      <div className="spread">
        <div>
          <h1>{job.story.series.title}</h1>
          <p>
            {job.approved ? 'Approved' : 'Awaiting approval'} · {shots.length}{' '}
            shots · {stamp(board.seconds)} · {job.id.slice(-6)}
          </p>
        </div>
        {job.approved && studio.owner && studio.index.environment !== 'off' && (
          <Link className="btn" to={'/studio?board=' + job.id + '&cut'}>
            Assemble episode
          </Link>
        )}
        <Link className="btn" to={'/studio?edit=' + job.id}>
          Revise story
        </Link>
      </div>
      <div className="sequence">
        <nav className="rail stack" aria-label="Shots">
          <h2>Sequence</h2>
          {shots.map((shot, i) => (
            <button
              key={i}
              aria-current={i === index ? 'step' : undefined}
              onClick={() => select(i)}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              <span>
                <b>{shot.setting}</b>
                <small>
                  {shot.framing} · {shot.seconds}s
                </small>
              </span>
            </button>
          ))}
        </nav>
        <section className="stack">
          <div className="stage">
            {current ? (
              <Preview key={current._id} studio={studio} take={current} />
            ) : (
              <div className="direction">
                <Frame />
                <p>
                  {sh.framing} · {sh.setting}
                </p>
                <h2>{sh.action}</h2>
                <small>Storyboard direction · No take selected</small>
              </div>
            )}
          </div>
          <div className="row transport">
            <button
              aria-label="Previous shot"
              disabled={index === 0}
              onClick={() => select(index - 1)}
            >
              <ChevronLeft />
            </button>
            <select
              aria-label="Current shot"
              value={index}
              onChange={(e) => select(+e.target.value)}
            >
              {shots.map((s, i) => (
                <option value={i} key={i}>
                  Shot {i + 1} · {stamp(s.start)}–{stamp(s.start + s.seconds)}
                </option>
              ))}
            </select>
            <button
              aria-label="Next shot"
              disabled={index === shots.length - 1}
              onClick={() => select(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          {current && (
            <label>
              Preview
              <select
                value={current._id}
                onChange={(e) => setChosen(e.target.value)}
              >
                {outputs.map((t, i) => (
                  <option key={t._id} value={t._id}>
                    {outputs.length - i} · {t.request.kind} ·{' '}
                    {t.selected?.model}
                  </option>
                ))}
              </select>
            </label>
          )}
          <h2>{sh.action}</h2>
          <p>
            {sh.cast.join(', ') || 'No cast'} · {sh.framing} · {sh.seconds}s
          </p>
          {sh.speaker && (
            <blockquote>
              {sh.speaker} — “{sh.line}”
            </blockquote>
          )}
          <details>
            <summary>Read script and references</summary>
            <p className="script">{job.story.script}</p>
            {[...job.story.series.cast, ...job.story.series.settings].map(
              (v, i) => (
                <p key={i}>
                  <strong>{v.id}</strong> · {v.description} {v.voice}
                </p>
              ),
            )}
          </details>
        </section>
        <aside className="panel stack">
          <p>{label}</p>
          {!job.approved ? (
            <>
              <h2>Review storyboard</h2>
              <p>
                Check the full sequence and dialogue before approving this
                revision. Approval costs no credits.
              </p>
              <button className="primary" onClick={approve} disabled={busy}>
                Approve storyboard
              </button>
              {error && <p role="alert">{error}</p>}
            </>
          ) : (
            <Render
              key={job.id + ':' + index}
              studio={studio}
              target={{ board: job.id, shot: index }}
              label={label}
              voice={!!sh.speaker}
              takes={takes}
            />
          )}
          {takes.length > 0 && (
            <section className="stack">
              <h2>Take history</h2>
              {takes.map((t) => (
                <TakeRow key={t._id} studio={studio} t={t} />
              ))}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
function Library({ studio }: { studio: Studio }) {
  const { jobs, series } = studio.index;
  return (
    <div className="stack wide">
      <div className="spread">
        <h1>Studio</h1>
        <Link className="btn primary" to="/studio?new">
          <Plus />
          Quick Create
        </Link>
      </div>
      {studio.owner && studio.index.environment !== 'off' && (
        <Exports studio={studio} />
      )}
      {!jobs.length && !series.length && (
        <section className="creation panel">
          <figure>
            <img
              src={lantern}
              width="640"
              height="360"
              alt="A lantern handoff on a moonlit pass"
            />
            <figcaption>Example storyboard · Borrowed Light</figcaption>
          </figure>
          <div className="stack">
            <h2>Start with a script</h2>
            <p>
              Set the cast and locations, then review your story one shot at a
              time. Write shots manually or check a generation quote before
              spending credits.
            </p>
          </div>
        </section>
      )}
      {jobs.length > 0 && (
        <section className="stack">
          <h2>Recent productions</h2>
          {jobs.map((j) => (
            <div key={j._id} className="spread record">
              <div>
                <strong>{j.story?.series.title ?? 'Assembly'}</strong>
                <p>
                  {j.approved ? 'Approved' : j.status} · {j._id.slice(-6)} ·{' '}
                  {new Date(j.updated).toLocaleString()}
                  {j.board && ' · ' + stamp(j.board.seconds)}
                </p>
              </div>
              {j.mode === 'storyboard' ? (
                <Link className="btn" to={'/studio?board=' + j._id}>
                  Open storyboard
                  <ArrowRight />
                </Link>
              ) : (
                j.status === 'completed' && (
                  <SaveFile
                    studio={studio}
                    path={'/productions/' + j._id + '/output'}
                    name={j._id + '.mp4'}
                  />
                )
              )}
            </div>
          ))}
        </section>
      )}
      {series.length > 0 && (
        <section className="stack">
          <h2>Saved references</h2>
          {series.map((s) => (
            <div key={s._id} className="spread record">
              <div>
                {s.title}
                <p>
                  {s._id.slice(-6)} · {new Date(s.created).toLocaleString()}
                </p>
              </div>
              <Link className="btn" to={'/studio?series=' + s._id}>
                Open plans
                <ArrowRight />
              </Link>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Workspace({
  scope,
  tenant,
  owner,
}: {
  scope: string;
  tenant: string;
  owner: boolean;
}) {
  const [http] = useState(() => client(tenant));
  const [params] = useSearchParams();
  const board = params.get('board') || params.get('edit'),
    series = params.get('series');
  const id = board || series;
  const valid =
    [board, series].every((value) => !value || /^[0-9a-f]{24}$/.test(value)) &&
    !(board && series);
  const base = { retry: false, gcTime: 0, enabled: valid };
  const index = useQuery({
    ...base,
    queryKey: ['studio', scope, board, series],
    queryFn: ({ signal }) =>
      http.get<Index>(
        '/series' +
          (board ? '?board=' + board : series ? '?series=' + series : ''),
        signal,
      ),
    refetchInterval: (q) =>
      q.state.data?.takes.some((t) => waiting(t.state)) ||
      q.state.data?.jobs.some((j) => waiting(j.status))
        ? 2000
        : false,
  });
  const job = useQuery({
    ...base,
    queryKey: ['storyboard', scope, board],
    enabled: valid && !!board,
    queryFn: ({ signal }) => http.get<Board>('/productions/' + board, signal),
    refetchInterval: (q) =>
      waiting(q.state.data?.status ?? '') ? 1500 : false,
  });
  const revision = useQuery({
    ...base,
    queryKey: ['series', scope, series],
    enabled: valid && !!series,
    queryFn: ({ signal }) => http.get<Series>('/series/' + series, signal),
  });
  const refresh = () =>
    Promise.all([
      index.refetch(),
      board && job.refetch(),
      series && revision.refetch(),
    ]);
  const error = index.error || job.error || revision.error;
  const home = !id && !params.has('new');
  const data = index.data;
  const denied = [index.error, job.error, revision.error].some(
    (e) => (e as { response?: { status?: number } })?.response?.status === 403,
  );
  const studio = data
    ? { http, index: data, owner, refresh, scope, stale: !!error }
    : undefined;
  return (
    <div className="studio stack wide">
      <div className="spread">
        <Link to={home ? '/dashboard' : '/studio'}>
          <ArrowLeft />
          {home ? 'Dashboard' : 'Studio'}
        </Link>
        <div className="wrap">
          {data && !denied && data.environment !== 'off' && (
            <span>
              {data.environment === 'simulate' ? 'Simulation' : 'Live'} ·{' '}
              {data.available} credits available
            </span>
          )}
          <button
            aria-label="Refresh studio"
            onClick={refresh}
            disabled={!valid || index.isFetching}
          >
            <RefreshCw />
          </button>
        </div>
      </div>
      {error && (
        <p role="alert">
          {message(error)}{' '}
          {!denied &&
            data &&
            'Showing the last verified state. Refresh to check for changes.'}
        </p>
      )}
      {!valid ? (
        <p role="alert">Invalid revision link.</p>
      ) : denied ? null : !studio ||
        (board && !job.data) ||
        (series && !revision.data) ? (
        !error && <p role="status">Opening studio…</p>
      ) : home ? (
        <Library studio={studio} />
      ) : board && job.data && !job.data.board ? (
        <section>
          <h1>{job.data.story?.series.title}</h1>
          <p role="status">Storyboard {job.data.status}</p>
          {job.data.status === 'failed' && (
            <Link to={'/studio?series=' + job.data.story.series.id}>
              Start another plan
            </Link>
          )}
        </section>
      ) : params.has('cut') &&
        job.data?.approved &&
        studio.owner &&
        studio.index.environment !== 'off' ? (
        <Assembly key={board} studio={studio} job={job.data} />
      ) : params.has('board') && job.data?.board ? (
        <Stage
          key={board}
          studio={studio}
          job={job.data}
          n={Number(params.get('shot'))}
        />
      ) : (
        <Create
          key={id || 'new'}
          studio={studio}
          original={revision.data}
          board={job.data}
        />
      )}
    </div>
  );
}

export default function StudioPage() {
  const { activeTenant, role } = useTenant();
  const { user } = useAuth();
  if (!activeTenant || !user) return <p>Select a workspace to open Studio.</p>;
  const scope = [user.id, activeTenant.tenantId, role].join(':');
  return (
    <Workspace
      key={scope}
      scope={scope}
      tenant={activeTenant.tenantId}
      owner={role === 'owner'}
    />
  );
}
