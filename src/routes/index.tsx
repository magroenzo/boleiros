import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";

import heroPhoto from "@/assets/auth-hero.jpg";
import { AppShell } from "@/components/AppShell";
import { BoleirosLogo, BoleirosMark } from "@/components/BoleirosLogo";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { fetchFeed, fetchFollowingFeed } from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Boleiros — A rede social do futebol e futsal amador" },
      {
        name: "description",
        content:
          "Construa seu perfil esportivo, registre partidas, acompanhe estatísticas e compartilhe seus lances no Boleiros.",
      },
      {
        property: "og:title",
        content: "Boleiros — A rede social do futebol e futsal amador",
      },
      {
        property: "og:description",
        content:
          "Gols, assistências, partidas, MVPs e estatísticas do futebol e futsal amador.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, loading } = useAuth();
  const [feedTab, setFeedTab] = useState<"comunidade" | "seguindo">(
    "comunidade",
  );

  const feed = useQuery({
    queryKey: ["posts", "feed", feedTab, user?.id],
    queryFn: () =>
      feedTab === "seguindo" && user
        ? fetchFollowingFeed(user.id)
        : fetchFeed(),
    enabled: Boolean(user),
    refetchOnWindowFocus: false,
  });

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Landing />;
  }

  return (
    <AppShell
      title="Feed"
      action={
        <Button asChild size="sm" variant="soft">
          <Link to="/partida/nova">
            <Trophy className="h-4 w-4 text-primary" />
            Registrar partida
          </Link>
        </Button>
      }
    >
      <div>
        <FeedHeader feedTab={feedTab} onChangeTab={setFeedTab} />

        {feed.isLoading && <FeedLoading />}

        {feed.isError && (
          <FeedError
            onRetry={() => {
              void feed.refetch();
            }}
          />
        )}

        {!feed.isLoading && !feed.isError && feed.data?.length === 0 && (
          <EmptyFeed isFollowingTab={feedTab === "seguindo"} />
        )}

        {!feed.isLoading && !feed.isError && Boolean(feed.data?.length) && (
          <section className="divide-y divide-border">
            {feed.data?.map((post) => (
              <PostCard key={post.id} post={post} currentUserId={user.id} />
            ))}
          </section>
        )}
      </div>
    </AppShell>
  );
}

function FeedHeader({
  feedTab,
  onChangeTab,
}: {
  feedTab: "comunidade" | "seguindo";
  onChangeTab: (tab: "comunidade" | "seguindo") => void;
}) {
  return (
    <section className="border-b border-border px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filtro do feed"
          className="inline-flex rounded-xl border border-border bg-card p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedTab === "comunidade"}
            onClick={() => onChangeTab("comunidade")}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors",
              feedTab === "comunidade"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Comunidade
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feedTab === "seguindo"}
            onClick={() => onChangeTab("seguindo")}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors",
              feedTab === "seguindo"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Seguindo
          </button>
        </div>

        <Button
          asChild
          size="icon"
          variant="outline"
          aria-label="Explorar jogadores e times"
          className="lg:hidden"
        >
          <Link to="/buscar">
            <Search className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <QuickAction
          to="/publicar"
          icon={<Camera className="h-4 w-4" />}
          label="Publicar lance"
        />
        <QuickAction
          to="/partida/nova"
          icon={<Trophy className="h-4 w-4" />}
          label="Registrar partida"
        />
      </div>
    </section>
  );
}

function QuickAction({
  to,
  icon,
  label,
}: {
  to: "/publicar" | "/partida/nova";
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      to={to}
      className="card-interactive flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground"
    >
      <span className="text-primary">{icon}</span>
      {label}
    </Link>
  );
}

function FeedLoading() {
  return (
    <div className="divide-y divide-border">
      {[1, 2, 3].map((item) => (
        <div key={item} className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-32 animate-pulse rounded bg-muted" />
              <div className="h-3 w-20 animate-pulse rounded bg-muted" />
            </div>
          </div>
          <div className="mt-3 aspect-[4/3] w-full animate-pulse rounded-xl bg-muted" />
          <div className="mt-3 space-y-2">
            <div className="h-3 w-28 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

function FeedError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="px-6 py-20 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive">
        <AlertCircle className="h-7 w-7" />
      </div>
      <h2 className="mt-4 font-display text-2xl font-bold uppercase text-foreground">
        Não foi possível carregar o feed
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
        Verifique sua conexão com a internet e tente novamente.
      </p>
      <Button className="mt-5" variant="outline" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}

function EmptyFeed({ isFollowingTab = false }: { isFollowingTab?: boolean }) {
  return (
    <div className="px-6 py-20 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl border border-border bg-card text-primary">
        <Trophy className="h-7 w-7" />
      </div>
      <h2 className="mt-4 font-display text-2xl font-bold uppercase text-foreground">
        {isFollowingTab
          ? "Você ainda não segue ninguém"
          : "Nenhum lance publicado ainda"}
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {isFollowingTab
          ? "Explore jogadores da sua cidade e siga outros atletas para acompanhar os lances deles aqui."
          : "Registre sua última partida, publique um lance ou explore atletas da sua cidade."}
      </p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Button asChild variant="hero">
          <Link to="/partida/nova">
            <Plus className="h-4 w-4" />
            Registrar partida
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/buscar">
            <Search className="h-4 w-4" />
            Explorar jogadores
          </Link>
        </Button>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <BoleirosMark size={52} />
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-[100svh] bg-background text-foreground">
      {/* Navegação superior alinhada às mesmas bordas do conteúdo */}
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Boleiros">
            <BoleirosLogo size="sm" />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link to="/buscar">Explorar</Link>
            </Button>
            <Button asChild variant="hero" size="sm">
              <Link to="/auth">Entrar</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Primeira tela: Hero editorial com fotografia real e copy direto */}
      <main>
        <section className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-14">
          <div className="lg:col-span-6">
            <h1 className="animate-lead font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight text-foreground sm:text-7xl">
              A rede do futebol e futsal amador.
            </h1>

            <p
              className="animate-support mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg"
              style={{ "--delay": "70ms" } as React.CSSProperties}
            >
              Monte seu perfil de jogador, registre cada partida com gols,
              assistências, nota e MVP, e compartilhe sua carta oficial com o
              time.
            </p>

            <div
              className="animate-support mt-8 flex flex-col gap-3 sm:flex-row"
              style={{ "--delay": "130ms" } as React.CSSProperties}
            >
              <Button asChild variant="hero" size="xl" className="sm:w-auto">
                <Link to="/auth">
                  Criar conta grátis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="xl" className="sm:w-auto">
                <Link to="/buscar">Explorar atletas</Link>
              </Button>
            </div>

            {/* Fatos objetivos em linha editorial (sem caixas repetidas) */}
            <dl
              className="animate-support mt-12 grid grid-cols-3 gap-6 border-t border-border pt-6"
              style={{ "--delay": "180ms" } as React.CSSProperties}
            >
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Modalidades
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold uppercase text-foreground">
                  Campo &amp; Futsal
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Estatísticas
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold uppercase text-foreground">
                  Gols, A &amp; MVP
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Compartilhamento
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold uppercase text-primary">
                  Carta em PNG
                </dd>
              </div>
            </dl>
          </div>

          {/* Fotografia real em destaque (sem legenda abaixo, bordas limpas) */}
          <div
            className="animate-lead group lg:col-span-6"
            style={{ "--delay": "90ms" } as React.CSSProperties}
          >
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-card sm:aspect-[5/4] lg:aspect-[4/5]">
              <img
                src={heroPhoto}
                alt="Jogador de futebol comemorando gol em campo iluminado à noite"
                className="photo-zoom h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Segunda seção: O que o atleta encontra dentro do Boleiros */}
        <section className="border-t border-border bg-card/40">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <h2 className="font-display text-4xl font-extrabold uppercase leading-[0.96] tracking-tight text-foreground sm:text-5xl">
                  Tudo o que acontece em quadra ou no gramado, no seu histórico.
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Sem planilhas soltas ou números perdidos no grupo de mensagens.
                  Cada partida registrada atualiza seu Overall, sua média de
                  avaliação e sua carta de atleta.
                </p>
              </div>
            </div>

            <div className="mt-12 grid divide-y divide-border border-y border-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              <div className="py-7 lg:pr-8">
                <h3 className="font-display text-2xl font-bold uppercase text-foreground">
                  Perfil esportivo completo
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Posição em campo ou quadra, pé dominante, altura, peso, time
                  atual, títulos e biografia organizados em uma ficha pública
                  compartilhável.
                </p>
              </div>

              <div className="py-7 lg:px-8">
                <h3 className="font-display text-2xl font-bold uppercase text-foreground">
                  Registro de partidas e MVP
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Salve adversário, placar, local, gols, assistências, cartões e
                  nota da partida. Cada jogo entra automaticamente no seu
                  histórico e no feed.
                </p>
              </div>

              <div className="py-7 lg:pl-8">
                <h3 className="font-display text-2xl font-bold uppercase text-foreground">
                  Carta oficial para compartilhar
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Exporte sua carta de atleta em alta resolução com Overall,
                  jogos, gols, assistências e prêmios de MVP pronta para postar
                  nos stories ou enviar no grupo.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé enxuto */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <BoleirosLogo size="sm" />
          <div className="flex items-center gap-6 text-xs font-medium text-muted-foreground">
            <Link to="/buscar" className="hover:text-foreground">
              Explorar jogadores
            </Link>
            <Link to="/auth" className="hover:text-foreground">
              Entrar ou cadastrar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
