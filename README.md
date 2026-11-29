# Boleiros

Rede social esportiva para jogadores de **futebol e futsal amador**. Construa seu perfil de atleta, registre suas partidas (gols, assistências, cartões, notas e MVPs), compartilhe lances no feed e gere sua carta oficial interativa.

## Tecnologias

- **React 19** + **TypeScript** + **Vite 8**
- **TanStack Start / TanStack Router / TanStack Query**
- **Tailwind CSS v4** + **Radix UI**
- **Supabase** (Postgres, Auth, Storage)

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Copie `.env.example` para `.env` e preencha com as credenciais do seu projeto Supabase:
   ```bash
   cp .env.example .env
   ```
3. Aplique as migrations em `supabase/migrations/` no SQL Editor do seu projeto Supabase.
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

## Scripts disponíveis

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — build de produção (Client + SSR)
- `npm run preview` — pré-visualização do build de produção
- `npm run lint` — verificação ESLint
