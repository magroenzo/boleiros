/**
 * Filtro de moderação de nomes, apelidos, usernames e nomes de times.
 * Normaliza acentos, leetspeak (4->a, 3->e, 1->i, 0->o, 5->s, 7->t, @->a)
 * e repetições de caracteres para dificultar bypasses simples.
 */

const BLOCKED_WORDS = [
  // Palavrões e ofensas comuns em PT-BR
  "arrombado",
  "arrombada",
  "babaca",
  "bicha",
  "bixa",
  "boceta",
  "boquete",
  "bosta",
  "buceta",
  "burro",
  "cacete",
  "cagao",
  "caralho",
  "chupa",
  "corno",
  "cuzao",
  "cuzinho",
  "desgraca",
  "desgracado",
  "escroto",
  "escrota",
  "fdp",
  "filhodaputa",
  "foda",
  "fodase",
  "foder",
  "fodido",
  "fudido",
  "fuder",
  "gozar",
  "imbecil",
  "kct",
  "krl",
  "macaco",
  "merda",
  "nazista",
  "nazi",
  "hitler",
  "otario",
  "otaria",
  "pau",
  "pepeca",
  "pica",
  "pinto",
  "piranha",
  "piroca",
  "porra",
  "pqp",
  "prostituta",
  "punheta",
  "puta",
  "putaria",
  "puto",
  "rabo",
  "retardado",
  "retardada",
  "rola",
  "sacana",
  "safado",
  "safada",
  "siririca",
  "tarado",
  "tesao",
  "tnc",
  "tomanocu",
  "transar",
  "trouxa",
  "vadia",
  "vagabundo",
  "vagabunda",
  "viado",
  "vsf",
  "xereca",
  "xota",
  "xoxota",
  // Inglês comum
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "nigger",
  "nigga",
  "faggot",
  "dick",
  "pussy",
  "whore",
  "slut",
] as const;

// Termos curtos ou que podem aparecer dentro de palavras normais (ex: "pau" em "paulo")
// são verificados apenas como palavra inteira.
const EXACT_WORD_ONLY = new Set([
  "pau",
  "cu",
  "fdp",
  "pqp",
  "tnc",
  "vsf",
  "kct",
  "krl",
  "rabo",
  "rola",
  "pica",
  "puta",
  "puto",
  "foda",
  "dick",
  "slut",
  "nazi",
  "burro",
]);

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrador",
  "boleiros",
  "suporte",
  "support",
  "moderador",
  "moderator",
  "oficial",
  "staff",
  "system",
  "root",
]);

function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/3/g, "e")
    .replace(/[1!]/g, "i")
    .replace(/0/g, "o")
    .replace(/[5$]/g, "s")
    .replace(/7/g, "t")
    .replace(/(.)\1{2,}/g, "$1$1");
}

export function containsOffensiveTerm(value?: string | null): boolean {
  if (!value?.trim()) return false;

  const normalized = normalizeText(value);
  const tokens = normalized
    .split(/[^a-z]+/)
    .filter(Boolean);
  const compact = normalized.replace(/[^a-z]/g, "");

  for (const word of BLOCKED_WORDS) {
    if (EXACT_WORD_ONLY.has(word)) {
      if (tokens.includes(word)) return true;
    } else {
      if (tokens.includes(word) || compact.includes(word)) return true;
    }
  }

  // Verifica "cu" isolado
  if (tokens.includes("cu")) return true;

  return false;
}

export function validateCleanText(
  value: string | null | undefined,
  fieldLabel: string,
): void {
  if (!value?.trim()) return;
  if (containsOffensiveTerm(value)) {
    throw new Error(
      `O campo ${fieldLabel} contém termos ofensivos ou não permitidos no Boleiros.`,
    );
  }
}

export function validateUsernamePolicy(username: string): void {
  const clean = username.trim().toLowerCase();
  if (RESERVED_USERNAMES.has(clean)) {
    throw new Error("Este nome de usuário é reservado pelo sistema.");
  }
  if (containsOffensiveTerm(clean)) {
    throw new Error(
      "Este nome de usuário contém termos ofensivos ou não permitidos.",
    );
  }
}

export const MIN_PASSWORD_LENGTH = 8;

export function validatePassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    );
  }
}
