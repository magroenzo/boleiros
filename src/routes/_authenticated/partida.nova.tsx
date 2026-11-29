import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Camera,
  Loader2,
  Minus,
  Plus,
  Star,
  Trash2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { MAX_MEDIA_BYTES, uploadMedia, validateMediaFile } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/partida/nova")({
  head: () => ({
    meta: [
      { title: "Registrar partida — Boleiros" },
      {
        name: "description",
        content:
          "Cadastre adversário, placar, gols, assistências, nota e MVP da sua partida.",
      },
      { property: "og:title", content: "Registrar partida — Boleiros" },
      {
        property: "og:description",
        content:
          "Cadastre adversário, placar, gols, assistências, nota e MVP da sua partida.",
      },
    ],
  }),
  component: NovaPartida,
});

const fieldClass =
  "h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

function NovaPartida() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    opponent: "",
    match_date: new Date().toISOString().slice(0, 10),
    location: "",
    result: "",
    goals: 0,
    assists: 0,
    yellow_cards: 0,
    red_cards: 0,
    mvp: false,
    rating: 7.5,
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function onSelectFile(selected?: File) {
    if (!selected) return;
    const check = validateMediaFile(selected, {
      allowVideo: true,
      maxBytes: MAX_MEDIA_BYTES,
    });
    if (!check.ok) {
      toast.error(check.error);
      return;
    }
    setFile(selected);
  }

  function stepStat(
    field: "goals" | "assists" | "yellow_cards" | "red_cards",
    delta: number,
    max: number,
  ) {
    setForm((prev) => ({
      ...prev,
      [field]: Math.max(0, Math.min(max, prev[field] + delta)),
    }));
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Faça login para registrar uma partida.");
      const opponent = form.opponent.trim();
      if (!opponent) {
        throw new Error("Informe o nome do adversário.");
      }

      const payload = {
        player_id: user.id,
        opponent,
        match_date: form.match_date,
        location: form.location.trim() || null,
        result: form.result.trim() || null,
        goals: Math.max(0, Math.min(50, Math.trunc(form.goals))),
        assists: Math.max(0, Math.min(50, Math.trunc(form.assists))),
        yellow_cards: Math.max(0, Math.min(2, Math.trunc(form.yellow_cards))),
        red_cards: Math.max(0, Math.min(1, Math.trunc(form.red_cards))),
        mvp: form.mvp,
        rating: Math.max(0, Math.min(10, Number(form.rating))),
      };

      const { data, error } = await supabase
        .from("matches")
        .insert(payload)
        .select("id")
        .single();
      if (error) throw error;

      let mediaPath: string | null = null;
      let mediaType = "text";
      if (file) {
        mediaPath = await uploadMedia(user.id, file, {
          allowVideo: true,
          maxBytes: MAX_MEDIA_BYTES,
        });
        mediaType = file.type.startsWith("video/") ? "video" : "image";
      }

      const mvpTag = payload.mvp ? " · MVP da partida" : "";
      const { error: postError } = await supabase.from("posts").insert({
        author_id: user.id,
        match_id: data.id,
        media_url: mediaPath,
        media_type: mediaType,
        city: payload.location,
        caption: `Partida contra ${payload.opponent}${payload.result ? ` (${payload.result})` : ""} · ${payload.goals} gol(s), ${payload.assists} assistência(s) · Nota ${payload.rating.toFixed(1)}${mvpTag}`,
      });
      if (postError) throw postError;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["matches"] }),
        qc.invalidateQueries({ queryKey: ["posts"] }),
      ]);
      toast.success("Partida registrada e publicada no feed!");
      void navigate({ to: "/perfil" });
    },
    onError: (e: Error) => toast.error(e.message || "Erro ao salvar partida."),
  });

  return (
    <AppShell title="Registrar partida">
      <form
        className="space-y-5 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <section className="space-y-4 rounded-3xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Dados do jogo
            </h2>
          </div>

          <Labeled label="Adversário *">
            <input
              required
              maxLength={80}
              disabled={save.isPending}
              className={fieldClass}
              placeholder="Ex.: Amigos do Futsal"
              value={form.opponent}
              onChange={(e) => setForm({ ...form, opponent: e.target.value })}
            />
          </Labeled>

          <div className="grid grid-cols-2 gap-3">
            <Labeled label="Data">
              <input
                type="date"
                disabled={save.isPending}
                className={fieldClass}
                value={form.match_date}
                onChange={(e) =>
                  setForm({ ...form, match_date: e.target.value })
                }
              />
            </Labeled>

            <Labeled label="Placar">
              <input
                maxLength={20}
                disabled={save.isPending}
                className={fieldClass}
                placeholder="Ex.: 3x1"
                value={form.result}
                onChange={(e) => setForm({ ...form, result: e.target.value })}
              />
            </Labeled>
          </div>

          <Labeled label="Local / Quadra / Campo">
            <input
              maxLength={100}
              disabled={save.isPending}
              className={fieldClass}
              placeholder="Ex.: Arena Central"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Labeled>
        </section>

        <section className="space-y-4 rounded-3xl border border-border bg-card p-4">
          <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Seu desempenho
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <StatStepper
              label="Gols"
              value={form.goals}
              disabled={save.isPending}
              onDecrease={() => stepStat("goals", -1, 50)}
              onIncrease={() => stepStat("goals", 1, 50)}
            />
            <StatStepper
              label="Assistências"
              value={form.assists}
              disabled={save.isPending}
              onDecrease={() => stepStat("assists", -1, 50)}
              onIncrease={() => stepStat("assists", 1, 50)}
            />
            <StatStepper
              label="Cartão amarelo"
              value={form.yellow_cards}
              disabled={save.isPending}
              onDecrease={() => stepStat("yellow_cards", -1, 2)}
              onIncrease={() => stepStat("yellow_cards", 1, 2)}
            />
            <StatStepper
              label="Cartão vermelho"
              value={form.red_cards}
              disabled={save.isPending}
              onDecrease={() => stepStat("red_cards", -1, 1)}
              onIncrease={() => stepStat("red_cards", 1, 1)}
            />
          </div>

          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Sua nota na partida
              </span>
              <span className="inline-flex items-center gap-1 font-display text-xl font-black text-primary tabular-nums">
                <Star className="h-4 w-4 fill-primary" />
                {form.rating.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              disabled={save.isPending}
              value={form.rating}
              onChange={(e) =>
                setForm({ ...form, rating: Number(e.target.value) })
              }
              className="mt-3 w-full accent-[var(--primary)]"
            />
            <div className="mt-1 flex justify-between text-[10px] font-semibold text-muted-foreground">
              <span>0.0</span>
              <span>5.0</span>
              <span>10.0</span>
            </div>
          </div>

          <button
            type="button"
            disabled={save.isPending}
            onClick={() => setForm((prev) => ({ ...prev, mvp: !prev.mvp }))}
            aria-pressed={form.mvp}
            className={cn(
              "flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-all",
              form.mvp
                ? "border-gold/50 bg-gold/12 text-gold"
                : "border-border bg-background text-foreground hover:border-gold/30",
            )}
          >
            <span className="flex items-center gap-3">
              <Award
                className={cn(
                  "h-5 w-5",
                  form.mvp ? "text-gold" : "text-muted-foreground",
                )}
              />
              <span>
                <span className="block text-sm font-extrabold">
                  Craque da partida (MVP)
                </span>
                <span className="block text-xs text-muted-foreground">
                  Marque se você foi eleito o destaque do jogo
                </span>
              </span>
            </span>

            <span
              className={cn(
                "grid h-6 w-11 items-center rounded-full p-1 transition-colors",
                form.mvp ? "bg-gold" : "bg-muted",
              )}
            >
              <span
                className={cn(
                  "h-4 w-4 rounded-full bg-background transition-transform",
                  form.mvp && "translate-x-5",
                )}
              />
            </span>
          </button>
        </section>

        <section className="rounded-3xl border border-border bg-card p-4">
          <h2 className="mb-3 font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Foto ou vídeo da partida (opcional)
          </h2>

          {preview ? (
            <div className="relative overflow-hidden rounded-2xl bg-black">
              {file?.type.startsWith("video/") ? (
                <video
                  src={preview}
                  controls
                  playsInline
                  className="aspect-[4/3] w-full object-contain"
                />
              ) : (
                <img
                  src={preview}
                  alt="Prévia da partida"
                  className="aspect-[4/3] w-full object-contain"
                />
              )}
              <button
                type="button"
                onClick={() => setFile(null)}
                aria-label="Remover mídia"
                className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white hover:bg-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/35 bg-primary/5 px-4 py-5 text-sm font-bold text-primary transition-colors hover:bg-primary/10">
              <Camera className="h-4 w-4" />
              Adicionar foto ou vídeo (até 50 MB)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                className="hidden"
                disabled={save.isPending}
                onChange={(e) => {
                  onSelectFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </section>

        <Button
          type="submit"
          variant="hero"
          size="xl"
          disabled={save.isPending || !form.opponent.trim()}
        >
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Salvar partida
        </Button>
      </form>
    </AppShell>
  );
}

function StatStepper({
  label,
  value,
  disabled,
  onDecrease,
  onIncrease,
}: {
  label: string;
  value: number;
  disabled?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-background p-3">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="mt-2.5 flex items-center justify-between">
        <button
          type="button"
          disabled={disabled || value === 0}
          onClick={onDecrease}
          aria-label={`Diminuir ${label}`}
          className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card transition-colors hover:bg-muted disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="font-display text-2xl font-black tabular-nums">
          {value}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={onIncrease}
          aria-label={`Aumentar ${label}`}
          className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground transition-all hover:brightness-110 active:scale-95 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Labeled({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
