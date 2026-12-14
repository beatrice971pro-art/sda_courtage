-- =====================================================================
-- SDA COURTAGE — Schéma Supabase (projet partagé « sites-clients »)
-- Comme les autres sites clients, SDA a son propre schéma : sda_courtage
--
-- À coller en entier dans Supabase : SQL Editor → New query → Run
-- (sans rien sélectionner, sinon seul le texte sélectionné s'exécute).
-- Puis Project Settings → Data API → Exposed schemas : ajouter sda_courtage
-- (garder lexpress, womenbusiness, public, graphql_public) → Save.
-- Rien à modifier dans ce fichier : le super admin est repris de L'Express.
--
-- Le script peut être relancé sans risque (idempotent).
-- =====================================================================

-- 0. Nettoyage de la première version (tables sda_… créées dans public)
--    Sans effet si elles n'existent pas. Aucun autre site n'utilise ces objets.
drop policy if exists sda_images_ajouter    on storage.objects;
drop policy if exists sda_images_modifier   on storage.objects;
drop policy if exists sda_images_supprimer  on storage.objects;
drop table if exists public.sda_demandes cascade;
drop table if exists public.sda_contenu_historique cascade;
drop table if exists public.sda_contenu cascade;
drop table if exists public.sda_membres cascade;
drop function if exists public.sda_creneaux_pris(date);
drop function if exists public.sda_demandes_controle() cascade;
drop function if exists public.sda_contenu_trace() cascade;
drop function if exists public.sda_peut_editer(text);
drop function if exists public.sda_a(text);
drop function if exists public.sda_role();
drop function if exists public.sda_rang(text);

-- 1. Schéma dédié ------------------------------------------------------
create schema if not exists sda_courtage;
grant usage on schema sda_courtage to anon, authenticated, service_role;

-- 2. Membres de l'équipe et rôles -------------------------------------
--    super_admin : tout, y compris la structure (contenu avancé, admins)
--    admin       : tout sauf la structure (offres, horaires, FAQ, équipe…)
--    gestionnaire: publications, rendez-vous, demandes, fiche découverte
create table if not exists sda_courtage.membres (
  email      text primary key check (email = lower(email)),
  nom        text,
  role       text not null check (role in ('super_admin','admin','gestionnaire')),
  actif      boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function sda_courtage.mon_role() returns text
language sql stable security definer set search_path = sda_courtage, public as $$
  select role from sda_courtage.membres
  where email = lower(coalesce(auth.jwt() ->> 'email', '')) and actif
$$;

create or replace function sda_courtage.rang(r text) returns int
language sql immutable as $$
  select case r when 'super_admin' then 3 when 'admin' then 2 when 'gestionnaire' then 1 else 0 end
$$;

create or replace function sda_courtage.a_le_role(minimum text) returns boolean
language sql stable as $$ select sda_courtage.rang(sda_courtage.mon_role()) >= sda_courtage.rang(minimum) $$;

alter table sda_courtage.membres enable row level security;
drop policy if exists membres_lire on sda_courtage.membres;
create policy membres_lire on sda_courtage.membres for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') or sda_courtage.a_le_role('admin'));
drop policy if exists membres_ajouter on sda_courtage.membres;
create policy membres_ajouter on sda_courtage.membres for insert to authenticated
  with check (sda_courtage.a_le_role('super_admin') or (sda_courtage.a_le_role('admin') and role = 'gestionnaire'));
drop policy if exists membres_modifier on sda_courtage.membres;
create policy membres_modifier on sda_courtage.membres for update to authenticated
  using (sda_courtage.a_le_role('super_admin') or (sda_courtage.a_le_role('admin') and role = 'gestionnaire'))
  with check (sda_courtage.a_le_role('super_admin') or (sda_courtage.a_le_role('admin') and role = 'gestionnaire'));
drop policy if exists membres_supprimer on sda_courtage.membres;
create policy membres_supprimer on sda_courtage.membres for delete to authenticated
  using (sda_courtage.a_le_role('super_admin') or (sda_courtage.a_le_role('admin') and role = 'gestionnaire'));

-- 3. Contenu du site (une ligne par bloc, valeur JSON) ----------------
--    Clés : config, horaires, fermetures, alertes, offres, actus,
--           campagnes, faq, tirages
create table if not exists sda_courtage.contenu (
  cle         text primary key,
  valeur      jsonb not null,
  modifie_le  timestamptz not null default now(),
  modifie_par text
);

-- Qui peut modifier quoi
create or replace function sda_courtage.peut_editer(c text) returns boolean
language sql stable as $$
  select case
    when c in ('alertes','actus','campagnes','fermetures','tirages') then sda_courtage.a_le_role('gestionnaire')
    when c in ('config','horaires','offres','faq')                   then sda_courtage.a_le_role('admin')
    else sda_courtage.a_le_role('super_admin')
  end
$$;

alter table sda_courtage.contenu enable row level security;
drop policy if exists contenu_lire on sda_courtage.contenu;
create policy contenu_lire on sda_courtage.contenu for select to anon, authenticated using (true);
drop policy if exists contenu_ajouter on sda_courtage.contenu;
create policy contenu_ajouter on sda_courtage.contenu for insert to authenticated
  with check (sda_courtage.peut_editer(cle));
drop policy if exists contenu_modifier on sda_courtage.contenu;
create policy contenu_modifier on sda_courtage.contenu for update to authenticated
  using (sda_courtage.peut_editer(cle)) with check (sda_courtage.peut_editer(cle));
drop policy if exists contenu_supprimer on sda_courtage.contenu;
create policy contenu_supprimer on sda_courtage.contenu for delete to authenticated
  using (sda_courtage.a_le_role('super_admin'));

-- Historique automatique (pour revenir en arrière)
create table if not exists sda_courtage.contenu_historique (
  id          bigint generated always as identity primary key,
  cle         text not null,
  valeur      jsonb,
  modifie_le  timestamptz not null default now(),
  modifie_par text
);
alter table sda_courtage.contenu_historique enable row level security;
drop policy if exists historique_lire on sda_courtage.contenu_historique;
create policy historique_lire on sda_courtage.contenu_historique for select to authenticated
  using (sda_courtage.a_le_role('admin'));

create or replace function sda_courtage.contenu_trace() returns trigger
language plpgsql security definer set search_path = sda_courtage, public as $$
begin
  new.modifie_le := now();
  new.modifie_par := auth.jwt() ->> 'email';
  if tg_op = 'UPDATE' then
    insert into sda_courtage.contenu_historique (cle, valeur, modifie_le, modifie_par)
    values (old.cle, old.valeur, old.modifie_le, old.modifie_par);
  end if;
  return new;
end $$;
drop trigger if exists contenu_trace on sda_courtage.contenu;
create trigger contenu_trace before insert or update on sda_courtage.contenu
  for each row execute function sda_courtage.contenu_trace();

-- 4. Demandes des visiteurs (rendez-vous, devis, souscriptions, contact)
create table if not exists sda_courtage.demandes (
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
create index if not exists demandes_date_rdv on sda_courtage.demandes (date_rdv) where type = 'rdv';
create index if not exists demandes_created on sda_courtage.demandes (created_at desc);

-- Un visiteur ne peut ni antidater, ni pré-remplir les champs internes
create or replace function sda_courtage.demandes_controle() returns trigger
language plpgsql security definer set search_path = sda_courtage, public as $$
begin
  if tg_op = 'INSERT' then
    if sda_courtage.mon_role() is null then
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
drop trigger if exists demandes_controle on sda_courtage.demandes;
create trigger demandes_controle before insert or update on sda_courtage.demandes
  for each row execute function sda_courtage.demandes_controle();

alter table sda_courtage.demandes enable row level security;
drop policy if exists demandes_deposer on sda_courtage.demandes;
create policy demandes_deposer on sda_courtage.demandes for insert to anon, authenticated with check (true);
drop policy if exists demandes_lire on sda_courtage.demandes;
create policy demandes_lire on sda_courtage.demandes for select to authenticated using (sda_courtage.a_le_role('gestionnaire'));
drop policy if exists demandes_modifier on sda_courtage.demandes;
create policy demandes_modifier on sda_courtage.demandes for update to authenticated
  using (sda_courtage.a_le_role('gestionnaire')) with check (sda_courtage.a_le_role('gestionnaire'));
drop policy if exists demandes_supprimer on sda_courtage.demandes;
create policy demandes_supprimer on sda_courtage.demandes for delete to authenticated using (sda_courtage.a_le_role('admin'));

-- Créneaux déjà pris (seule information visible du public : les heures)
create or replace function sda_courtage.creneaux_pris(d date) returns setof text
language sql stable security definer set search_path = sda_courtage, public as $$
  select heure_rdv from sda_courtage.demandes
  where type = 'rdv' and date_rdv = d and statut <> 'annule' and heure_rdv is not null
$$;
revoke all on function sda_courtage.creneaux_pris(date) from public;
grant execute on function sda_courtage.creneaux_pris(date) to anon, authenticated;

-- 5. Droits d'accès API ------------------------------------------------
grant select on sda_courtage.contenu to anon, authenticated;
grant insert, update, delete on sda_courtage.contenu to authenticated;
grant select on sda_courtage.contenu_historique to authenticated;
grant insert on sda_courtage.demandes to anon, authenticated;
grant select, update, delete on sda_courtage.demandes to authenticated;
grant select, insert, update, delete on sda_courtage.membres to authenticated;
grant all on all tables in schema sda_courtage to service_role;
grant execute on all functions in schema sda_courtage to service_role;

-- 6. Images (affiches, actualités) : bucket public « sda-courtage » ----
insert into storage.buckets (id, name, public)
values ('sda-courtage', 'sda-courtage', true)
on conflict (id) do update set public = true;

drop policy if exists sda_courtage_images_ajouter on storage.objects;
create policy sda_courtage_images_ajouter on storage.objects for insert to authenticated
  with check (bucket_id = 'sda-courtage' and sda_courtage.a_le_role('gestionnaire'));
drop policy if exists sda_courtage_images_modifier on storage.objects;
create policy sda_courtage_images_modifier on storage.objects for update to authenticated
  using (bucket_id = 'sda-courtage' and sda_courtage.a_le_role('gestionnaire'));
drop policy if exists sda_courtage_images_supprimer on storage.objects;
create policy sda_courtage_images_supprimer on storage.objects for delete to authenticated
  using (bucket_id = 'sda-courtage' and sda_courtage.a_le_role('admin'));

-- 7. Purge RGPD : demandes de plus de 3 ans (à lancer une fois par an,
--    ou à planifier avec l'extension pg_cron)
-- delete from sda_courtage.demandes where created_at < now() - interval '3 years';

-- 8. Comptes de l'équipe -----------------------------------------------
insert into sda_courtage.membres (email, nom, role) values
  ('sdacourtage@gmail.com',            'Sabrina Derly',  'admin'),
  ('gestion.sdacourtage@gmail.com',    'Léolise Calif',  'gestionnaire')
on conflict (email) do update set nom = excluded.nom, role = excluded.role, actif = true;

-- Super admin : le même compte que le super admin de Restaurant L'Express
-- (lexpress.profils, rôle « admin »). Aucune adresse à écrire ici.
do $$ begin
  if to_regclass('lexpress.profils') is not null then
    insert into sda_courtage.membres (email, nom, role)
      select lower(u.email), 'Super admin', 'super_admin'
      from lexpress.profils p join auth.users u on u.id = p.user_id
      where p.role = 'admin' and u.email is not null
    on conflict (email) do update set role = 'super_admin', actif = true;
  end if;
end $$;

-- Comptes : la personne a-t-elle accès à un autre site du projet (L'Express, Women Business) ?
-- Utilisée uniquement par la fonction serveur sda-courtage-comptes (service_role) :
-- l'administratrice ne peut pas changer le mot de passe d'un compte partagé avec un autre site.
create or replace function sda_courtage.acces_autre_site(uid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare r boolean := false;
begin
  if to_regclass('lexpress.profils') is not null then
    execute 'select exists (select 1 from lexpress.profils where user_id = $1)' into r using uid;
    if r then return true; end if;
  end if;
  if to_regclass('womenbusiness.membres') is not null then
    execute 'select exists (select 1 from womenbusiness.membres where user_id = $1)' into r using uid;
    if r then return true; end if;
  end if;
  return false;
end $$;
revoke all on function sda_courtage.acces_autre_site(uuid) from public, anon, authenticated;
grant execute on function sda_courtage.acces_autre_site(uuid) to service_role;

-- Adresse de contact : contact@sda-courtage.fr remplace sdacourtage@gmail.com
-- comme adresse principale dans les coordonnées déjà publiées depuis l'espace équipe.
-- L'ancienne reste affichée en second (champ email2, réglable dans l'espace équipe).
-- Les identifiants de connexion (table membres) ne changent pas.
update sda_courtage.contenu
  set valeur = jsonb_set(valeur, '{email}', '"contact@sda-courtage.fr"')
  where cle = 'config' and valeur->>'email' = 'sdacourtage@gmail.com';

-- 9. Historique des connexions et des actions (journal) -----------------
--    Une ligne par connexion ou action importante : qui, quand, quoi.
--    Écrit uniquement par la base (déclencheurs) et par des fonctions contrôlées :
--    personne ne peut modifier ni effacer une ligne depuis le site.
--    Lecture : administratrice et super admin (toutes les lignes, y compris celles du super admin).
--    Conservation : 12 mois, purge automatique.
create table if not exists sda_courtage.journal (
  id          bigint generated always as identity primary key,
  cree_le     timestamptz not null default now(),
  auteur      text,                 -- e-mail de la personne
  auteur_nom  text,
  auteur_role text,
  action      text not null,        -- ex. connexion, demande.statut, contenu.modifie…
  cible       text,                 -- ex. n° de dossier, bloc de contenu, compte concerné
  details     jsonb not null default '{}'::jsonb,
  appareil    text,
  ip          text
);
create index if not exists journal_date on sda_courtage.journal (cree_le desc);
create index if not exists journal_auteur on sda_courtage.journal (auteur, cree_le desc);

alter table sda_courtage.journal enable row level security;
drop policy if exists journal_lire on sda_courtage.journal;
create policy journal_lire on sda_courtage.journal for select to authenticated
  using (sda_courtage.a_le_role('admin'));
revoke all on sda_courtage.journal from anon, authenticated;
grant select on sda_courtage.journal to authenticated;
grant select, insert on sda_courtage.journal to service_role;

-- Le journal ne se modifie pas et ne s'efface pas (sauf la purge des lignes de plus de 12 mois)
create or replace function sda_courtage.journal_protege() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' and current_setting('sda.purge_journal', true) = 'oui'
     and old.cree_le < now() - interval '12 months' then
    return old;
  end if;
  raise exception 'Le journal ne peut pas être modifié ni effacé';
end $$;
drop trigger if exists journal_protege on sda_courtage.journal;
create trigger journal_protege before update or delete on sda_courtage.journal
  for each row execute function sda_courtage.journal_protege();

-- Écriture interne : l'auteur vient toujours de la connexion, jamais du navigateur
create or replace function sda_courtage.journal_ecrire(p_action text, p_cible text, p_details jsonb default '{}'::jsonb, p_appareil text default null)
returns void language plpgsql security definer set search_path = sda_courtage, public as $$
declare
  v_email text := lower(nullif(auth.jwt() ->> 'email', ''));
  v_nom text; v_role text; v_ip text;
begin
  if v_email is null then return; end if;   -- visiteur du site ou fonction serveur : rien ici
  select nom, role into v_nom, v_role from sda_courtage.membres where email = v_email;
  if p_action in ('connexion', 'ouverture', 'acces.refuse') then
    begin
      v_ip := split_part(coalesce(current_setting('request.headers', true)::json ->> 'cf-connecting-ip',
                                  current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
    exception when others then v_ip := null; end;
  end if;
  insert into sda_courtage.journal (auteur, auteur_nom, auteur_role, action, cible, details, appareil, ip)
  values (v_email, v_nom, v_role, left(p_action, 60), left(p_cible, 200), coalesce(p_details, '{}'::jsonb),
          left(p_appareil, 120), nullif(trim(v_ip), ''));
end $$;
revoke all on function sda_courtage.journal_ecrire(text, text, jsonb, text) from public, anon, authenticated;

-- Appelée par l'espace équipe : connexions et actions qui ne passent pas par une table
create or replace function sda_courtage.journaliser(p_action text, p_cible text default null, p_details jsonb default '{}'::jsonb, p_appareil text default null)
returns void language plpgsql security definer set search_path = sda_courtage, public as $$
begin
  if p_action not in ('connexion', 'ouverture', 'deconnexion', 'acces.refuse', 'motdepasse.perso',
                      'sauvegarde.export', 'sauvegarde.import', 'image.televersee', 'fiche.imprimee') then
    raise exception 'Action non prévue : %', p_action;
  end if;
  if p_action <> 'acces.refuse' and sda_courtage.mon_role() is null then
    raise exception 'Réservé à l''équipe';
  end if;
  if pg_column_size(p_details) > 4000 then p_details := '{}'::jsonb; end if;
  perform sda_courtage.journal_ecrire(p_action, p_cible, p_details, p_appareil);
  -- purge automatique : lignes de plus de 12 mois
  if p_action = 'connexion' then
    perform set_config('sda.purge_journal', 'oui', true);
    delete from sda_courtage.journal where cree_le < now() - interval '12 months';
    perform set_config('sda.purge_journal', '', true);
  end if;
end $$;
revoke all on function sda_courtage.journaliser(text, text, jsonb, text) from public, anon;
grant execute on function sda_courtage.journaliser(text, text, jsonb, text) to authenticated;

-- Rendez-vous et demandes : ajout par l'équipe, statut, note, suppression
create or replace function sda_courtage.journal_demandes() returns trigger
language plpgsql security definer set search_path = sda_courtage, public as $$
declare d jsonb := '{}'::jsonb; r record;
begin
  if sda_courtage.mon_role() is null then return null; end if;  -- demande d'un visiteur : pas une action de l'équipe
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  d := jsonb_build_object('type', r.type, 'nom', r.nom);
  if r.type = 'rdv' then d := d || jsonb_build_object('rdv', concat_ws(' ', r.date_rdv, r.heure_rdv)); end if;
  if tg_op = 'INSERT' then
    perform sda_courtage.journal_ecrire(case when r.type = 'rdv' then 'rdv.ajoute' else 'demande.ajoutee' end, r.ref, d);
  elsif tg_op = 'DELETE' then
    perform sda_courtage.journal_ecrire('demande.supprimee', r.ref, d || jsonb_build_object('statut', old.statut));
  else
    if new.statut is distinct from old.statut then
      perform sda_courtage.journal_ecrire('demande.statut', r.ref, d || jsonb_build_object('avant', old.statut, 'apres', new.statut));
    end if;
    if new.note_interne is distinct from old.note_interne then
      perform sda_courtage.journal_ecrire('demande.note', r.ref, d);
    end if;
  end if;
  return null;
end $$;
drop trigger if exists journal_demandes on sda_courtage.demandes;
create trigger journal_demandes after insert or update or delete on sda_courtage.demandes
  for each row execute function sda_courtage.journal_demandes();

-- Contenu du site (actualités, bandeaux, affiches, fermetures, offres, FAQ, coordonnées, horaires, tirage)
create or replace function sda_courtage.journal_contenu() returns trigger
language plpgsql security definer set search_path = sda_courtage, public as $$
declare
  v_old jsonb := case when tg_op = 'INSERT' then null else old.valeur end;
  v_new jsonb := case when tg_op = 'DELETE' then null else new.valeur end;
  v_cle text := case when tg_op = 'DELETE' then old.cle else new.cle end;
  a text[]; b text[]; d jsonb := '{}'::jsonb; g jsonb;
begin
  if tg_op = 'UPDATE' and v_old = v_new then return null; end if;
  if v_cle = 'tirages' and jsonb_typeof(v_new) = 'array' and jsonb_array_length(v_new) > coalesce(jsonb_array_length(v_old), 0) then
    g := v_new -> (jsonb_array_length(v_new) - 1);
    perform sda_courtage.journal_ecrire('tirage', g ->> 'jeu',
      jsonb_build_object('gagnant', g #>> '{gagnant,nom}', 'ref', g #>> '{gagnant,ref}', 'participants', g -> 'participants'));
    return null;
  end if;
  if jsonb_typeof(v_new) = 'array' or jsonb_typeof(v_old) = 'array' then
    select coalesce(array_agg(x), '{}') into a from (
      select coalesce(e ->> 'titre', e ->> 'nom', e ->> 'q', nullif(concat_ws(' ', e ->> 'date', e ->> 'motif'), '')) x
      from jsonb_array_elements(case when jsonb_typeof(v_old) = 'array' then v_old else '[]' end) e) s where x is not null;
    select coalesce(array_agg(x), '{}') into b from (
      select coalesce(e ->> 'titre', e ->> 'nom', e ->> 'q', nullif(concat_ws(' ', e ->> 'date', e ->> 'motif'), '')) x
      from jsonb_array_elements(case when jsonb_typeof(v_new) = 'array' then v_new else '[]' end) e) s where x is not null;
    d := jsonb_build_object(
      'avant', case when jsonb_typeof(v_old) = 'array' then jsonb_array_length(v_old) else 0 end,
      'apres', case when jsonb_typeof(v_new) = 'array' then jsonb_array_length(v_new) else 0 end,
      'ajoutes', to_jsonb((select array_agg(x) from (select unnest(b) except select unnest(a) limit 5) t(x))),
      'retires', to_jsonb((select array_agg(x) from (select unnest(a) except select unnest(b) limit 5) t(x))));
  end if;
  perform sda_courtage.journal_ecrire(case when tg_op = 'DELETE' then 'contenu.supprime' else 'contenu.modifie' end, v_cle, jsonb_strip_nulls(d));
  return null;
end $$;
drop trigger if exists journal_contenu on sda_courtage.contenu;
create trigger journal_contenu after insert or update or delete on sda_courtage.contenu
  for each row execute function sda_courtage.journal_contenu();

-- Comptes de l'équipe : suspension, réactivation, changement de rôle, retrait
-- (les créations et les mots de passe sont notés par la fonction serveur sda-courtage-comptes)
create or replace function sda_courtage.journal_membres() returns trigger
language plpgsql security definer set search_path = sda_courtage, public as $$
begin
  if tg_op = 'DELETE' then
    perform sda_courtage.journal_ecrire('compte.retire', old.email, jsonb_build_object('nom', old.nom, 'role', old.role));
  elsif tg_op = 'INSERT' then
    perform sda_courtage.journal_ecrire('acces.donne', new.email, jsonb_build_object('nom', new.nom, 'role', new.role));
  else
    if new.actif is distinct from old.actif then
      perform sda_courtage.journal_ecrire(case when new.actif then 'compte.reactive' else 'compte.suspendu' end, new.email, jsonb_build_object('nom', new.nom));
    end if;
    if new.role is distinct from old.role then
      perform sda_courtage.journal_ecrire('compte.role', new.email, jsonb_build_object('nom', new.nom, 'avant', old.role, 'apres', new.role));
    end if;
  end if;
  return null;
end $$;
drop trigger if exists journal_membres on sda_courtage.membres;
create trigger journal_membres after insert or update or delete on sda_courtage.membres
  for each row execute function sda_courtage.journal_membres();

-- Recharge le cache de l'API pour qu'elle voie tout de suite le nouveau schéma
notify pgrst, 'reload schema';

-- Résultat attendu : une ligne par compte de l'équipe (super_admin, admin, gestionnaire)
select email, nom, role from sda_courtage.membres order by role desc;
