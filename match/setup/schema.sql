-- Sangam Match: complete database setup for Supabase.
-- Paste into Supabase > SQL Editor and run once. Safe to run again after an update.
-- Members can only reach data through the functions below; no table is writable directly.

create schema if not exists private;
grant usage on schema private to authenticated;

-- ───────────────────────── Tables ─────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  dob date not null,
  gender text not null check (gender in ('Man','Woman','Other')),
  looking_for text not null default 'All' check (looking_for in ('Man','Woman','All')),
  height_cm int check (height_cm between 90 and 250),
  marital_status text, religion text, category text, caste text, subcaste text, gotra text,
  mother_tongue text, diet text, smoking text, drinking text,
  education text, occupation_type text, job_title text, company text,
  income_lpa numeric check (income_lpa >= 0),
  city text, village text, native_place text, lat double precision, lng double precision,
  family_type text, about text check (char_length(about) <= 600),
  interests text[] not null default '{}',
  photos text[] not null default '{}' check (cardinality(photos) <= 6),
  guru_name text, guru_place text, upadesh text, last_sthan text,
  filters jsonb not null default '{}',
  show_online boolean not null default true,
  show_receipts boolean not null default true,
  show_income boolean not null default true,
  show_distance boolean not null default true,
  paused boolean not null default false,
  hidden boolean not null default false,          -- set after repeated reports; clear it by hand once reviewed
  lang text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- "Other" answers typed by members. They join everyone's dropdowns.
create table if not exists public.directory (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('religion','category','caste','subcaste','mother_tongue','diet','education',
    'occupation_type','city','interests','marital_status','guru_place','family_type')),
  value text not null check (char_length(value) between 2 and 60),
  parent text not null default '',
  hidden boolean not null default false,          -- set true to remove an unsuitable entry from the dropdowns
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists directory_unique on public.directory (kind, lower(value), lower(parent));

create table if not exists public.presence (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  online boolean not null default false,
  last_seen timestamptz not null default now()
);

create table if not exists public.swipes (
  swiper uuid not null references public.profiles(id) on delete cascade,
  target uuid not null references public.profiles(id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (swiper, target), check (swiper <> target)
);
create index if not exists swipes_target on public.swipes (target) where liked;

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles(id) on delete cascade,
  b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  ended_at timestamptz,
  unique (a, b), check (a < b)
);
create index if not exists matches_b on public.matches (b);

create table if not exists public.messages (
  id uuid primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  sender uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('text','image','video','voice','deleted')),
  body text check (char_length(body) <= 4000),
  media_path text, meta jsonb not null default '{}',
  reply_to uuid references public.messages(id) on delete set null,
  created_at timestamptz not null default clock_timestamp(),
  delivered_at timestamptz, read_at timestamptz
);
create index if not exists messages_by_match on public.messages (match_id, created_at desc);
create index if not exists messages_undelivered on public.messages (match_id) where delivered_at is null;

create table if not exists public.reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  emoji text check (char_length(emoji) <= 16),
  primary key (message_id, user_id)
);

create table if not exists public.match_reads (
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (match_id, user_id)
);

-- Pancha-Naama-Smarana videos and the votes of matches
create table if not exists public.naam_videos (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.naam_votes (
  owner uuid not null references public.naam_videos(user_id) on delete cascade,
  voter uuid not null references public.profiles(id) on delete cascade,
  correct boolean not null,
  created_at timestamptz not null default now(),
  primary key (owner, voter), check (owner <> voter)
);

create table if not exists public.blocks (
  blocker uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid references auth.users(id) on delete set null,
  target uuid, target_name text, match_id uuid,
  reason text not null, details text check (char_length(details) <= 1000),
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- Birth time, zodiac signs, partner expectations, notifications (added 30 Dec 2026)
alter table public.profiles
  add column if not exists birth_time time,                             -- as on an Indian clock; never shown to others
  add column if not exists birth_unknown boolean not null default false, -- the member does not know the time
  add column if not exists moon_pick text,                              -- chosen by the member when the date alone allows two signs
  add column if not exists sun_sign text,                               -- both signs are worked out by a trigger, never typed in
  add column if not exists moon_sign text,
  add column if not exists partner jsonb,                               -- null until the member has answered
  add column if not exists notices_seen timestamptz not null default '-infinity';

-- One row here = one update in every member's notification centre
create table if not exists public.notices (
  id bigint generated always as identity primary key,
  title_en text not null, title_hi text, title_mr text,
  body_en text, body_hi text, body_mr text,
  action text check (action in ('birth','partner','edit','naam','discover','foryou','me')),  -- page the button opens
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Internal helpers ─────────────────────────
create or replace function private.years(d date) returns int language sql stable set search_path = '' as
$$ select date_part('year', age(current_date, d))::int $$;

create or replace function private.km(a1 double precision, o1 double precision, a2 double precision, o2 double precision)
returns int language sql immutable set search_path = '' as $$
  select greatest(1, round(12742 * asin(least(1, sqrt(
    power(sin(radians(a2-a1)/2),2) + cos(radians(a1))*cos(radians(a2))*power(sin(radians(o2-o1)/2),2))))))::int $$;

-- True when filter k is not set, or v is one of its chosen values
create or replace function private.picked(f jsonb, k text, v text) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(f->k) is distinct from 'array' then true
              when jsonb_array_length(f->k) = 0 then true
              else coalesce((f->k) ? v, false) end $$;

create or replace function private.is_blocked(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker=x and blocked=y) or (blocker=y and blocked=x)) $$;

create or replace function private.is_matched(x text, y text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches where ended_at is null
    and ((a::text=x and b::text=y) or (a::text=y and b::text=x))) $$;

create or replace function private.in_match(m text, u text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches where id::text=m and ended_at is null and u in (a::text, b::text)) $$;

-- May this viewer load this person's profile photos?
create or replace function private.can_see(viewer text, target text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id::text = target and not p.hidden)
     and exists (select 1 from public.profiles v where v.id::text = viewer)
     and not exists (select 1 from public.blocks where (blocker::text=viewer and blocked::text=target)
                                                   or (blocker::text=target and blocked::text=viewer)) $$;

create or replace function private.other(m uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare r public.matches; begin
  select * into r from public.matches where id = m and ended_at is null and auth.uid() in (a, b);
  if not found then raise exception 'not_your_match' using errcode='42501'; end if;
  return case when r.a = auth.uid() then r.b else r.a end;
end $$;

create or replace function private.naam(target uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'has', exists (select 1 from public.naam_videos where user_id = target),
    'yes', (select count(*) from public.naam_votes where owner = target and correct),
    'no',  (select count(*) from public.naam_votes where owner = target and not correct)) $$;

-- ── Zodiac. Sun sign: Western calendar. Moon sign (rashi): Indian sidereal calendar, Lahiri ayanamsa.
create or replace function private.sign_name(deg double precision) returns text language sql immutable set search_path = '' as $$
  select (array['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'])
    [1 + floor((deg - 360*floor(deg/360)) / 30)::int] $$;

create or replace function private.sun_at(ts timestamptz) returns double precision language sql immutable set search_path = '' as $$
  select 280.46646 + 36000.76983*c + (1.914602 - 0.004817*c)*sind(m) + 0.019993*sind(2*m) + 0.000289*sind(3*m)
         - 0.00569 - 0.00478*sind(125.04 - 1934.136*c)
  from (select x.c, 357.52911 + 35999.05029*x.c as m from (select (extract(epoch from ts) + 65 - 946728000)::double precision / 3155760000 as c) x) y $$;

create or replace function private.moon_at(ts timestamptz) returns double precision language sql immutable set search_path = '' as $$
  with c as (select (extract(epoch from ts) + 65 - 946728000)::double precision / 3155760000 as c),
  a as (select c, 218.3164477 + 481267.88123421*c l, 297.8501921 + 445267.1114034*c d, 357.5291092 + 35999.0502909*c m,
               134.9633964 + 477198.8675055*c n, 93.272095 + 483202.0175233*c f, 1 - 0.002516*c e from c)
  select l + (select sum(k * power(a.e, abs(im)) * sind(id*a.d + im*a.m + jn*a.n + jf*a.f)) from (values
      (0,0,1,0,6.288774),(2,0,-1,0,1.274027),(2,0,0,0,0.658314),(0,0,2,0,0.213618),(0,1,0,0,-0.185116),(0,0,0,2,-0.114332),
      (2,0,-2,0,0.058793),(2,-1,-1,0,0.057066),(2,0,1,0,0.053322),(2,-1,0,0,0.045758),(0,1,-1,0,-0.040923),(1,0,0,0,-0.034720),
      (0,1,1,0,-0.030383),(2,0,0,-2,0.015327),(0,0,1,2,-0.012528),(0,0,1,-2,0.010980),(4,0,-1,0,0.010675),(0,0,3,0,0.010034),
      (4,0,-2,0,0.008548),(2,1,-1,0,-0.007888),(2,1,0,0,-0.006766),(1,0,-1,0,-0.005163),(1,1,0,0,0.004987),(2,-1,1,0,0.004036),
      (2,0,2,0,0.003994),(4,0,0,0,0.003861),(2,0,-3,0,0.003665)) v(id,im,jn,jf,k))
    - (23.85709 + 1.396971*c + 0.000309*c*c) from a $$;

-- { sun, moon } or, when the date alone allows two moon signs, { sun, options: [first, second] }
create or replace function private.zodiac(d date, t time) returns jsonb language plpgsql immutable set search_path = '' as $$
declare day timestamptz := (d::timestamp - interval '5 hours 30 minutes') at time zone 'UTC'; a text; b text; s text;
begin
  if d is null then return '{}'; end if;
  s := private.sign_name(private.sun_at(day + coalesce(t::interval, interval '12 hours')));
  if t is not null then return jsonb_build_object('sun', s, 'moon', private.sign_name(private.moon_at(day + t::interval))); end if;
  a := private.sign_name(private.moon_at(day)); b := private.sign_name(private.moon_at(day + interval '1 day'));
  return case when a = b then jsonb_build_object('sun', s, 'moon', a) else jsonb_build_object('sun', s, 'options', jsonb_build_array(a, b)) end;
end $$;

create or replace function private.set_signs() returns trigger language plpgsql set search_path = '' as $$
declare z jsonb;
begin
  if new.birth_time is not null then new.birth_unknown := false; new.moon_pick := null; end if;
  z := private.zodiac(new.dob, new.birth_time);
  if new.moon_pick is not null and not coalesce(z->'options' ? new.moon_pick, false) then new.moon_pick := null; end if;
  new.sun_sign := z->>'sun'; new.moon_sign := coalesce(z->>'moon', new.moon_pick);
  return new;
end $$;
drop trigger if exists set_signs on public.profiles;
create trigger set_signs before insert or update of dob, birth_time, birth_unknown, moon_pick on public.profiles
  for each row execute function private.set_signs();
update public.profiles set dob = dob where sun_sign is null;      -- members who joined before this existed

-- ── Partner expectations. e looks like {"age":{"min":24,"max":30,"must":true},"diet":{"in":["Pure veg"],"must":false},"note":"..."}
-- One row per expectation: ok is true, false, or left out when the person has not shared that detail.
create or replace function private.fit(e jsonb, p public.profiles) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('k', k, 'must', coalesce((x->>'must')::boolean, false), 'ok', ok))
      order by coalesce((x->>'must')::boolean, false) desc, k), '[]')
  from (select key k, value x, case
      when key = 'income' then case when p.show_income then p.income_lpa >= (value->>'min')::numeric end
      when key in ('age','height') then (select n >= coalesce((value->>'min')::int, 0) and n <= coalesce((value->>'max')::int, 999)
           from (select case key when 'age' then private.years(p.dob) else p.height_cm end n) q)
      else (select case when coalesce(v, '') not in ('', 'Prefer not to say', 'Caste no bar') then value->'in' ? v end from (select to_jsonb(p)->>key v) q)
    end ok from jsonb_each(coalesce(e, '{}')) where key <> 'note') y $$;

-- Does p pass every must-have in e? Details that p has not shared do not count against them.
create or replace function private.passes(e jsonb, p public.profiles) returns boolean
language sql stable security definer set search_path = '' as $$
  select not private.fit(e, p) @> '[{"must":true,"ok":false}]' $$;

-- 0 to 100 over both people's expectations; must-haves count double. Null when neither has any that can be checked.
create or replace function private.fit_score(both_ways jsonb) returns int
language sql immutable set search_path = '' as $$
  select round(100.0 * sum(w) filter (where ok) / nullif(sum(w), 0))::int
  from (select case when (x->>'must')::boolean then 2 else 1 end w, (x->>'ok')::boolean ok from jsonb_array_elements(both_ways) x where x ? 'ok') y $$;

-- Keeps only known, well-formed expectations
create or replace function private.clean_partner(e jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare k text; v jsonb; r jsonb := '{}'; lo int; hi int; must boolean; a jsonb;
begin
  if jsonb_typeof(e) is distinct from 'object' then raise exception 'bad_partner'; end if;
  for k, v in select * from jsonb_each(e) loop
    if k = 'note' then
      if trim(coalesce(v#>>'{}', '')) <> '' then r := r || jsonb_build_object('note', left(trim(v#>>'{}'), 400)); end if;
      continue;
    end if;
    if jsonb_typeof(v) is distinct from 'object' then continue; end if;
    must := coalesce(v->'must' = 'true'::jsonb, false);
    if k in ('age','height','income') then
      lo := case when jsonb_typeof(v->'min') = 'number' then (v->>'min')::numeric::int end;
      hi := case when jsonb_typeof(v->'max') = 'number' and k <> 'income' then (v->>'max')::numeric::int end;
      if k = 'age' then lo := greatest(lo, 18); hi := greatest(hi, 18); end if;
      if lo is null and hi is null then continue; end if;
      if hi < lo then raise exception 'bad_partner'; end if;
      r := r || jsonb_build_object(k, jsonb_strip_nulls(jsonb_build_object('min', lo, 'max', hi, 'must', must)));
    elsif k in ('marital_status','education','occupation_type','city','diet','smoking','drinking','mother_tongue','religion','category','caste','family_type','upadesh','moon_sign')
          and jsonb_typeof(v->'in') = 'array' then
      select jsonb_agg(x) into a from (select distinct left(x, 60) x from jsonb_array_elements_text(v->'in') x where trim(x) <> '' order by 1 limit 40) q;
      if a is not null then r := r || jsonb_build_object(k, jsonb_build_object('in', a, 'must', must)); end if;
    end if;
  end loop;
  return r;
end $$;

-- What this member still has to fill in. The app opens a pop-up for each entry until it is answered.
create or replace function private.needs(p public.profiles) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(array_remove(array[
    case when p.birth_time is null and not p.birth_unknown then 'birth' end,
    case when p.partner is null then 'partner' end], null)) $$;

-- What another member is allowed to see. Birth date and time, coordinates and settings never leave the database.
create or replace function private.card(p public.profiles, me public.profiles) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', p.id, 'name', p.name, 'age', private.years(p.dob), 'gender', p.gender, 'height_cm', p.height_cm,
    'marital_status', p.marital_status, 'religion', p.religion, 'category', p.category, 'caste', p.caste,
    'subcaste', p.subcaste, 'gotra', p.gotra, 'mother_tongue', p.mother_tongue, 'diet', p.diet,
    'smoking', p.smoking, 'drinking', p.drinking, 'education', p.education, 'occupation_type', p.occupation_type,
    'job_title', p.job_title, 'company', p.company,
    'income_lpa', case when p.show_income then p.income_lpa end,
    'city', p.city, 'village', p.village, 'native_place', p.native_place, 'family_type', p.family_type,
    'about', p.about, 'interests', to_jsonb(p.interests), 'photos', to_jsonb(p.photos),
    'guru_name', p.guru_name, 'guru_place', p.guru_place, 'upadesh', p.upadesh, 'last_sthan', p.last_sthan,
    'naam', private.naam(p.id), 'is_new', p.created_at > now() - interval '7 days',
    'sun_sign', p.sun_sign, 'moon_sign', p.moon_sign, 'partner', p.partner,
    'fit', jsonb_build_object('mine', f.mine, 'theirs', f.theirs, 'score', private.fit_score(f.mine || f.theirs)),
    'distance_km', case when p.show_distance then private.km(me.lat, me.lng, p.lat, p.lng) end))
  from (select private.fit(me.partner, p) mine, private.fit(p.partner, me) theirs) f $$;

create or replace function private.presence_of(target uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  -- Works both ways: whoever hides their own status cannot see anyone else's
  select case when t.show_online and v.show_online then jsonb_build_object(
      'visible', true,
      'online', coalesce(s.online and s.last_seen > now() - interval '60 seconds', false),
      'last_seen', s.last_seen)
    else jsonb_build_object('visible', false) end
  from public.profiles t join public.profiles v on v.id = auth.uid()
  left join public.presence s on s.user_id = t.id where t.id = target $$;

-- ───────────────────────── My profile ─────────────────────────
create or replace function public.get_me() returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(p) - 'lat' - 'lng' - 'notices_seen' || jsonb_build_object('has_location', p.lat is not null, 'needs', private.needs(p),
    'age', private.years(p.dob), 'naam', private.naam(p.id),
    'naam_path', (select path from public.naam_videos where user_id = p.id))
  from public.profiles p where p.id = auth.uid() $$;

create or replace function public.save_profile(d jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); old public.profiles; n public.profiles; ph text;
begin
  if me is null then raise exception 'not_signed_in' using errcode='42501'; end if;
  select * into old from public.profiles where id = me;
  -- Fields that are missing from d keep their old value
  n := jsonb_populate_record(old, d - array['id','filters','hidden','created_at','updated_at','show_online',
        'show_receipts','show_income','show_distance','paused','lang','looking_for','partner','sun_sign','moon_sign','notices_seen']);
  if old.id is not null then n.dob := old.dob; n.gender := old.gender; end if;   -- fixed after joining
  if n.dob is null or n.gender is null then raise exception 'missing_basics'; end if;
  if private.years(n.dob) < (case when n.gender = 'Man' then 21 else 18 end) then raise exception 'too_young'; end if;
  if private.years(n.dob) > 100 then raise exception 'bad_dob'; end if;
  if coalesce(cardinality(n.photos),0) = 0 then raise exception 'photo_needed'; end if;
  foreach ph in array n.photos loop
    if ph not like me::text || '/%' then raise exception 'bad_photo' using errcode='42501'; end if;
  end loop;
  if cardinality(coalesce(n.interests,'{}')) > 12 then raise exception 'too_many_interests'; end if;
  if coalesce(trim(n.guru_name),'') = '' or coalesce(trim(n.guru_place),'') = '' then raise exception 'guru_needed'; end if;
  -- Keep only a rough position (about 5 km), never the exact spot
  n.lat := round(n.lat::numeric / 0.05) * 0.05; n.lng := round(n.lng::numeric / 0.05) * 0.05;

  insert into public.profiles as p (id, name, dob, gender, looking_for, height_cm, marital_status, religion, category, caste,
    subcaste, gotra, mother_tongue, diet, smoking, drinking, education, occupation_type, job_title, company, income_lpa,
    city, village, native_place, lat, lng, family_type, about, interests, photos, guru_name, guru_place, upadesh, last_sthan,
    birth_time, birth_unknown, moon_pick)
  values (me, trim(n.name), n.dob, n.gender,
    case n.gender when 'Man' then 'Woman' when 'Woman' then 'Man' else 'All' end,
    n.height_cm, n.marital_status, n.religion, n.category, n.caste, n.subcaste, n.gotra, n.mother_tongue, n.diet, n.smoking,
    n.drinking, n.education, n.occupation_type, n.job_title, n.company, n.income_lpa, n.city, n.village, n.native_place,
    n.lat, n.lng, n.family_type, n.about, coalesce(n.interests,'{}'), n.photos, trim(n.guru_name), trim(n.guru_place),
    n.upadesh, n.last_sthan, n.birth_time, coalesce(n.birth_unknown, false), n.moon_pick)
  on conflict (id) do update set name=excluded.name, height_cm=excluded.height_cm, marital_status=excluded.marital_status,
    religion=excluded.religion, category=excluded.category, caste=excluded.caste, subcaste=excluded.subcaste, gotra=excluded.gotra,
    mother_tongue=excluded.mother_tongue, diet=excluded.diet, smoking=excluded.smoking, drinking=excluded.drinking,
    education=excluded.education, occupation_type=excluded.occupation_type, job_title=excluded.job_title, company=excluded.company,
    income_lpa=excluded.income_lpa, city=excluded.city, village=excluded.village, native_place=excluded.native_place,
    lat=excluded.lat, lng=excluded.lng, family_type=excluded.family_type, about=excluded.about, interests=excluded.interests,
    photos=excluded.photos, guru_name=excluded.guru_name, guru_place=excluded.guru_place, upadesh=excluded.upadesh,
    last_sthan=excluded.last_sthan, birth_time=excluded.birth_time, birth_unknown=excluded.birth_unknown, moon_pick=excluded.moon_pick,
    updated_at=now();
  return public.get_me();
end $$;

-- Shows the signs while someone is still typing their birth details
create or replace function public.zodiac(p_dob date, p_time time default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is not null and p_dob between '1900-01-01' and current_date then private.zodiac(p_dob, p_time) else '{}' end $$;

create or replace function public.save_birth(p_time time default null, p_moon text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set birth_time = p_time, birth_unknown = p_time is null, moon_pick = p_moon, updated_at = now() where id = auth.uid();
  return public.get_me();
end $$;

create or replace function public.save_partner(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set partner = private.clean_partner(p), updated_at = now() where id = auth.uid();
  return public.get_me();
end $$;

-- ───────────────────────── Notification centre ─────────────────────────
-- Members see the updates that came out after they joined
create or replace function public.my_notices() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('needs', private.needs(me), 'items', coalesce((
    select jsonb_agg(to_jsonb(n) - 'active' || jsonb_build_object('fresh', n.created_at > me.notices_seen) order by n.created_at desc, n.id desc)
    from (select * from public.notices where active and created_at > me.created_at and created_at <= now() order by created_at desc, id desc limit 50) n), '[]'))
  from public.profiles me where me.id = auth.uid() $$;

create or replace function public.seen_notices() returns void
language sql security definer set search_path = '' as $$ update public.profiles set notices_seen = now() where id = auth.uid() $$;

create or replace function public.save_settings(d jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set
    show_online   = coalesce((d->>'show_online')::boolean, show_online),
    show_receipts = coalesce((d->>'show_receipts')::boolean, show_receipts),
    show_income   = coalesce((d->>'show_income')::boolean, show_income),
    show_distance = coalesce((d->>'show_distance')::boolean, show_distance),
    paused        = coalesce((d->>'paused')::boolean, paused),
    lang          = coalesce(d->>'lang', lang),
    looking_for   = coalesce(d->>'looking_for', looking_for),
    filters       = coalesce(d->'filters', filters)
  where id = auth.uid();
  return public.get_me();
end $$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode='42501'; end if;
  delete from auth.users where id = auth.uid();   -- everything else cascades
end $$;

-- ───────────────────────── Directory ("Other" answers) ─────────────────────────
create or replace function public.get_directory() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'value',value,'parent',parent) order by value),'[]')
  from public.directory where not hidden $$;

create or replace function public.add_option(p_kind text, p_value text, p_parent text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare v text := regexp_replace(trim(p_value), '\s+', ' ', 'g'); found_value text;
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode='42501'; end if;
  if v ~* '(https?:|www\.|@|[<>]|\d{6,})' then raise exception 'bad_option'; end if;
  select value into found_value from public.directory
    where kind = p_kind and lower(value) = lower(v) and lower(parent) = lower(coalesce(p_parent,''));
  if found then return found_value; end if;
  if (select count(*) from public.directory where created_by = auth.uid() and created_at > now() - interval '1 day') >= 25
    then raise exception 'slow_down'; end if;
  insert into public.directory (kind, value, parent, created_by) values (p_kind, v, coalesce(p_parent,''), auth.uid())
    on conflict do nothing;
  return v;
end $$;

-- ───────────────────────── Discover and For You ─────────────────────────
create or replace function private.candidates(f jsonb, strict boolean) returns setof public.profiles
language sql stable security definer set search_path = '' as $$
  select p.* from public.profiles p, public.profiles me
  where me.id = auth.uid() and p.id <> me.id and not p.hidden and not p.paused and not me.hidden
    and (me.looking_for = 'All' or p.gender = me.looking_for)
    and (p.looking_for = 'All' or p.looking_for = me.gender)
    and not exists (select 1 from public.swipes s where s.swiper = me.id and s.target = p.id)
    and not private.is_blocked(me.id, p.id)
    and private.passes(me.partner, p)              -- people who miss one of my must-haves are not shown to me
    and private.years(p.dob) between greatest(18, coalesce((f->>'age_min')::int, 18)) and coalesce((f->>'age_max')::int, 100)
    and (not strict or (
          private.picked(f,'city',p.city) and private.picked(f,'religion',p.religion)
      and private.picked(f,'category',p.category) and private.picked(f,'caste',p.caste)
      and private.picked(f,'subcaste',p.subcaste) and private.picked(f,'mother_tongue',p.mother_tongue)
      and private.picked(f,'diet',p.diet) and private.picked(f,'education',p.education)
      and private.picked(f,'occupation_type',p.occupation_type) and private.picked(f,'marital_status',p.marital_status)
      and private.picked(f,'smoking',p.smoking) and private.picked(f,'drinking',p.drinking)
      and private.picked(f,'family_type',p.family_type)
      and (jsonb_typeof(f->'interests') is distinct from 'array' or jsonb_array_length(f->'interests') = 0
           or p.interests && array(select jsonb_array_elements_text(f->'interests')))
      and (f->>'height_min' is null or p.height_cm >= (f->>'height_min')::int)
      and (f->>'height_max' is null or p.height_cm <= (f->>'height_max')::int)
      and (f->>'income_min' is null or (p.show_income and p.income_lpa >= (f->>'income_min')::numeric))
      and (f->>'income_max' is null or (p.show_income and p.income_lpa <= (f->>'income_max')::numeric))
      and (f->>'distance' is null or (p.show_distance and private.km(me.lat,me.lng,p.lat,p.lng) <= (f->>'distance')::int))
      and (coalesce((f->>'endorsed')::boolean,false) = false or
           (select count(*) filter (where correct) > count(*) filter (where not correct) from public.naam_votes where owner=p.id))
    )) $$;

create or replace function public.discover(f jsonb default '{}', lim int default 20) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.card(x.p, me) order by x.rank desc), '[]') from public.profiles me
  cross join lateral (
    select c as p,
      (case when exists (select 1 from public.swipes s where s.swiper=c.id and s.target=me.id and s.liked) then 3 else 0 end)
      + cardinality(array(select unnest(c.interests) intersect select unnest(me.interests))) * 0.5
      + (case when c.city = me.city then 1 else 0 end)
      + (case when c.created_at > now() - interval '7 days' then 1 else 0 end)
      + coalesce(private.fit_score(private.fit(me.partner, c) || private.fit(c.partner, me)), 50) / 25.0
      - (case when private.passes(c.partner, me) then 0 else 3 end)
      + ('x' || substr(md5(c.id::text || me.id::text || current_date::text),1,6))::bit(24)::int / 8388608.0 as rank
    from private.candidates(f, true) c order by rank desc limit least(greatest(lim,1),50)) x
  where me.id = auth.uid() $$;

create or replace function public.for_you() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select * from public.profiles where id = auth.uid()),
  scored as (
    select c, me.filters f, private.passes(c.partner, me) i_pass,
      private.fit_score(private.fit(me.partner, c) || private.fit(c.partner, me)) fit,
      cardinality(array(select unnest(c.interests) intersect select unnest(me.interests))) shared,
      private.km(me.lat, me.lng, c.lat, c.lng) km, me.city my_city, me.mother_tongue my_tongue, me.diet my_diet,
      me.guru_place my_guru_place, me.education my_edu, abs(private.years(c.dob) - private.years(me.dob)) gap,
      private.picked(me.filters,'caste',c.caste) and private.picked(me.filters,'category',c.category)
        and private.picked(me.filters,'religion',c.religion) and private.picked(me.filters,'education',c.education)
        and private.picked(me.filters,'occupation_type',c.occupation_type) as fits
    from me, private.candidates(me.filters, false) c),
  ranked as (
    select c, shared*2 + (case when (c).city = my_city then 3 when (c).show_distance and km <= 100 then 1.5 else 0 end)
      + (case when (c).mother_tongue = my_tongue then 1 else 0 end) + (case when (c).diet = my_diet then 1 else 0 end)
      + (case when lower((c).guru_place) = lower(my_guru_place) then 3 else 0 end)
      + (case when (c).education = my_edu then 1 else 0 end) + (case when gap <= 4 then 1 else 0 end)
      + coalesce(fit, 50) / 20.0 - (case when i_pass then 0 else 4 end)
      + (case when fits then 3 else 0 end) + (case when (c).created_at > now() - interval '7 days' then 1 else 0 end) as score,
      array_remove(array[
        case when fit >= 80 and i_pass then 'fit:' || fit end,
        case when lower((c).guru_place) = lower(my_guru_place) then 'guru_place' end,
        case when shared > 0 then 'interests:' || shared end,
        case when (c).city = my_city then 'city' end,
        case when (c).city is distinct from my_city and (c).show_distance and km <= 100 then 'near' end,
        case when (c).education = my_edu then 'education' end,
        case when (c).mother_tongue = my_tongue then 'tongue' end,
        case when (c).diet = my_diet then 'diet' end], null) as reasons
    from scored order by 2 desc limit 40)
  select jsonb_build_object(
    'people', coalesce((select jsonb_agg(private.card(r.c, me) || jsonb_build_object('reasons', r.reasons) order by r.score desc)
                        from ranked r, me), '[]'),
    'likes', (select count(*) from public.swipes s join public.profiles l on l.id = s.swiper, me where s.target = me.id and s.liked and private.passes(me.partner, l)
              and not exists (select 1 from public.swipes m where m.swiper = me.id and m.target = s.swiper)
              and not private.is_blocked(me.id, s.swiper))) $$;

create or replace function public.swipe(p_target uuid, p_liked boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); m uuid;
begin
  if not private.can_see(me::text, p_target::text) or p_target = me then raise exception 'not_available'; end if;
  if (select hidden from public.profiles where id = me) then raise exception 'under_review'; end if;
  if not exists (select 1 from public.naam_videos where user_id = me) then raise exception 'video_needed'; end if;
  perform pg_advisory_xact_lock(hashtextextended(least(me,p_target)::text || greatest(me,p_target)::text, 0));
  insert into public.swipes (swiper, target, liked) values (me, p_target, p_liked)
    on conflict (swiper, target) do update set liked = excluded.liked, created_at = clock_timestamp();
  if p_liked and exists (select 1 from public.swipes where swiper = p_target and target = me and liked) then
    insert into public.matches (a, b) values (least(me,p_target), greatest(me,p_target)) on conflict do nothing;
    select id into m from public.matches where a = least(me,p_target) and b = greatest(me,p_target) and ended_at is null;
  end if;
  return jsonb_build_object('match_id', m);
end $$;

create or replace function public.undo_swipe() returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  select target into t from public.swipes where swiper = auth.uid() order by created_at desc limit 1;
  if t is null or exists (select 1 from public.matches where a = least(t,auth.uid()) and b = greatest(t,auth.uid()))
    then return null; end if;
  delete from public.swipes where swiper = auth.uid() and target = t;
  return t;
end $$;

create or replace function public.get_profile(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.card(p, me) from public.profiles p, public.profiles me
  where p.id = p_id and me.id = auth.uid() and private.can_see(me.id::text, p.id::text) $$;

-- ───────────────────────── Matches and chat ─────────────────────────
create or replace function private.message_json(m public.messages) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(m) || jsonb_build_object('reactions', coalesce(
    (select jsonb_object_agg(user_id, emoji) from public.reactions where message_id = m.id and emoji is not null), '{}')) $$;

-- Latest activity first, like WhatsApp
create or replace function public.my_matches() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'created_at', m.created_at, 'last_at', coalesce(m.last_message_at, m.created_at),
      'person', private.card(o, me), 'presence', private.presence_of(o.id),
      'last', (select to_jsonb(x) from public.messages x where x.match_id = m.id order by x.created_at desc limit 1),
      'unread', (select count(*) from public.messages x where x.match_id = m.id and x.sender <> me.id and x.kind <> 'deleted'
                 and x.created_at > coalesce((select last_read_at from public.match_reads r where r.match_id = m.id and r.user_id = me.id), '-infinity')),
      'my_vote', (select correct from public.naam_votes where owner = o.id and voter = me.id))
    order by coalesce(m.last_message_at, m.created_at) desc), '[]')
  from public.matches m join public.profiles me on me.id = auth.uid()
  join public.profiles o on o.id = case when m.a = me.id then m.b else m.a end
  where me.id in (m.a, m.b) and m.ended_at is null $$;

create or replace function public.get_messages(p_match uuid, p_before timestamptz default null, lim int default 40) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.other(p_match);
  return (select coalesce(jsonb_agg(private.message_json(x) order by x.created_at), '[]') from (
    select * from public.messages where match_id = p_match and (p_before is null or created_at < p_before)
    order by created_at desc limit least(greatest(lim,1),100)) x);
end $$;

create or replace function public.send_message(p_id uuid, p_match uuid, p_kind text, p_body text default null,
  p_media text default null, p_meta jsonb default '{}', p_reply uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r public.messages;
begin
  perform private.other(p_match);
  if p_kind = 'text' and coalesce(trim(p_body),'') = '' then raise exception 'empty_message'; end if;
  if p_kind in ('image','video','voice') and (p_media is null or p_media not like p_match::text || '/' || me::text || '/%')
    then raise exception 'bad_media' using errcode='42501'; end if;
  if p_kind not in ('text','image','video','voice') then raise exception 'bad_kind'; end if;
  if p_reply is not null and not exists (select 1 from public.messages where id = p_reply and match_id = p_match)
    then p_reply := null; end if;
  if (select count(*) from public.messages where sender = me and created_at > now() - interval '1 minute') >= 60
    then raise exception 'slow_down'; end if;
  insert into public.messages (id, match_id, sender, kind, body, media_path, meta, reply_to)
    values (p_id, p_match, me, p_kind, p_body, case when p_kind <> 'text' then p_media end, coalesce(p_meta,'{}'), p_reply)
    on conflict (id) do nothing;             -- a retry after a lost connection never sends twice
  select * into r from public.messages where id = p_id and sender = me;
  update public.matches set last_message_at = greatest(last_message_at, r.created_at) where id = p_match;
  return private.message_json(r);
end $$;

create or replace function public.delete_message(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare path text;
begin
  select media_path into path from public.messages where id = p_id and sender = auth.uid();
  update public.messages set kind='deleted', body=null, media_path=null, meta='{}' where id = p_id and sender = auth.uid();
  return path;
end $$;

create or replace function public.react(p_id uuid, p_emoji text) returns void
language plpgsql security definer set search_path = '' as $$
declare m uuid;
begin
  select match_id into m from public.messages where id = p_id and kind <> 'deleted';
  perform private.other(m);
  insert into public.reactions (message_id, user_id, match_id, emoji) values (p_id, auth.uid(), m, p_emoji)
    on conflict (message_id, user_id) do update set emoji = excluded.emoji;
end $$;

create or replace function public.mark_delivered() returns void
language sql security definer set search_path = '' as $$
  update public.messages x set delivered_at = now() from public.matches m
  where x.match_id = m.id and auth.uid() in (m.a, m.b) and m.ended_at is null
    and x.sender <> auth.uid() and x.delivered_at is null $$;

create or replace function public.mark_read(p_match uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o uuid := private.other(p_match);
begin
  insert into public.match_reads values (p_match, auth.uid(), clock_timestamp())
    on conflict (match_id, user_id) do update set last_read_at = excluded.last_read_at;
  update public.messages set delivered_at = coalesce(delivered_at, now()),
    -- Blue ticks only when both people have read receipts on
    read_at = case when (select bool_and(show_receipts) from public.profiles where id in (o, auth.uid())) then now() end
  where match_id = p_match and sender = o and read_at is null
    and (delivered_at is null or (select bool_and(show_receipts) from public.profiles where id in (o, auth.uid())));
end $$;

create or replace function public.heartbeat(p_online boolean default true) returns void
language sql security definer set search_path = '' as $$
  insert into public.presence (user_id, online, last_seen)
    select id, p_online, now() from public.profiles where id = auth.uid()
  on conflict (user_id) do update set online = excluded.online, last_seen = excluded.last_seen $$;

create or replace function public.get_presence(p_match uuid) returns jsonb
language sql stable security definer set search_path = '' as $$ select private.presence_of(private.other(p_match)) $$;

create or replace function public.unmatch(p_match uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin perform private.other(p_match); update public.matches set ended_at = now() where id = p_match; end $$;

-- ───────────────────────── Pancha-Naama-Smarana ─────────────────────────
create or replace function public.naam_save(p_path text) returns text
language plpgsql security definer set search_path = '' as $$
declare old text;
begin
  if p_path not like auth.uid()::text || '/%' then raise exception 'bad_media' using errcode='42501'; end if;
  select path into old from public.naam_videos where user_id = auth.uid();
  delete from public.naam_videos where user_id = auth.uid();       -- a new video starts with no votes
  insert into public.naam_videos (user_id, path) values (auth.uid(), p_path);
  return old;
end $$;

create or replace function public.naam_view(p_match uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.naam(o.id) || jsonb_build_object(
    'path', (select path from public.naam_videos where user_id = o.id),
    'my_vote', (select correct from public.naam_votes where owner = o.id and voter = auth.uid()))
  from (select private.other(p_match) id) o $$;

create or replace function public.naam_vote(p_match uuid, p_correct boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o uuid := private.other(p_match);
begin
  if not exists (select 1 from public.naam_videos where user_id = o) then raise exception 'no_video'; end if;
  insert into public.naam_votes (owner, voter, correct) values (o, auth.uid(), p_correct)
    on conflict (owner, voter) do update set correct = excluded.correct, created_at = now();
  return public.naam_view(p_match);
end $$;

-- ───────────────────────── Safety ─────────────────────────
create or replace function public.block_user(p_target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.blocks (blocker, blocked) values (auth.uid(), p_target) on conflict do nothing;
  update public.matches set ended_at = now() where a = least(auth.uid(),p_target) and b = greatest(auth.uid(),p_target) and ended_at is null;
end $$;

create or replace function public.unblock_user(p_target uuid) returns void
language sql security definer set search_path = '' as $$ delete from public.blocks where blocker = auth.uid() and blocked = p_target $$;

create or replace function public.my_blocks() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) order by b.created_at desc),'[]')
  from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = auth.uid() $$;

create or replace function public.report_user(p_target uuid, p_reason text, p_details text default null, p_match uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or auth.uid() = p_target then raise exception 'not_allowed' using errcode='42501'; end if;
  insert into public.reports (reporter, target, target_name, match_id, reason, details)
    select auth.uid(), p.id, p.name, p_match, p_reason, p_details from public.profiles p where p.id = p_target;
  -- Three different members reporting hides the profile until you have looked at it
  if (select count(distinct reporter) from public.reports where target = p_target and status = 'open') >= 3 then
    update public.profiles set hidden = true where id = p_target;
  end if;
end $$;

-- ───────────────────────── Locks ─────────────────────────
do $$ declare t text; begin
  foreach t in array array['profiles','directory','presence','swipes','matches','messages','reactions','match_reads',
                           'naam_videos','naam_votes','blocks','reports','notices'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Read access for live updates only
grant select on public.matches, public.messages, public.reactions to authenticated;
drop policy if exists "own matches" on public.matches;
create policy "own matches" on public.matches for select to authenticated using ((select auth.uid()) in (a, b));
drop policy if exists "own messages" on public.messages;
create policy "own messages" on public.messages for select to authenticated using (private.in_match(match_id::text, (select auth.uid())::text));
drop policy if exists "own reactions" on public.reactions;
create policy "own reactions" on public.reactions for select to authenticated using (private.in_match(match_id::text, (select auth.uid())::text));

revoke execute on all functions in schema public, private from public, anon;
grant execute on all functions in schema public to authenticated;
revoke execute on all functions in schema private from authenticated;
grant execute on function private.in_match(text,text), private.is_matched(text,text), private.can_see(text,text) to authenticated;

-- ───────────────────────── Files ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos','photos',false, 10485760, array['image/webp','image/jpeg']),
  ('naam','naam',false, 52428800, array['video/mp4','video/webm']),
  ('chat','chat',false, 52428800, array['image/webp','image/jpeg','image/gif','video/mp4','video/webm','video/quicktime','audio/mp4','audio/webm','audio/ogg'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "sangam add files" on storage.objects;
create policy "sangam add files" on storage.objects for insert to authenticated with check (
  (bucket_id in ('photos','naam') and (storage.foldername(name))[1] = (select auth.uid())::text)
  or (bucket_id = 'chat' and (storage.foldername(name))[2] = (select auth.uid())::text
      and private.in_match((storage.foldername(name))[1], (select auth.uid())::text)));
drop policy if exists "sangam read files" on storage.objects;
create policy "sangam read files" on storage.objects for select to authenticated using (
  (bucket_id in ('photos','naam') and (storage.foldername(name))[1] = (select auth.uid())::text)
  or (bucket_id = 'photos' and private.can_see((select auth.uid())::text, (storage.foldername(name))[1]))
  or (bucket_id = 'naam' and private.is_matched((select auth.uid())::text, (storage.foldername(name))[1]))
  or (bucket_id = 'chat' and ((storage.foldername(name))[2] = (select auth.uid())::text
      or private.in_match((storage.foldername(name))[1], (select auth.uid())::text))));
drop policy if exists "sangam delete files" on storage.objects;
create policy "sangam delete files" on storage.objects for delete to authenticated using (
  (bucket_id in ('photos','naam') and (storage.foldername(name))[1] = (select auth.uid())::text)
  or (bucket_id = 'chat' and (storage.foldername(name))[2] = (select auth.uid())::text));

-- ───────────────────────── Live updates ─────────────────────────
do $$ declare t text; begin
  foreach t in array array['matches','messages','reactions'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t)
      then execute format('alter publication supabase_realtime add table public.%I', t); end if;
  end loop;
end $$;

-- Typing signals travel on a private channel named after the match
drop policy if exists "sangam typing read" on realtime.messages;
create policy "sangam typing read" on realtime.messages for select to authenticated
  using (private.in_match((select realtime.topic()), (select auth.uid())::text));
drop policy if exists "sangam typing send" on realtime.messages;
create policy "sangam typing send" on realtime.messages for insert to authenticated
  with check (private.in_match((select realtime.topic()), (select auth.uid())::text));
