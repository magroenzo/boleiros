import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, Shield, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { MAX_AVATAR_BYTES, uploadMedia, validateMediaFile } from "@/lib/media";
import { validateCleanText } from "@/lib/moderation";

export const Route = createFileRoute("/_authenticated/time/novo")({
  head: () => ({
    meta: [
      { title: "Criar time — Boleiros" },
      {
        name: "description",
        content: "Cadastre seu time de futebol ou futsal amador no Boleiros.",
      },
    ],
  }),
  component: NovoTimePage,
});

const fieldClass =
  "h-12 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

function NovoTimePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [joinTeam, setJoinTeam] = useState(true);
  const [crestFile, setCrestFile] = useState<File | null>(null);
  const [crestPreview, setCrestPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!crestFile) {
      setCrestPreview(null);
      return;
    }
    const url = URL.createObjectURL(crestFile);
    setCrestPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [crestFile]);

  function onSelectCrest(file?: File) {
    if (!file) return;
    const check = validateMediaFile(file, {
      allowVideo: false,
      maxBytes: MAX_AVATAR_BYTES,
    });
    if (!check.ok) {
      toast.error(check.error);
      return;
    }
    setCrestFile(file);
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Entre na sua conta para criar um time.");
      const cleanName = name.trim();
      if (cleanName.length < 2) {
        throw new Error("Informe um nome válido para o time.");
      }
      validateCleanText(cleanName, "nome do time");

      let crestPath: string | null = null;
      if (crestFile) {
        crestPath = await uploadMedia(user.id, crestFile, {
          allowVideo: false,
          maxBytes: MAX_AVATAR_BYTES,
        });
      }

      const { data: team, error } = await supabase
        .from("teams")
        .insert({
          name: cleanName,
          city: city.trim() || null,
          crest_url: crestPath,
          created_by: user.id,
        })
        .select("id")
        .single();

      if (error) throw error;

      if (joinTeam && team?.id) {
        await Promise.all([
          supabase
            .from("profiles")
            .update({ team_id: team.id })
            .eq("id", user.id),
          supabase.from("team_members").upsert({
            team_id: team.id,
            profile_id: user.id,
            role: "capitão",
          }),
        ]);
      }

      return team.id;
    },
    onSuccess: async (teamId) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["teams"] }),
        qc.invalidateQueries({ queryKey: ["profile"] }),
        qc.invalidateQueries({ queryKey: ["search"] }),
      ]);
      toast.success("Time criado com sucesso!");
      void navigate({ to: "/time/$teamId", params: { teamId } });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Não foi possível criar o time.");
    },
  });

  return (
    <AppShell title="Criar time">
      <form
        className="space-y-5 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
      >
        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-4 flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <h2 className="font-display text-base font-bold uppercase tracking-wide">
              Escudo do time (opcional)
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-background">
              {crestPreview ? (
                <img
                  src={crestPreview}
                  alt="Prévia do escudo"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Shield className="h-7 w-7 text-muted-foreground" />
              )}
            </div>

            <div className="flex flex-1 flex-col gap-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-sm font-bold text-primary transition-colors hover:bg-primary/10">
                <Camera className="h-4 w-4" />
                {crestFile ? "Trocar escudo" : "Enviar escudo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={createMutation.isPending}
                  onChange={(e) => {
                    onSelectCrest(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>

              {crestFile && (
                <button
                  type="button"
                  onClick={() => setCrestFile(null)}
                  className="inline-flex items-center gap-1 self-start text-xs font-semibold text-destructive hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover imagem
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-base font-bold uppercase tracking-wide">
            Informações da equipe
          </h2>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-muted-foreground">
              Nome do time *
            </span>
            <input
              required
              minLength={2}
              maxLength={60}
              disabled={createMutation.isPending}
              className={fieldClass}
              placeholder="Ex.: Resenha FC"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-muted-foreground">
              Cidade
            </span>
            <input
              maxLength={80}
              disabled={createMutation.isPending}
              className={fieldClass}
              placeholder="Ex.: Porto Alegre - RS"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm">
            <input
              type="checkbox"
              checked={joinTeam}
              disabled={createMutation.isPending}
              onChange={(e) => setJoinTeam(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            <span className="font-semibold text-foreground">
              Definir como meu time atual no perfil
            </span>
          </label>
        </section>

        <Button
          type="submit"
          variant="hero"
          size="xl"
          disabled={createMutation.isPending || name.trim().length < 2}
        >
          {createMutation.isPending && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          Criar time
        </Button>
      </form>
    </AppShell>
  );
}
