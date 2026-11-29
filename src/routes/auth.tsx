import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";

import heroImage from "@/assets/auth-hero.jpg";
import { BoleirosLogo } from "@/components/BoleirosLogo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { translateAuthError, useAuth } from "@/lib/auth";
import {
  MIN_PASSWORD_LENGTH,
  validateCleanText,
  validatePassword,
} from "@/lib/moderation";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar no Boleiros" },
      {
        name: "description",
        content:
          "Crie sua conta no Boleiros e comece a registrar seus gols, assistências e partidas.",
      },
      { property: "og:title", content: "Entrar no Boleiros" },
      {
        property: "og:description",
        content:
          "Crie sua conta e comece a registrar seus gols, assistências e partidas.",
      },
    ],
  }),
  component: AuthPage,
});

type AuthMode = "login" | "signup" | "reset";

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      void navigate({ to: "/", replace: true });
    }
  }, [authLoading, user, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      toast.error("Informe seu e-mail.");
      return;
    }

    if (mode === "reset") {
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        });
        if (error) throw error;
        toast.success(
          "Enviamos um link de recuperação para o seu e-mail. Confira sua caixa de entrada.",
        );
        setMode("login");
      } catch (err) {
        toast.error(
          translateAuthError(err, "Não foi possível enviar o e-mail de recuperação."),
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "signup") {
      if (fullName.trim().length < 2) {
        toast.error("Informe seu nome completo.");
        return;
      }
      try {
        validateCleanText(fullName, "nome completo");
        validatePassword(password);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Dados inválidos.");
        return;
      }
      if (password !== confirmPassword) {
        toast.error("As senhas não coincidem.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (error) throw error;

        if (!data.session) {
          toast.success(
            "Conta criada! Confira seu e-mail para confirmar o cadastro.",
          );
          setMode("login");
          setPassword("");
          setConfirmPassword("");
          return;
        }

        toast.success("Conta criada! Bem-vindo ao Boleiros.");
        void navigate({ to: "/" });
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) throw error;

      void navigate({ to: "/" });
    } catch (err) {
      toast.error(
        translateAuthError(
          err,
          mode === "signup"
            ? "Não foi possível criar a conta."
            : "Não foi possível entrar.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google") {
    setOauthLoading(provider);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (err) {
      toast.error(
        translateAuthError(err, "Não foi possível iniciar o login social."),
      );
      setOauthLoading(null);
    }
  }

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-card px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

  return (
    <div className="relative grid min-h-[100svh] bg-background lg:grid-cols-2">
      {/* Painel fotográfico lateral (desktop) */}
      <div className="relative hidden overflow-hidden border-r border-border lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img
          src={heroImage}
          alt="Jogador comemorando gol em campo iluminado"
          width={1080}
          height={1440}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-background/25" />

        <Link
          to="/"
          className="relative z-10 inline-flex w-fit items-center"
          aria-label="Página inicial do Boleiros"
        >
          <BoleirosLogo size="md" showTagline />
        </Link>

        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="font-display text-5xl font-extrabold uppercase leading-[0.95] text-foreground">
            Cada partida conta. Construa sua carreira em campo.
          </h2>
          <p className="text-sm leading-relaxed text-foreground/80">
            Registre gols, assistências, notas e MVPs. Compartilhe sua carta
            oficial e conecte-se com atletas e times da sua região.
          </p>
        </div>
      </div>

      {/* Formulário */}
      <div className="relative flex flex-col justify-center px-6 py-10 sm:px-10">
        <div className="relative mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/" aria-label="Boleiros">
              <BoleirosLogo size="sm" />
            </Link>
          </div>

          <div className="mb-6">
            {mode === "reset" && (
              <button
                type="button"
                onClick={() => setMode("login")}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar ao login
              </button>
            )}

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground">
              {mode === "login"
                ? "Entrar na sua conta"
                : mode === "signup"
                  ? "Criar perfil de atleta"
                  : "Recuperar senha"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {mode === "login"
                ? "Acesse seu perfil esportivo, estatísticas e o feed da comunidade."
                : mode === "signup"
                  ? "Cadastre-se gratuitamente e comece a registrar suas partidas."
                  : "Informe o e-mail da sua conta para receber o link de redefinição."}
            </p>
          </div>

          {mode !== "reset" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="xl"
                disabled={Boolean(oauthLoading) || loading}
                onClick={() => void handleOAuth("google")}
                className="border-border bg-card hover:bg-muted"
              >
                {oauthLoading === "google" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4 text-primary" />
                )}
                Continuar com Google
              </Button>

              <div className="my-6 flex items-center gap-3 text-xs font-medium text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                ou com e-mail
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-muted-foreground">
                  Nome completo
                </span>
                <div className="relative">
                  <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    disabled={loading}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome em campo"
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-muted-foreground">
                E-mail
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className={inputClass}
              />
            </label>

            {mode !== "reset" && (
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">
                    Senha
                  </span>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => setMode("reset")}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    disabled={loading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ocultar senha" : "Ver senha"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </label>
            )}

            {mode === "signup" && (
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-muted-foreground">
                  Confirmar senha
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  disabled={loading}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita sua senha"
                  className={inputClass}
                />
              </label>
            )}

            <Button
              type="submit"
              variant="hero"
              size="xl"
              disabled={loading || Boolean(oauthLoading)}
              className="mt-2"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "reset" ? (
                <KeyRound className="h-4 w-4" />
              ) : null}
              {mode === "login"
                ? "Entrar no Boleiros"
                : mode === "signup"
                  ? "Criar minha conta"
                  : "Enviar link de recuperação"}
            </Button>
          </form>

          {mode !== "reset" && (
            <div className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "login" ? (
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className="hover:text-foreground"
                >
                  Ainda não tem conta?{" "}
                  <span className="font-bold text-primary">Cadastre-se</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="hover:text-foreground"
                >
                  Já tem conta?{" "}
                  <span className="font-bold text-primary">Entrar</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
