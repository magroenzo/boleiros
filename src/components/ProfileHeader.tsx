import { Link } from "@tanstack/react-router";
import {
  Activity,
  Award,
  Footprints,
  MapPin,
  Plus,
  Shield,
  ShieldCheck,
  Star,
  Target,
  Trophy,
} from "lucide-react";

import { PlayerAvatar } from "@/components/SignedImage";
import { StatCard } from "@/components/StatCard";
import {
  aggregateStats,
  formatPositionShort,
  type Match,
  type Profile,
} from "@/lib/db";

function age(birth?: string | null) {
  if (!birth) return null;
  const [year, month, day] = birth.split("-").map(Number);
  if (!year || !month || !day) return null;

  const today = new Date();
  let years = today.getFullYear() - year;
  const birthdayHasNotHappened =
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day);

  if (birthdayHasNotHappened) years--;
  return years >= 0 ? years : null;
}

function formatDominantFoot(foot?: string | null) {
  if (!foot) return "N/D";
  return foot.charAt(0).toUpperCase() + foot.slice(1);
}

export function ProfileHeader({
  profile,
  matches,
  teamName,
  teamId,
  followersCount,
  followingCount,
  isOwnProfile = false,
  children,
}: {
  profile: Profile;
  matches: Match[];
  teamName?: string | null;
  teamId?: string | null;
  followersCount?: number;
  followingCount?: number;
  isOwnProfile?: boolean;
  children?: React.ReactNode;
}) {
  const stats = aggregateStats(matches);
  const years = age(profile.birth_date);

  const goalParticipations = stats.gols + stats.assistencias;
  const goalParticipationsPerGame =
    stats.jogos > 0 ? (goalParticipations / stats.jogos).toFixed(2) : "0.00";
  const averageRating =
    stats.mediaNota !== null ? stats.mediaNota.toFixed(1) : "—";

  return (
    <section className="space-y-4 px-4 pt-4">
      {/* Ficha Esportiva Editorial */}
      <div className="animate-lead relative overflow-hidden rounded-2xl border border-border bg-card">
        {/* Marca d'água discreta da posição ou camisa */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-2 -top-4 select-none font-display text-8xl font-extrabold tracking-tight text-foreground/[0.04]"
        >
          {profile.shirt_number
            ? `#${profile.shirt_number}`
            : formatPositionShort(profile.position)}
        </span>

        <div className="relative p-5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4">
            <PlayerAvatar
              path={profile.avatar_url}
              name={profile.full_name || profile.username}
              className="h-20 w-20 text-xl ring-2 ring-primary/50 sm:h-24 sm:w-24"
            />

            <div className="min-w-0">
              <h2 className="flex min-w-0 items-center gap-1.5 font-display text-2xl font-extrabold uppercase tracking-tight sm:text-3xl">
                <span className="truncate">
                  {profile.full_name || profile.username}
                </span>
                {profile.verified && (
                  <ShieldCheck
                    className="h-5 w-5 shrink-0 text-primary"
                    aria-label="Perfil verificado"
                  />
                )}
              </h2>

              <p className="truncate text-sm font-medium text-muted-foreground">
                @{profile.username}
                {profile.nickname ? ` · "${profile.nickname}"` : ""}
              </p>

              <p className="mt-1.5 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">
                  {profile.city ?? "Cidade não informada"}
                </span>
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {profile.position && (
                  <span className="rounded-md bg-primary px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-primary-foreground">
                    {profile.position}
                  </span>
                )}

                {profile.shirt_number && (
                  <span className="rounded-md border border-border bg-background px-2 py-0.5 font-display text-xs font-bold text-foreground tabular-nums">
                    #{profile.shirt_number}
                  </span>
                )}

                {teamName &&
                  (teamId ? (
                    <Link
                      to="/time/$teamId"
                      params={{ teamId }}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-0.5 text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Shield className="h-3 w-3 text-primary" />
                      {teamName}
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-0.5 text-xs font-semibold">
                      <Shield className="h-3 w-3 text-primary" />
                      {teamName}
                    </span>
                  ))}
              </div>
            </div>

            <div className="min-w-[68px] rounded-xl bg-primary px-3 py-2 text-center text-primary-foreground">
              <p className="font-display text-4xl font-extrabold leading-none tabular-nums">
                {stats.overall}
              </p>
              <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-widest text-primary-foreground/85">
                OVR
              </p>
            </div>
          </div>

          {(followersCount !== undefined || followingCount !== undefined) && (
            <div className="mt-4 flex items-center gap-5 border-t border-border/60 pt-3.5 text-xs">
              <span>
                <strong className="font-display text-sm font-extrabold text-foreground tabular-nums">
                  {followersCount ?? 0}
                </strong>{" "}
                <span className="text-muted-foreground">seguidores</span>
              </span>
              <span>
                <strong className="font-display text-sm font-extrabold text-foreground tabular-nums">
                  {followingCount ?? 0}
                </strong>{" "}
                <span className="text-muted-foreground">seguindo</span>
              </span>
              <span>
                <strong className="font-display text-sm font-extrabold text-foreground tabular-nums">
                  {stats.jogos}
                </strong>{" "}
                <span className="text-muted-foreground">
                  {stats.jogos === 1 ? "partida" : "partidas"}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Faixa técnica */}
        <div className="grid grid-cols-3 border-t border-primary/15 bg-background/40 backdrop-blur-sm">
          <div className="px-3 py-3 text-center">
            <p className="truncate font-display text-sm font-extrabold sm:text-base">
              {profile.position ?? "N/D"}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Posição
            </p>
          </div>

          <div className="border-x border-primary/15 px-3 py-3 text-center">
            <p className="truncate font-display text-sm font-extrabold sm:text-base">
              {formatDominantFoot(profile.dominant_foot)}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Pé dominante
            </p>
          </div>

          <div className="px-3 py-3 text-center">
            <p className="font-display text-sm font-extrabold tabular-nums sm:text-base">
              {years !== null ? `${years} anos` : "N/D"}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Idade
            </p>
          </div>
        </div>
      </div>

      {profile.bio && (
        <p className="rounded-2xl border border-border bg-card p-4 text-sm leading-relaxed text-foreground/90">
          {profile.bio}
        </p>
      )}

      {/* Chips físicos e conquistas */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {[
          profile.height_cm ? `${profile.height_cm} cm` : null,
          profile.weight_kg ? `${profile.weight_kg} kg` : null,
          profile.titles === 1
            ? "1 título"
            : `${profile.titles ?? 0} títulos`,
          stats.mediaNota !== null ? `Nota ${averageRating}` : null,
        ]
          .filter(Boolean)
          .map((chip) => (
            <span
              key={chip as string}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold tabular-nums"
            >
              {chip}
            </span>
          ))}
      </div>

      {children}

      {/* Estatísticas da carreira */}
      <div>
        <h3 className="mb-3 font-display text-lg font-bold uppercase tracking-wide text-foreground">
          Números da carreira
        </h3>

        <div className="grid grid-cols-3 gap-2.5">
          <StatCard label="Gols" value={stats.gols} icon={Target} highlight delay="0ms" />
          <StatCard
            label="Assistências"
            value={stats.assistencias}
            icon={Footprints}
            delay="40ms"
          />
          <StatCard label="Jogos" value={stats.jogos} icon={Activity} delay="72ms" />
          <StatCard
            label="MVPs"
            value={stats.mvps}
            icon={Award}
            tone="gold"
            delay="98ms"
          />
          <StatCard
            label="Amarelos"
            value={stats.amarelos}
            tone="warning"
            delay="120ms"
          />
          <StatCard
            label="Vermelhos"
            value={stats.vermelhos}
            tone="danger"
            delay="138ms"
          />
        </div>
      </div>

      {/* Resumo de eficiência */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3.5 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" />
          <h3 className="font-display text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
            Eficiência em campo
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div className="rounded-xl bg-background/60 p-3">
            <p className="font-display text-lg font-extrabold text-foreground tabular-nums">
              {goalParticipations}
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              Participações (G+A)
            </p>
          </div>
          <div className="rounded-xl bg-background/60 p-3">
            <p className="font-display text-lg font-extrabold text-primary tabular-nums">
              {goalParticipationsPerGame}
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              G+A por jogo
            </p>
          </div>
          <div className="rounded-xl bg-background/60 p-3">
            <p className="flex items-center gap-1 font-display text-lg font-extrabold text-foreground tabular-nums">
              <Star className="h-4 w-4 fill-primary text-primary" />
              {averageRating}
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              Nota média
            </p>
          </div>
          <div className="rounded-xl bg-background/60 p-3">
            <p className="font-display text-lg font-extrabold text-gold tabular-nums">
              {profile.titles ?? 0}
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              Títulos
            </p>
          </div>
        </div>
      </div>

      {isOwnProfile && (
        <Link to="/partida/nova" className="block">
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/8 p-3.5 text-sm font-extrabold text-primary transition-colors hover:bg-primary/15">
            <Plus className="h-4 w-4" />
            Registrar nova partida
          </div>
        </Link>
      )}
    </section>
  );
}
