-- Kasboek: tabel, beveiliging en synchronisatie.
-- Plak dit in Supabase → SQL Editor → Run.

create table if not exists public.kasboeken (
  gebruiker_id  uuid primary key references auth.users (id) on delete cascade,
  inhoud        jsonb       not null default '{}'::jsonb,
  bijgewerkt_op timestamptz not null default now()
);

alter table public.kasboeken enable row level security;

-- Iedereen ziet en bewerkt uitsluitend zijn eigen rij.
drop policy if exists "eigen kasboek lezen"    on public.kasboeken;
drop policy if exists "eigen kasboek aanmaken" on public.kasboeken;
drop policy if exists "eigen kasboek wijzigen" on public.kasboeken;

create policy "eigen kasboek lezen" on public.kasboeken
  for select using (auth.uid() = gebruiker_id);

create policy "eigen kasboek aanmaken" on public.kasboeken
  for insert with check (auth.uid() = gebruiker_id);

create policy "eigen kasboek wijzigen" on public.kasboeken
  for update using (auth.uid() = gebruiker_id)
              with check (auth.uid() = gebruiker_id);

-- Tijdstempel bijhouden, zodat andere apparaten zien dat er iets veranderd is.
create or replace function public.zet_bijgewerkt_op()
returns trigger language plpgsql as $$
begin
  new.bijgewerkt_op = now();
  return new;
end $$;

drop trigger if exists kasboeken_bijgewerkt on public.kasboeken;
create trigger kasboeken_bijgewerkt
  before update on public.kasboeken
  for each row execute function public.zet_bijgewerkt_op();
