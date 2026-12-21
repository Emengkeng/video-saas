import { Review } from './Timeline';
import { describeScene } from './continuity';
import { Portrait } from './Portrait';
import { roleNames } from './looks';
import { label as refLabel, display } from './draft';
import { Assembly, Exports } from './Assembly';
import { useState, useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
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
  mediaName,
  statusName,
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
    return (
      <img src={url} alt="Selected scene preview" width="640" height="360" />
    );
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
        'Approve these scenes? You can still edit a copy later. This step is free.',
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
  const label = 'Scene ' + (index + 1);
  const actor = (id: string) => refLabel(job.story.series.cast, id);
  const place = (id: string) => refLabel(job.story.series.settings, id);
  return (
    <div className="stack wide">
      <div className="spread">
        <div>
          <h1>{job.story.series.title}</h1>
          <p>
            {job.approved ? 'Approved' : 'Awaiting approval'} · {shots.length}{' '}
            scenes · {stamp(board.seconds)}
          </p>
        </div>
        {job.approved && studio.owner && studio.index.environment !== 'off' && (
          <Link className="btn" to={'/studio?board=' + job.id + '&cut'}>
            Make movie
          </Link>
        )}
        <Link className="btn" to={'/studio?edit=' + job.id}>
          Edit story
        </Link>
      </div>
      <div className="sequence">
        <nav className="rail stack" aria-label="Scenes">
          <h2>Scenes</h2>
          {shots.map((shot, i) => (
            <button
              key={i}
              aria-current={i === index ? 'step' : undefined}
              onClick={() => select(i)}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              <span>
                <b>{place(shot.setting)}</b>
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
                  {sh.framing} · {place(sh.setting)}
                </p>
                <h2>{sh.action}</h2>
                <small>Your preview will appear here</small>
              </div>
            )}
          </div>
          <div className="row transport">
            <button
              aria-label="Previous scene"
              disabled={index === 0}
              onClick={() => select(index - 1)}
            >
              <ChevronLeft />
            </button>
            <select
              aria-label="Current scene"
              value={index}
              onChange={(e) => select(+e.target.value)}
            >
              {shots.map((s, i) => (
                <option value={i} key={i}>
                  Scene {i + 1} · {stamp(s.start)}–{stamp(s.start + s.seconds)}
                </option>
              ))}
            </select>
            <button
              aria-label="Next scene"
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
                    {outputs.length - i} · {mediaName(t.request.kind)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <h2>{sh.action}</h2>
          <Review series={job.story.series} shots={shots} selected={index} />
          {describeScene(job.story.series, sh).length > 0 && (
            <p className="cues">
              {describeScene(job.story.series, sh).join(' · ')}
            </p>
          )}
          <p>
            {sh.cast.map(actor).join(', ') || 'No characters'} · {sh.framing} ·{' '}
            {sh.seconds}s
          </p>
          {sh.speaker && (
            <blockquote>
              {actor(sh.speaker)} — “{sh.line}”
            </blockquote>
          )}
          <details>
            <summary>Story, characters and locations</summary>
            <p className="script">{job.story.script}</p>
            {job.story.series.notes && (
              <p>Story notes · {job.story.series.notes}</p>
            )}
            {[...job.story.series.cast, ...job.story.series.settings].map(
              (v, i) => (
                <p key={i}>
                  {v.look && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 52,
                        verticalAlign: 'middle',
                      }}
                    >
                      <Portrait look={v.look} />
                    </span>
                  )}{' '}
                  <strong>{display(v)}</strong>
                  {v.role && ' · ' + roleNames[v.role]}
                  {v.description !== display(v) && ' · ' + v.description}
                </p>
              ),
            )}
          </details>
        </section>
        <aside className="panel stack">
          <p>{label}</p>
          {!job.approved ? (
            <>
              <h2>Review scenes</h2>
              <p>
                Check the scenes and dialogue. Approving is free and lets you
                start making clips.
              </p>
              <button className="primary" onClick={approve} disabled={busy}>
                Approve scenes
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
              <h2>Earlier versions</h2>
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
  const [params] = useSearchParams();
  if (params.has('movies'))
    return (
      <div className="stack wide">
        <h1>My movies</h1>
        {studio.owner && studio.index.environment !== 'off' ? (
          <Exports studio={studio} />
        ) : (
          <p>
            Finished movies are available to workspace owners when movie
            creation is enabled.
          </p>
        )}
        <Link className="btn" to="/studio">
          Go to my stories
        </Link>
      </div>
    );
  return (
    <div className="stack wide">
      <div className="spread">
        <h1>My stories</h1>
        <Link className="btn primary" to="/studio?new">
          <Plus />
          Start a story
        </Link>
      </div>
      {!jobs.length && !series.length && (
        <section className="creation panel">
          <figure>
            <img
              src={lantern}
              width="640"
              height="360"
              alt="A lantern handoff on a moonlit pass"
            />
            <figcaption>Example story · Borrowed Light</figcaption>
          </figure>
          <div className="stack">
            <h2>Start with an idea</h2>
            <p>
              Write a few lines or try the example. You can edit the scenes
              before you make a movie.
            </p>
          </div>
        </section>
      )}
      {jobs.length > 0 && (
        <section className="stack">
          <h2>Saved scenes</h2>
          {jobs.map((j) => (
            <div key={j._id} className="spread record">
              <div>
                <strong>{j.story?.series.title ?? 'Assembly'}</strong>
                <p>
                  {j.approved ? 'Approved' : statusName(j.status)} ·{' '}
                  {new Date(j.updated).toLocaleString()}
                  {j.board && ' · ' + stamp(j.board.seconds)}
                </p>
              </div>
              {j.mode === 'storyboard' ? (
                <Link className="btn" to={'/studio?board=' + j._id}>
                  Open story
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
          <h2>Characters and locations</h2>
          {series.map((s) => (
            <div key={s._id} className="spread record">
              <div>
                {s.title}
                <p>{new Date(s.created).toLocaleString()}</p>
              </div>
              <Link className="btn" to={'/studio?series=' + s._id}>
                Continue writing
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
  const { key } = useLocation();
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
          {home ? 'Home' : 'My stories'}
        </Link>
        <div className="wrap">
          {data && !denied && data.environment !== 'off' && (
            <span>
              {data.environment === 'simulate' ? 'Practice mode' : 'Live'} ·{' '}
              {data.available} {data.environment === 'simulate' ? 'test ' : ''}
              credits available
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
        <p role="alert">This story link is invalid.</p>
      ) : denied ? null : !studio ||
        (board && !job.data) ||
        (series && !revision.data) ? (
        !error && <p role="status">Opening studio…</p>
      ) : home ? (
        <Library studio={studio} />
      ) : board && job.data && !job.data.board ? (
        <section>
          <h1>{job.data.story?.series.title}</h1>
          <p role="status">
            {job.data.status === 'failed'
              ? 'We couldn’t save these scenes.'
              : 'Preparing your scenes…'}
          </p>
          {job.data.status === 'failed' && (
            <Link to={'/studio?series=' + job.data.story.series.id}>
              Try again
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
          key={id || key}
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
