import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Camera,
  Home,
  Plus,
  Search,
  Trophy,
  User,
  X,
} from "lucide-react";

import { BoleirosLogo } from "@/components/BoleirosLogo";
import { useAuth } from "@/lib/auth";
import { fetchUnreadNotificationsCount } from "@/lib/db";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", label: "Feed", icon: Home, exact: true },
  { to: "/buscar", label: "Explorar", icon: Search, exact: false },
  { to: "/notificacoes", label: "Alertas", icon: Bell, exact: false },
  { to: "/perfil", label: "Perfil", icon: User, exact: false },
] as const;

export function AppShell({
  children,
  title,
  action,
}: {
  children: ReactNode;
  title?: string;
  action?: ReactNode;
}) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const { user } = useAuth();
  const [quickOpen, setQuickOpen] = useState(false);

  const unreadQuery = useQuery({
    queryKey: ["notifications", "unread-count", user?.id],
    enabled: Boolean(user?.id),
    staleTime: 1000 * 30,
    queryFn: () => fetchUnreadNotificationsCount(user?.id),
  });

  const unreadCount = unreadQuery.data ?? 0;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-6xl">
        {/* Sidebar Desktop */}
        <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col border-r border-border bg-sidebar px-4 py-6 lg:flex">
          <Link
            to="/"
            className="mb-8 inline-flex items-center px-1"
            aria-label="Página inicial do Boleiros"
          >
            <BoleirosLogo size="md" showTagline />
          </Link>

          <nav className="flex-1 space-y-1.5" aria-label="Navegação principal">
            {navItems.map((item) => {
              const active = item.exact
                ? pathname === item.to
                : pathname.startsWith(item.to);
              const Icon = item.icon;
              const isAlerts = item.to === "/notificacoes";

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition-all",
                    active
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" />
                    {isAlerts && unreadCount > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-black text-primary-foreground">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-border pt-4">
            <Link
              to="/partida/nova"
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-extrabold text-primary-foreground transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-105 active:scale-[0.98]"
            >
              <Trophy className="h-4 w-4" />
              Registrar partida
            </Link>
            <Link
              to="/publicar"
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:border-foreground/20 hover:bg-accent"
            >
              <Camera className="h-4 w-4 text-primary" />
              Publicar lance
            </Link>
          </div>
        </aside>

        {/* Coluna Principal */}
        <div className="mx-auto flex min-w-0 flex-1 flex-col lg:max-w-2xl lg:border-r lg:border-border">
          <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-xl">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
              <div className="min-w-0">
                {title ? (
                  <h1 className="truncate font-display text-lg font-extrabold tracking-tight">
                    {title}
                  </h1>
                ) : (
                  <Link
                    to="/"
                    className="inline-flex items-center"
                    aria-label="Página inicial do Boleiros"
                  >
                    <BoleirosLogo size="sm" />
                  </Link>
                )}
              </div>

              <div className="flex items-center gap-2">{action}</div>
            </div>
          </header>

          <main className="flex-1 pb-24 lg:pb-10">{children}</main>
        </div>
      </div>

      {/* Menu rápido Mobile (Publicar ou Registrar Partida) */}
      {quickOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu de criação"
            onClick={() => setQuickOpen(false)}
            className="animate-backdrop-in absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <div className="animate-sheet-up fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-3xl border border-border bg-card p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="font-display text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                Criar no Boleiros
              </p>
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                aria-label="Fechar"
                className="grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground transition-transform duration-150 ease-[var(--ease-out)] active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/partida/nova"
                onClick={() => setQuickOpen(false)}
                className="card-interactive flex flex-col items-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 p-4 text-center"
              >
                <span className="grid h-11 w-11 place-items-center rounded-2xl gradient-pitch text-primary-foreground shadow-lift">
                  <Trophy className="h-5 w-5" />
                </span>
                <span className="text-sm font-extrabold text-foreground">
                  Registrar partida
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Gols, nota e MVP
                </span>
              </Link>

              <Link
                to="/publicar"
                onClick={() => setQuickOpen(false)}
                className="card-interactive flex flex-col items-center gap-2 rounded-2xl border border-border bg-background p-4 text-center"
              >
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-muted text-primary">
                  <Camera className="h-5 w-5" />
                </span>
                <span className="text-sm font-extrabold text-foreground">
                  Publicar lance
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Foto, vídeo ou texto
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Bar Mobile */}
      <nav
        aria-label="Navegação mobile"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5 items-end px-2">
          <MobileNavLink
            to="/"
            label="Feed"
            icon={Home}
            active={pathname === "/"}
          />
          <MobileNavLink
            to="/buscar"
            label="Explorar"
            icon={Search}
            active={pathname.startsWith("/buscar")}
          />

          <li className="relative flex justify-center">
            <button
              type="button"
              onClick={() => setQuickOpen((v) => !v)}
              aria-label="Criar publicação ou registrar partida"
              aria-expanded={quickOpen}
              className="flex min-h-[64px] -mt-4 flex-col items-center justify-center gap-1 text-[10px] font-bold text-primary"
            >
              <span
                className={cn(
                  "grid h-13 w-13 place-items-center rounded-full border-4 border-background gradient-pitch text-primary-foreground shadow-lift transition-transform",
                  quickOpen && "rotate-45 scale-105",
                )}
              >
                <Plus className="h-6 w-6 stroke-[2.6]" />
              </span>
              <span>Criar</span>
            </button>
          </li>

          <MobileNavLink
            to="/notificacoes"
            label="Alertas"
            icon={Bell}
            active={pathname.startsWith("/notificacoes")}
            badge={unreadCount}
          />
          <MobileNavLink
            to="/perfil"
            label="Perfil"
            icon={User}
            active={pathname.startsWith("/perfil")}
          />
        </ul>
      </nav>
    </div>
  );
}

function MobileNavLink({
  to,
  label,
  icon: Icon,
  active,
  badge = 0,
}: {
  to: "/" | "/buscar" | "/notificacoes" | "/perfil";
  label: string;
  icon: typeof Home;
  active: boolean;
  badge?: number;
}) {
  return (
    <li className="relative">
      <Link
        to={to}
        aria-label={label}
        className={cn(
          "flex min-h-[64px] flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors",
          active ? "text-primary" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "relative grid h-8 w-8 place-items-center rounded-xl transition-colors",
            active && "bg-primary/12",
          )}
        >
          <Icon className={cn("h-5 w-5", active && "scale-105")} />
          {badge > 0 && (
            <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-black text-primary-foreground">
              {badge > 9 ? "9+" : badge}
            </span>
          )}
        </span>
        <span>{label}</span>
      </Link>
    </li>
  );
}
