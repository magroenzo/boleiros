import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Superfície 3D interativa para cartas esportivas e previews.
 * - Atualiza transform diretamente no elemento (zero re-render, zero CSS var no pai).
 * - Gated para ponteiro fino (mouse/trackpad) e respeita prefers-reduced-motion.
 */
export function TiltCard3D({
  children,
  className,
  maxTilt = 8,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  disabled?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  function canTilt() {
    if (disabled || typeof window === "undefined") return false;
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    return finePointer && !reduced;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!canTilt() || !frameRef.current) return;

    const rect = frameRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotateY = (px - 0.5) * maxTilt * 2;
    const rotateX = (0.5 - py) * maxTilt * 2;

    frameRef.current.style.transition = "transform 80ms linear";
    frameRef.current.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;

    if (glareRef.current) {
      glareRef.current.style.opacity = "1";
      glareRef.current.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.18), transparent 58%)`;
    }
  }

  function handlePointerLeave() {
    if (!frameRef.current) return;
    frameRef.current.style.transition =
      "transform 420ms var(--ease-out)";
    frameRef.current.style.transform =
      "perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";

    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  }

  return (
    <div
      ref={frameRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("relative will-change-transform", className)}
      style={{ transformStyle: "preserve-3d" }}
    >
      {children}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
