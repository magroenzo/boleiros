import { useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Camera,
  CreditCard,
  LayoutGrid,
  Loader2,
  LogOut,
  Pencil,
  Share2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { EditProfileForm } from "@/components/EditProfileForm";
import { MatchHistoryList } from "@/components/MatchHistoryList";
import { PostCard } from "@/components/PostCard";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ShareablePlayerCard } from "@/components/player-card/ShareablePlayerCard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  aggregateStats,
  fetchFollowCounts,
  fetchMatches,
  fetchPostsByAuthor,
  fetchProfileById,
  fetchTeamById,
  splitLocation,
} from "@/lib/db";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil — Boleiros" },
      {
        name: "description",
        content: "Seus dados, estatísticas, partidas e publicações no Boleiros.",
      },
      { property: "og:title", content: "Meu perfil — Boleiros" },
      {
        property: "og:description",
        content: "Seus dados, estatísticas, partidas e publicações.",
      },
    ],
  }),
  component: PerfilPage,
});

function PerfilPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const userId = user?.id;

  const profileQuery = useQuery({
    queryKey: ["profile", userId],
    enabled: Boolean(userId),
    queryFn: () => fetchProfileById(userId!),
  });

  const teamQuery = useQuery({
    queryKey: ["team", profileQuery.data?.team_id],
    enabled: Boolean(profileQuery.data?.team_id),
    queryFn: () => fetchTeamById(profileQuery.data?.team_id),
  });

  const followsQuery = useQuery({
    queryKey: ["follow-counts", userId],
    enabled: Boolean(userId),
    queryFn: () => fetchFollowCounts(userId),
  });

  const matchesQuery = useQuery({
    queryKey: ["matches", userId],
    enabled: Boolean(userId),
    queryFn: () => fetchMatches(userId!),
  });

  const postsQuery = useQuery({
    queryKey: ["posts", "author", userId],
    enabled: Boolean(userId),
    queryFn: () => fetchPostsByAuthor(userId!),
  });

  async function signOut() {
    if (signingOut) return;

    try {
      setSigningOut(true);
      await queryClient.cancelQueries();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      queryClient.clear();
      await navigate({ to: "/auth", replace: true });
    } catch (error) {
      console.error("Erro ao sair:", error);
      toast.error("Não foi possível sair da conta. Tente novamente.");
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  }

  async function shareProfileLink(username: string, fullName: string) {
    const url = `${window.location.origin}/jogador/${username}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${fullName} no Boleiros`,
          text: `Confira meu perfil esportivo e estatísticas no Boleiros!`,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link do perfil copiado!");
    } catch {
      // Usuário cancelou
    }
  }

  if (!userId) {
    return (
      <AppShell title="Perfil">
        <StatusMessage
          title="Sessão não encontrada"
          description="Entre novamente para acessar seu perfil."
          action={
            <Button
              type="button"
              variant="soft"
              onClick={() => void navigate({ to: "/auth", replace: true })}
            >
              Ir para o login
            </Button>
          }
        />
      </AppShell>
    );
  }

  if (profileQuery.isPending) {
    return (
      <AppShell title="Meu perfil">
        <LoadingMessage text="Carregando seu perfil..." />
      </AppShell>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <AppShell title="Meu perfil">
        <StatusMessage
          title="Não foi possível carregar o perfil"
          description="Verifique sua conexão e tente novamente."
          action={
            <Button
              type="button"
              variant="soft"
              onClick={() => void profileQuery.refetch()}
            >
              Tentar novamente
            </Button>
          }
        />
      </AppShell>
    );
  }

  const profile = profileQuery.data;
  const playerMatches = matchesQuery.data ?? [];
  const cardStats = aggregateStats(playerMatches);
  const location = splitLocation(profile.city);

  return (
    <AppShell
      title={editing ? "Editar perfil" : "Meu perfil"}
      action={
        <div className="flex items-center gap-1.5">
          {!editing && (
            <>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() =>
                  void shareProfileLink(
                    profile.username,
                    profile.full_name || profile.username,
                  )
                }
                aria-label="Compartilhar link do perfil"
                title="Compartilhar perfil"
              >
                <Share2 className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="soft"
                onClick={() => setEditing(true)}
                aria-label="Editar perfil"
                title="Editar perfil"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </>
          )}

          <Button
            type="button"
            size="icon"
            variant="ghost"
            disabled={signingOut}
            onClick={() => setConfirmSignOut(true)}
            aria-label="Sair da conta"
            title="Sair"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
          </Button>
        </div>
      }
    >
      {editing ? (
        <EditProfileForm
          profile={profile}
          onCancel={() => setEditing(false)}
          onSaved={async () => {
            setEditing(false);
            await queryClient.invalidateQueries({
              queryKey: ["profile", userId],
            });
          }}
        />
      ) : (
        <>
          <ProfileHeader
            profile={profile}
            matches={playerMatches}
            teamName={teamQuery.data?.name}
            teamId={teamQuery.data?.id}
            followersCount={followsQuery.data?.followers}
            followingCount={followsQuery.data?.following}
            isOwnProfile
          />

          <Tabs defaultValue="partidas" className="mt-6">
            <div className="px-4">
              <TabsList className="grid h-11 w-full grid-cols-3 rounded-2xl bg-card p-1">
                <TabsTrigger
                  value="partidas"
                  className="gap-1.5 rounded-xl text-xs font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  Partidas ({playerMatches.length})
                </TabsTrigger>
                <TabsTrigger
                  value="publicacoes"
                  className="gap-1.5 rounded-xl text-xs font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Lances ({postsQuery.data?.length ?? 0})
                </TabsTrigger>
                <TabsTrigger
                  value="carta"
                  className="gap-1.5 rounded-xl text-xs font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Carta
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="partidas" className="mt-4 px-4">
              {matchesQuery.isPending ? (
                <LoadingMessage text="Carregando histórico..." compact />
              ) : matchesQuery.isError ? (
                <StatusMessage
                  title="Erro ao carregar partidas"
                  description="Não foi possível buscar seu histórico de jogos."
                  action={
                    <Button
                      variant="soft"
                      onClick={() => void matchesQuery.refetch()}
                    >
                      Tentar novamente
                    </Button>
                  }
                />
              ) : (
                <MatchHistoryList
                  matches={playerMatches}
                  isOwnProfile
                  playerId={userId}
                />
              )}
            </TabsContent>

            <TabsContent value="publicacoes" className="mt-4">
              {postsQuery.isPending && (
                <LoadingMessage text="Carregando publicações..." compact />
              )}

              {postsQuery.isError && (
                <div className="px-4">
                  <StatusMessage
                    title="Não foi possível carregar suas publicações"
                    description="Tente novamente em alguns instantes."
                    action={
                      <Button
                        variant="soft"
                        onClick={() => void postsQuery.refetch()}
                      >
                        Tentar novamente
                      </Button>
                    }
                  />
                </div>
              )}

              {!postsQuery.isPending &&
                !postsQuery.isError &&
                postsQuery.data &&
                postsQuery.data.length > 0 && (
                  <div className="divide-y divide-border border-t border-border">
                    {postsQuery.data.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        currentUserId={userId}
                      />
                    ))}
                  </div>
                )}

              {!postsQuery.isPending &&
                !postsQuery.isError &&
                postsQuery.data?.length === 0 && (
                  <div className="mx-4 rounded-3xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
                    <Camera className="mx-auto h-8 w-8 text-muted-foreground" />
                    <p className="mt-3 font-display text-sm font-extrabold">
                      Nenhum lance publicado ainda
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Compartilhe fotos e vídeos dos seus melhores momentos em
                      campo.
                    </p>
                    <Button asChild variant="hero" size="sm" className="mt-4">
                      <Link to="/publicar">Publicar agora</Link>
                    </Button>
                  </div>
                )}
            </TabsContent>

            <TabsContent value="carta" className="mt-4">
              <ShareablePlayerCard
                fullName={
                  profile.full_name?.trim() || profile.username || "Jogador"
                }
                username={profile.username}
                avatarUrl={profile.avatar_url}
                position={profile.position}
                shirtNumber={profile.shirt_number}
                city={location.city}
                state={location.state}
                overall={cardStats.overall}
                matches={cardStats.jogos}
                goals={cardStats.gols}
                assists={cardStats.assistencias}
                mvps={cardStats.mvps}
              />
            </TabsContent>
          </Tabs>
        </>
      )}

      <AlertDialog open={confirmSignOut} onOpenChange={setConfirmSignOut}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sair da sua conta?</AlertDialogTitle>
            <AlertDialogDescription>
              Você precisará entrar novamente com seu e-mail e senha para
              acessar seu perfil e publicar lances.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={signingOut}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={signingOut}
              onClick={(e) => {
                e.preventDefault();
                void signOut();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {signingOut && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sair da conta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

function LoadingMessage({
  text,
  compact = false,
}: {
  text: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`grid place-items-center gap-3 ${compact ? "py-10" : "py-24"}`}
    >
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function StatusMessage({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mx-4 mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-center">
      <AlertCircle className="mx-auto h-7 w-7 text-destructive" />
      <p className="mt-2 font-display text-sm font-extrabold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
