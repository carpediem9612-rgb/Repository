-- 기존 DB에 적용할 관리자 발급 계정 설정입니다.
begin;
alter table public.teachers add column if not exists login_id text unique check(login_id ~ '^[a-z0-9][a-z0-9_-]{2,29}$');
create table if not exists public.administrators(
 user_id uuid primary key references auth.users(id) on delete cascade,
 login_id text not null unique check(login_id ~ '^[a-z0-9][a-z0-9_-]{2,29}$')
);
alter table public.administrators enable row level security;
do $$ begin
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='administrators' and policyname='admin_self') then
  create policy admin_self on public.administrators for select to authenticated using(user_id=auth.uid());
 end if;
end $$;
revoke all on public.administrators from anon,authenticated;
grant select on public.administrators to authenticated;
grant select on public.administrators,public.teachers to service_role;
grant insert on public.teachers to service_role;
commit;

-- 처음 한 번 Supabase Authentication > Users > Add user에서
-- admin@teachers.invalid 계정을 만들고 비밀번호는 직접 설정하세요.
-- 계정 생성 후 다음 SQL만 별도로 실행하세요. 실제 이메일은 필요하지 않습니다.
-- insert into public.administrators(user_id,login_id)
-- select id,'admin' from auth.users where email='admin@teachers.invalid'
-- on conflict(user_id) do nothing;
