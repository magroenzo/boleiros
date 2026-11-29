import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Award, Download, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";

import { TiltCard3D } from "@/components/TiltCard3D";
import { Button } from "@/components/ui/button";
import { formatPositionShort } from "@/lib/db";
import { useSignedUrl } from "@/lib/media";

type ShareablePlayerCardProps = {
  fullName: string;
  username?: string;
  avatarUrl?: string | null;
  position?: string | null;
  shirtNumber?: number | null;
  city?: string | null;
  state?: string | null;
  overall?: number;
  matches?: number;
  goals?: number;
  assists?: number;
  mvps?: number;
};

export function ShareablePlayerCard({
  fullName,
  username,
  avatarUrl,
  position,
  shirtNumber,
  city,
  state,
  overall = 70,
  matches = 0,
  goals = 0,
  assists = 0,
  mvps = 0,
}: ShareablePlayerCardProps) {
  const location = [city, state].filter(Boolean).join(" • ");
  const { data: resolvedAvatar } = useSignedUrl(avatarUrl);
  const shortPos = formatPositionShort(position);

  const cardRef = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);

  async function handleShareCard() {
    if (!cardRef.current) return;

    setSharing(true);

    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });

      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const fileName = `${username || "jogador"}-boleiros.png`;

      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `${fullName} — Boleiros`,
          text: `Confira minha carta oficial no Boleiros!`,
          files: [file],
        });
        return;
      }

      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = fileName;
      link.click();

      toast.success("Carta oficial salva com sucesso!");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      console.error(error);
      toast.error("Não foi possível gerar a carta do jogador.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="flex justify-center px-4 py-2">
      <div className="w-full max-w-[390px]">
        <TiltCard3D
          disabled={sharing}
          maxTilt={8}
          className="animate-lead rounded-2xl"
        >
          <div
            ref={cardRef}
            id="shareable-player-card"
            className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-emerald-400/30 bg-[#0d1210] text-white"
          >
            {/* Moldura editorial sutil */}
            <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/[0.07]" />

            <div className="relative z-10 flex h-full flex-col p-6">
              <header className="flex items-start justify-between">
                <div>
                  <p className="font-display text-lg font-extrabold uppercase tracking-[0.18em] text-emerald-400">
                    Boleiros<span className="text-white">.</span>
                  </p>
                  <p className="text-[11px] font-medium text-zinc-400">
                    Carta Oficial do Atleta
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-400 px-3 py-1.5 text-center text-[#091510]">
                  <p className="font-display text-4xl font-extrabold leading-none tabular-nums">
                    {overall}
                  </p>
                  <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-widest">
                    {shortPos}
                    {shirtNumber ? ` • #${shirtNumber}` : ""}
                  </p>
                </div>
              </header>

              <div className="mt-4 flex flex-1 items-center justify-center">
                <div className="relative">
                  {resolvedAvatar ? (
                    <img
                      src={resolvedAvatar}
                      alt={fullName}
                      crossOrigin="anonymous"
                      className="relative h-40 w-40 rounded-full border-2 border-emerald-400/70 object-cover sm:h-44 sm:w-44"
                    />
                  ) : (
                    <div className="relative grid h-40 w-40 place-items-center rounded-full border-2 border-emerald-400/70 bg-[#141c19] font-display text-6xl font-extrabold text-emerald-400 sm:h-44 sm:w-44">
                      {fullName.trim().charAt(0).toUpperCase() || "B"}
                    </div>
                  )}

                  {mvps > 0 && (
                    <span className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-md border border-amber-300/40 bg-[#0d1210] px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      <Award className="h-3.5 w-3.5" />
                      {mvps}x MVP
                    </span>
                  )}
                </div>
              </div>

            <section className="mt-3 text-center">
              <h2 className="truncate font-display text-2xl font-black uppercase tracking-tight">
                {fullName}
              </h2>

              {username && (
                <p className="mt-0.5 text-sm font-semibold text-emerald-400">
                  @{username}
                </p>
              )}

              {location && (
                <p className="mt-0.5 text-xs text-zinc-400">{location}</p>
              )}
            </section>

            <section className="mt-4 grid grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur">
              <PlayerStat label="Jogos" value={matches} />
              <PlayerStat label="Gols" value={goals} highlight />
              <PlayerStat label="Assist." value={assists} />
              <PlayerStat label="MVPs" value={mvps} gold />
            </section>

            <footer className="mt-3.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              <span>Futebol &amp; Futsal</span>
              <span>boleiros.app</span>
            </footer>
          </div>
          </div>
        </TiltCard3D>

        <Button
          type="button"
          variant="hero"
          size="xl"
          className="mt-4 w-full"
          onClick={() => void handleShareCard()}
          disabled={sharing}
        >
          {sharing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Gerando imagem...
            </>
          ) : (
            <>
              {typeof navigator !== "undefined" && "share" in navigator ? (
                <Share2 className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Compartilhar ou baixar carta
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function PlayerStat({
  label,
  value,
  highlight,
  gold,
}: {
  label: string;
  value: number;
  highlight?: boolean;
  gold?: boolean;
}) {
  return (
    <div className="text-center">
      <p
        className={`font-display text-xl font-black tabular-nums ${
          gold
            ? "text-amber-300"
            : highlight
              ? "text-emerald-400"
              : "text-white"
        }`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-400">
        {label}
      </p>
    </div>
  );
}
