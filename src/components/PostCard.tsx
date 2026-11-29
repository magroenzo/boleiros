import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  Flame,
  Loader2,
  MapPin,
  MessageCircle,
  MoreVertical,
  Send,
  Shield,
  Trash2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

import { PlayerAvatar, SignedImage } from "@/components/SignedImage";
import { VideoPlayer } from "@/components/VideoPlayer";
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
import { supabase } from "@/integrations/supabase/client";
import {
  createComment,
  deleteComment,
  fetchComments,
  notify,
  toggleLike,
  toggleSave,
  type FeedPost,
} from "@/lib/db";
import { deleteMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

export function PostCard({
  post,
  currentUserId,
}: {
  post: FeedPost;
  currentUserId?: string;
}) {
  const qc = useQueryClient();

  const [openComments, setOpenComments] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  const [likeBurstKey, setLikeBurstKey] = useState(0);
  const [confirmDeletePostOpen, setConfirmDeletePostOpen] = useState(false);
  const [commentIdToDelete, setCommentIdToDelete] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const liked =
    Boolean(currentUserId) &&
    post.post_likes.some((like) => like.user_id === currentUserId);

  const saved =
    Boolean(currentUserId) &&
    post.post_saves.some((save) => save.user_id === currentUserId);

  const isAuthor = Boolean(currentUserId) && currentUserId === post.author_id;

  function invalidatePosts() {
    return qc.invalidateQueries({ queryKey: ["posts"] });
  }

  const likeMutation = useMutation({
    mutationFn: async () => {
      if (!currentUserId) throw new Error("Entre na sua conta para curtir.");
      await toggleLike(post.id, currentUserId, liked);

      if (!liked && post.author_id !== currentUserId) {
        await notify({
          userId: post.author_id,
          actorId: currentUserId,
          type: "like",
          postId: post.id,
        });
      }
    },
    onSuccess: () => {
      void invalidatePosts();
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!currentUserId) throw new Error("Entre na sua conta para salvar.");
      await toggleSave(post.id, currentUserId, saved);
    },
    onSuccess: () => {
      void invalidatePosts();
      toast.success(saved ? "Removido dos salvos" : "Publicação salva");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!currentUserId || currentUserId !== post.author_id) {
        throw new Error("Você não tem permissão para excluir esta publicação.");
      }

      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", post.id)
        .eq("author_id", currentUserId);

      if (error) throw error;

      if (post.media_url) {
        await deleteMedia(post.media_url);
      }
    },
    onSuccess: () => {
      setOpenMenu(false);
      setConfirmDeletePostOpen(false);
      qc.removeQueries({ queryKey: ["comments", post.id] });
      void invalidatePosts();
      toast.success("Publicação excluída.");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const comments = useQuery({
    queryKey: ["comments", post.id],
    enabled: openComments,
    queryFn: () => fetchComments(post.id),
  });

  const commentMutation = useMutation({
    mutationFn: async () => {
      if (!currentUserId) throw new Error("Entre na sua conta para comentar.");
      const comment = draft.trim();
      if (!comment) throw new Error("Digite um comentário.");

      await createComment({
        postId: post.id,
        userId: currentUserId,
        content: comment,
      });

      if (post.author_id !== currentUserId) {
        await notify({
          userId: post.author_id,
          actorId: currentUserId,
          type: "comment",
          postId: post.id,
          message: comment,
        });
      }
    },
    onSuccess: () => {
      setDraft("");
      void qc.invalidateQueries({ queryKey: ["comments", post.id] });
      void invalidatePosts();
    },
    onError: (error: Error) => {
      toast.error(error.message || "Não foi possível publicar o comentário.");
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      if (!currentUserId) throw new Error("Entre para excluir comentários.");
      await deleteComment({ commentId, userId: currentUserId });
    },
    onSuccess: () => {
      setCommentIdToDelete(null);
      void qc.invalidateQueries({ queryKey: ["comments", post.id] });
      void invalidatePosts();
      toast.success("Comentário excluído.");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Não foi possível excluir o comentário.");
    },
  });

  async function share() {
    const username = post.profiles?.username;
    const url = username
      ? `${window.location.origin}/jogador/${username}`
      : window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Boleiros",
          text: post.caption ?? "Confira este lance no Boleiros.",
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    } catch {
      // Usuário cancelou
    }
  }

  return (
    <article className="overflow-hidden bg-background pb-4">
      <header className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5">
        {post.profiles?.username ? (
          <Link
            to="/jogador/$username"
            params={{ username: post.profiles.username }}
            aria-label={post.profiles.full_name || post.profiles.username}
          >
            <PlayerAvatar
              path={post.profiles.avatar_url}
              name={post.profiles.full_name || post.profiles.username}
              className="h-10 w-10 ring-2 ring-primary/35"
            />
          </Link>
        ) : (
          <PlayerAvatar
            path={post.profiles?.avatar_url}
            name="Jogador"
            className="h-10 w-10 ring-2 ring-primary/35"
          />
        )}

        <div className="min-w-0">
          {post.profiles?.username ? (
            <Link
              to="/jogador/$username"
              params={{ username: post.profiles.username }}
              className="block truncate text-sm font-extrabold hover:text-primary"
            >
              {post.profiles.full_name || post.profiles.username}
            </Link>
          ) : (
            <p className="truncate text-sm font-extrabold">Jogador</p>
          )}

          <p className="flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
            {post.city || post.profiles?.city ? (
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0 text-primary/80" />
                <span className="truncate">
                  {post.city || post.profiles?.city}
                </span>
              </span>
            ) : null}

            {post.team_name ? (
              <span className="inline-flex min-w-0 items-center gap-1">
                <Shield className="h-3 w-3 shrink-0 text-primary/80" />
                <span className="truncate">{post.team_name}</span>
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-1 justify-self-end">
          <time
            dateTime={post.created_at}
            className="text-[11px] font-medium text-muted-foreground"
          >
            {formatDistanceToNow(new Date(post.created_at), {
              locale: ptBR,
              addSuffix: false,
            })}
          </time>

          {isAuthor && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((value) => !value)}
                aria-label="Opções da publicação"
                aria-expanded={openMenu}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {openMenu && (
                <>
                  <button
                    type="button"
                    aria-label="Fechar menu"
                    onClick={() => setOpenMenu(false)}
                    className="fixed inset-0 z-10 cursor-default"
                  />

                  <div className="animate-popover-in absolute right-0 top-full z-20 mt-1 min-w-44 overflow-hidden rounded-2xl border border-border bg-popover p-1 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(false);
                        setConfirmDeletePostOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                      Excluir publicação
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {post.media_url && post.media_type === "image" && (
        <SignedImage
          path={post.media_url}
          alt={post.caption ?? "Publicação no Boleiros"}
          className="max-h-[70vh] w-full bg-muted object-cover"
        />
      )}

      {post.media_url && post.media_type === "video" && (
        <VideoPlayer path={post.media_url} />
      )}

      <div className="flex items-center gap-4 px-4 pt-3">
        <button
          type="button"
          onClick={() => {
            if (!liked) setLikeBurstKey((k) => k + 1);
            likeMutation.mutate();
          }}
          disabled={likeMutation.isPending}
          aria-label={liked ? "Remover aplauso" : "Curtir lance"}
          aria-pressed={liked}
          className={cn(
            "group flex items-center gap-1.5 rounded-full py-1 text-sm font-bold transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-95 disabled:opacity-60",
            liked ? "text-primary" : "text-foreground hover:text-primary",
          )}
        >
          <span
            className={cn(
              "relative grid h-8 w-8 place-items-center rounded-full transition-colors duration-150",
              liked
                ? "bg-primary/15 text-primary"
                : "group-hover:bg-primary/10",
            )}
          >
            {likeBurstKey > 0 && (
              <span
                key={likeBurstKey}
                aria-hidden="true"
                className="animate-like-ring pointer-events-none absolute inset-0 rounded-full border-2 border-primary"
              />
            )}
            <Flame
              className={cn(
                "h-5 w-5 transition-transform duration-150 ease-[var(--ease-out)] group-active:scale-110",
                liked && "fill-primary text-primary",
              )}
            />
          </span>
          <span className="tabular-nums">{post.post_likes.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenComments((value) => !value)}
          aria-label="Comentários"
          aria-expanded={openComments}
          className={cn(
            "flex items-center gap-1.5 rounded-full py-1 text-sm font-bold transition-colors",
            openComments
              ? "text-primary"
              : "text-foreground hover:text-primary",
          )}
        >
          <MessageCircle
            className={cn("h-5 w-5", openComments && "fill-primary/15")}
          />
          <span className="tabular-nums">{post.post_comments.length}</span>
        </button>

        <button
          type="button"
          onClick={() => void share()}
          aria-label="Compartilhar"
          className="grid h-8 w-8 place-items-center rounded-full text-foreground transition-colors hover:bg-muted hover:text-primary active:scale-95"
        >
          <Send className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          aria-label={saved ? "Remover dos salvos" : "Salvar publicação"}
          aria-pressed={saved}
          className="ml-auto grid h-8 w-8 place-items-center rounded-full text-foreground transition-colors hover:bg-muted hover:text-primary active:scale-95 disabled:opacity-60"
        >
          {saveMutation.isPending ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Bookmark
              className={cn("h-5 w-5", saved && "fill-primary text-primary")}
            />
          )}
        </button>
      </div>

      {post.post_likes.length > 0 && (
        <p className="px-4 pt-1 text-xs font-semibold text-muted-foreground">
          {post.post_likes.length === 1
            ? "1 boleiro curtiu este lance"
            : `${post.post_likes.length} boleiros curtiram este lance`}
        </p>
      )}

      {post.caption && (
        <p className="px-4 pt-2 text-sm leading-relaxed text-foreground/95">
          {post.profiles?.username ? (
            <Link
              to="/jogador/$username"
              params={{ username: post.profiles.username }}
              className="font-extrabold hover:text-primary"
            >
              {post.profiles.username}
            </Link>
          ) : (
            <span className="font-extrabold">Jogador</span>
          )}{" "}
          {post.caption}
        </p>
      )}

      {post.post_comments.length > 0 && !openComments && (
        <button
          type="button"
          onClick={() => setOpenComments(true)}
          className="px-4 pt-2 text-left text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          Ver{" "}
          {post.post_comments.length === 1
            ? "1 comentário"
            : `todos os ${post.post_comments.length} comentários`}
        </button>
      )}

      {openComments && (
        <div className="mt-3 space-y-3 border-t border-border/60 px-4 pt-3">
          {comments.isLoading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Carregando comentários...
            </div>
          )}

          {comments.isError && (
            <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-3">
              <p className="text-xs text-destructive">
                Não foi possível carregar os comentários.
              </p>
              <button
                type="button"
                onClick={() => void comments.refetch()}
                className="mt-1.5 text-xs font-bold text-primary"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {comments.data?.map((comment) => {
            const canDelete =
              Boolean(currentUserId) && comment.user_id === currentUserId;
            const username = comment.profiles?.username ?? "";

            return (
              <div key={comment.id} className="group flex items-start gap-2.5">
                {username ? (
                  <Link
                    to="/jogador/$username"
                    params={{ username }}
                    className="shrink-0"
                  >
                    <PlayerAvatar
                      path={comment.profiles?.avatar_url}
                      name={
                        comment.profiles?.full_name ||
                        comment.profiles?.username ||
                        "Jogador"
                      }
                      className="h-8 w-8 shrink-0"
                    />
                  </Link>
                ) : (
                  <PlayerAvatar
                    path={comment.profiles?.avatar_url}
                    name="Jogador"
                    className="h-8 w-8 shrink-0"
                  />
                )}

                <div className="min-w-0 flex-1 rounded-2xl bg-card px-3.5 py-2.5 border border-border/60">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {username ? (
                        <Link
                          to="/jogador/$username"
                          params={{ username }}
                          className="block truncate text-xs font-extrabold hover:text-primary"
                        >
                          {comment.profiles?.full_name ||
                            comment.profiles?.username}
                        </Link>
                      ) : (
                        <p className="truncate text-xs font-extrabold">
                          Jogador
                        </p>
                      )}
                      <p className="mt-0.5 break-words text-sm leading-relaxed">
                        {comment.content}
                      </p>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        aria-label="Excluir comentário"
                        onClick={() => setCommentIdToDelete(comment.id)}
                        className="shrink-0 rounded-full p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <time
                    dateTime={comment.created_at}
                    className="mt-1 block text-[10px] text-muted-foreground"
                  >
                    {formatDistanceToNow(new Date(comment.created_at), {
                      locale: ptBR,
                      addSuffix: true,
                    })}
                  </time>
                </div>
              </div>
            );
          })}

          {comments.data?.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Seja o primeiro a comentar este lance.
            </p>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim() && !commentMutation.isPending) {
                commentMutation.mutate();
              }
            }}
            className="flex items-center gap-2"
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Adicione um comentário..."
              maxLength={500}
              disabled={commentMutation.isPending}
              className="h-10 flex-1 rounded-full border border-border bg-card px-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Enviar comentário"
              disabled={!draft.trim() || commentMutation.isPending}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-all hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {commentMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>

          {draft.length > 400 && (
            <p className="text-right text-[10px] text-muted-foreground tabular-nums">
              {draft.length}/500
            </p>
          )}
        </div>
      )}

      {/* Confirmação de exclusão do post */}
      <AlertDialog
        open={confirmDeletePostOpen}
        onOpenChange={setConfirmDeletePostOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir publicação?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A publicação e seus comentários
              serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                deleteMutation.mutate();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de exclusão de comentário */}
      <AlertDialog
        open={Boolean(commentIdToDelete)}
        onOpenChange={(open) => {
          if (!open) setCommentIdToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir comentário?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover este comentário?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCommentMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteCommentMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (commentIdToDelete) {
                  deleteCommentMutation.mutate(commentIdToDelete);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteCommentMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
