-- 学迹 Studylog：Supabase 一次性设置
-- 在 Supabase → SQL Editor 新建查询，全部贴上，按 Run。重复运行也安全。
--
-- 设计：每位老师账号一行完整资料（studylog_state），rev 版本号用来检测
-- 两台设备同时修改的冲突；每天（马来西亚时间）第一次修改前，把当时的资料
-- 存入 studylog_backups（保留最近 120 份），老师可在设置页恢复。

create table if not exists public.studylog_state (
  owner uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  rev bigint not null default 1,
  device text,
  updated_at timestamptz not null default now()
);

create table if not exists public.studylog_backups (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  rev bigint not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.studylog_backups add column if not exists reason text not null default 'daily';
create index if not exists studylog_backups_owner_time on public.studylog_backups (owner, created_at desc);

alter table public.studylog_state enable row level security;
alter table public.studylog_backups enable row level security;

-- 只开放读取自己的资料；写入一律经过下面的函数。
revoke all on public.studylog_state, public.studylog_backups from anon, authenticated;
grant select on public.studylog_state, public.studylog_backups to authenticated;

drop policy if exists "own state" on public.studylog_state;
create policy "own state" on public.studylog_state for select to authenticated
  using (owner = (select auth.uid()));
drop policy if exists "own backups" on public.studylog_backups;
create policy "own backups" on public.studylog_backups for select to authenticated
  using (owner = (select auth.uid()));

create or replace function public.studylog_save(p_data jsonb, p_base_rev bigint, p_device text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur_rev bigint;
  cur_data jsonb;
  next_rev bigint;
begin
  if uid is null then
    raise exception 'STUDYLOG_AUTH';
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or (p_data->>'version') is distinct from '1' then
    raise exception 'STUDYLOG_INVALID';
  end if;

  select s.rev, s.data into cur_rev, cur_data
    from public.studylog_state s where s.owner = uid for update;

  if not found then
    if p_base_rev <> 0 then
      raise exception 'STUDYLOG_CONFLICT';
    end if;
    insert into public.studylog_state (owner, data, rev, device) values (uid, p_data, 1, p_device);
    return jsonb_build_object('rev', 1, 'updated_at', now());
  end if;

  if cur_rev <> p_base_rev then
    raise exception 'STUDYLOG_CONFLICT';
  end if;

  if not exists (
    select 1 from public.studylog_backups b
    where b.owner = uid and b.reason = 'daily'
      and (b.created_at at time zone 'Asia/Kuala_Lumpur')::date = (now() at time zone 'Asia/Kuala_Lumpur')::date
  ) then
    insert into public.studylog_backups (owner, rev, data, reason) values (uid, cur_rev, cur_data, 'daily');
    delete from public.studylog_backups b
      where b.owner = uid and b.id not in (
        select k.id from public.studylog_backups k where k.owner = uid order by k.created_at desc limit 120
      );
  end if;

  next_rev := cur_rev + 1;
  update public.studylog_state s
    set data = p_data, rev = next_rev, device = p_device, updated_at = now()
    where s.owner = uid;
  return jsonb_build_object('rev', next_rev, 'updated_at', now());
end;
$$;

revoke all on function public.studylog_save(jsonb, bigint, text) from public, anon;
grant execute on function public.studylog_save(jsonb, bigint, text) to authenticated;

-- 恢复旧版本之前，先把目前的资料另存一份，恢复错了还能回来。
create or replace function public.studylog_snapshot()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'STUDYLOG_AUTH';
  end if;
  insert into public.studylog_backups (owner, rev, data, reason)
    select s.owner, s.rev, s.data, 'before-restore' from public.studylog_state s where s.owner = uid;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.studylog_snapshot() from public, anon;
grant execute on function public.studylog_snapshot() to authenticated;

-- ============================================================
-- 线上练习（学生版）：老师发布题目，学生选年级＋名字作答。
-- 答案（answers）只存在这里；学生只能通过下面的函数作答，读不到答案。
-- ============================================================
create table if not exists public.lumi_quizzes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  activity_id text not null,
  class_id text not null,
  level text not null,
  title text not null,
  due date,
  questions jsonb not null,
  answers jsonb not null,
  roster jsonb not null,
  open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, activity_id)
);
create table if not exists public.lumi_quiz_progress (
  quiz_id uuid not null references public.lumi_quizzes(id) on delete cascade,
  student_id text not null,
  step int not null default 0,
  wrong jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  done_at timestamptz,
  primary key (quiz_id, student_id)
);
-- 2026-12-06：老师可以关掉某份练习的霓虹冲刺（run）；记下学生用哪种方式作答（via：'run' 霓虹冲刺、'floor' 第 13 楼、'roach' 节拍打蟑螂、'lift' 末班电梯、'quiz' 普通作答）
alter table public.lumi_quizzes add column if not exists run boolean not null default true;
alter table public.lumi_quiz_progress add column if not exists via jsonb not null default '[]'::jsonb;
alter table public.lumi_quizzes enable row level security;
alter table public.lumi_quiz_progress enable row level security;
revoke all on public.lumi_quizzes, public.lumi_quiz_progress from anon, authenticated;
grant select, update on public.lumi_quizzes to authenticated;
grant select on public.lumi_quiz_progress to authenticated;
drop policy if exists "own quizzes" on public.lumi_quizzes;
create policy "own quizzes" on public.lumi_quizzes for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "own quiz progress" on public.lumi_quiz_progress;
create policy "own quiz progress" on public.lumi_quiz_progress for select to authenticated
  using (exists (select 1 from public.lumi_quizzes q where q.id = quiz_id and q.owner = (select auth.uid())));

-- 老师发布或更新一份练习。答案改了的话，还没做完的学生从头开始；做完的保留。
create or replace function public.lumi_quiz_publish(p_activity text, p_class text, p_level text, p_title text, p_due date,
  p_questions jsonb, p_answers jsonb, p_roster jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  qid uuid;
  old_answers jsonb;
begin
  if uid is null then raise exception 'STUDYLOG_AUTH'; end if;
  if jsonb_typeof(p_questions) <> 'array' or jsonb_array_length(p_questions) = 0 or jsonb_typeof(p_answers) <> 'array'
     or jsonb_array_length(p_questions) <> jsonb_array_length(p_answers) or jsonb_typeof(p_roster) <> 'array' then
    raise exception 'LUMI_QUIZ_INVALID';
  end if;
  select q.id, q.answers into qid, old_answers from public.lumi_quizzes q where q.owner = uid and q.activity_id = p_activity;
  if qid is null then
    insert into public.lumi_quizzes (owner, activity_id, class_id, level, title, due, questions, answers, roster)
      values (uid, p_activity, p_class, p_level, p_title, p_due, p_questions, p_answers, p_roster) returning id into qid;
  else
    update public.lumi_quizzes q set class_id = p_class, level = p_level, title = p_title, due = p_due, questions = p_questions,
      answers = p_answers, roster = p_roster, open = true, updated_at = now() where q.id = qid;
    if old_answers is distinct from p_answers then
      delete from public.lumi_quiz_progress pr where pr.quiz_id = qid and pr.done_at is null;
    end if;
  end if;
  return jsonb_build_object('id', qid);
end;
$$;

-- 学生名单（按年级）：老师的 app 自动上传，没有练习时学生也能选年级、点名字。只有名字和内部编号。
create table if not exists public.lumi_roster (
  owner uuid primary key references auth.users(id) on delete cascade,
  levels jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.lumi_roster enable row level security;
revoke all on public.lumi_roster from anon, authenticated;

create or replace function public.lumi_roster_publish(p_levels jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'STUDYLOG_AUTH'; end if;
  if jsonb_typeof(p_levels) <> 'array' then raise exception 'LUMI_QUIZ_INVALID'; end if;
  insert into public.lumi_roster (owner, levels) values (uid, p_levels)
    on conflict (owner) do update set levels = excluded.levels, updated_at = now();
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.lumi_roster_publish(jsonb) from public, anon;
grant execute on function public.lumi_roster_publish(jsonb) to authenticated;

-- 学生入口：年级和学生名字（来自名单，以及开放练习的名单）。
create or replace function public.lumi_portal()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('level', t.level, 'students', t.students) order by t.level), '[]'::jsonb)
  from (
    select u.level, jsonb_agg(distinct u.student) as students
    from (
      select l.value ->> 'level' as level, s.value as student
        from public.lumi_roster r
        cross join lateral jsonb_array_elements(r.levels) l
        cross join lateral jsonb_array_elements(l.value -> 'students') s
      union all
      select q.level, s.value
        from public.lumi_quizzes q cross join lateral jsonb_array_elements(q.roster) s
        where q.open
    ) u
    where u.level is not null
    group by u.level
  ) t;
$$;

-- 这个学生可以做的练习（没做完的排前面）。
create or replace function public.lumi_student_quizzes(p_level text, p_student text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'title', q.title, 'due', q.due,
    'count', jsonb_array_length(q.questions), 'step', coalesce(pr.step, 0), 'done', pr.done_at is not null, 'run', q.run)
    order by (pr.done_at is not null), q.due nulls last, q.created_at desc), '[]'::jsonb)
  from public.lumi_quizzes q
  left join public.lumi_quiz_progress pr on pr.quiz_id = q.id and pr.student_id = p_student
  where q.open and q.level = p_level and q.roster @> jsonb_build_array(jsonb_build_object('id', p_student));
$$;

-- 开始或继续：返回题目（没有答案）和做到第几题。
create or replace function public.lumi_quiz_start(p_quiz uuid, p_student text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  qz public.lumi_quizzes;
  pr public.lumi_quiz_progress;
begin
  select * into qz from public.lumi_quizzes q where q.id = p_quiz and q.open;
  if qz.id is null or not qz.roster @> jsonb_build_array(jsonb_build_object('id', p_student)) then
    raise exception 'LUMI_QUIZ_NOT_FOUND';
  end if;
  insert into public.lumi_quiz_progress (quiz_id, student_id) values (p_quiz, p_student) on conflict do nothing;
  select * into pr from public.lumi_quiz_progress x where x.quiz_id = p_quiz and x.student_id = p_student;
  return jsonb_build_object('title', qz.title, 'questions', qz.questions, 'step', pr.step, 'done', pr.done_at is not null, 'run', qz.run);
end;
$$;

-- 填空题比对（2026-12-05：学生打 H20（零）被算错）：不分大小写、不管空格、数字 0 和字母 O 当作一样，
-- 全形字母数字（Ｈ２Ｏ）、下标上标数字（H₂O、CO²）当作普通的。
create or replace function public.lumi_fill_norm(t text)
returns text language sql immutable set search_path = '' as $$
  select translate(
    regexp_replace(lower(translate(coalesce(t, ''), '０１２３４５６７８９ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹', '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz01234567890123456789')), '[[:space:]　]+', '', 'g'),
    '0', 'o');
$$;

-- 回答当前这一题：答对到下一题；答错记一次。全部答对就算交。
create or replace function public.lumi_quiz_answer(p_quiz uuid, p_student text, p_answer jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  qz public.lumi_quizzes;
  pr public.lumi_quiz_progress;
  k jsonb;
  total int;
  ok boolean;
  given jsonb;
  w jsonb;
begin
  select * into qz from public.lumi_quizzes q where q.id = p_quiz and q.open;
  if qz.id is null then raise exception 'LUMI_QUIZ_NOT_FOUND'; end if;
  select * into pr from public.lumi_quiz_progress x where x.quiz_id = p_quiz and x.student_id = p_student for update;
  if pr.quiz_id is null then raise exception 'LUMI_QUIZ_NOT_STARTED'; end if;
  total := jsonb_array_length(qz.answers);
  if pr.done_at is not null or pr.step >= total then
    return jsonb_build_object('correct', true, 'step', total, 'done', true);
  end if;
  k := qz.answers -> pr.step;
  if k ->> 'type' = 'fill' then
    ok := exists (select 1 from jsonb_array_elements_text(k -> 'accept') a(v)
      where public.lumi_fill_norm(a.v) = public.lumi_fill_norm(p_answer #>> '{}'));
  else
    if jsonb_typeof(p_answer) <> 'array' then raise exception 'LUMI_QUIZ_INVALID'; end if;
    select coalesce(jsonb_agg(s.n order by s.n), '[]'::jsonb) into given
      from (select distinct e.v::int as n from jsonb_array_elements_text(p_answer) e(v) where e.v ~ '^[0-9]{1,2}$') s;
    ok := given = (k -> 'answer');
  end if;
  if ok then
    update public.lumi_quiz_progress x set step = pr.step + 1,
      done_at = case when pr.step + 1 >= total then now() else null end
      where x.quiz_id = p_quiz and x.student_id = p_student;
    return jsonb_build_object('correct', true, 'step', pr.step + 1, 'done', pr.step + 1 >= total);
  end if;
  w := pr.wrong;
  while jsonb_array_length(w) <= pr.step loop w := w || '0'::jsonb; end loop;
  w := jsonb_set(w, array[pr.step::text], to_jsonb((w ->> pr.step)::int + 1));
  update public.lumi_quiz_progress x set wrong = w where x.quiz_id = p_quiz and x.student_id = p_student;
  return jsonb_build_object('correct', false, 'step', pr.step, 'done', false);
end;
$$;

-- 记下这个学生用哪种方式作答过（答第一题时送一次）：'run' 霓虹冲刺、'floor' 第 13 楼、'roach' 节拍打蟑螂、'lift' 末班电梯、'quiz' 普通作答
create or replace function public.lumi_quiz_via(p_quiz uuid, p_student text, p_via text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_via is null or p_via not in ('run', 'quiz', 'floor', 'roach', 'lift') then raise exception 'LUMI_QUIZ_INVALID'; end if;
  update public.lumi_quiz_progress x set via = x.via || to_jsonb(p_via)
    where x.quiz_id = p_quiz and x.student_id = p_student and not (x.via ? p_via);
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.lumi_quiz_via(uuid, text, text) from public;
grant execute on function public.lumi_quiz_via(uuid, text, text) to anon, authenticated;

revoke all on function public.lumi_quiz_publish(text, text, text, text, date, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.lumi_quiz_publish(text, text, text, text, date, jsonb, jsonb, jsonb) to authenticated;
revoke all on function public.lumi_portal() from public;
revoke all on function public.lumi_student_quizzes(text, text) from public;
revoke all on function public.lumi_quiz_start(uuid, text) from public;
revoke all on function public.lumi_quiz_answer(uuid, text, jsonb) from public;
grant execute on function public.lumi_portal() to anon, authenticated;
grant execute on function public.lumi_student_quizzes(text, text) to anon, authenticated;
grant execute on function public.lumi_quiz_start(uuid, text) to anon, authenticated;
grant execute on function public.lumi_quiz_answer(uuid, text, jsonb) to anon, authenticated;

-- ============================================================
-- 像素冲刺 PIXEL DASH（线上练习的跑酷模式）
-- 还没做完的练习：跑酷照常用 lumi_quiz_answer，跑完就算交功课。
-- 已经做完的练习可以重玩：lumi_quiz_check 只检查对错，不改功课、不记答错。
-- 金币、皮肤、每份练习的最好纪录也存在这里。学生没有密码，所以只靠函数检查：名单里有这个学生、两次跑完之间要隔一段时间、金币有上限。
-- ============================================================
create table if not exists public.lumi_run_best (
  quiz_id uuid not null references public.lumi_quizzes(id) on delete cascade,
  student_id text not null,
  best int not null default 0,
  runs int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (quiz_id, student_id)
);
create table if not exists public.lumi_run_wallet (
  student_id text primary key,
  coins int not null default 0,
  earned int not null default 0,
  skins jsonb not null default '[0,1]'::jsonb,
  skin int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.lumi_run_best enable row level security;
alter table public.lumi_run_wallet enable row level security;
revoke all on public.lumi_run_best, public.lumi_run_wallet from anon, authenticated;

-- 老师看得到自己学生的纪录（以后可以在微光里显示）
grant select on public.lumi_run_best to authenticated;
drop policy if exists "own run records" on public.lumi_run_best;
create policy "own run records" on public.lumi_run_best for select to authenticated
  using (exists (select 1 from public.lumi_quizzes q where q.id = quiz_id and q.owner = (select auth.uid())));

-- 这个学生在名单上吗（开放的练习，或老师上传的年级名单）
create or replace function public.lumi_run_known(p_student text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lumi_quizzes q where q.open and q.roster @> jsonb_build_array(jsonb_build_object('id', p_student)))
      or exists (select 1 from public.lumi_roster r cross join lateral jsonb_array_elements(r.levels) l
                 where (l.value -> 'students') @> jsonb_build_array(jsonb_build_object('id', p_student)));
$$;

-- 重玩：检查第 p_step 题的答案，只给已经做完这份练习的学生用。
create or replace function public.lumi_quiz_check(p_quiz uuid, p_student text, p_step int, p_answer jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  qz public.lumi_quizzes;
  pr public.lumi_quiz_progress;
  k jsonb;
  ok boolean;
  given jsonb;
begin
  select * into qz from public.lumi_quizzes q where q.id = p_quiz and q.open;
  if qz.id is null or not qz.roster @> jsonb_build_array(jsonb_build_object('id', p_student)) then
    raise exception 'LUMI_QUIZ_NOT_FOUND';
  end if;
  select * into pr from public.lumi_quiz_progress x where x.quiz_id = p_quiz and x.student_id = p_student;
  if pr.done_at is null then raise exception 'LUMI_QUIZ_NOT_DONE'; end if;
  if p_step is null or p_step < 0 or p_step >= jsonb_array_length(qz.answers) then raise exception 'LUMI_QUIZ_INVALID'; end if;
  k := qz.answers -> p_step;
  if k ->> 'type' = 'fill' then
    ok := exists (select 1 from jsonb_array_elements_text(k -> 'accept') a(v)
      where public.lumi_fill_norm(a.v) = public.lumi_fill_norm(p_answer #>> '{}'));
  else
    if jsonb_typeof(p_answer) <> 'array' then raise exception 'LUMI_QUIZ_INVALID'; end if;
    select coalesce(jsonb_agg(s.n order by s.n), '[]'::jsonb) into given
      from (select distinct e.v::int as n from jsonb_array_elements_text(p_answer) e(v) where e.v ~ '^[0-9]{1,2}$') s;
    ok := given = (k -> 'answer');
  end if;
  return jsonb_build_object('correct', ok);
end;
$$;

-- 金币和皮肤
create or replace function public.lumi_run_wallet(p_student text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare w public.lumi_run_wallet;
begin
  if p_student is null or not public.lumi_run_known(p_student) then raise exception 'LUMI_RUN_UNKNOWN'; end if;
  insert into public.lumi_run_wallet (student_id) values (p_student) on conflict do nothing;
  select * into w from public.lumi_run_wallet x where x.student_id = p_student;
  return jsonb_build_object('coins', w.coins, 'earned', w.earned, 'skins', w.skins, 'skin', w.skin);
end;
$$;

-- 跑完一次：记最好纪录、加金币。金币有上限；同一份练习两次跑完之间至少隔「题数×2 秒」（最少 10 秒）。
-- p_rank：只有「挑战模式」（做完功课后重玩、会真的输）的成绩进排行榜；第一次做功课那一局只加金币（2026-12-06）
drop function if exists public.lumi_run_finish(uuid, text, int);
create or replace function public.lumi_run_finish(p_quiz uuid, p_student text, p_coins int, p_rank boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  qz public.lumi_quizzes;
  b public.lumi_run_best;
  n int;
  c int;
  before int;
  w public.lumi_run_wallet;
begin
  select * into qz from public.lumi_quizzes q where q.id = p_quiz and q.open;
  if qz.id is null or not qz.roster @> jsonb_build_array(jsonb_build_object('id', p_student)) then
    raise exception 'LUMI_QUIZ_NOT_FOUND';
  end if;
  n := jsonb_array_length(qz.questions);
  c := greatest(0, least(coalesce(p_coins, 0), n * 90 + 150));
  select * into b from public.lumi_run_best x where x.quiz_id = p_quiz and x.student_id = p_student for update;
  if b.quiz_id is not null and b.updated_at > now() - make_interval(secs => greatest(10, n * 2)) then
    raise exception 'LUMI_RUN_TOO_FAST';
  end if;
  before := coalesce(b.best, 0);
  insert into public.lumi_run_best (quiz_id, student_id, best, runs) values (p_quiz, p_student, case when p_rank then c else 0 end, 1)
    on conflict (quiz_id, student_id) do update set best = greatest(public.lumi_run_best.best, excluded.best),
      runs = public.lumi_run_best.runs + 1, updated_at = now();
  insert into public.lumi_run_wallet (student_id, coins, earned) values (p_student, c, c)
    on conflict (student_id) do update set coins = public.lumi_run_wallet.coins + c,
      earned = public.lumi_run_wallet.earned + c, updated_at = now();
  select * into w from public.lumi_run_wallet x where x.student_id = p_student;
  return jsonb_build_object('best', case when p_rank then greatest(before, c) else before end, 'before', before, 'added', c, 'coins', w.coins);
end;
$$;

-- 这份练习的排行榜（前 10 名＋自己的名次）
create or replace function public.lumi_run_board(p_quiz uuid, p_student text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  qz public.lumi_quizzes;
  res jsonb;
begin
  select * into qz from public.lumi_quizzes q where q.id = p_quiz and q.open;
  if qz.id is null or not qz.roster @> jsonb_build_array(jsonb_build_object('id', p_student)) then
    raise exception 'LUMI_QUIZ_NOT_FOUND';
  end if;
  with b as (
    select r.student_id, r.best, r.updated_at from public.lumi_run_best r where r.quiz_id = p_quiz and r.best > 0
  ), ranked as (
    select b.*, rank() over (order by b.best desc) as rk, row_number() over (order by b.best desc, b.updated_at) as rn from b
  )
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object(
        'name', coalesce((select s.value ->> 'name' from jsonb_array_elements(qz.roster) s where s.value ->> 'id' = x.student_id limit 1), '?'),
        'best', x.best, 'me', x.student_id = p_student) order by x.rn) from ranked x where x.rn <= 10), '[]'::jsonb),
    'rank', (select x.rk from ranked x where x.student_id = p_student),
    'mine', coalesce((select x.best from b x where x.student_id = p_student), 0))
  into res;
  return res;
end;
$$;

-- 买皮肤或换上已经有的皮肤。价钱要和 dist/run/art.js 的 SKINS 一样（测试会检查）。
create or replace function public.lumi_run_buy(p_student text, p_skin int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  prices int[] := array[0,0,80,150,220,320,450,600,850,1500,120,260,380,520,780,1050,180,300,390,500,620,740,850,980,1150,1350,1800,2200,2600,3000,3500,4100,4700,5400,6200,7200];
  w public.lumi_run_wallet;
  price int;
begin
  if p_student is null or not public.lumi_run_known(p_student) then raise exception 'LUMI_RUN_UNKNOWN'; end if;
  if p_skin is null or p_skin < 0 or p_skin >= array_length(prices, 1) then raise exception 'LUMI_RUN_INVALID'; end if;
  insert into public.lumi_run_wallet (student_id) values (p_student) on conflict do nothing;
  select * into w from public.lumi_run_wallet x where x.student_id = p_student for update;
  if not w.skins @> to_jsonb(array[p_skin]) then
    price := prices[p_skin + 1];
    if w.coins < price then raise exception 'LUMI_RUN_COINS'; end if;
    update public.lumi_run_wallet x set coins = x.coins - price, skins = x.skins || to_jsonb(p_skin), skin = p_skin, updated_at = now()
      where x.student_id = p_student;
  else
    update public.lumi_run_wallet x set skin = p_skin, updated_at = now() where x.student_id = p_student;
  end if;
  select * into w from public.lumi_run_wallet x where x.student_id = p_student;
  return jsonb_build_object('coins', w.coins, 'earned', w.earned, 'skins', w.skins, 'skin', w.skin);
end;
$$;

revoke all on function public.lumi_run_known(text) from public, anon, authenticated;
revoke all on function public.lumi_quiz_check(uuid, text, int, jsonb) from public;
revoke all on function public.lumi_run_wallet(text) from public;
revoke all on function public.lumi_run_finish(uuid, text, int, boolean) from public;
revoke all on function public.lumi_run_board(uuid, text) from public;
revoke all on function public.lumi_run_buy(text, int) from public;
grant execute on function public.lumi_quiz_check(uuid, text, int, jsonb) to anon, authenticated;
grant execute on function public.lumi_run_wallet(text) to anon, authenticated;
grant execute on function public.lumi_run_finish(uuid, text, int, boolean) to anon, authenticated;
grant execute on function public.lumi_run_board(uuid, text) to anon, authenticated;
grant execute on function public.lumi_run_buy(text, int) to anon, authenticated;


-- ============================================================
-- 学生交功课（2026-12-25）：学生拍照／PDF 上传 → Claude 改（老师说「改功课」时）→ 老师看过才「过关」或「退回订正」。
-- 文件放在 Storage 的 lumi-hw（网址是随机编号，猜不到；匿名不能列出文件）。
-- ============================================================
create table if not exists public.lumi_homework (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  activity_id text not null,
  class_id text not null,
  level text not null,
  subject text not null default '',
  title text not null,
  due date,
  roster jsonb not null default '[]'::jsonb,
  open boolean not null default true,
  skema text not null default '',
  skema_files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, activity_id)
);
-- status：new 等 Claude 改；checked Claude 改好、等老师看；pass 过关；redo 退回订正
create table if not exists public.lumi_hw_sub (
  id uuid primary key default gen_random_uuid(),
  hw uuid not null references public.lumi_homework(id) on delete cascade,
  student_id text not null,
  files jsonb not null default '[]'::jsonb,
  round int not null default 1,
  status text not null default 'new' check (status in ('new','checked','pass','redo')),
  feedback jsonb,
  history jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now(),
  checked_at timestamptz,
  reviewed_at timestamptz,
  unique (hw, student_id)
);
create table if not exists public.lumi_hw_slots (
  id uuid primary key default gen_random_uuid(),
  hw uuid not null references public.lumi_homework(id) on delete cascade,
  student_id text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.lumi_hw_keys (
  owner uuid primary key references auth.users(id) on delete cascade,
  hash text not null,
  created_at timestamptz not null default now()
);
alter table public.lumi_homework enable row level security;
alter table public.lumi_hw_sub enable row level security;
alter table public.lumi_hw_slots enable row level security;
alter table public.lumi_hw_keys enable row level security;
revoke all on public.lumi_homework, public.lumi_hw_sub, public.lumi_hw_slots, public.lumi_hw_keys from anon, authenticated;
grant select, update on public.lumi_homework to authenticated;
grant select, update on public.lumi_hw_sub to authenticated;
drop policy if exists "own homework" on public.lumi_homework;
create policy "own homework" on public.lumi_homework for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "own homework subs" on public.lumi_hw_sub;
create policy "own homework subs" on public.lumi_hw_sub for all to authenticated
  using (exists (select 1 from public.lumi_homework h where h.id = hw and h.owner = (select auth.uid())))
  with check (exists (select 1 from public.lumi_homework h where h.id = hw and h.owner = (select auth.uid())));

-- 文件桶：每个文件最大 10MB，只收图片和 PDF
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lumi-hw', 'lumi-hw', true, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 学生只能上传到刚领到的「交功课位置」（3 小时内有效，每次最多 15 个文件）
create or replace function public.lumi_hw_slot_ok(p_name text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  folder text := split_part(p_name, '/', 1);
begin
  if folder !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or p_name !~ '^[^/]+/[A-Za-z0-9_.-]{1,40}$' then return false; end if;
  if not exists (select 1 from public.lumi_hw_slots s where s.id = folder::uuid and s.created_at > now() - interval '3 hours') then return false; end if;
  return (select count(*) from storage.objects o where o.bucket_id = 'lumi-hw' and o.name like folder || '/%') < 15;
end;
$$;
revoke all on function public.lumi_hw_slot_ok(text) from public;
grant execute on function public.lumi_hw_slot_ok(text) to anon, authenticated;
drop policy if exists "lumi hw student upload" on storage.objects;
create policy "lumi hw student upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'lumi-hw' and public.lumi_hw_slot_ok(name));
-- 老师上传答案（skema）文件，放在 k/ 底下
drop policy if exists "lumi hw teacher upload" on storage.objects;
create policy "lumi hw teacher upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'lumi-hw' and name like 'k/%');

-- 老师开始收功课（或更新名单、截止日期、答案）。同一份功课再发一次＝更新。
create or replace function public.lumi_hw_publish(p_activity text, p_class text, p_level text, p_subject text, p_title text,
  p_due date, p_roster jsonb, p_skema text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  hid uuid;
begin
  if uid is null then raise exception 'STUDYLOG_AUTH'; end if;
  if jsonb_typeof(p_roster) <> 'array' or coalesce(p_title, '') = '' then raise exception 'LUMI_HW_INVALID'; end if;
  insert into public.lumi_homework as h (owner, activity_id, class_id, level, subject, title, due, roster, skema)
  values (uid, p_activity, p_class, p_level, coalesce(p_subject, ''), p_title, p_due, p_roster, coalesce(p_skema, ''))
  on conflict (owner, activity_id) do update set class_id = excluded.class_id, level = excluded.level, subject = excluded.subject,
    title = excluded.title, due = excluded.due, roster = excluded.roster, skema = excluded.skema, open = true, updated_at = now()
  returning h.id into hid;
  return jsonb_build_object('id', hid);
end;
$$;

-- 学生的功课清单（老师过关或退回以后才看得到 Claude／老师的评语）
create or replace function public.lumi_student_homework(p_level text, p_student text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', h.id, 'title', h.title, 'subject', h.subject, 'due', h.due,
    'status', s.status, 'round', s.round, 'submitted_at', s.submitted_at, 'files', coalesce(s.files, '[]'::jsonb),
    'feedback', case when s.status in ('pass','redo') then s.feedback end
  ) order by h.due nulls last, h.created_at), '[]'::jsonb)
  from public.lumi_homework h
  left join public.lumi_hw_sub s on s.hw = h.id and s.student_id = p_student
  -- 不看年级：只要学生在名单里就看得到（F2-F3 这种混合班也对得上）
  where h.open and h.roster @> jsonb_build_array(jsonb_build_object('id', p_student));
$$;

-- 学生还欠的功课（老师在微光记成未交／没完成的），跟着名单一起上传。只回传这个学生自己的。
create or replace function public.lumi_student_owed(p_student text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(o.value order by o.value ->> 'd'), '[]'::jsonb)
  from public.lumi_roster r
  cross join lateral jsonb_array_elements(r.levels) l
  cross join lateral jsonb_array_elements(case when jsonb_typeof(l.value -> 'owed' -> p_student) = 'array' then l.value -> 'owed' -> p_student else '[]'::jsonb end) o;
$$;
revoke all on function public.lumi_student_owed(text) from public;
grant execute on function public.lumi_student_owed(text) to anon, authenticated;

-- 学生要交（或交订正）：先领一个上传位置
create or replace function public.lumi_hw_slot(p_hw uuid, p_student text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  sid uuid;
begin
  if not exists (select 1 from public.lumi_homework h where h.id = p_hw and h.open
      and h.roster @> jsonb_build_array(jsonb_build_object('id', p_student))) then raise exception 'LUMI_HW_CLOSED'; end if;
  if exists (select 1 from public.lumi_hw_sub s where s.hw = p_hw and s.student_id = p_student and s.status = 'pass') then
    raise exception 'LUMI_HW_DONE'; end if;
  if (select count(*) from public.lumi_hw_slots s where s.hw = p_hw and s.student_id = p_student and s.created_at > now() - interval '1 day') >= 20 then
    raise exception 'LUMI_HW_MANY'; end if;
  delete from public.lumi_hw_slots s where s.created_at < now() - interval '1 day';
  insert into public.lumi_hw_slots (hw, student_id) values (p_hw, p_student) returning id into sid;
  return sid;
end;
$$;

-- 照片放在老师的 Google Drive（2026-12-26）：老师 Drive 里的上传小程序（Apps Script）拿着改功课钥匙来登记。
-- p_file 为空＝只检查这个上传位置可不可以用，并回传资料夹名字；有值＝登记一个已经存进 Drive 的文件（gd:文件编号.副档名）。
create table if not exists public.lumi_hw_gfiles (
  slot uuid not null references public.lumi_hw_slots(id) on delete cascade,
  file text not null,
  created_at timestamptz not null default now(),
  primary key (slot, file)
);
alter table public.lumi_hw_gfiles enable row level security;
revoke all on public.lumi_hw_gfiles from anon, authenticated;
create or replace function public.lumi_hw_gfile(p_key text, p_slot uuid, p_file text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.lumi_hw_keyowner(p_key);
  sl public.lumi_hw_slots;
  h public.lumi_homework;
  n int;
begin
  if uid is null then raise exception 'LUMI_HW_KEY'; end if;
  select * into sl from public.lumi_hw_slots s where s.id = p_slot and s.created_at > now() - interval '3 hours';
  if sl.id is null then raise exception 'LUMI_HW_SLOT'; end if;
  select * into h from public.lumi_homework x where x.id = sl.hw and x.owner = uid and x.open;
  if h.id is null then raise exception 'LUMI_HW_CLOSED'; end if;
  select count(*) into n from public.lumi_hw_gfiles g where g.slot = p_slot;
  if p_file is not null then
    if n >= 15 then raise exception 'LUMI_HW_INVALID'; end if;
    if p_file !~ '^gd:[A-Za-z0-9_-]{10,}\.(jpg|png|webp|pdf)$' then raise exception 'LUMI_HW_INVALID'; end if;
    insert into public.lumi_hw_gfiles (slot, file) values (p_slot, p_file) on conflict do nothing;
    n := n + 1;
  end if;
  return jsonb_build_object('n', n, 'folder', jsonb_build_array(trim(h.level || ' ' || h.subject), h.title || coalesce(' (' || h.due::text || ')', ''),
    coalesce((select r->>'name' from jsonb_array_elements(h.roster) r where r->>'id' = sl.student_id limit 1), sl.student_id)));
end;
$$;
revoke all on function public.lumi_hw_gfile(text, uuid, text) from public;
grant execute on function public.lumi_hw_gfile(text, uuid, text) to anon, authenticated;

-- 上传完了，按「交出去」。之前交过的放进 history（订正时 Claude 看得到上一次的评语）。
create or replace function public.lumi_hw_submit(p_slot uuid, p_files jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  sl public.lumi_hw_slots;
  old public.lumi_hw_sub;
  n int;
begin
  select * into sl from public.lumi_hw_slots s where s.id = p_slot and s.created_at > now() - interval '3 hours';
  if sl.id is null then raise exception 'LUMI_HW_SLOT'; end if;
  if jsonb_typeof(p_files) <> 'array' or jsonb_array_length(p_files) not between 1 and 15 then raise exception 'LUMI_HW_INVALID'; end if;
  select count(*) into n from jsonb_array_elements_text(p_files) f(name)
    where (f.name like p_slot::text || '/%' and exists (select 1 from storage.objects o where o.bucket_id = 'lumi-hw' and o.name = f.name))
       or exists (select 1 from public.lumi_hw_gfiles g where g.slot = p_slot and g.file = f.name);
  if n <> jsonb_array_length(p_files) then raise exception 'LUMI_HW_FILES'; end if;
  if not exists (select 1 from public.lumi_homework h where h.id = sl.hw and h.open) then raise exception 'LUMI_HW_CLOSED'; end if;
  select * into old from public.lumi_hw_sub s where s.hw = sl.hw and s.student_id = sl.student_id for update;
  if old.id is null then
    insert into public.lumi_hw_sub (hw, student_id, files) values (sl.hw, sl.student_id, p_files);
  elsif old.status = 'pass' then
    raise exception 'LUMI_HW_DONE';
  else
    update public.lumi_hw_sub s set files = p_files, round = s.round + 1, status = 'new', feedback = null,
      history = s.history || jsonb_build_array(jsonb_build_object('round', old.round, 'files', old.files, 'status', old.status,
        'feedback', old.feedback, 'submitted_at', old.submitted_at)),
      submitted_at = now(), checked_at = null, reviewed_at = null
    where s.id = old.id;
  end if;
  delete from public.lumi_hw_slots s where s.id = p_slot;
  return jsonb_build_object('ok', true, 'round', coalesce(old.round + 1, 1));
end;
$$;

-- 给 Claude 改功课用的钥匙：老师在设置页按一下产生，钥匙只显示一次，这里只存它的指纹。
create or replace function public.lumi_hw_newkey()
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if uid is null then raise exception 'STUDYLOG_AUTH'; end if;
  insert into public.lumi_hw_keys (owner, hash) values (uid, encode(sha256(convert_to(k, 'UTF8')), 'hex'))
  on conflict (owner) do update set hash = excluded.hash, created_at = now();
  return k;
end;
$$;
create or replace function public.lumi_hw_keyowner(p_key text)
returns uuid language sql stable security definer set search_path = '' as $$
  select k.owner from public.lumi_hw_keys k where length(coalesce(p_key, '')) >= 32 and k.hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex');
$$;
-- Claude 读要改的功课（status new）
create or replace function public.lumi_hw_pending(p_key text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := public.lumi_hw_keyowner(p_key);
begin
  if uid is null then raise exception 'LUMI_HW_KEY'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'sub', s.id, 'round', s.round, 'student', coalesce((select r->>'name' from jsonb_array_elements(h.roster) r where r->>'id' = s.student_id limit 1), s.student_id),
    'files', s.files, 'submitted_at', s.submitted_at, 'history', s.history,
    'homework', h.title, 'level', h.level, 'subject', h.subject, 'due', h.due, 'skema', h.skema, 'skema_files', h.skema_files
  ) order by h.title, s.submitted_at), '[]'::jsonb)
  from public.lumi_hw_sub s join public.lumi_homework h on h.id = s.hw
  where h.owner = uid and s.status = 'new');
end;
$$;
-- 老师写的和 Claude 圈的放在一起（同一页就接在后面，转的方向照老师的）
create or replace function public.lumi_hw_joinink(a jsonb, b jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, case when a -> k is null then b -> k when b -> k is null then a -> k
    else (a -> k) || jsonb_build_object('m', coalesce(a -> k -> 'm', '[]'::jsonb) || coalesce(b -> k -> 'm', '[]'::jsonb)) end), '{}'::jsonb)
  from (select jsonb_object_keys(coalesce(a, '{}'::jsonb)) k union select jsonb_object_keys(coalesce(b, '{}'::jsonb))) x;
$$;
revoke all on function public.lumi_hw_joinink(jsonb, jsonb) from public, anon, authenticated;
-- Claude 写回改好的结果（老师看过才给学生看）
create or replace function public.lumi_hw_mark(p_key text, p_sub uuid, p_round int, p_feedback jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.lumi_hw_keyowner(p_key);
begin
  if uid is null then raise exception 'LUMI_HW_KEY'; end if;
  if jsonb_typeof(p_feedback) <> 'object' then raise exception 'LUMI_HW_INVALID'; end if;
  -- 老师已经在照片上写的（ink）要留着
  update public.lumi_hw_sub s set feedback = case when s.feedback ? 'ink' then p_feedback || jsonb_build_object('ink', public.lumi_hw_joinink(s.feedback -> 'ink', p_feedback -> 'ink')) else p_feedback end,
    status = 'checked', checked_at = now()
  where s.id = p_sub and s.round = p_round and s.status = 'new'
    and exists (select 1 from public.lumi_homework h where h.id = s.hw and h.owner = uid);
  return found;
end;
$$;

revoke all on function public.lumi_hw_publish(text, text, text, text, text, date, jsonb, text) from public, anon;
revoke all on function public.lumi_hw_newkey() from public, anon;
revoke all on function public.lumi_hw_keyowner(text) from public, anon, authenticated;
revoke all on function public.lumi_student_homework(text, text) from public;
revoke all on function public.lumi_hw_slot(uuid, text) from public;
revoke all on function public.lumi_hw_submit(uuid, jsonb) from public;
revoke all on function public.lumi_hw_pending(text) from public;
revoke all on function public.lumi_hw_mark(text, uuid, int, jsonb) from public;
grant execute on function public.lumi_hw_publish(text, text, text, text, text, date, jsonb, text) to authenticated;
grant execute on function public.lumi_hw_newkey() to authenticated;
grant execute on function public.lumi_student_homework(text, text) to anon, authenticated;
grant execute on function public.lumi_hw_slot(uuid, text) to anon, authenticated;
grant execute on function public.lumi_hw_submit(uuid, jsonb) to anon, authenticated;
grant execute on function public.lumi_hw_pending(text) to anon, authenticated;
grant execute on function public.lumi_hw_mark(text, uuid, int, jsonb) to anon, authenticated;

-- 让 Supabase 马上认得新的表、栏位和函数（不用等）
notify pgrst, 'reload schema';
