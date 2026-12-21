import { Link, Outlet, useLocation } from 'react-router-dom';
import { useRef, useEffect, type ReactNode } from 'react';
import {
  House,
  FolderOpen,
  Plus,
  Film,
  Menu,
  X,
  LogOut,
  Mail,
  Sun,
  Moon,
  Shield,
  type LucideIcon,
} from 'lucide-react';
import { useTenant } from '../../contexts/TenantContext';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useBranding } from '../../contexts/BrandingContext';
import ImpersonationBanner from '../../components/ImpersonationBanner';
import './creator.css';

export function Shell({
  items,
  exit,
  unread,
  notice,
  showTeam,
}: {
  items: { path: string; label: string; icon: LucideIcon }[];
  exit: () => void;
  unread: number;
  notice: ReactNode;
  showTeam: boolean;
}) {
  const { activeTenant, setActiveTenant } = useTenant();
  const { user, memberships } = useAuth();
  const { branding } = useBranding();
  const { resolvedTheme, setTheme } = useTheme();
  const { pathname, search, key } = useLocation();
  const home = pathname === '/dashboard',
    movies = search === '?movies';
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    menu.current?.close();
    window.scrollTo(0, 0);
  }, [key]);
  const name =
    branding.appName && branding.appName.toLowerCase() !== 'lastsaas'
      ? branding.appName
      : 'Story Studio';
  const logo = (
    <Link className="wordmark" to="/dashboard">
      {branding.logoUrl && branding.logoMode !== 'text' ? (
        <img src={branding.logoUrl} width="32" alt="" />
      ) : (
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M4 11Q4 2 12 5L30 15Q35 18 30 22L12 32Q4 35 4 26Z"
            fill="currentColor"
          />
          <path d="M4 15L19 9L26 13L4 22Z" fill="#8177ff" />
          <path d="M12 15L21 19L12 24Z" fill="var(--side)" />
        </svg>
      )}
      {name}
    </Link>
  );
  const links = (
    <>
      {logo}
      <Link
        className="new-story"
        to="/studio?new"
        onClick={(e) => {
          if (
            search === '?new' &&
            !window.confirm('Start over? Unsaved changes will be lost.')
          )
            e.preventDefault();
        }}
      >
        <Plus />
        New story
      </Link>
      <nav aria-label="Studio">
        <Link aria-current={home ? 'page' : undefined} to="/dashboard">
          <House />
          Home
        </Link>
        <Link aria-current={!home && !movies ? 'page' : undefined} to="/studio">
          <FolderOpen />
          My stories
        </Link>
        <Link aria-current={movies ? 'page' : undefined} to="/studio?movies">
          <Film />
          My movies
        </Link>
      </nav>
      <nav className="utilities" aria-label="Account">
        {memberships.length > 1 && (
          <select
            aria-label="Workspace"
            value={activeTenant?.tenantId}
            onChange={(e) => {
              const m = memberships.find((x) => x.tenantId === e.target.value);
              if (m) setActiveTenant(m);
            }}
          >
            {memberships.map((m) => (
              <option key={m.tenantId} value={m.tenantId}>
                {m.tenantName}
              </option>
            ))}
          </select>
        )}
        {items
          .filter((x) => !['/dashboard', '/studio'].includes(x.path))
          .map(({ path, label, icon: Icon }) => (
            <Link key={path + label} to={path}>
              <Icon />
              {label}
            </Link>
          ))}
        {memberships.some((m) => m.isRoot) && (
          <Link to="/last">
            <Shield />
            Admin
          </Link>
        )}
        <Link to="/messages">
          <Mail />
          Messages {unread > 0 && ' (' + unread + ')'}
        </Link>
        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        >
          {resolvedTheme === 'dark' ? (
            <>
              <Sun />
              Light mode
            </>
          ) : (
            <>
              <Moon />
              Dark mode
            </>
          )}
        </button>
      </nav>
      <div className="identity">
        <span>{user?.displayName?.[0]?.toUpperCase()}</span>
        <div>
          {user?.displayName}
          <small>{activeTenant?.tenantName}</small>
        </div>
        <button aria-label="Sign out" onClick={exit}>
          <LogOut />
        </button>
      </div>
    </>
  );
  return (
    <div className="creator">
      <ImpersonationBanner />
      <div className="shell">
        <aside className="side">{links}</aside>
        <header className="compact">
          {logo}
          <button
            aria-label="Open menu"
            onClick={() => menu.current?.showModal()}
          >
            <Menu />
          </button>
        </header>
        <dialog className="drawer" aria-label="Navigation" ref={menu}>
          <div className="side">
            <button
              aria-label="Close menu"
              onClick={() => menu.current?.close()}
            >
              <X />
            </button>
            {links}
          </div>
        </dialog>
        <main className={home ? 'landing' : 'workspace'}>
          {notice}
          <Outlet context={{ showTeam }} />
        </main>
      </div>
    </div>
  );
}
