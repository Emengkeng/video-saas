import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import DOMPurify from 'dompurify';
import {
  ArrowUpRight,
  ArrowRight,
  Feather,
  FileText,
  Shuffle,
  Film,
  Clapperboard,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTenant } from '../../contexts/TenantContext';
import { useBranding } from '../../contexts/BrandingContext';
import { client, example, type Index } from '../studio/studio';
import { Poster } from '../studio/Posters';
const starters = [
  ['Borrowed Light', 'Fantasy', example.script],
  [
    'One Last Summer',
    'Romance',
    'Two old friends meet on a rooftop the night before one leaves the city.\n\nA song from their childhood starts playing across the street.\n\nThey dance until the last train leaves.',
  ],
  [
    'The Silent Coast',
    'Mystery',
    'A lighthouse keeper wakes up to find the sea perfectly still.\n\nA light flashes from an island that disappeared thirty years ago.\n\nShe takes the old boat out to investigate.',
  ],
];
export default function DashboardPage() {
  const { user } = useAuth(),
    { activeTenant, role } = useTenant();
  const scope = [user?.id, activeTenant?.tenantId, role].join(':');
  return (
    <Home
      key={scope}
      scope={scope}
      tenant={activeTenant?.tenantId}
      name={user?.displayName?.trim().split(/\s+/)[0]}
    />
  );
}
function Home({
  scope,
  tenant,
  name,
}: {
  scope: string;
  tenant?: string;
  name?: string;
}) {
  const { branding } = useBranding();
  const nav = useNavigate();
  const editor = useRef<HTMLTextAreaElement>(null);
  const [text, write] = useState(''),
    [script, mode] = useState(false);
  const index = useQuery({
    queryKey: ['home', scope],
    enabled: !!tenant,
    retry: false,
    gcTime: 0,
    queryFn: ({ signal }) => client(tenant!).get<Index>('/series', signal),
  });
  const recent =
    index.data?.jobs.filter((j) => j.mode === 'storyboard').slice(0, 3) ?? [];
  function start(i: number) {
    if (
      text.trim() &&
      !starters.some((x) => x[2] === text) &&
      !window.confirm('Replace your current text with this story starter?')
    )
      return;
    write(starters[i][2]);
    mode(false);
    editor.current?.focus();
  }
  const current = starters.findIndex((x) => x[2] === text);
  const hour = new Date().getHours();
  return (
    <div className="home-content">
      <section className="intro">
        <div className="welcome">
          <Clapperboard size={18} /> Story studio
        </div>
        <h1>
          Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}
          {name ? ', ' + name : ''}
        </h1>
        <p>What story would you like to tell?</p>
      </section>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() && tenant)
            nav('/studio?new', {
              state: { scope, text, title: starters[current]?.[0] },
            });
        }}
      >
        <textarea
          ref={editor}
          aria-label={script ? 'Your script' : 'Your story idea'}
          value={text}
          onChange={(e) => write(e.target.value)}
          placeholder={
            script
              ? 'Paste your script here. Separate scenes with a blank line…'
              : 'Describe your story, even in a sentence…'
          }
        />
        <div className="compose-actions">
          <div role="group" aria-label="Start with">
            <button
              type="button"
              aria-pressed={!script}
              onClick={() => {
                mode(false);
                editor.current?.focus();
              }}
            >
              <Feather />
              Idea
            </button>
            <button
              type="button"
              aria-pressed={script}
              onClick={() => {
                mode(true);
                editor.current?.focus();
              }}
            >
              <FileText />
              Script
            </button>
          </div>
          <button className="begin" disabled={!text.trim() || !tenant}>
            Start story <ArrowRight />
          </button>
        </div>
      </form>
      <p className="hint">
        {!tenant
          ? 'Choose a workspace to start.'
          : 'Draft for free. You’ll see the cost before making any media.'}
      </p>
      <section className="shelf">
        <div>
          <h2>Story starters</h2>
          <button
            onClick={() =>
              start(
                (current +
                  1 +
                  Math.floor(Math.random() * (current === -1 ? 3 : 2))) %
                  3,
              )
            }
          >
            <Shuffle />
            Surprise me
          </button>
        </div>
        <div className="posters">
          {starters.map(([title, genre], i) => (
            <button key={title} onClick={() => start(i)}>
              <Poster index={i} />
              <span>
                <span>
                  <b>{title}</b>
                  <small>{genre}</small>
                </span>
                <ArrowUpRight />
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="shelf">
        <div>
          <h2>Recent stories</h2>
          <Link to="/studio">
            View all <ArrowRight />
          </Link>
        </div>
        {recent.map((j) => (
          <Link className="recent" key={j._id} to={'/studio?board=' + j._id}>
            <Film />
            {j.story?.series.title}
            <small>{new Date(j.updated).toLocaleDateString()}</small>
          </Link>
        ))}
        {!recent.length && (
          <p className="recent">
            <Film />
            {index.isError
              ? 'Couldn’t load your stories. Open My stories to try again.'
              : index.isLoading
                ? 'Looking for stories…'
                : 'Your saved scenes will appear here.'}
          </p>
        )}
      </section>
      {branding.dashboardHtml && (
        <div
          dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(branding.dashboardHtml),
          }}
        />
      )}
    </div>
  );
}
