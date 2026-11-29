import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AtSign,
  Bell,
  CheckCheck,
  Flame,
  Loader2,
  MessageCircle,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { PlayerAvatar } from "@/components/SignedImage";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notificacoes")({
  head: () => ({
    meta: [
      { title: "Alertas — Boleiros" },
      {
        name: "description",
        content: "Curtidas, comentários, menções e novos seguidores.",
      },
      { property: "og:title", content: "Alertas — Boleiros" },
      {
        property: "og:description",
        content: "Curtidas, comentários, menções e novos seguidores.",
      },
    ],
  }),
  component: NotificacoesPage,
});

const icons: Record<string, typeof Flame> = {
  like: Flame,
  comment: MessageCircle,
  follow: UserPlus,
  mention: AtSign,
};

const labels: Record<string, string> = {
  like: "curtiu sua publicação",
  comment: "comentou na sua publicação",
  follow: "começou a seguir você",
  mention: "mencionou você",
};

function NotificacoesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ["notifications", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => fetchNotifications(user!.id),
  });

  const markOneMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      if (!user?.id) return;
      await markNotificationAsRead(notificationId, user.id);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) return;
      await markAllNotificationsAsRead(user.id);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Todas as notificações marcadas como lidas.");
    },
    onError: () => {
      toast.error("Não foi possível atualizar as notificações.");
    },
  });

  const hasUnread = Boolean(list.data?.some((n) => !n.read));

  return (
    <AppShell
      title="Alertas"
      action={
        hasUnread ? (
          <Button
            type="button"
            variant="soft"
            size="sm"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            {markAllMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5 text-primary" />
            )}
            Ler tudo
          </Button>
        ) : undefined
      }
    >
      {list.isLoading && (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      )}

      {list.isError && (
        <div className="px-6 py-20 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
          <p className="mt-3 font-display text-sm font-extrabold">
            Não foi possível carregar suas notificações
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void list.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </Button>
        </div>
      )}

      {!list.isLoading && !list.isError && list.data?.length === 0 && (
        <div className="grid place-items-center gap-3 px-6 py-24 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-card text-muted-foreground">
            <Bell className="h-7 w-7" />
          </div>
          <p className="font-display text-base font-extrabold">
            Nenhum alerta por enquanto
          </p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Publique um lance ou registre uma partida para movimentar o
            vestiário.
          </p>
        </div>
      )}

      {!list.isLoading && !list.isError && list.data && list.data.length > 0 && (
        <ul className="divide-y divide-border">
          {list.data.map((n) => {
            const Icon = icons[n.type] ?? Bell;
            const actorUsername = n.profiles?.username;

            const content = (
              <div
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-card/70",
                  !n.read && "bg-primary/[0.06]",
                )}
              >
                <div className="relative">
                  <PlayerAvatar
                    path={n.profiles?.avatar_url}
                    name={n.profiles?.full_name || actorUsername || "?"}
                    className="h-10 w-10"
                  />
                  {!n.read && (
                    <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-primary" />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-sm leading-snug">
                    <span className="font-extrabold">
                      {n.profiles?.full_name || actorUsername || "Alguém"}
                    </span>{" "}
                    <span className="text-muted-foreground">
                      {labels[n.type] ?? n.type}
                    </span>
                  </p>
                  {n.message && (
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      &ldquo;{n.message}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1">
                  <Icon className="h-4 w-4 text-primary" />
                  <time className="text-[10px] font-medium text-muted-foreground">
                    {formatDistanceToNow(new Date(n.created_at), {
                      locale: ptBR,
                    })}
                  </time>
                </div>
              </div>
            );

            return (
              <li key={n.id}>
                {actorUsername ? (
                  <Link
                    to="/jogador/$username"
                    params={{ username: actorUsername }}
                    onClick={() => {
                      if (!n.read) markOneMutation.mutate(n.id);
                    }}
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="w-full text-left"
                    onClick={() => {
                      if (!n.read) markOneMutation.mutate(n.id);
                    }}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
