import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { PlayerAvatar } from "@/components/SignedImage";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { sanitizeSearchTerm } from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/buscar")({
  head: () => ({
    meta: [
      { title: "Explorar jogadores e times — Boleiros" },
      {
        name: "description",
        content:
          "Encontre jogadores, times e cidades no futebol e futsal amador.",
      },
      { property: "og:title", content: "Explorar jogadores e times — Boleiros" },
      {
        property: "og:description",
        content:
          "Encontre jogadores, times e cidades no futebol e futsal amador.",
      },
    ],
  }),
  component: BuscarPage,
});

const filters = ["Jogadores", "Times", "Cidades"] as const;
type Filter = (typeof filters)[number];

function BuscarPage() {
  const [term, setTerm] = useState("");
  const [debouncedTerm, setDebouncedTerm] = useState("");
  const [filter, setFilter] = useState<Filter>("Jogadores");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTerm(term);
    }, 300);
    return () => clearTimeout(timer);
  }, [term]);

  const cleanTerm = sanitizeSearchTerm(debouncedTerm);

  const results = useQuery({
    queryKey: ["search", filter, cleanTerm],
    queryFn: async () => {
      const like = cleanTerm ? `%${cleanTerm}%` : "%";

      if (filter === "Times") {
        const { data, error } = await supabase
          .from("teams")
          .select("id, name, city, crest_url")
          .ilike("name", like)
          .order("created_at", { ascending: false })
          .limit(30);
        if (error) throw error;
        return { kind: "teams" as const, rows: data ?? [] };
      }

      if (filter === "Cidades") {
        const query = supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url, city, position")
          .limit(30);

        const { data, error } = cleanTerm
          ? await query.ilike("city", like)
          : await query.not("city", "is", null);

        if (error) throw error;
        return { kind: "players" as const, rows: data ?? [] };
      }

      const baseQuery = supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url, city, position")
        .limit(30);

      const { data, error } = cleanTerm
        ? await baseQuery.or(`username.ilike.${like},full_name.ilike.${like}`)
        : await baseQuery.order("created_at", { ascending: false });

      if (error) throw error;
      return { kind: "players" as const, rows: data ?? [] };
    },
  });

  return (
    <AppShell
      title="Explorar"
      action={
        filter === "Times" ? (
          <Button asChild size="sm" variant="soft">
            <Link to="/time/novo">
              <Plus className="h-4 w-4 text-primary" />
              Criar time
            </Link>
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-4 p-4">
        <div className="flex h-12 items-center gap-2.5 rounded-2xl border border-border bg-card px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={
              filter === "Times"
                ? "Buscar times pelo nome..."
                : filter === "Cidades"
                  ? "Buscar jogadores por cidade..."
                  : "Buscar jogadores por nome ou @usuário..."
            }
            className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {term && (
            <button
              type="button"
              onClick={() => setTerm("")}
              aria-label="Limpar busca"
              className="grid h-6 w-6 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-all",
                filter === f
                  ? "gradient-pitch border-transparent text-primary-foreground shadow-lift"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>

        {results.isLoading && (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
              >
                <div className="h-11 w-11 animate-pulse rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-36 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        )}

        {results.isError && (
          <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-destructive" />
            <p className="mt-2 font-display text-sm font-extrabold">
              Não foi possível realizar a busca
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => void results.refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Tentar novamente
            </Button>
          </div>
        )}

        {results.data?.kind === "players" && results.data.rows.length > 0 && (
          <ul className="space-y-2">
            {results.data.rows.map((p) => (
              <li key={p.id}>
                <Link
                  to="/jogador/$username"
                  params={{ username: p.username }}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-primary/35"
                >
                  <PlayerAvatar
                    path={p.avatar_url}
                    name={p.full_name || p.username}
                    className="h-11 w-11"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">
                      {p.full_name || p.username}
                    </p>
                    <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                      <span>@{p.username}</span>
                      {p.city && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 truncate">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {p.city}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  {p.position && (
                    <span className="rounded-full bg-primary/12 px-2.5 py-1 text-[11px] font-bold text-primary">
                      {p.position}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {results.data?.kind === "teams" && results.data.rows.length > 0 && (
          <ul className="space-y-2">
            {results.data.rows.map((t) => (
              <li key={t.id}>
                <Link
                  to="/time/$teamId"
                  params={{ teamId: t.id }}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-primary/35"
                >
                  <PlayerAvatar
                    path={t.crest_url}
                    name={t.name}
                    className="h-11 w-11"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">{t.name}</p>
                    <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <Shield className="h-3 w-3 text-primary/80" />
                      {t.city ?? "Cidade não informada"}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {!results.isLoading &&
          !results.isError &&
          results.data &&
          results.data.rows.length === 0 && (
            <div className="rounded-3xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
              <Users className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 font-display text-sm font-extrabold">
                Nenhum resultado encontrado
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tente buscar por outro nome, usuário ou cidade.
              </p>
            </div>
          )}
      </div>
    </AppShell>
  );
}
