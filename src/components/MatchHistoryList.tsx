import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  CalendarDays,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Star,
  Target,
  Trash2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";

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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteMatch, updateMatch, type Match } from "@/lib/db";

const inputClass =
  "h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

export function MatchHistoryList({
  matches,
  isOwnProfile = false,
  playerId,
}: {
  matches: Match[];
  isOwnProfile?: boolean;
  playerId?: string;
}) {
  const qc = useQueryClient();
  const [matchToDelete, setMatchToDelete] = useState<Match | null>(null);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);

  const removeMutation = useMutation({
    mutationFn: async (matchId: string) => {
      if (!playerId) throw new Error("Usuário não identificado.");
      await deleteMatch({ matchId, playerId });
    },
    onSuccess: () => {
      setMatchToDelete(null);
      void qc.invalidateQueries({ queryKey: ["matches", playerId] });
      toast.success("Partida removida do histórico.");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Não foi possível excluir a partida.");
    },
  });

  const editMutation = useMutation({
    mutationFn: async (draft: Match) => {
      if (!playerId) throw new Error("Usuário não identificado.");
      if (!draft.opponent.trim()) throw new Error("Informe o adversário.");
      await updateMatch({
        matchId: draft.id,
        playerId,
        opponent: draft.opponent,
        match_date: draft.match_date,
        location: draft.location,
        result: draft.result,
        goals: draft.goals,
        assists: draft.assists,
        yellow_cards: draft.yellow_cards,
        red_cards: draft.red_cards,
        mvp: draft.mvp,
        rating: draft.rating,
      });
    },
    onSuccess: () => {
      setEditingMatch(null);
      void qc.invalidateQueries({ queryKey: ["matches", playerId] });
      toast.success("Partida atualizada!");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Não foi possível atualizar a partida.");
    },
  });

  if (matches.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
          <Trophy className="h-6 w-6" />
        </div>
        <h3 className="mt-4 font-display text-xl font-bold uppercase">
          Nenhuma partida registrada
        </h3>
        <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted-foreground">
          {isOwnProfile
            ? "Registre seus jogos para montar suas estatísticas, média de nota e evoluir seu Overall."
            : "Este jogador ainda não registrou partidas no Boleiros."}
        </p>
        {isOwnProfile && (
          <Button asChild variant="hero" size="lg" className="mt-5">
            <Link to="/partida/nova">
              <Plus className="h-4 w-4" />
              Registrar primeira partida
            </Link>
          </Button>
        )}
      </div>
    );
  }

  const staggerDelays = ["0ms", "40ms", "72ms", "98ms", "120ms"];

  return (
    <div className="space-y-3">
      {matches.map((match, index) => (
        <article
          key={match.id}
          style={
            index < staggerDelays.length
              ? ({ "--delay": staggerDelays[index] } as React.CSSProperties)
              : undefined
          }
          className={`card-interactive rounded-xl border border-border bg-card p-4 ${
            index < staggerDelays.length ? "animate-stagger-item" : ""
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-display text-xl font-bold uppercase text-foreground">
                  vs {match.opponent}
                </h3>
                {match.mvp && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-gold/15 px-2 py-0.5 text-[11px] font-extrabold text-gold">
                    <Award className="h-3 w-3" />
                    MVP
                  </span>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatMatchDate(match.match_date)}
                </span>
                {match.location && (
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{match.location}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {match.result && (
                <span className="rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1 font-display text-base font-extrabold text-primary tabular-nums">
                  {match.result}
                </span>
              )}

              {isOwnProfile && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditingMatch({ ...match })}
                    aria-label={`Editar partida contra ${match.opponent}`}
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatchToDelete(match)}
                    aria-label={`Excluir partida contra ${match.opponent}`}
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-foreground tabular-nums">
              <Target className="h-3.5 w-3.5 text-primary" />
              {match.goals} {match.goals === 1 ? "gol" : "gols"}
            </span>

            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1 text-foreground tabular-nums">
              {match.assists}{" "}
              {match.assists === 1 ? "assistência" : "assistências"}
            </span>

            {match.rating !== null && (
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-primary tabular-nums">
                <Star className="h-3.5 w-3.5 fill-primary" />
                Nota {Number(match.rating).toFixed(1)}
              </span>
            )}

            {match.yellow_cards > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-400/10 px-2.5 py-1 text-amber-400 tabular-nums">
                <span className="h-3 w-2 rounded-[2px] bg-amber-400" />
                {match.yellow_cards}
              </span>
            )}

            {match.red_cards > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-destructive/15 px-2.5 py-1 text-destructive tabular-nums">
                <span className="h-3 w-2 rounded-[2px] bg-destructive" />
                {match.red_cards}
              </span>
            )}
          </div>
        </article>
      ))}

      {/* Modal de edição de partida */}
      <Dialog
        open={Boolean(editingMatch)}
        onOpenChange={(open) => {
          if (!open) setEditingMatch(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold uppercase">
              Editar partida
            </DialogTitle>
          </DialogHeader>

          {editingMatch && (
            <form
              className="space-y-4 pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                editMutation.mutate(editingMatch);
              }}
            >
              <label className="block space-y-1">
                <span className="text-xs font-bold text-muted-foreground">
                  Adversário *
                </span>
                <input
                  required
                  maxLength={80}
                  className={inputClass}
                  value={editingMatch.opponent}
                  onChange={(e) =>
                    setEditingMatch({ ...editingMatch, opponent: e.target.value })
                  }
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-muted-foreground">
                    Data
                  </span>
                  <input
                    type="date"
                    className={inputClass}
                    value={editingMatch.match_date}
                    onChange={(e) =>
                      setEditingMatch({
                        ...editingMatch,
                        match_date: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-muted-foreground">
                    Placar
                  </span>
                  <input
                    maxLength={20}
                    placeholder="3x1"
                    className={inputClass}
                    value={editingMatch.result ?? ""}
                    onChange={(e) =>
                      setEditingMatch({ ...editingMatch, result: e.target.value })
                    }
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-muted-foreground">
                  Local
                </span>
                <input
                  maxLength={100}
                  className={inputClass}
                  value={editingMatch.location ?? ""}
                  onChange={(e) =>
                    setEditingMatch({ ...editingMatch, location: e.target.value })
                  }
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-muted-foreground">
                    Gols
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    className={inputClass}
                    value={editingMatch.goals}
                    onChange={(e) =>
                      setEditingMatch({
                        ...editingMatch,
                        goals: Number(e.target.value) || 0,
                      })
                    }
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-muted-foreground">
                    Assistências
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    className={inputClass}
                    value={editingMatch.assists}
                    onChange={(e) =>
                      setEditingMatch({
                        ...editingMatch,
                        assists: Number(e.target.value) || 0,
                      })
                    }
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-muted-foreground">
                    Amarelos
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={2}
                    className={inputClass}
                    value={editingMatch.yellow_cards}
                    onChange={(e) =>
                      setEditingMatch({
                        ...editingMatch,
                        yellow_cards: Number(e.target.value) || 0,
                      })
                    }
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-muted-foreground">
                    Vermelhos
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={1}
                    className={inputClass}
                    value={editingMatch.red_cards}
                    onChange={(e) =>
                      setEditingMatch({
                        ...editingMatch,
                        red_cards: Number(e.target.value) || 0,
                      })
                    }
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-muted-foreground">
                  Nota (0 a 10)
                </span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.5}
                  className={inputClass}
                  value={editingMatch.rating ?? ""}
                  onChange={(e) =>
                    setEditingMatch({
                      ...editingMatch,
                      rating:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                />
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={editingMatch.mvp}
                  onChange={(e) =>
                    setEditingMatch({ ...editingMatch, mvp: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span className="font-semibold">Craque da partida (MVP)</span>
              </label>

              <div className="flex gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="soft"
                  className="flex-1"
                  disabled={editMutation.isPending}
                  onClick={() => setEditingMatch(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="hero"
                  className="flex-1"
                  disabled={editMutation.isPending}
                >
                  {editMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Salvar
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão */}
      <AlertDialog
        open={Boolean(matchToDelete)}
        onOpenChange={(open) => {
          if (!open) setMatchToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir partida?</AlertDialogTitle>
            <AlertDialogDescription>
              A partida contra{" "}
              <strong className="text-foreground">
                {matchToDelete?.opponent}
              </strong>{" "}
              será removida permanentemente e suas estatísticas serão
              recalculadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={removeMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (matchToDelete) removeMutation.mutate(matchToDelete.id);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removeMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Excluir partida
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function formatMatchDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
