import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Emblema oficial do Boleiros: escudo esportivo grafite + verde gramado neon
 * com pentágono de bola e monograma B.
 */
export function BoleirosMark({
  className,
  size = 38,
}: {
  className?: string;
  size?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const pitchId = `b-pitch-${uid}`;
  const bgId = `b-bg-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0 drop-shadow-[0_8px_18px_rgba(34,229,139,0.28)]", className)}
    >
      <defs>
        <linearGradient
          id={pitchId}
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34F59A" />
          <stop offset="100%" stopColor="#0EA86B" />
        </linearGradient>
        <linearGradient
          id={bgId}
          x1="32"
          y1="6"
          x2="32"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#172922" />
          <stop offset="100%" stopColor="#0B1310" />
        </linearGradient>
      </defs>

      <path
        d="M32 4L54 11.5V30.5C54 44.8 44.6 54.8 32 60C19.4 54.8 10 44.8 10 30.5V11.5L32 4Z"
        fill={`url(#${bgId})`}
        stroke={`url(#${pitchId})`}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      <polygon
        points="32,11 36.8,14.5 35,19.8 29,19.8 27.2,14.5"
        fill={`url(#${pitchId})`}
        opacity="0.92"
      />

      <path
        d="M22.5 24.5H34.2C39.2 24.5 42.3 26.8 42.3 30.6C42.3 33.1 40.9 35 38.4 35.9C41.4 36.8 43.2 39 43.2 42.1C43.2 46.5 39.7 49.2 34 49.2H22.5V24.5ZM28.5 34H33.3C35.2 34 36.4 33 36.4 31.4C36.4 29.8 35.2 28.9 33.3 28.9H28.5V34ZM28.5 44.7H33.8C35.9 44.7 37.2 43.7 37.2 41.8C37.2 40 35.9 39 33.8 39H28.5V44.7Z"
        fill="#F4FFF9"
      />

      <circle cx="46.5" cy="46.5" r="3" fill={`url(#${pitchId})`} />
    </svg>
  );
}

export function BoleirosLogo({
  size = "md",
  showTagline = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  const iconSize = size === "sm" ? 34 : size === "lg" ? 46 : 40;
  const textSize =
    size === "sm" ? "text-xl" : size === "lg" ? "text-2xl" : "text-[22px]";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BoleirosMark size={iconSize} />
      <span className="flex flex-col">
        <span
          className={cn(
            "font-display font-black leading-none tracking-tight text-foreground",
            textSize,
          )}
        >
          Boleiros<span className="text-primary">.</span>
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Futebol &amp; Futsal
          </span>
        )}
      </span>
    </span>
  );
}
