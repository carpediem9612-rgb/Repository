-- 새 프로젝트의 SQL Editor에서 한 번 실행하세요.
begin;
create table public.teachers(user_id uuid primary key references auth.users(id) on delete cascade,login_id text unique check(login_id ~ '^[a-z0-9][a-z0-9_-]{2,29}$'));
create table public.administrators(user_id uuid primary key references auth.users(id) on delete cascade,login_id text not null unique check(login_id ~ '^[a-z0-9][a-z0-9_-]{2,29}$'));
create table public.classes(id uuid primary key default gen_random_uuid(),teacher_id uuid not null references public.teachers(user_id),name text not null check(length(name) between 1 and 50),code text not null unique default substr(replace(gen_random_uuid()::text,'-',''),1,12),created_at timestamptz not null default now());
create table public.students(id uuid primary key default gen_random_uuid(),user_id uuid not null unique references auth.users(id) on delete cascade,class_id uuid not null references public.classes(id),name text not null check(length(name) between 1 and 30),number int not null check(number between 1 and 100),login_id text not null check(login_id ~ '^[a-z0-9]{3,20}$'),unique(class_id,number),unique(class_id,login_id));
create table public.surveys(id uuid primary key default gen_random_uuid(),class_id uuid not null references public.classes(id),month text not null check(month ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),title text not null check(length(title) between 1 and 100),questions jsonb not null check(jsonb_typeof(questions)='array'),status text not null default 'draft' check(status in ('draft','open','closed')),closes_at timestamptz,unique(class_id,month));
create table public.responses(id uuid primary key default gen_random_uuid(),survey_id uuid not null references public.surveys(id),student_id uuid not null references public.students(id),answers jsonb not null default '{}',feedback jsonb,goal text not null default '' check(length(goal)<=300),status text not null check(status in ('draft','submitted')),submitted_at timestamptz,updated_at timestamptz not null default now(),unique(survey_id,student_id));
create index on public.classes(teacher_id);
create index on public.students(class_id);
create index on public.surveys(class_id);
create index on public.responses(student_id);
create function public.owns_class(p_class uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.classes where id=p_class and teacher_id=auth.uid()) $$;
create function public.in_class(p_class uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.students where class_id=p_class and user_id=auth.uid()) $$;
alter table public.administrators enable row level security;
create policy admin_self on public.administrators for select to authenticated using(user_id=auth.uid());
revoke all on public.administrators from anon,authenticated;
grant select on public.administrators to authenticated;
grant select on public.administrators,public.teachers to service_role;
grant insert on public.teachers to service_role;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.surveys enable row level security;
alter table public.responses enable row level security;
create policy teacher_self on public.teachers for select to authenticated using(user_id=auth.uid());
create policy class_read on public.classes for select to authenticated using(teacher_id=auth.uid() or public.in_class(id));
create policy student_read on public.students for select to authenticated using(user_id=auth.uid() or public.owns_class(class_id));
create policy survey_read on public.surveys for select to authenticated using(public.owns_class(class_id) or (status<>'draft' and public.in_class(class_id)));
create policy response_read on public.responses for select to authenticated using(exists(select 1 from public.students st where st.id=student_id and (st.user_id=auth.uid() or public.owns_class(st.class_id))));
revoke all on public.teachers,public.classes,public.students,public.surveys,public.responses from anon,authenticated;
grant select on public.teachers,public.classes,public.students,public.surveys,public.responses to authenticated;
grant select on public.classes,public.students to service_role;
grant insert on public.students to service_role;
create function public.create_class(p_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not exists(select 1 from public.teachers where user_id=auth.uid()) then raise exception '교사 권한이 필요합니다.'; end if;
 insert into public.classes(teacher_id,name) values(auth.uid(),trim(p_name)) returning id into result;
 return result;
end $$;
create function public.upsert_survey(p_id uuid,p_class uuid,p_month text,p_title text,p_questions jsonb,p_closes timestamptz default null) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid; q jsonb; seen text[]:='{}'; old public.surveys;
begin
 if not public.owns_class(p_class) then raise exception '담당 학급만 관리할 수 있습니다.'; end if;
 if jsonb_typeof(p_questions)<>'array' or jsonb_array_length(p_questions) not between 1 and 100 then raise exception '문항은 1~100개여야 합니다.'; end if;
 for q in select value from jsonb_array_elements(p_questions) loop
  if coalesce(q->>'id','')='' or length(q->>'id')>100 or q->>'id'=any(seen) or coalesce(q->>'text','')='' or length(q->>'text')>500 or coalesce(q->>'type','') not in ('scale','text') or coalesce(q->>'category','') not in ('생활태도','학습태도','학급규칙','마음 나누기','학급 소통') or q->'required' is distinct from 'true'::jsonb then raise exception '문항 형식이 올바르지 않습니다.'; end if;
  seen:=array_append(seen,q->>'id');
 end loop;
 if p_id is null then
  insert into public.surveys(class_id,month,title,questions,closes_at) values(p_class,p_month,trim(p_title),p_questions,p_closes) returning id into result;
 else
  select * into old from public.surveys where id=p_id and class_id=p_class for update;
  if not found then raise exception '평가를 찾을 수 없습니다.'; end if;
  if exists(select 1 from public.responses where survey_id=p_id) and (old.questions<>p_questions or old.month<>p_month or old.title<>p_title) then raise exception '응답이 있는 평가의 문항은 바꿀 수 없습니다. 복사해서 사용하세요.'; end if;
  update public.surveys set month=p_month,title=trim(p_title),questions=p_questions,closes_at=p_closes where id=p_id;
  result:=p_id;
 end if;
 return result;
end $$;
create function public.set_survey_status(p_id uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
declare s public.surveys;
begin
 select * into s from public.surveys where id=p_id for update;
 if not found or not public.owns_class(s.class_id) then raise exception '담당 학급만 관리할 수 있습니다.'; end if;
 if p_status not in ('open','closed') then raise exception '잘못된 상태입니다.'; end if;
 if p_status='open' and s.closes_at is not null and s.closes_at<=now() then raise exception '마감 시각을 먼저 미래로 변경하거나 지워주세요.'; end if;
 update public.surveys set status=p_status where id=p_id;
end $$;
create function public.save_response(p_survey uuid,p_answers jsonb,p_goal text default '',p_submit boolean default false,p_feedback jsonb default null) returns uuid language plpgsql security definer set search_path='' as $$
declare s public.surveys; st uuid; q jsonb; a jsonb; k text; result uuid; oldstatus text;
begin
 -- 평가 편집/마감과 저장을 같은 행 잠금으로 직렬화합니다.
 select * into s from public.surveys where id=p_survey for update;
 if not found or s.status<>'open' or (s.closes_at is not null and s.closes_at<=now()) then raise exception '평가 작성 기간이 아닙니다.'; end if;
 select id into st from public.students where user_id=auth.uid() and class_id=s.class_id;
 if st is null then raise exception '이 학급의 학생만 작성할 수 있습니다.'; end if;
 select status into oldstatus from public.responses where survey_id=p_survey and student_id=st;
 if oldstatus='submitted' then raise exception '이미 제출한 응답은 수정할 수 없습니다.'; end if;
 if jsonb_typeof(p_answers) is distinct from 'object' or octet_length(p_answers::text)>250000 or length(coalesce(p_goal,''))>300 then raise exception '응답 형식 또는 길이를 확인해주세요.'; end if;
 for k in select jsonb_object_keys(p_answers) loop
  if not exists(select 1 from jsonb_array_elements(s.questions) x where x->>'id'=k) then raise exception '등록되지 않은 문항입니다.'; end if;
 end loop;
 for q in select value from jsonb_array_elements(s.questions) loop
  a:=p_answers->(q->>'id');
  if q->>'type'='scale' then
   if a is not null and (jsonb_typeof(a)<>'number' or a::text not in ('1','2','3','4','5')) then raise exception '점수는 1~5 정수여야 합니다.'; end if;
  else
   if a is not null and (jsonb_typeof(a)<>'string' or length(p_answers->>(q->>'id'))>2000) then raise exception '주관식은 2000자 이내로 입력해주세요.'; end if;
  end if;
  if p_submit and (a is null or a='null'::jsonb or (q->>'type'='text' and trim(p_answers->>(q->>'id'))='')) then raise exception '필수 질문을 모두 작성해주세요.'; end if;
 end loop;
 if p_feedback is not null and (jsonb_typeof(p_feedback) is distinct from 'object' or jsonb_typeof(p_feedback->'praise') is distinct from 'string' or jsonb_typeof(p_feedback->'advice') is distinct from 'string' or octet_length(p_feedback::text)>10000) then raise exception '피드백 형식을 확인해주세요.'; end if;
 select status into oldstatus from public.responses where survey_id=p_survey and student_id=st;
 insert into public.responses(survey_id,student_id,answers,feedback,goal,status,submitted_at)
 values(p_survey,st,p_answers,p_feedback,coalesce(p_goal,''),case when p_submit then 'submitted' else 'draft' end,case when p_submit then now() else null end)
 on conflict(survey_id,student_id) do update set answers=excluded.answers,feedback=excluded.feedback,goal=excluded.goal,status=excluded.status,submitted_at=excluded.submitted_at,updated_at=now()
 returning id into result;
 return result;
end $$;
-- 함수는 기본 PUBLIC 실행 권한을 제거하고 로그인한 사용자에게만 열어둡니다.
revoke all on function public.owns_class(uuid),public.in_class(uuid),public.create_class(text),public.upsert_survey(uuid,uuid,text,text,jsonb,timestamptz),public.set_survey_status(uuid,text),public.save_response(uuid,jsonb,text,boolean,jsonb) from public,anon;
grant execute on function public.owns_class(uuid),public.in_class(uuid),public.create_class(text),public.upsert_survey(uuid,uuid,text,text,jsonb,timestamptz),public.set_survey_status(uuid,text),public.save_response(uuid,jsonb,text,boolean,jsonb) to authenticated;
commit;

-- 최초 관리자 발급 절차는 ADMIN-SETUP.md를 참고하세요.
