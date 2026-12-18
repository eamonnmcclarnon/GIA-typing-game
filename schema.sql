-- ============================================================================
-- GIA Micro Lab — Super Typer Adventure (v0.5) - Supabase Schema & Security Setup
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Tables
create table if not exists public.classroom_state (
  room_code text primary key,
  class_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.student_scores (
  room_code text not null default 'Grade 2',
  name_lower text not null,
  name text not null,
  wpm integer not null default 0,
  accuracy integer not null default 100,
  stars integer not null default 0,
  mission text not null default '',
  progress jsonb not null default '{}'::jsonb,
  reset_requested boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (room_code, name_lower)
);

-- Ensure progress column exists if upgrading from an earlier schema
alter table public.student_scores
  add column if not exists progress jsonb not null default '{}'::jsonb;

-- Seed default room ("Grade 2") and clean up empty legacy "All" / "class1" rooms
insert into public.classroom_state (room_code, class_active)
values ('Grade 2', true)
on conflict (room_code) do nothing;

delete from public.classroom_state c
where lower(c.room_code) in ('all', 'class1')
  and not exists (select 1 from public.student_scores s where s.room_code = c.room_code);

-- Teacher-managed classroom roster (only rostered students can sign in!)
create table if not exists public.classroom_roster (
  room_code text not null references public.classroom_state(room_code) on delete cascade,
  name_lower text not null,
  name text not null,
  passcode text default null,
  created_at timestamptz not null default now(),
  primary key (room_code, name_lower)
);

-- Ensure passcode column exists if upgrading from an earlier roster schema
alter table public.classroom_roster
  add column if not exists passcode text default null;

-- Automatically migrate any existing active students into classroom_roster so nobody loses access
insert into public.classroom_roster (room_code, name_lower, name)
select s.room_code, s.name_lower, s.name
from public.student_scores s
inner join public.classroom_state c on c.room_code = s.room_code
where not coalesce(s.reset_requested, false)
on conflict (room_code, name_lower) do nothing;

-- 2. Enable Row Level Security (RLS)
alter table public.classroom_state enable row level security;
alter table public.student_scores enable row level security;
alter table public.classroom_roster enable row level security;

-- Drop existing policies if re-running script
drop policy if exists "Anyone can read classroom_state" on public.classroom_state;
drop policy if exists "Teachers can manage classroom_state" on public.classroom_state;
drop policy if exists "Teachers can manage student_scores" on public.student_scores;
drop policy if exists "Teachers can manage classroom_roster" on public.classroom_roster;

-- Students (anon) and Teachers (authenticated) can read whether the class is paused/active
create policy "Anyone can read classroom_state"
  on public.classroom_state
  for select
  to anon, authenticated
  using (true);

-- Only logged-in @giamicro.com teachers can lock/unlock/create/delete rooms
create policy "Teachers can manage classroom_state"
  on public.classroom_state
  for all
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) like '%@giamicro.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) like '%@giamicro.com');

-- Only logged-in @giamicro.com teachers can directly view, reset, or delete leaderboard rows
create policy "Teachers can manage student_scores"
  on public.student_scores
  for all
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) like '%@giamicro.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) like '%@giamicro.com');

-- Only logged-in @giamicro.com teachers can add, rename, move, or remove rostered students
create policy "Teachers can manage classroom_roster"
  on public.classroom_roster
  for all
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) like '%@giamicro.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) like '%@giamicro.com');

-- 3. Secure Student RPC Functions (Students can submit their own score & check
--    their own reset flag without being able to read other students' scores)
create or replace function public.check_student_status(
  p_room_code text,
  p_name text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room text := coalesce(nullif(trim(p_room_code), ''), 'Grade 2');
  v_name_lower text := lower(trim(coalesce(p_name, '')));
  v_active boolean := true;
  v_reset boolean := false;
begin
  -- Only allow existing teacher-created rooms (never auto-create rooms from student RPCs!)
  if not exists (select 1 from public.classroom_state where room_code = v_room) then
    return jsonb_build_object(
      'classActive', true,
      'reset', false,
      'invalidRoom', true
    );
  end if;

  select class_active into v_active
  from public.classroom_state
  where room_code = v_room;

  if v_name_lower <> '' then
    select reset_requested into v_reset
    from public.student_scores
    where room_code = v_room and name_lower = v_name_lower;

    if coalesce(v_reset, false) then
      delete from public.student_scores
      where room_code = v_room and name_lower = v_name_lower;
      v_reset := true;
    else
      v_reset := false;
    end if;
  end if;

  return jsonb_build_object(
    'classActive', coalesce(v_active, true),
    'reset', v_reset
  );
end;
$$;

drop function if exists public.submit_student_score(text, text, integer, integer, integer, text);

drop function if exists public.resume_student_session(text, text);

create or replace function public.resume_student_session(
  p_room_code text,
  p_name text,
  p_passcode text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room text := coalesce(nullif(trim(p_room_code), ''), 'Grade 2');
  v_name text := left(trim(coalesce(p_name, '')), 24);
  v_name_lower text := lower(v_name);
  v_pass text := nullif(trim(coalesce(p_passcode, '')), '');
  v_roster_name text;
  v_roster_pass text;
  v_row public.student_scores%rowtype;
  v_other_rooms text[];
begin
  if v_name_lower = '' then
    return jsonb_build_object('found', false, 'reset', false);
  end if;

  -- Only allow existing teacher-created rooms
  if not exists (select 1 from public.classroom_state where room_code = v_room) then
    return jsonb_build_object('found', false, 'reset', false, 'invalidRoom', true);
  end if;

  -- Enforce teacher-managed roster membership!
  select name, passcode into v_roster_name, v_roster_pass
  from public.classroom_roster
  where room_code = v_room and name_lower = v_name_lower;

  if v_roster_name is null then
    select array_agg(room_code order by created_at desc) into v_other_rooms
    from public.classroom_roster
    where name_lower = v_name_lower and room_code <> v_room;

    return jsonb_build_object(
      'found', false,
      'reset', false,
      'blocked', false,
      'notOnRoster', true,
      'otherRooms', coalesce(to_jsonb(v_other_rooms), '[]'::jsonb)
    );
  end if;

  -- Emoji picture passcode check / first-time setup
  if v_roster_pass is null or v_roster_pass = '' then
    if v_pass is null then
      return jsonb_build_object(
        'found', false,
        'reset', false,
        'blocked', false,
        'notOnRoster', false,
        'needsPasscodeSetup', true,
        'name', v_roster_name
      );
    else
      update public.classroom_roster
      set passcode = left(v_pass, 48)
      where room_code = v_room and name_lower = v_name_lower;
    end if;
  else
    if v_pass is null or v_pass <> v_roster_pass then
      return jsonb_build_object(
        'found', false,
        'reset', false,
        'blocked', false,
        'notOnRoster', false,
        'wrongPasscode', true,
        'name', v_roster_name
      );
    end if;
  end if;

  select * into v_row
  from public.student_scores
  where room_code = v_room and name_lower = v_name_lower;

  if not found then
    return jsonb_build_object(
      'found', false,
      'reset', false,
      'blocked', false,
      'notOnRoster', false,
      'name', v_roster_name
    );
  end if;

  if coalesce(v_row.reset_requested, false) then
    delete from public.student_scores
    where room_code = v_room and name_lower = v_name_lower;
    return jsonb_build_object('found', false, 'reset', true, 'blocked', false, 'name', v_roster_name);
  end if;

  return jsonb_build_object(
    'found', true,
    'reset', false,
    'blocked', false,
    'notOnRoster', false,
    'name', v_roster_name,
    'stars', v_row.stars,
    'wpm', v_row.wpm,
    'accuracy', v_row.accuracy,
    'progress', coalesce(v_row.progress, '{}'::jsonb)
  );
end;
$$;

create or replace function public.submit_student_score(
  p_room_code text,
  p_name text,
  p_wpm integer,
  p_accuracy integer,
  p_stars integer,
  p_mission text,
  p_progress jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room text := coalesce(nullif(trim(p_room_code), ''), 'Grade 2');
  v_name text := left(trim(coalesce(p_name, '')), 24);
  v_name_lower text := lower(v_name);
  v_roster_name text;
  v_reset boolean := false;
begin
  if v_name_lower = '' then
    return jsonb_build_object('ok', false, 'reset', false);
  end if;

  -- Only allow existing teacher-created rooms
  if not exists (select 1 from public.classroom_state where room_code = v_room) then
    return jsonb_build_object('ok', false, 'reset', false, 'invalidRoom', true);
  end if;

  -- Only allow teacher-rostered students to save progress
  select name into v_roster_name
  from public.classroom_roster
  where room_code = v_room and name_lower = v_name_lower;

  if v_roster_name is null then
    return jsonb_build_object('ok', false, 'reset', false, 'blocked', false, 'notOnRoster', true);
  end if;

  select reset_requested into v_reset
  from public.student_scores
  where room_code = v_room and name_lower = v_name_lower;

  if coalesce(v_reset, false) then
    delete from public.student_scores
    where room_code = v_room and name_lower = v_name_lower;
    return jsonb_build_object('ok', true, 'reset', true);
  end if;

  insert into public.student_scores (
    room_code, name_lower, name, wpm, accuracy, stars, mission, progress, reset_requested, updated_at
  ) values (
    v_room,
    v_name_lower,
    v_roster_name,
    greatest(0, least(300, coalesce(p_wpm, 0))),
    greatest(0, least(100, coalesce(p_accuracy, 100))),
    greatest(0, coalesce(p_stars, 0)),
    left(coalesce(p_mission, ''), 80),
    coalesce(p_progress, '{}'::jsonb),
    false,
    now()
  )
  on conflict (room_code, name_lower) do update set
    name = excluded.name,
    wpm = excluded.wpm,
    accuracy = excluded.accuracy,
    stars = excluded.stars,
    mission = excluded.mission,
    progress = excluded.progress,
    updated_at = now();

  return jsonb_build_object('ok', true, 'reset', false);
end;
$$;

-- Privacy-safe classmate house directory (only returns public house appearance, never WPM/accuracy/mistakes)
create or replace function public.list_room_houses(
  p_room_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room text := coalesce(nullif(trim(p_room_code), ''), 'Grade 2');
  v_result jsonb;
begin
  if not exists (select 1 from public.classroom_state where room_code = v_room) then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'name', s.name,
      'stars', s.stars,
      'houseLevel', coalesce((s.progress ->> 'houseLevel')::integer, 0),
      'equippedHead', coalesce(s.progress ->> 'equippedHead', s.progress ->> 'characterId', 'fox'),
      'equippedBodyColor', coalesce(s.progress ->> 'equippedBodyColor', 'emerald'),
      'equippedPet', s.progress ->> 'equippedPet',
      'updatedAt', s.updated_at
    )
    order by s.updated_at desc
  ), '[]'::jsonb)
  into v_result
  from public.student_scores s
  where s.room_code = v_room
    and not coalesce(s.reset_requested, false);

  return v_result;
end;
$$;

-- Privacy-safe single neighbor house loader (returns only visual house state)
create or replace function public.get_neighbor_house(
  p_room_code text,
  p_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room text := coalesce(nullif(trim(p_room_code), ''), 'Grade 2');
  v_name_lower text := lower(trim(coalesce(p_name, '')));
  v_row public.student_scores%rowtype;
  v_p jsonb;
begin
  if v_name_lower = '' then
    return jsonb_build_object('found', false);
  end if;

  select * into v_row
  from public.student_scores
  where room_code = v_room
    and name_lower = v_name_lower
    and not coalesce(reset_requested, false);

  if not found then
    return jsonb_build_object('found', false);
  end if;

  v_p := coalesce(v_row.progress, '{}'::jsonb);

  return jsonb_build_object(
    'found', true,
    'house', jsonb_build_object(
      'name', v_row.name,
      'stars', v_row.stars,
      'houseLevel', coalesce((v_p ->> 'houseLevel')::integer, 0),
      'equippedHead', coalesce(v_p ->> 'equippedHead', v_p ->> 'characterId', 'fox'),
      'equippedBodyColor', coalesce(v_p ->> 'equippedBodyColor', 'emerald'),
      'equippedCarpet', coalesce(v_p ->> 'equippedCarpet', 'cream'),
      'equippedPet', v_p ->> 'equippedPet',
      'displayedFish', v_p ->> 'displayedFish',
      'displayedPlant', v_p ->> 'displayedPlant',
      'houseLayout', coalesce(v_p -> 'houseLayout', '{"slot_0":"bed_basic","slot_1":"table_basic"}'::jsonb),
      'houseLayoutRotations', coalesce(v_p -> 'houseLayoutRotations', '{}'::jsonb),
      'farmPlots', coalesce(v_p -> 'farmPlots', '[]'::jsonb),
      'worldTrophies', coalesce(v_p -> 'worldTrophies', '[]'::jsonb),
      'completedEvents', coalesce(v_p -> 'completedEvents', '[]'::jsonb)
    )
  );
end;
$$;

-- Privacy-safe room roster list for student sign-in picker (returns only names, alphabetically)
create or replace function public.list_room_roster(
  p_room_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room text := coalesce(nullif(trim(p_room_code), ''), 'Grade 2');
  v_result jsonb;
begin
  if not exists (select 1 from public.classroom_state where room_code = v_room) then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'name', r.name,
      'hasPasscode', (r.passcode is not null and r.passcode <> '')
    )
    order by r.name_lower asc
  ), '[]'::jsonb)
  into v_result
  from public.classroom_roster r
  where r.room_code = v_room;

  return v_result;
end;
$$;

grant usage on schema public to anon, authenticated;
grant select on table public.classroom_state to anon, authenticated;
grant insert, update, delete on table public.classroom_state to authenticated;
grant select, insert, update, delete on table public.student_scores to authenticated;
grant select, insert, update, delete on table public.classroom_roster to authenticated;

grant execute on function public.check_student_status(text, text) to anon, authenticated;
grant execute on function public.resume_student_session(text, text, text) to anon, authenticated;
grant execute on function public.submit_student_score(text, text, integer, integer, integer, text, jsonb) to anon, authenticated;
grant execute on function public.list_room_houses(text) to anon, authenticated;
grant execute on function public.get_neighbor_house(text, text) to anon, authenticated;
grant execute on function public.list_room_roster(text) to anon, authenticated;

-- 4. Enable Realtime for instant class lock & live leaderboard updates
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'classroom_state'
  ) then
    alter publication supabase_realtime add table public.classroom_state;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'student_scores'
  ) then
    alter publication supabase_realtime add table public.student_scores;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'classroom_roster'
  ) then
    alter publication supabase_realtime add table public.classroom_roster;
  end if;
end $$;
