-- ============================================================================
-- TechWatch — set_portfolio_flag : garde fail-closed, accès anon retiré, journal
--
-- Contexte (audit du 2026-12-22) :
--   public.is_admin() renvoyait NULL pour un visiteur non connecté
--   (auth.uid() IS NULL), donc `if not public.is_admin()` ne levait pas
--   d'erreur : set_portfolio_flag, exécutable par anon, laissait n'importe qui
--   modifier interessant / portfolio_publie / portfolio_note.
--
-- Cette migration :
--   1. rend is_admin() fail-closed (jamais NULL) -> corrige toutes les
--      fonctions qui l'utilisent d'un coup ;
--   2. retire EXECUTE sur set_portfolio_flag à anon/PUBLIC, le garde pour
--      authenticated ;
--   3. journalise chaque écriture réussie dans portfolio_flag_audit
--      (même principe que note_perso_audit).
--
-- Appliquée sur le projet bdhggllidtuwtcygsupk le 2026-12-22.
-- ============================================================================

begin;

-- 1. is_admin() : jamais NULL ------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path to ''
as $$
  select coalesce(auth.uid() = '98b438f9-ccc4-47b5-a423-837740bae207'::uuid, false);
$$;

-- 2. Journal des écritures portfolio -----------------------------------------
create table if not exists public.portfolio_flag_audit (
  id               bigint generated always as identity primary key,
  article_id       uuid references public.techwatch_articles(article_id) on delete set null,
  admin_user_id    uuid not null,
  old_interessant  boolean,
  new_interessant  boolean,
  old_publie       boolean,
  new_publie       boolean,
  old_note         text,
  new_note         text,
  changed_at       timestamptz not null default now()
);

comment on table public.portfolio_flag_audit is
  'Journal des modifications de interessant / portfolio_publie / portfolio_note. Écrit uniquement par public.set_portfolio_flag() (SECURITY DEFINER). Aucun accès anon/authenticated.';

alter table public.portfolio_flag_audit enable row level security;
revoke all on table public.portfolio_flag_audit from anon, authenticated;
revoke all on sequence public.portfolio_flag_audit_id_seq from anon, authenticated;

-- 3. set_portfolio_flag : garde explicite + journal ---------------------------
create or replace function public.set_portfolio_flag(
  p_article_id uuid,
  p_interessant boolean default null,
  p_publie boolean default null,
  p_note text default null
)
returns table(article_id uuid, interessant boolean, portfolio_publie boolean, portfolio_note text)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_old_interessant boolean;
  v_old_publie boolean;
  v_old_note text;
begin
  -- coalesce : défense en profondeur, même si is_admin() redevenait NULL.
  if not coalesce(public.is_admin(), false) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select t.interessant, t.portfolio_publie, t.portfolio_note
    into v_old_interessant, v_old_publie, v_old_note
  from public.techwatch_articles t
  where t.article_id = p_article_id
  for update;

  if not found then
    raise exception 'article not found';
  end if;

  update public.techwatch_articles t
  set interessant = coalesce(p_interessant, t.interessant),
      portfolio_publie = coalesce(p_publie, t.portfolio_publie),
      portfolio_note = coalesce(p_note, t.portfolio_note)
  where t.article_id = p_article_id;

  insert into public.portfolio_flag_audit (
    article_id, admin_user_id,
    old_interessant, new_interessant,
    old_publie, new_publie,
    old_note, new_note
  )
  select p_article_id, auth.uid(),
         v_old_interessant, t.interessant,
         v_old_publie, t.portfolio_publie,
         v_old_note, t.portfolio_note
  from public.techwatch_articles t
  where t.article_id = p_article_id;

  return query
  select t.article_id, t.interessant, t.portfolio_publie, t.portfolio_note
  from public.techwatch_articles t
  where t.article_id = p_article_id;
end;
$function$;

-- 4. Droits d'exécution -------------------------------------------------------
revoke all on function public.set_portfolio_flag(uuid, boolean, boolean, text) from public, anon;
grant execute on function public.set_portfolio_flag(uuid, boolean, boolean, text) to authenticated;

commit;
