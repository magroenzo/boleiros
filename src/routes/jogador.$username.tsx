import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  LayoutGrid,
  Loader2,
  Share2,
  Trophy,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { MatchHistoryList } from "@/components/MatchHistoryList";
import { PostCard } from "@/components/PostCard";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ShareablePlayerCard } from "@/components/player-card/ShareablePlayerCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  aggregateStats,
  fetchFollowCounts,
  fetchMatches,
  fetchPostsByAuthor,
  fetchProfileByUsername,
  fetchTeamById,
  notify,
  splitLocation,
} from "@/lib/db";

export const Route = createFileRoute("/jogador/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `@${params.username} — Boleiros` },
      {
        name: "description",
        content: `Perfil esportivo, estatísticas, partidas e lances de @${params.username} no Boleiros.`,
      },
      { property: "og:title", content: `@${params.username} — Boleiros` },
      {
        property: "og:description",
        content: `Perfil esportivo, estatísticas e publicações de @${params.username}.`,
      },
    ],
  }),
  component: JogadorPage,
});

function JogadorPage() {
  const { username } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();

  const profile = useQuery({
    queryKey: ["profile", "username", username],
    queryFn: () => fetchProfileByUsername(username),
  });

  const playerId = profile.data?.id;

  const team = useQuery({
    queryKey: ["team", profile.data?.team_id],
    enabled: Boolean(profile.data?.team_id),
    queryFn: () => fetchTeamById(profile.data?.team_id),
  });

  const follows = useQuery({
    queryKey: ["follow-counts", playerId],
    enabled: Boolean(playerId),
    queryFn: () => fetchFollowCounts(playerId),
  });

  const matches = useQuery({
    queryKey: ["matches", playerId],
    enabled: Boolean(playerId),
    queryFn: () => fetchMatches(playerId!),
  });

  const posts = useQuery({
    queryKey: ["posts", "author", playerId],
    enabled: Boolean(playerId),
    queryFn: () => fetchPostsByAuthor(playerId!),
  });

  const following = useQuery({
    queryKey: ["follow", user?.id, playerId],
    enabled: Boolean(user && playerId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", user!.id)
        .eq("following_id", playerId!)
        .maybeSingle();

      if (error) throw error;
      return Boolean(data);
    },
  });

  const follow = useMutation({
    mutationFn: async () => {
      if (!user || !playerId) {
        throw new Error("Entre na sua conta para seguir este jogador.");
      }

      if (following.data) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", user.id)
          .eq("following_id", playerId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("follows").insert({
          follower_id: user.id,
          following_id: playerId,
        });
        if (error) throw error;

        await notify({
          userId: playerId,
          actorId: user.id,
          type: "follow",
        });
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["follow"] });
      void qc.invalidateQueries({ queryKey: ["follow-counts", playerId] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  async function shareProfile() {
    const url = window.location.href;
    const name = profile.data?.full_name || `@${username}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${name} — Boleiros`,
          text: `Confira o perfil de ${name} no Boleiros!`,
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

  if (profile.isLoading) {
    return (
      <AppShell title="Jogador">
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AppShell>
    );
  }

  if (!profile.data) {
    return (
      <AppShell title="Jogador">
        <div className="px-6 py-24 text-center">
          <p className="font-display text-lg font-extrabold">
            Jogador não encontrado
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Não encontramos nenhum atleta com o usuário @{username}.
          </p>
          <Button asChild variant="soft" className="mt-5">
            <Link to="/buscar">Explorar jogadores</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const player = profile.data;
  const playerMatches = matches.data ?? [];
  const cardStats = aggregateStats(playerMatches);
  const location = splitLocation(player.city);
  const isSelf = user?.id === playerId;

  return (
    <AppShell
      title={`@${player.username}`}
      action={
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={() => void shareProfile()}
          aria-label="Compartilhar perfil"
        >
          <Share2 className="h-4 w-4" />
        </Button>
      }
    >
      <ProfileHeader
        profile={player}
        matches={playerMatches}
        teamName={team.data?.name}
        teamId={team.data?.id}
        followersCount={follows.data?.followers}
        followingCount={follows.data?.following}
        isOwnProfile={isSelf}
      >
        {!isSelf && (
          <Button
            variant={following.data ? "soft" : "hero"}
            size="lg"
            className="w-full"
            onClick={() => follow.mutate()}
            disabled={follow.isPending}
          >
            {follow.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : following.data ? (
              <UserCheck className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {following.data ? "Seguindo" : "Seguir jogador"}
          </Button>
        )}
      </ProfileHeader>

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
              Lances ({posts.data?.length ?? 0})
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
          <MatchHistoryList
            matches={playerMatches}
            isOwnProfile={isSelf}
            playerId={playerId}
          />
        </TabsContent>

        <TabsContent value="publicacoes" className="mt-4">
          {posts.data && posts.data.length > 0 ? (
            <div className="divide-y divide-border border-t border-border">
              {posts.data.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={user?.id}
                />
              ))}
            </div>
          ) : (
            <p className="px-6 py-12 text-center text-sm text-muted-foreground">
              Este jogador ainda não publicou lances.
            </p>
          )}
        </TabsContent>

        <TabsContent value="carta" className="mt-4">
          <ShareablePlayerCard
            fullName={player.full_name?.trim() || player.username || "Jogador"}
            username={player.username}
            avatarUrl={player.avatar_url}
            position={player.position}
            shirtNumber={player.shirt_number}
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
    </AppShell>
  );
}
