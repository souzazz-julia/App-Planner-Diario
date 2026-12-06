-- Tabelas usadas pelas notificações do Planner Diário.
-- Rode no Supabase: SQL Editor → New query → colar → Run.

create table if not exists public.dispositivos (
  id uuid primary key,
  inscricao jsonb not null,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.notificacoes (
  id bigserial primary key,
  dispositivo uuid not null references public.dispositivos (id) on delete cascade,
  quando timestamptz not null,
  titulo text not null,
  corpo text,
  enviada boolean not null default false
);

create index if not exists notificacoes_pendentes on public.notificacoes (enviada, quando);

-- Segurança: ninguém acessa pelo navegador; só o servidor do app (com a chave secreta).
alter table public.dispositivos enable row level security;
alter table public.notificacoes enable row level security;

-- Garante que o servidor (chave secreta) consegue ler e escrever nas tabelas.
grant all on table public.dispositivos, public.notificacoes to service_role;
grant usage, select on sequence public.notificacoes_id_seq to service_role;
