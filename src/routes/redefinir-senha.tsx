import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { translateAuthError } from "@/lib/auth";
import { MIN_PASSWORD_LENGTH, validatePassword } from "@/lib/moderation";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => ({
    meta: [{ title: "Redefinir senha — Boleiros" }],
  }),
  component: RedefinirSenhaPage,
});

function RedefinirSenhaPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();

    try {
      validatePassword(password);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Senha inválida.");
      return;
    }

    if (password !== confirm) {
      toast.error("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      toast.success("Senha atualizada com sucesso!");
      void navigate({ to: "/", replace: true });
    } catch (err) {
      toast.error(
        translateAuthError(
          err,
          "Não foi possível redefinir a senha. Solicite um novo link.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-primary">
            <KeyRound className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold">
            Definir nova senha
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Escolha uma senha forte para proteger sua conta no Boleiros.
          </p>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-muted-foreground">
              Nova senha
            </span>
            <input
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
              className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-muted-foreground">
              Confirmar nova senha
            </span>
            <input
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              disabled={loading}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repita a nova senha"
              className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <Button type="submit" variant="hero" size="xl" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar nova senha
          </Button>
        </form>

        <div className="mt-5 text-center">
          <Link
            to="/auth"
            className="text-xs font-semibold text-muted-foreground hover:text-primary"
          >
            Voltar para o login
          </Link>
        </div>
      </div>
    </div>
  );
}
