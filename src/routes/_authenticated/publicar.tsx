import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Film,
  ImagePlus,
  Loader2,
  MapPin,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchProfileById } from "@/lib/db";
import { MAX_MEDIA_BYTES, uploadMedia, validateMediaFile } from "@/lib/media";

export const Route = createFileRoute("/_authenticated/publicar")({
  head: () => ({
    meta: [
      { title: "Publicar lance — Boleiros" },
      {
        name: "description",
        content: "Publique fotos, vídeos e lances das suas partidas.",
      },
      { property: "og:title", content: "Publicar lance — Boleiros" },
      {
        property: "og:description",
        content: "Publique fotos, vídeos e lances das suas partidas.",
      },
    ],
  }),
  component: PublicarPage,
});

const MAX_CAPTION_LENGTH = 500;

function PublicarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const profile = useQuery({
    queryKey: ["profile", user?.id],
    enabled: Boolean(user),
    queryFn: () => fetchProfileById(user!.id),
  });

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const publish = useMutation({
    mutationFn: async () => {
      if (!user) {
        throw new Error("Você precisa entrar na sua conta para publicar.");
      }

      if (!caption.trim() && !file) {
        throw new Error("Adicione uma foto, um vídeo ou uma legenda.");
      }

      let mediaPath: string | null = null;
      let mediaType = "text";

      if (file) {
        mediaPath = await uploadMedia(user.id, file, {
          allowVideo: true,
          maxBytes: MAX_MEDIA_BYTES,
        });
        mediaType = file.type.startsWith("video/") ? "video" : "image";
      }

      const { error } = await supabase.from("posts").insert({
        author_id: user.id,
        caption: caption.trim() || null,
        media_url: mediaPath,
        media_type: mediaType,
        city: profile.data?.city ?? null,
      });

      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["posts"] });
      toast.success("Publicação enviada para o feed!");
      void navigate({ to: "/" });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Não foi possível publicar.");
    },
  });

  function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    const check = validateMediaFile(selectedFile, {
      allowVideo: true,
      maxBytes: MAX_MEDIA_BYTES,
    });

    if (!check.ok) {
      toast.error(check.error);
      event.target.value = "";
      return;
    }

    if (preview) URL.revokeObjectURL(preview);

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
  }

  function removeFile() {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const canPublish =
    Boolean(caption.trim() || file) &&
    caption.length <= MAX_CAPTION_LENGTH &&
    !publish.isPending;

  return (
    <AppShell title="Publicar lance">
      <div className="space-y-5 p-4">
        <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <div className="flex items-center gap-3 border-b border-border p-4">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/12 text-primary">
              <Camera className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-display text-base font-extrabold text-foreground">
                Compartilhe seu futebol
              </h2>
              <p className="text-xs text-muted-foreground">
                Mostre gols, defesas, dribles e bastidores do jogo.
              </p>
            </div>
          </div>

          <div className="p-4">
            {preview ? (
              <div className="relative overflow-hidden rounded-2xl bg-black">
                {file?.type.startsWith("video/") ? (
                  <video
                    src={preview}
                    className="aspect-[4/3] w-full object-contain"
                    controls
                    playsInline
                  />
                ) : (
                  <img
                    src={preview}
                    alt="Prévia da publicação"
                    className="aspect-[4/3] w-full object-contain"
                  />
                )}

                <button
                  type="button"
                  onClick={removeFile}
                  disabled={publish.isPending}
                  aria-label="Remover arquivo"
                  className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-destructive disabled:opacity-50"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={publish.isPending}
                className="group grid aspect-[4/3] w-full place-items-center rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center transition hover:border-primary hover:bg-primary/10 disabled:opacity-50"
              >
                <span className="flex flex-col items-center">
                  <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl gradient-pitch text-primary-foreground shadow-lift transition group-hover:scale-105">
                    <UploadCloud className="h-7 w-7" />
                  </span>

                  <strong className="font-display text-base font-extrabold text-foreground">
                    Escolher foto ou vídeo
                  </strong>

                  <span className="mt-1 text-xs text-muted-foreground">
                    JPG, PNG, WebP, MP4 ou MOV até 50 MB
                  </span>

                  <span className="mt-4 flex items-center gap-4 text-xs font-semibold text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <ImagePlus className="h-4 w-4 text-primary" />
                      Foto
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Film className="h-4 w-4 text-primary" />
                      Vídeo
                    </span>
                  </span>
                </span>
              </button>
            )}

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={onPick}
            />
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <label
              htmlFor="caption"
              className="font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground"
            >
              Legenda
            </label>

            <span
              className={`text-xs font-semibold tabular-nums ${
                caption.length > MAX_CAPTION_LENGTH
                  ? "text-destructive"
                  : "text-muted-foreground"
              }`}
            >
              {caption.length}/{MAX_CAPTION_LENGTH}
            </span>
          </div>

          <textarea
            id="caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            rows={4}
            maxLength={MAX_CAPTION_LENGTH + 1}
            disabled={publish.isPending}
            placeholder="Conte como foi o lance, marque seu time ou descreva a partida..."
            className="w-full resize-none rounded-2xl border border-border bg-background p-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />

          {caption.length > MAX_CAPTION_LENGTH && (
            <p className="mt-2 text-xs text-destructive">
              A legenda pode ter no máximo {MAX_CAPTION_LENGTH} caracteres.
            </p>
          )}
        </section>

        {profile.data?.city && (
          <section className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/12 text-primary">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">
                Localização da publicação
              </p>
              <p className="text-sm font-bold text-foreground">
                {profile.data.city}
              </p>
            </div>
          </section>
        )}

        <Button
          type="button"
          variant="hero"
          size="xl"
          className="w-full"
          disabled={!canPublish}
          onClick={() => publish.mutate()}
        >
          {publish.isPending ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Publicando...
            </>
          ) : (
            <>
              <UploadCloud className="h-5 w-5" />
              Publicar no Boleiros
            </>
          )}
        </Button>
      </div>
    </AppShell>
  );
}
