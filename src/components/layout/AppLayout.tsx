import { Link, NavLink, Navigate, Outlet, matchPath, useLocation } from 'react-router-dom';
import { AlignJustify, CalendarDays, ChefHat, Loader2, LogOut, NotebookPen, Package, ShoppingCart } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Mascot } from '@/components/common/Mascot';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useLastPlace } from '@/hooks/useLastPlace';
import { useProfile } from '@/hooks/useProfile';
import { ReturnPath } from '@/lib/ReturnPath';
import { cn } from '@/lib/utils';
import Avatar from './Avatar';

const MAIN_LINKS: [string, string, LucideIcon][] = [
  ['/recipes', 'Recettes', ChefHat],
  ['/week', 'Semaine', CalendarDays],
  ['/shopping', 'Courses', ShoppingCart],
  ['/products', 'Produits', Package],
  ['/journal', 'Journal', NotebookPen],
];

const Sidebar = ({ name }: { name: string }) => (
  <aside className="sticky top-0 hidden h-dvh w-[212px] flex-none flex-col gap-[18px] border-r border-border bg-card px-3 pb-3.5 pt-[18px] md:flex">
    <Link to="/recipes" className="flex items-center gap-2.5 px-2.5">
      <Mascot size={38} />
      <span className="font-display text-2xl font-bold tracking-[-.03em] text-deep">cooky</span>
    </Link>
    <nav aria-label="Navigation principale" className="flex flex-col gap-0.5">
      {MAIN_LINKS.map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn('flex h-10 items-center gap-[11px] rounded-[11px] px-3 font-medium', isActive ? 'bg-secondary font-semibold text-deep' : 'hover:bg-accent')
          }
        >
          <Icon className="h-[19px] w-[19px]" />
          {label}
        </NavLink>
      ))}
    </nav>
    <nav aria-label="Navigation secondaire" className="border-t border-border pt-3.5">
      <NavLink
        to="/aisles"
        className={({ isActive }) =>
          cn('flex h-[34px] items-center gap-[11px] rounded-[11px] px-3 text-sm font-medium text-muted-foreground', isActive ? 'bg-secondary text-deep' : 'hover:bg-accent')
        }
      >
        <AlignJustify className="h-[17px] w-[17px]" />
        Mes rayons
      </NavLink>
    </nav>
    <Link to="/profile" className="mt-auto flex h-11 items-center gap-2.5 rounded-[11px] px-2.5 text-sm font-semibold hover:bg-accent">
      <Avatar name={name} />
      <span className="truncate">{name || 'Mon profil'}</span>
    </Link>
  </aside>
);

const BottomNavigation = () => (
  <nav
    aria-label="Navigation principale"
    className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-safe md:hidden"
  >
    <div className="grid h-[57px] grid-cols-5">
      {MAIN_LINKS.map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn('flex flex-col items-center justify-center gap-[3px] text-xs font-medium', isActive ? 'font-semibold text-primary' : 'text-muted-foreground')
          }
        >
          <Icon className="h-[21px] w-[21px]" />
          {label}
        </NavLink>
      ))}
    </div>
  </nav>
);

const NoAccess = ({ onLeave }: { onLeave: () => void }) => (
  <main className="grid min-h-dvh place-items-center p-6">
    <div className="flex max-w-sm flex-col items-center gap-3 text-center">
      <Mascot size={72} />
      <h1 className="text-2xl">Ce compte n'a pas accès à Cooky</h1>
      <p className="text-muted-foreground">Il n'est pas relié au foyer.</p>
      <Button variant="secondary" onClick={onLeave}>
        <LogOut />
        Se déconnecter
      </Button>
    </div>
  </main>
);

const FullPageLoading = () => (
  <div className="grid min-h-dvh place-items-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Chargement" />
  </div>
);

const AppLayout = () => {
  const { user, loading, signOut } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const location = useLocation();
  useLastPlace(location.pathname);

  if (loading) return <FullPageLoading />;
  if (!user) return <Navigate to={new ReturnPath(`${location.pathname}${location.search}`).LoginPath()} replace />;
  if (isLoading) return <FullPageLoading />;
  if (profile === null) return <NoAccess onLeave={signOut} />;

  const isFocused = ['/recipes/new', '/recipes/:id', '/recipes/:id/edit'].some((path) => matchPath(path, location.pathname));

  return (
    <div className="flex min-h-dvh">
      <Sidebar name={profile?.username ?? ''} />
      <main className={cn('min-w-0 flex-1 md:pb-7', !isFocused && 'pb-[calc(var(--nav-height)+env(safe-area-inset-bottom))]')}>
        <Outlet />
      </main>
      {!isFocused && <BottomNavigation />}
    </div>
  );
};

export default AppLayout;
