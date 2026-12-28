-- Mind Palace: one palace per family member, saved in the family database.
-- NOT applied by the build session. The caretaker reviews and applies it. Safe to run twice.
--
-- The family shares ONE login. The database can therefore only tell "signed in" from "not signed in":
-- it cannot keep family members apart. Only the page does that (it writes your own palace and shows the
-- others read only). Rows are keyed by family member, so separate logins can be added later by changing
-- the four "to authenticated" policies, without moving any data.
--
-- Needs: public.family_members (id, ...) and public.app_table_registry.

begin;

do $$
declare
  member_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into member_type
  from pg_catalog.pg_attribute a
  where a.attrelid = 'public.family_members'::regclass and a.attname = 'id' and not a.attisdropped;
  if member_type is null then
    raise exception 'public.family_members has no id column';
  end if;

  -- One palace per family member. data is the palace as JSON, without practice answers.
  -- "on delete restrict": removing a family member must never silently remove their palace.
  execute format($t$
    create table if not exists public.mp_palace (
      id          uuid primary key default gen_random_uuid(),
      member_id   %s not null unique references public.family_members(id) on delete restrict,
      name        text not null default '',
      data        jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 5000000),
      version     integer not null default 1,
      updated_at  timestamptz not null default now()
    )$t$, member_type);

  -- Practice answers, kept per person (member_id is who answered). Added only, never changed.
  execute format($t$
    create table if not exists public.mp_recall (
      palace_id  uuid not null references public.mp_palace(id) on delete cascade,
      id         text not null,
      member_id  %s not null references public.family_members(id) on delete restrict,
      node_id    text not null,
      kind       text not null check (kind in ('what', 'where')),
      result     text not null check (result in ('knew', 'almost', 'forgot')),
      at         timestamptz not null,
      primary key (palace_id, id)
    )$t$, member_type);
end
$$;

create index if not exists mp_recall_member on public.mp_recall (palace_id, member_id, at);

-- The last 20 earlier versions of each palace, written by the database itself on every save.
create table if not exists public.mp_palace_copies (
  palace_id  uuid not null references public.mp_palace(id) on delete cascade,
  version    integer not null,
  data       jsonb not null,
  saved_at   timestamptz not null,
  primary key (palace_id, version)
);

-- A save must say it started from the version the row has now: the new version is exactly one more.
-- Otherwise it is rejected (HTTP 409 through the API), so a stale device cannot overwrite a newer palace.
create or replace function public.mp_palace_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.version := 1;
    new.updated_at := now();
    return new;
  end if;
  if new.version is distinct from old.version + 1 then
    raise sqlstate 'PT409' using message = format('mp_palace: the palace has moved on (it is at version %s)', old.version);
  end if;
  if new.id is distinct from old.id or new.member_id is distinct from old.member_id then
    raise exception 'mp_palace: a palace cannot change its id or its owner';
  end if;
  new.updated_at := now();
  insert into public.mp_palace_copies (palace_id, version, data, saved_at)
  values (old.id, old.version, old.data, old.updated_at)
  on conflict (palace_id, version) do nothing;
  delete from public.mp_palace_copies c where c.palace_id = old.id and c.version <= old.version - 20;
  return new;
end
$$;

revoke all on function public.mp_palace_guard() from public, anon, authenticated;

drop trigger if exists mp_palace_guard on public.mp_palace;
create trigger mp_palace_guard before insert or update on public.mp_palace
  for each row execute function public.mp_palace_guard();

-- Row-level security; anon gets nothing; signed-in family only; nobody deletes through the API.
alter table public.mp_palace enable row level security;
alter table public.mp_recall enable row level security;
alter table public.mp_palace_copies enable row level security;

revoke all on table public.mp_palace, public.mp_recall, public.mp_palace_copies from public, anon, authenticated;
grant select, insert, update on table public.mp_palace to authenticated;
grant select, insert on table public.mp_recall to authenticated;
grant select on table public.mp_palace_copies to authenticated;

drop policy if exists mp_palace_read on public.mp_palace;
create policy mp_palace_read on public.mp_palace for select to authenticated using (true);
drop policy if exists mp_palace_add on public.mp_palace;
create policy mp_palace_add on public.mp_palace for insert to authenticated with check (true);
drop policy if exists mp_palace_save on public.mp_palace;
create policy mp_palace_save on public.mp_palace for update to authenticated using (true) with check (true);
drop policy if exists mp_recall_read on public.mp_recall;
create policy mp_recall_read on public.mp_recall for select to authenticated using (true);
drop policy if exists mp_recall_add on public.mp_recall;
create policy mp_recall_add on public.mp_recall for insert to authenticated with check (true);
drop policy if exists mp_palace_copies_read on public.mp_palace_copies;
create policy mp_palace_copies_read on public.mp_palace_copies for select to authenticated using (true);

-- access is 'owner' (this app owns the object) or 'reads'; the registry allows no other word.
insert into public.app_table_registry (app, object_name, object_type, access, repo, description)
select v.app, v.object_name, v.object_type, v.access, v.repo, v.description
from (values
  ('mind-palace', 'mp_palace', 'table', 'owner', 'Mind-Palace', 'One memory palace per family member, with a version counter'),
  ('mind-palace', 'mp_recall', 'table', 'owner', 'Mind-Palace', 'Practice answers in a palace, kept per person'),
  ('mind-palace', 'mp_palace_copies', 'table', 'owner', 'Mind-Palace', 'The last 20 earlier versions of each palace'),
  ('mind-palace', 'mp_palace_guard', 'function', 'owner', 'Mind-Palace', 'Rejects a save from a stale version and keeps the earlier one')
) as v(app, object_name, object_type, access, repo, description)
where not exists (select 1 from public.app_table_registry r where r.app = v.app and r.object_name = v.object_name);

commit;
