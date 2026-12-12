-- =====================================================================
-- SDA COURTAGE — Schéma Supabase (projet partagé « Sites clients »)
-- À exécuter UNE fois dans Supabase > SQL Editor > New query > Run.
-- Tout est préfixé « sda_ » : aucune interaction avec les tables des
-- autres sites du projet (L'Express, Women Business…).
-- Le script peut être relancé sans risque (idempotent).
--
-- AVANT D'EXÉCUTER : remplacez VOTRE_EMAIL_SUPER_ADMIN (section 7)
-- par l'adresse e-mail de votre compte super admin.
-- =====================================================================

-- 1. Membres de l'équipe et rôles -------------------------------------
--    super_admin : tout, y compris la structure (contenu avancé, admins)
--    admin       : tout sauf la structure (offres, horaires, FAQ, équipe…)
--    gestionnaire: publications, rendez-vous, demandes, fiche découverte
create table if not exists public.sda_membres (
  email      text primary key check (email = lower(email)),
  nom        text,
  role       text not null check (role in ('super_admin','admin','gestionnaire')),
  actif      boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.sda_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.sda_membres
  where email = lower(coalesce(auth.jwt() ->> 'email', '')) and actif
$$;

create or replace function public.sda_rang(r text) returns int
language sql immutable as $$
  select case r when 'super_admin' then 3 when 'admin' then 2 when 'gestionnaire' then 1 else 0 end
$$;

create or replace function public.sda_a(minimum text) returns boolean
language sql stable as $$ select public.sda_rang(public.sda_role()) >= public.sda_rang(minimum) $$;

alter table public.sda_membres enable row level security;
drop policy if exists sda_membres_lire on public.sda_membres;
create policy sda_membres_lire on public.sda_membres for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') or public.sda_a('admin'));
drop policy if exists sda_membres_ajouter on public.sda_membres;
create policy sda_membres_ajouter on public.sda_membres for insert to authenticated
  with check (public.sda_a('super_admin') or (public.sda_a('admin') and role = 'gestionnaire'));
drop policy if exists sda_membres_modifier on public.sda_membres;
create policy sda_membres_modifier on public.sda_membres for update to authenticated
  using (public.sda_a('super_admin') or (public.sda_a('admin') and role = 'gestionnaire'))
  with check (public.sda_a('super_admin') or (public.sda_a('admin') and role = 'gestionnaire'));
drop policy if exists sda_membres_supprimer on public.sda_membres;
create policy sda_membres_supprimer on public.sda_membres for delete to authenticated
  using (public.sda_a('super_admin') or (public.sda_a('admin') and role = 'gestionnaire'));

-- 2. Contenu du site (une ligne par bloc, valeur JSON) ----------------
--    Clés : config, horaires, fermetures, alertes, offres, actus,
--           campagnes, faq, tirages
create table if not exists public.sda_contenu (
  cle         text primary key,
  valeur      jsonb not null,
  modifie_le  timestamptz not null default now(),
  modifie_par text
);

-- Qui peut modifier quoi
create or replace function public.sda_peut_editer(c text) returns boolean
language sql stable as $$
  select case
    when c in ('alertes','actus','campagnes','fermetures','tirages') then public.sda_a('gestionnaire')
    when c in ('config','horaires','offres','faq')                   then public.sda_a('admin')
    else public.sda_a('super_admin')
  end
$$;

alter table public.sda_contenu enable row level security;
drop policy if exists sda_contenu_lire on public.sda_contenu;
create policy sda_contenu_lire on public.sda_contenu for select to anon, authenticated using (true);
drop policy if exists sda_contenu_ajouter on public.sda_contenu;
create policy sda_contenu_ajouter on public.sda_contenu for insert to authenticated
  with check (public.sda_peut_editer(cle));
drop policy if exists sda_contenu_modifier on public.sda_contenu;
create policy sda_contenu_modifier on public.sda_contenu for update to authenticated
  using (public.sda_peut_editer(cle)) with check (public.sda_peut_editer(cle));
drop policy if exists sda_contenu_supprimer on public.sda_contenu;
create policy sda_contenu_supprimer on public.sda_contenu for delete to authenticated
  using (public.sda_a('super_admin'));

-- Historique automatique (pour revenir en arrière)
create table if not exists public.sda_contenu_historique (
  id          bigint generated always as identity primary key,
  cle         text not null,
  valeur      jsonb,
  modifie_le  timestamptz not null default now(),
  modifie_par text
);
alter table public.sda_contenu_historique enable row level security;
drop policy if exists sda_historique_lire on public.sda_contenu_historique;
create policy sda_historique_lire on public.sda_contenu_historique for select to authenticated
  using (public.sda_a('admin'));

create or replace function public.sda_contenu_trace() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.modifie_le := now();
  new.modifie_par := auth.jwt() ->> 'email';
  if tg_op = 'UPDATE' then
    insert into public.sda_contenu_historique (cle, valeur, modifie_le, modifie_par)
    values (old.cle, old.valeur, old.modifie_le, old.modifie_par);
  end if;
  return new;
end $$;
drop trigger if exists sda_contenu_trace on public.sda_contenu;
create trigger sda_contenu_trace before insert or update on public.sda_contenu
  for each row execute function public.sda_contenu_trace();

-- 3. Demandes des visiteurs (rendez-vous, devis, souscriptions, contact)
create table if not exists public.sda_demandes (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  ref         text not null,
  type        text not null check (type in ('rdv','devis','souscription','contact')),
  statut      text not null default 'nouveau' check (statut in ('nouveau','confirme','traite','annule')),
  nom         text check (length(nom) <= 200),
  telephone   text check (length(telephone) <= 40),
  email       text check (length(email) <= 200),
  offre       text check (length(offre) <= 120),
  date_rdv    date,
  heure_rdv   text check (length(heure_rdv) <= 10),
  details     jsonb not null default '{}'::jsonb check (pg_column_size(details) < 20000),
  note_interne text,
  traite_par  text,
  modifie_le  timestamptz
);
create index if not exists sda_demandes_date_rdv on public.sda_demandes (date_rdv) where type = 'rdv';
create index if not exists sda_demandes_created on public.sda_demandes (created_at desc);

-- Un visiteur ne peut ni antidater, ni pré-remplir les champs internes
create or replace function public.sda_demandes_controle() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if public.sda_role() is null then
      new.created_at := now(); new.statut := 'nouveau';
      new.note_interne := null; new.traite_par := null; new.modifie_le := null;
    end if;
  else
    new.modifie_le := now();
    new.traite_par := auth.jwt() ->> 'email';
    new.created_at := old.created_at; new.ref := old.ref; new.type := old.type;
  end if;
  return new;
end $$;
drop trigger if exists sda_demandes_controle on public.sda_demandes;
create trigger sda_demandes_controle before insert or update on public.sda_demandes
  for each row execute function public.sda_demandes_controle();

alter table public.sda_demandes enable row level security;
drop policy if exists sda_demandes_deposer on public.sda_demandes;
create policy sda_demandes_deposer on public.sda_demandes for insert to anon, authenticated with check (true);
drop policy if exists sda_demandes_lire on public.sda_demandes;
create policy sda_demandes_lire on public.sda_demandes for select to authenticated using (public.sda_a('gestionnaire'));
drop policy if exists sda_demandes_modifier on public.sda_demandes;
create policy sda_demandes_modifier on public.sda_demandes for update to authenticated
  using (public.sda_a('gestionnaire')) with check (public.sda_a('gestionnaire'));
drop policy if exists sda_demandes_supprimer on public.sda_demandes;
create policy sda_demandes_supprimer on public.sda_demandes for delete to authenticated using (public.sda_a('admin'));

-- Créneaux déjà pris (seule information visible du public : les heures)
create or replace function public.sda_creneaux_pris(d date) returns setof text
language sql stable security definer set search_path = public as $$
  select heure_rdv from public.sda_demandes
  where type = 'rdv' and date_rdv = d and statut <> 'annule' and heure_rdv is not null
$$;
revoke all on function public.sda_creneaux_pris(date) from public;
grant execute on function public.sda_creneaux_pris(date) to anon, authenticated;

-- 4. Droits d'accès API ------------------------------------------------
grant select on public.sda_contenu to anon, authenticated;
grant insert, update, delete on public.sda_contenu to authenticated;
grant select on public.sda_contenu_historique to authenticated;
grant insert on public.sda_demandes to anon, authenticated;
grant select, update, delete on public.sda_demandes to authenticated;
grant select, insert, update, delete on public.sda_membres to authenticated;

-- 5. Images (affiches, actualités) : bucket public « sda-courtage » ----
insert into storage.buckets (id, name, public)
values ('sda-courtage', 'sda-courtage', true)
on conflict (id) do update set public = true;

drop policy if exists sda_images_ajouter on storage.objects;
create policy sda_images_ajouter on storage.objects for insert to authenticated
  with check (bucket_id = 'sda-courtage' and public.sda_a('gestionnaire'));
drop policy if exists sda_images_modifier on storage.objects;
create policy sda_images_modifier on storage.objects for update to authenticated
  using (bucket_id = 'sda-courtage' and public.sda_a('gestionnaire'));
drop policy if exists sda_images_supprimer on storage.objects;
create policy sda_images_supprimer on storage.objects for delete to authenticated
  using (bucket_id = 'sda-courtage' and public.sda_a('admin'));

-- 6. Purge RGPD : demandes de plus de 3 ans (à lancer une fois par an,
--    ou à planifier avec l'extension pg_cron)
-- delete from public.sda_demandes where created_at < now() - interval '3 years';

-- 7. Comptes de l'équipe -----------------------------------------------
insert into public.sda_membres (email, nom, role) values
  (lower('VOTRE_EMAIL_SUPER_ADMIN'),   'Super admin',    'super_admin'),
  ('sdacourtage@gmail.com',            'Sabrina Derly',  'admin'),
  ('gestion.sdacourtage@gmail.com',    'Léolise Calif',  'gestionnaire')
on conflict (email) do update set nom = excluded.nom, role = excluded.role, actif = true;
