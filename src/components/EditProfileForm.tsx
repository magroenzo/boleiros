import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Camera, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { fetchTeams, PLAYER_POSITIONS, type Profile } from "@/lib/db";
import {
  deleteMedia,
  MAX_AVATAR_BYTES,
  uploadMedia,
  useSignedUrl,
  validateMediaFile,
} from "@/lib/media";
import { validateCleanText, validateUsernamePolicy } from "@/lib/moderation";

const fieldClass =
  "h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

export function EditProfileForm({
  profile,
  onCancel,
  onSaved,
}: {
  profile: Profile;
  onCancel: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const [form, setForm] = useState<Profile>(profile);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const { data: currentSignedAvatar } = useSignedUrl(form.avatar_url);
  const teamsQuery = useQuery({
    queryKey: ["teams", "list"],
    queryFn: fetchTeams,
  });

  useEffect(() => {
    setForm(profile);
    setAvatar(null);
  }, [profile]);

  useEffect(() => {
    if (!avatar) {
      setAvatarPreview(null);
      return;
    }

    const previewUrl = URL.createObjectURL(avatar);
    setAvatarPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [avatar]);

  function updateField<K extends keyof Profile>(field: K, value: Profile[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function optionalInt(value: string): number | null {
    if (value.trim() === "") return null;
    const num = Math.round(Number(value));
    return Number.isFinite(num) ? num : null;
  }

  function selectAvatar(selectedFile: File | undefined) {
    if (!selectedFile) {
      setAvatar(null);
      return;
    }

    const check = validateMediaFile(selectedFile, {
      allowVideo: false,
      maxBytes: MAX_AVATAR_BYTES,
    });

    if (!check.ok) {
      toast.error(check.error);
      return;
    }

    setAvatar(selectedFile);
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const username = normalizeUsername(form.username);
      const fullName = form.full_name?.trim() ?? "";
      const bio = form.bio?.trim() || null;
      const city = form.city?.trim() || null;
      const birthDate = form.birth_date || null;

      validateProfile({
        username,
        fullName,
        nickname: form.nickname?.trim() || null,
        bio,
        birthDate,
        heightCm: form.height_cm,
        weightKg: form.weight_kg,
        titles: form.titles,
      });

      const { data: existingUsername, error: usernameError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", username)
        .neq("id", profile.id)
        .maybeSingle();

      if (usernameError) throw usernameError;
      if (existingUsername) {
        throw new Error("Esse nome de usuário já está em uso.");
      }

      const previousAvatar = profile.avatar_url;
      let avatarPath = form.avatar_url;

      if (avatar) {
        avatarPath = await uploadMedia(profile.id, avatar, {
          allowVideo: false,
          maxBytes: MAX_AVATAR_BYTES,
        });
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          username,
          full_name: fullName,
          nickname: form.nickname?.trim() || null,
          shirt_number:
            form.shirt_number !== null && form.shirt_number !== undefined
              ? Math.max(1, Math.min(99, Math.round(form.shirt_number)))
              : null,
          team_id: form.team_id || null,
          city,
          birth_date: birthDate,
          height_cm:
            form.height_cm !== null ? Math.round(form.height_cm) : null,
          weight_kg:
            form.weight_kg !== null ? Math.round(form.weight_kg) : null,
          dominant_foot: form.dominant_foot || null,
          position: form.position || null,
          bio,
          titles: Math.max(0, Math.trunc(form.titles ?? 0)),
          avatar_url: avatarPath,
        })
        .eq("id", profile.id);

      if (error) throw error;

      if (avatar && previousAvatar && previousAvatar !== avatarPath) {
        await deleteMedia(previousAvatar);
      }
    },
    onSuccess: async () => {
      toast.success("Perfil atualizado com sucesso!");
      await onSaved();
    },
    onError: (error: unknown) => {
      console.error("Erro ao atualizar perfil:", error);
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível atualizar o perfil.",
      );
    },
  });

  const displayedAvatar = avatarPreview || currentSignedAvatar;
  const formChanged = hasProfileChanged(profile, form) || avatar !== null;

  return (
    <form
      className="space-y-5 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!formChanged) {
          toast.info("Nenhuma alteração foi feita.");
          return;
        }
        saveMutation.mutate();
      }}
    >
      <section className="rounded-3xl border border-border bg-card p-4">
        <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
          Foto do atleta
        </h2>

        <div className="mt-4 flex items-center gap-4">
          <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-primary/40 bg-muted">
            {displayedAvatar ? (
              <img
                src={displayedAvatar}
                alt="Foto de perfil"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-display text-xl font-extrabold text-muted-foreground">
                {(form.full_name || form.username || "?").trim().charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/8 px-4 py-3.5 text-sm font-bold text-primary transition-colors hover:bg-primary/15">
            <Camera className="h-4 w-4" />
            {avatar ? "Escolher outra foto" : "Alterar foto"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              disabled={saveMutation.isPending}
              onChange={(event) => {
                selectAvatar(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
        </div>

        {avatar && (
          <button
            type="button"
            className="mt-3 text-xs font-bold text-destructive hover:underline disabled:opacity-50"
            disabled={saveMutation.isPending}
            onClick={() => setAvatar(null)}
          >
            Cancelar troca da imagem
          </button>
        )}

        <p className="mt-3 text-xs text-muted-foreground">
          PNG, JPG ou WebP de até 5 MB.
        </p>
      </section>

      <section className="space-y-4 rounded-3xl border border-border bg-card p-4">
        <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
          Identidade
        </h2>

        <Field label="Nome completo">
          <input
            className={fieldClass}
            placeholder="Seu nome completo"
            required
            maxLength={80}
            autoComplete="name"
            disabled={saveMutation.isPending}
            value={form.full_name ?? ""}
            onChange={(e) => updateField("full_name", e.target.value)}
          />
        </Field>

        <Field
          label="Nome de usuário"
          helpText="Letras minúsculas, números, ponto ou underline."
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              @
            </span>
            <input
              className={`${fieldClass} pl-8`}
              placeholder="seuperfil"
              required
              minLength={3}
              maxLength={30}
              autoCapitalize="none"
              autoComplete="username"
              spellCheck={false}
              disabled={saveMutation.isPending}
              value={form.username}
              onChange={(e) =>
                updateField("username", normalizeUsernameInput(e.target.value))
              }
            />
          </div>
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Cidade">
            <input
              className={fieldClass}
              placeholder="Ex.: Porto Alegre - RS"
              maxLength={80}
              autoComplete="address-level2"
              disabled={saveMutation.isPending}
              value={form.city ?? ""}
              onChange={(e) => updateField("city", e.target.value)}
            />
          </Field>

          <Field label="Data de nascimento">
            <input
              type="date"
              className={fieldClass}
              max={getTodayDate()}
              disabled={saveMutation.isPending}
              value={form.birth_date ?? ""}
              onChange={(e) => updateField("birth_date", e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-3xl border border-border bg-card p-4">
        <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
          Dados esportivos
        </h2>

        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
          <Field label="Posição">
            <select
              className={fieldClass}
              disabled={saveMutation.isPending}
              value={form.position ?? ""}
              onChange={(e) => updateField("position", e.target.value)}
            >
              <option value="">Selecionar</option>
              {PLAYER_POSITIONS.map((position) => (
                <option key={position} value={position}>
                  {position}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Pé dominante">
            <select
              className={fieldClass}
              disabled={saveMutation.isPending}
              value={form.dominant_foot ?? ""}
              onChange={(e) => updateField("dominant_foot", e.target.value)}
            >
              <option value="">Selecionar</option>
              <option value="direito">Direito</option>
              <option value="esquerdo">Esquerdo</option>
              <option value="ambidestro">Ambidestro</option>
            </select>
          </Field>

          <Field label="Altura">
            <div className="relative">
              <input
                type="number"
                inputMode="numeric"
                className={`${fieldClass} pr-12`}
                placeholder="175"
                min={100}
                max={250}
                step={1}
                disabled={saveMutation.isPending}
                value={form.height_cm ?? ""}
                onChange={(e) =>
                  updateField("height_cm", optionalInt(e.target.value))
                }
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                cm
              </span>
            </div>
          </Field>

          <Field label="Peso">
            <div className="relative">
              <input
                type="number"
                inputMode="numeric"
                className={`${fieldClass} pr-12`}
                placeholder="72"
                min={30}
                max={250}
                step={1}
                disabled={saveMutation.isPending}
                value={form.weight_kg ?? ""}
                onChange={(e) =>
                  updateField("weight_kg", optionalInt(e.target.value))
                }
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                kg
              </span>
            </div>
          </Field>

          <Field label="Títulos conquistados">
            <input
              type="number"
              inputMode="numeric"
              className={fieldClass}
              placeholder="0"
              min={0}
              max={999}
              step={1}
              disabled={saveMutation.isPending}
              value={form.titles ?? ""}
              onChange={(e) =>
                updateField("titles", optionalInt(e.target.value) ?? 0)
              }
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Apelido em campo (opcional)">
            <input
              className={fieldClass}
              placeholder="Ex.: Canhotinha, Paredão..."
              maxLength={30}
              disabled={saveMutation.isPending}
              value={form.nickname ?? ""}
              onChange={(e) => updateField("nickname", e.target.value)}
            />
          </Field>

          <Field label="Número da camisa (1 a 99)">
            <input
              type="number"
              inputMode="numeric"
              className={fieldClass}
              placeholder="10"
              min={1}
              max={99}
              step={1}
              disabled={saveMutation.isPending}
              value={form.shirt_number ?? ""}
              onChange={(e) =>
                updateField("shirt_number", optionalInt(e.target.value))
              }
            />
          </Field>
        </div>

        <Field label="Time atual (opcional)">
          <div className="flex gap-2">
            <select
              className={fieldClass}
              disabled={saveMutation.isPending}
              value={form.team_id ?? ""}
              onChange={(e) => updateField("team_id", e.target.value || null)}
            >
              <option value="">Sem time vinculado</option>
              {teamsQuery.data?.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                  {team.city ? ` (${team.city})` : ""}
                </option>
              ))}
            </select>
            <Button
              asChild
              type="button"
              variant="outline"
              size="icon"
              title="Criar novo time"
              className="h-12 w-12 shrink-0"
            >
              <Link to="/time/novo" aria-label="Criar novo time">
                <Plus className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Field>

        <Field label="Biografia">
          <textarea
            rows={4}
            className="w-full resize-none rounded-2xl border border-border bg-background p-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            placeholder="Conte seu estilo de jogo, times onde atua e objetivos..."
            maxLength={160}
            disabled={saveMutation.isPending}
            value={form.bio ?? ""}
            onChange={(e) => updateField("bio", e.target.value)}
          />
          <p className="mt-1 text-right text-xs text-muted-foreground">
            {form.bio?.length ?? 0}/160
          </p>
        </Field>
      </section>

      <div className="sticky bottom-20 z-20 flex gap-3 rounded-2xl border border-border bg-background/95 p-3 shadow-lift backdrop-blur lg:bottom-4">
        <Button
          type="button"
          variant="soft"
          size="lg"
          className="flex-1"
          disabled={saveMutation.isPending}
          onClick={onCancel}
        >
          Cancelar
        </Button>

        <Button
          type="submit"
          variant="hero"
          size="lg"
          className="flex-1"
          disabled={saveMutation.isPending || !formChanged}
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : (
            "Salvar alterações"
          )}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  helpText,
  children,
}: {
  label: string;
  helpText?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-muted-foreground">
        {label}
      </span>
      {children}
      {helpText && (
        <span className="mt-1.5 block text-xs text-muted-foreground">
          {helpText}
        </span>
      )}
    </label>
  );
}

function validateProfile(params: {
  username: string;
  fullName: string;
  nickname: string | null;
  bio: string | null;
  birthDate: string | null;
  heightCm: number | null;
  weightKg: number | null;
  titles: number;
}) {
  if (params.username.length < 3 || params.username.length > 30) {
    throw new Error("O nome de usuário deve ter entre 3 e 30 caracteres.");
  }
  if (!/^[a-z0-9._]+$/.test(params.username)) {
    throw new Error("Use apenas letras, números, ponto ou underline.");
  }
  validateUsernamePolicy(params.username);

  if (!params.fullName || params.fullName.length > 80) {
    throw new Error("Informe um nome completo válido (até 80 caracteres).");
  }
  validateCleanText(params.fullName, "nome completo");
  validateCleanText(params.nickname, "apelido");
  if (params.birthDate && params.birthDate > getTodayDate()) {
    throw new Error("A data de nascimento não pode estar no futuro.");
  }
  if (
    params.heightCm !== null &&
    (params.heightCm < 100 || params.heightCm > 250)
  ) {
    throw new Error("Informe uma altura entre 100 e 250 cm.");
  }
  if (
    params.weightKg !== null &&
    (params.weightKg < 30 || params.weightKg > 250)
  ) {
    throw new Error("Informe um peso entre 30 e 250 kg.");
  }
  if (params.titles < 0 || params.titles > 999) {
    throw new Error("Informe uma quantidade de títulos entre 0 e 999.");
  }
  if (params.bio && params.bio.length > 160) {
    throw new Error("A biografia pode ter no máximo 160 caracteres.");
  }
}

function normalizeUsername(username: string) {
  return username.trim().toLowerCase().replace(/^@+/, "").replace(/\s+/g, "_");
}

function normalizeUsernameInput(username: string) {
  return username
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9._]/g, "");
}

function hasProfileChanged(original: Profile, current: Profile) {
  return (
    original.username !== current.username ||
    original.full_name !== current.full_name ||
    (original.nickname ?? "") !== (current.nickname ?? "") ||
    (original.shirt_number ?? null) !== (current.shirt_number ?? null) ||
    (original.team_id ?? null) !== (current.team_id ?? null) ||
    original.city !== current.city ||
    original.birth_date !== current.birth_date ||
    original.height_cm !== current.height_cm ||
    original.weight_kg !== current.weight_kg ||
    original.dominant_foot !== current.dominant_foot ||
    original.position !== current.position ||
    original.bio !== current.bio ||
    original.titles !== current.titles
  );
}

function getTodayDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().split("T")[0];
}
