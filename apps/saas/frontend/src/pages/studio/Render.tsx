import { mediaName, statusName } from './studio';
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
          {mediaName(t.request.kind)} · {statusName(t.state)}
        </strong>
        <p>
          {locked(t)
            ? t.ceiling + ' held'
            : t.charged + ' charged · ' + t.released + ' returned'}
        </p>
        {t.state === 'review' && (
          <p>Ask support to check this charge before trying again.</p>
        )}
        {t.state === 'settled' && !t.output && (
          <p>This file isn’t available. Please contact support.</p>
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
      setError(message(e) + ' Check your history before trying again.');
      await studio.refresh();
    } finally {
      setBusy(false);
    }
  }
  if (!studio.owner) return <p>Only an owner can spend credits.</p>;
  if (index.environment === 'off')
    return (
      <p>Movie creation is off. You can still write and edit your scenes.</p>
    );
  const hold = quote?.reservationCredits ?? 0;
  return (
    <div className="stack">
      {studio.stale && <p>Refresh the workspace before spending credits.</p>}
      <h2>{plan ? 'Plan my scenes' : 'Bring this scene to life'}</h2>
      {!plan && (
        <label>
          What would you like to make?
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="image">Picture</option>
            <option value="video">Video clip</option>
            {voice && <option value="voice">Spoken line</option>}
          </select>
        </label>
      )}
      <details>
        <summary>Quality and spending limit</summary>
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
      </details>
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
          This request is in progress. Check its status below.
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
          {busy ? 'Checking…' : 'Check price'}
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
              {quote.environment === 'live' ? 'Live purchase' : 'Practice mode'}{' '}
              · {mediaName(kind)}
            </h2>
            <p>
              {label} · {mode} · {commercial ? 'Commercial' : 'Personal use'}
            </p>
            {quote.environment === 'simulate' && (
              <p>
                This is a practice run. It uses test credits and creates a
                sample only.
              </p>
            )}
            <p>
              Estimated cost: {quote.routes[0]?.credits} credits.{' '}
              {quote.routes.length > 1 &&
                'If the first option is unavailable, we’ll try another within the maximum below.'}
            </p>
            <div className="spread">
              Available <strong>{index.available} credits</strong>
            </div>
            <div className="spread">
              Maximum cost <strong>{hold} credits</strong>
            </div>
            <p>
              We reserve the maximum and return unused credits when finished.
              Price valid until {new Date(quote.expiresAt).toLocaleTimeString()}
              .
            </p>
            {error && <p role="alert">{error}</p>}
            {blocked || expired || hold > (index.available ?? 0) ? (
              <p role="alert">
                {blocked
                  ? 'Already in progress.'
                  : expired
                    ? 'Price expired. Check the price again.'
                    : 'You need more credits for this.'}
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
                  : 'Approve ' +
                    mediaName(kind).toLowerCase() +
                    ' for up to ' +
                    hold +
                    ' credits'}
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
