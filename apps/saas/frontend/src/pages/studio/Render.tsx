import { useRef, useState, useEffect } from 'react';
import { Download, ArrowRight } from 'lucide-react';
import { message, locked, type Studio, type Quote, type Take } from './studio';

export function SaveFile({
  studio,
  path,
  name,
}: {
  studio: Studio;
  path: string;
  name: string;
}) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function save() {
    setBusy(true);
    setError('');
    try {
      const b = await studio.http.blob(path);
      if (!alive.current) return;
      const url = URL.createObjectURL(b);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button type="button" disabled={busy} onClick={save}>
        <Download />
        {busy ? 'Saving…' : 'Download'}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function TakeRow({ studio, t }: { studio: Studio; t: Take }) {
  return (
    <div className="take" role="status">
      <div>
        <strong>
          {t.request.kind} · {t.state}
        </strong>
        <p>
          {t.selected?.model} ·{' '}
          {locked(t)
            ? t.ceiling + ' held'
            : t.charged + ' charged · ' + t.released + ' returned'}
        </p>
        {t.state === 'review' && (
          <p>
            Check billing with support before another take. Reference {t._id}
          </p>
        )}
        {t.state === 'settled' && !t.output && (
          <p>No file available. Contact support with {t._id}.</p>
        )}
      </div>
      {t.output && (
        <SaveFile
          studio={studio}
          path={'/generation/' + t._id + '/output'}
          name={t._id + '-' + t.output}
        />
      )}
    </div>
  );
}

type Props = {
  studio: Studio;
  label: string;
  target: { board: string; shot: number } | { series: string; script: string };
  voice?: boolean;
  takes: Take[];
};
export function Render({ studio, label, target, voice, takes }: Props) {
  const plan = 'series' in target;
  const [kind, setKind] = useState(plan ? 'plan' : 'image');
  const [mode, setMode] = useState('balanced'),
    [max, setMax] = useState('50'),
    [commercial, setCommercial] = useState(true);
  const fingerprint = JSON.stringify({
    target,
    kind,
    mode,
    max,
    commercial,
    environment: studio.index.environment,
  });
  const [offered, setQuote] = useState<Quote & { fingerprint: string }>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [expired, setExpired] = useState(false);
  const quote = offered?.fingerprint === fingerprint ? offered : undefined;
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { http, index } = studio;
  const blocked = takes.some((t) => locked(t) && t.request.kind === kind);
  useEffect(() => {
    if (!quote) return;
    const modal = dialog.current!;
    const opener = trigger.current;
    modal.showModal();
    modal.querySelector<HTMLElement>('h2')?.focus();
    const timeout = setTimeout(
      () => setExpired(true),
      Math.max(0, Date.parse(quote.expiresAt) - Date.now()),
    );
    return () => {
      clearTimeout(timeout);
      modal.close();
      opener?.focus();
    };
  }, [quote]);
  async function review() {
    if (busy) return;
    setBusy(true);
    setError('');
    setExpired(false);
    try {
      const q = await http.post<Quote>(
        '/generation/quotes',
        { ...target, kind, mode, maxCredits: Number(max), commercial },
        crypto.randomUUID(),
      );
      if (q.environment !== index.environment) {
        setError('Environment changed. Refresh the studio.');
        return;
      }
      setQuote({ ...q, fingerprint });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function confirm(q: Quote) {
    if (busy || expired || blocked || studio.stale) return;
    setBusy(true);
    setError('');
    try {
      await http.post('/generation/' + q.id + '/confirm', {
        credits: q.reservationCredits,
      });
      await studio.refresh();
      setQuote(undefined);
    } catch (e) {
      setError(
        message(e) +
          ' Check operation ' +
          q.id +
          '. Confirming this same quote again is safe.',
      );
      await studio.refresh();
    } finally {
      setBusy(false);
    }
  }
  if (!studio.owner) return <p>Only an owner can approve generation.</p>;
  if (index.environment === 'off')
    return <p>Generation is off. Manual storyboards are available.</p>;
  const hold = quote?.reservationCredits ?? 0;
  return (
    <div className="stack">
      {studio.stale && <p>Refresh the workspace before spending credits.</p>}
      <h2>{plan ? 'Plan from script' : 'Generate a take'}</h2>
      {!plan && (
        <label>
          Output
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="image">Still image</option>
            <option value="video">Video clip</option>
            {voice && <option value="voice">Spoken line</option>}
          </select>
        </label>
      )}
      <div className="pair">
        <label>
          Quality
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="economy">Economy</option>
            <option value="balanced">Balanced</option>
            <option value="cinematic">Cinematic</option>
          </select>
        </label>
        <label>
          Credit limit
          <input
            type="number"
            min="1"
            max="2000000000"
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={commercial}
          onChange={(e) => setCommercial(e.target.checked)}
        />
        Commercial use
      </label>
      {blocked ? (
        <p role="status">
          This {kind} has a pending operation. Check its status below.
        </p>
      ) : (
        <button
          className="primary"
          type="button"
          disabled={
            busy ||
            studio.stale ||
            !Number.isInteger(+max) ||
            +max < 1 ||
            +max > 2e9 ||
            (plan && !target.script.trim())
          }
          ref={trigger}
          onClick={review}
        >
          {busy
            ? 'Checking…'
            : takes.some((t) => t.request.kind === kind)
              ? 'Review new ' + kind + ' quote'
              : 'Review quote'}
          <ArrowRight />
        </button>
      )}
      {!quote && error && <p role="alert">{error}</p>}
      <dialog
        aria-labelledby="price-title"
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else setQuote(undefined);
        }}
      >
        {quote && (
          <div className="stack">
            <h2 id="price-title" tabIndex={-1}>
              {quote.environment === 'live' ? 'Live purchase' : 'Simulation'} ·{' '}
              {kind}
            </h2>
            <p>
              {label} · {mode} · {commercial ? 'Commercial' : 'Personal use'}
            </p>
            <p>Routes in order. A fallback may change the model and price.</p>
            <ol>
              {quote.routes.map((r) => (
                <li className="spread" key={r.id}>
                  <span>
                    {r.model} · {r.quality}/100
                  </span>
                  <b>{r.credits} credits</b>
                </li>
              ))}
            </ol>
            <div className="spread">
              Available <strong>{index.available} credits</strong>
            </div>
            <div className="spread">
              Maximum hold <strong>{hold} credits</strong>
            </div>
            <p>
              One take. Unused credits return after settlement. Expires{' '}
              {new Date(quote.expiresAt).toLocaleTimeString()}.
            </p>
            {error && <p role="alert">{error}</p>}
            {blocked || expired || hold > (index.available ?? 0) ? (
              <p role="alert">
                {blocked
                  ? 'A take is already pending.'
                  : expired
                    ? 'Quote expired. Request a new quote.'
                    : 'Insufficient credits for this hold.'}
              </p>
            ) : (
              <button
                type="button"
                className="primary"
                disabled={busy || studio.stale}
                onClick={() => confirm(quote)}
              >
                {busy
                  ? 'Confirming…'
                  : 'Approve ' + kind + ' for up to ' + hold + ' credits'}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setQuote(undefined);
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
