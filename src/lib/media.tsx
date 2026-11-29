import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_MEDIA_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

export function validateMediaFile(
  file: File,
  options: { allowVideo?: boolean; maxBytes?: number } = {},
): { ok: true; kind: "image" | "video" } | { ok: false; error: string } {
  const { allowVideo = true, maxBytes = MAX_MEDIA_BYTES } = options;

  const isImage = (ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type);
  const isVideo =
    allowVideo && (ALLOWED_VIDEO_TYPES as readonly string[]).includes(file.type);

  if (!isImage && !isVideo) {
    return {
      ok: false,
      error: allowVideo
        ? "Formato inválido. Use JPG, PNG, WebP, GIF, MP4, WebM ou MOV."
        : "Formato inválido. Selecione uma imagem JPG, PNG ou WebP.",
    };
  }

  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `O arquivo pode ter no máximo ${maxMb} MB.`,
    };
  }

  return { ok: true, kind: isVideo ? "video" : "image" };
}

export async function uploadMedia(
  userId: string,
  file: File,
  options: { allowVideo?: boolean; maxBytes?: number } = {},
): Promise<string> {
  const validation = validateMediaFile(file, options);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const ext = MIME_TO_EXT[file.type] ?? "bin";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from("media").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });

  if (error) throw error;
  return path;
}

export async function deleteMedia(path?: string | null): Promise<void> {
  if (!path || isDirectUrl(path)) return;
  try {
    await supabase.storage.from("media").remove([path]);
  } catch {
    // Falha silenciosa ao limpar mídia antiga para não bloquear fluxo principal
  }
}

export function isDirectUrl(value?: string | null): boolean {
  if (!value) return false;
  return /^(https?:\/\/|blob:|data:)/i.test(value);
}

export function useSignedUrl(path?: string | null) {
  const direct = isDirectUrl(path);

  return useQuery({
    queryKey: ["signed-url", path],
    enabled: Boolean(path),
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      if (!path) return null;
      if (direct) return path;

      const { data, error } = await supabase.storage
        .from("media")
        .createSignedUrl(path, 60 * 60);

      if (error) throw error;
      return data.signedUrl;
    },
  });
}
