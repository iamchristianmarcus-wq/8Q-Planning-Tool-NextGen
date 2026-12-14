begin;
create table public.plans (
 owner uuid primary key default auth.uid() references auth.users on delete cascade,
 revision bigint not null default 1,
 plan jsonb not null check(jsonb_typeof(plan)='object' and octet_length(plan::text)<=2000000)
);
alter table public.plans enable row level security;
revoke all on public.plans from anon, authenticated;
grant select,insert(plan,owner),update(plan,revision) on public.plans to authenticated;
create policy own on public.plans for all to authenticated
using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
commit;
