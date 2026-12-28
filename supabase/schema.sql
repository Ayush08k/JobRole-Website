-- ============================================================
-- Jobrole (jobrole.freelanceayush.com) — Supabase Database Schema
-- Safe to re-run anytime (idempotent).
-- Run this entire script in your Supabase SQL Editor.
-- ============================================================

-- 1. Enable UUID extension & Job ID sequence (e.g., JOB-2026-1001)
create extension if not exists "pgcrypto";
create sequence if not exists public.job_code_seq start with 1001;

create or replace function public.generate_job_code()
returns text
language sql
set search_path = public
as $$
  select 'JOB-' || extract(year from now())::int::text || '-' || lpad(nextval('public.job_code_seq')::text, 4, '0');
$$;

-- 2. PROFILES table (stores all Job Seeker & Recruiter profile/company form data)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('seeker', 'recruiter')) default 'seeker',
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  email_verified boolean not null default false,
  email_verified_at timestamptz,
  location text default '',
  headline text default '',
  bio text default '',
  skills text[] default '{}',
  interested_fields text[] default '{}',
  work_status text default 'Fresher',
  target_role text default '',
  highest_education text default '',
  experience_years integer default 0,
  experiences jsonb not null default '[]'::jsonb,
  certificates jsonb not null default '[]'::jsonb,
  company_name text default '',
  company_website text default '',
  recruiter_designation text default '',
  company_size text default '',
  company_industry text default '',
  resume_url text default '',
  resume_filename text default '',
  is_admin boolean not null default false,
  is_verified_recruiter boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe idempotent migration for existing databases
alter table public.profiles
  add column if not exists email_verified boolean not null default false;
alter table public.profiles
  add column if not exists email_verified_at timestamptz;
alter table public.profiles
  add column if not exists resume_filename text default '';
alter table public.profiles
  add column if not exists experiences jsonb not null default '[]'::jsonb;
alter table public.profiles
  add column if not exists certificates jsonb not null default '[]'::jsonb;
alter table public.profiles
  add column if not exists interested_fields text[] default '{}';
alter table public.profiles
  add column if not exists work_status text default 'Fresher';
alter table public.profiles
  add column if not exists target_role text default '';
alter table public.profiles
  add column if not exists highest_education text default '';
alter table public.profiles
  add column if not exists recruiter_designation text default '';
alter table public.profiles
  add column if not exists company_size text default '';
alter table public.profiles
  add column if not exists company_industry text default '';
alter table public.profiles
  add column if not exists is_admin boolean not null default false;
alter table public.profiles
  add column if not exists is_verified_recruiter boolean not null default false;

-- 3. JOBS table (stores all Recruiter job postings with human-readable job_code)
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  job_code text not null unique default public.generate_job_code(),
  recruiter_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  company_name text not null,
  field text not null default '',
  location text not null,
  state text default '',
  work_mode text not null check (work_mode in ('On-site', 'Hybrid', 'Remote')) default 'On-site',
  job_type text not null check (job_type in ('Full-time', 'Part-time', 'Contract', 'Internship', 'Walk-in', 'Freelance')) default 'Full-time',
  experience_min integer not null default 0,
  experience_max integer not null default 2,
  salary_min integer,
  salary_max integer,
  currency text not null default 'INR',
  skills text[] default '{}',
  description text not null,
  responsibilities text[] default '{}',
  requirements text[] default '{}',
  openings integer not null default 1,
  screening_questions jsonb not null default '[]'::jsonb,
  walkin_date date,
  walkin_time text default '',
  walkin_venue text default '',
  walkin_map_url text default '',
  expires_at timestamptz,
  is_featured boolean not null default false,
  status text not null check (status in ('open', 'closed')) default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure existing tables get job_code column + backfill if upgraded
alter table public.jobs
  add column if not exists job_code text unique default public.generate_job_code();

-- Ensure existing tables get state & field columns for fast filtering
alter table public.jobs
  add column if not exists state text default '';
alter table public.jobs
  add column if not exists field text default '';
alter table public.jobs
  add column if not exists screening_questions jsonb not null default '[]'::jsonb;
alter table public.jobs
  add column if not exists walkin_date date;
alter table public.jobs
  add column if not exists walkin_time text default '';
alter table public.jobs
  add column if not exists walkin_venue text default '';
alter table public.jobs
  add column if not exists walkin_map_url text default '';
alter table public.jobs
  add column if not exists expires_at timestamptz;
alter table public.jobs
  add column if not exists is_featured boolean not null default false;

-- Enforce maximum of 20 custom screening questions per job at the database level
alter table public.jobs drop constraint if exists jobs_screening_questions_max_20;
alter table public.jobs add constraint jobs_screening_questions_max_20
  check (jsonb_typeof(screening_questions) = 'array' and jsonb_array_length(screening_questions) <= 20);

-- Ensure existing jobs table allows 'Walk-in' in job_type check constraint
alter table public.jobs drop constraint if exists jobs_job_type_check;
alter table public.jobs add constraint jobs_job_type_check
  check (job_type in ('Full-time', 'Part-time', 'Contract', 'Internship', 'Walk-in', 'Freelance'));

-- Index for fast category (job_type) + state filtering + deadline checks
create index if not exists idx_jobs_type_state on public.jobs (status, job_type, state);
create index if not exists idx_jobs_expires_at on public.jobs (expires_at);

update public.jobs
set job_code = public.generate_job_code()
where job_code is null or job_code = '';

create or replace function public.ensure_job_code()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.job_code is null or new.job_code = '' then
    new.job_code := public.generate_job_code();
  end if;
  return new;
end;
$$;

drop trigger if exists set_jobs_code on public.jobs;
create trigger set_jobs_code before insert on public.jobs
  for each row execute procedure public.ensure_job_code();

-- 4. APPLICATIONS table (stores all Job Seeker applications & statuses)
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  seeker_id uuid not null references public.profiles (id) on delete cascade,
  resume_url text not null default '',
  resume_filename text default '',
  cover_letter text default '',
  screening_answers jsonb not null default '[]'::jsonb,
  expected_salary integer,
  notice_period text default 'Immediate',
  status text not null check (status in ('applied', 'shortlisted', 'interview', 'rejected', 'hired')) default 'applied',
  interview_at timestamptz,
  interview_mode text default '',
  interview_link text default '',
  recruiter_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, seeker_id)
);

alter table public.applications
  add column if not exists resume_filename text default '';
alter table public.applications
  add column if not exists screening_answers jsonb not null default '[]'::jsonb;
alter table public.applications
  add column if not exists interview_at timestamptz;
alter table public.applications
  add column if not exists interview_mode text default '';
alter table public.applications
  add column if not exists interview_link text default '';
alter table public.applications
  add column if not exists recruiter_notes text default '';

-- 5. SAVED JOBS table (stores bookmarked jobs per seeker)
create table if not exists public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  seeker_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (job_id, seeker_id)
);

-- 6. Auto-create profile trigger on signup (stores ALL registration form fields)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (
    id, email, full_name, phone, location, role,
    work_status, target_role, highest_education, experience_years,
    company_name, recruiter_designation, company_size, company_industry, company_website,
    email_verified, email_verified_at
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'location', ''),
    case
      when (new.raw_user_meta_data ->> 'role') in ('seeker', 'recruiter')
        then (new.raw_user_meta_data ->> 'role')
      else 'seeker'
    end,
    coalesce(new.raw_user_meta_data ->> 'work_status', 'Fresher'),
    coalesce(new.raw_user_meta_data ->> 'target_role', ''),
    coalesce(new.raw_user_meta_data ->> 'highest_education', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'experience_years', '')::integer, 0),
    coalesce(new.raw_user_meta_data ->> 'company_name', ''),
    coalesce(new.raw_user_meta_data ->> 'recruiter_designation', ''),
    coalesce(new.raw_user_meta_data ->> 'company_size', ''),
    coalesce(new.raw_user_meta_data ->> 'company_industry', ''),
    coalesce(new.raw_user_meta_data ->> 'company_website', ''),
    (new.email_confirmed_at is not null),
    new.email_confirmed_at
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
    phone = case when excluded.phone <> '' then excluded.phone else public.profiles.phone end,
    location = case when excluded.location <> '' then excluded.location else public.profiles.location end,
    work_status = case when excluded.work_status <> '' then excluded.work_status else public.profiles.work_status end,
    target_role = case when excluded.target_role <> '' then excluded.target_role else public.profiles.target_role end,
    highest_education = case when excluded.highest_education <> '' then excluded.highest_education else public.profiles.highest_education end,
    experience_years = case when excluded.experience_years > 0 then excluded.experience_years else public.profiles.experience_years end,
    company_name = case when excluded.company_name <> '' then excluded.company_name else public.profiles.company_name end,
    recruiter_designation = case when excluded.recruiter_designation <> '' then excluded.recruiter_designation else public.profiles.recruiter_designation end,
    company_size = case when excluded.company_size <> '' then excluded.company_size else public.profiles.company_size end,
    company_industry = case when excluded.company_industry <> '' then excluded.company_industry else public.profiles.company_industry end,
    company_website = case when excluded.company_website <> '' then excluded.company_website else public.profiles.company_website end,
    email_verified = (public.profiles.email_verified or excluded.email_verified),
    email_verified_at = coalesce(public.profiles.email_verified_at, excluded.email_verified_at);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_jobs_updated_at on public.jobs;
create trigger set_jobs_updated_at before update on public.jobs
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_applications_updated_at on public.applications;
create trigger set_applications_updated_at before update on public.applications
  for each row execute procedure public.set_updated_at();

-- 8. Indexes for fast search & joins
create index if not exists idx_jobs_status_created on public.jobs (status, created_at desc);
create index if not exists idx_jobs_code on public.jobs (job_code);
create index if not exists idx_jobs_recruiter on public.jobs (recruiter_id);
create index if not exists idx_jobs_location on public.jobs using gin (to_tsvector('english', location));
create index if not exists idx_jobs_title on public.jobs using gin (to_tsvector('english', title || ' ' || company_name));
create index if not exists idx_applications_job on public.applications (job_id);
create index if not exists idx_applications_seeker on public.applications (seeker_id);
create index if not exists idx_saved_jobs_seeker on public.saved_jobs (seeker_id);

-- 9. RBAC Helper Functions (Strict Role-Based Access Control)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_recruiter()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'recruiter'
  );
$$;

create or replace function public.is_seeker()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'seeker'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_admin = true
  );
$$;

-- Strict login verification helper: returns the authenticated user's real DB role & is_admin flag
create or replace function public.get_verified_login_role()
returns table (
  user_role text,
  is_admin boolean
)
language sql
stable
security definer set search_path = public
as $$
  select p.role, p.is_admin
  from public.profiles p
  where p.id = auth.uid()
  limit 1;
$$;

grant execute on function public.get_verified_login_role() to authenticated;

-- Prevent any user from changing/escalating their own role, admin flag, or verified badge
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if old.role is distinct from new.role then
    raise exception 'Role cannot be changed after account registration (RBAC enforced).';
  end if;
  -- Only block browser/client roles (anon/authenticated) from self-promoting unless already admin.
  -- Allows Supabase SQL Editor (postgres), migrations, and backend service_role routes.
  if current_setting('role', true) in ('anon', 'authenticated')
     and not coalesce((select is_admin from public.profiles where id = auth.uid()), false) then
    if old.is_admin is distinct from new.is_admin then
      new.is_admin := old.is_admin;
    end if;
    if old.is_verified_recruiter is distinct from new.is_verified_recruiter then
      new.is_verified_recruiter := old.is_verified_recruiter;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_immutable_role on public.profiles;
create trigger enforce_immutable_role
  before update on public.profiles
  for each row execute procedure public.prevent_role_change();

-- Prevent client-side INSERT from setting privileged flags (is_admin, is_verified_recruiter, email_verified)
create or replace function public.enforce_safe_profile_insert()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if current_setting('role', true) in ('anon', 'authenticated') then
    new.is_admin := false;
    new.is_verified_recruiter := false;
    new.email_verified := false;
    new.email_verified_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_safe_profile_insert_trg on public.profiles;
create trigger enforce_safe_profile_insert_trg
  before insert on public.profiles
  for each row execute procedure public.enforce_safe_profile_insert();

-- Prevent non-admin recruiters from self-featuring their own job postings
create or replace function public.enforce_safe_job_flags()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if current_setting('role', true) in ('anon', 'authenticated')
     and not coalesce((select is_admin from public.profiles where id = auth.uid()), false) then
    if tg_op = 'INSERT' then
      new.is_featured := false;
    elsif old.is_featured is distinct from new.is_featured then
      new.is_featured := old.is_featured;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_safe_job_flags_trg on public.jobs;
create trigger enforce_safe_job_flags_trg
  before insert or update on public.jobs
  for each row execute procedure public.enforce_safe_job_flags();

-- Prevent reassigning job_id or seeker_id on an existing application
create or replace function public.enforce_immutable_application_keys()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if old.job_id is distinct from new.job_id or old.seeker_id is distinct from new.seeker_id then
    raise exception 'Application ownership cannot be reassigned.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_immutable_application_keys_trg on public.applications;
create trigger enforce_immutable_application_keys_trg
  before update on public.applications
  for each row execute procedure public.enforce_immutable_application_keys();

-- 10. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.saved_jobs enable row level security;

-- PROFILES policies (strict PII isolation: recruiters see ONLY seekers who applied to their jobs)
drop policy if exists "Public profiles are viewable by authenticated users" on public.profiles;
create policy "Public profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or (
      public.is_recruiter()
      and exists (
        select 1
        from public.applications a
        join public.jobs j on j.id = a.job_id
        where a.seeker_id = profiles.id
          and j.recruiter_id = auth.uid()
      )
    )
  );

-- Safe public view exposing ONLY non-sensitive company card details (no email, no is_admin, no seeker PII)
create or replace view public.public_company_profiles as
select
  id,
  company_name,
  company_website,
  company_size,
  company_industry,
  location,
  bio,
  phone,
  is_verified_recruiter
from public.profiles
where role = 'recruiter';

grant select on public.public_company_profiles to anon, authenticated;

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (
    auth.uid() = id
    and role in ('seeker', 'recruiter')
    and is_admin = false
    and is_verified_recruiter = false
    and email_verified = false
  );

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- JOBS policies (idempotent + strict Recruiter-only writes)
drop policy if exists "Anyone can view open jobs" on public.jobs;
create policy "Anyone can view open jobs"
  on public.jobs for select
  using (status = 'open' or recruiter_id = auth.uid());

drop policy if exists "Recruiters can create jobs" on public.jobs;
create policy "Recruiters can create jobs"
  on public.jobs for insert
  to authenticated
  with check (
    auth.uid() = recruiter_id
    and public.is_recruiter()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and coalesce(trim(p.full_name), '') <> ''
        and coalesce(trim(p.company_name), '') <> ''
        and coalesce(trim(p.recruiter_designation), '') <> ''
        and coalesce(trim(p.company_size), '') <> ''
        and coalesce(trim(p.company_industry), '') <> ''
        and coalesce(trim(p.company_website), '') <> ''
        and coalesce(trim(p.phone), '') <> ''
        and coalesce(trim(p.location), '') <> ''
        and coalesce(trim(p.bio), '') <> ''
    )
  );

drop policy if exists "Recruiters can update own jobs" on public.jobs;
create policy "Recruiters can update own jobs"
  on public.jobs for update
  to authenticated
  using (
    auth.uid() = recruiter_id
    and public.is_recruiter()
  )
  with check (
    auth.uid() = recruiter_id
    and public.is_recruiter()
  );

drop policy if exists "Recruiters can delete own jobs" on public.jobs;
create policy "Recruiters can delete own jobs"
  on public.jobs for delete
  to authenticated
  using (
    auth.uid() = recruiter_id
    and public.is_recruiter()
  );

-- APPLICATIONS policies (idempotent + strict Seeker-only apply, Recruiter-only status update)
drop policy if exists "Seekers can view own applications" on public.applications;
create policy "Seekers can view own applications"
  on public.applications for select
  to authenticated
  using (
    (seeker_id = auth.uid() and public.is_seeker())
    or exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.recruiter_id = auth.uid()
        and public.is_recruiter()
    )
  );

drop policy if exists "Seekers can apply to open jobs" on public.applications;
create policy "Seekers can apply to open jobs"
  on public.applications for insert
  to authenticated
  with check (
    seeker_id = auth.uid()
    and public.is_seeker()
    and exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.status = 'open'
        and (jobs.expires_at is null or jobs.expires_at > now())
    )
  );

drop policy if exists "Recruiters can update applications for own jobs" on public.applications;
create policy "Recruiters can update applications for own jobs"
  on public.applications for update
  to authenticated
  using (
    public.is_recruiter()
    and exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id and jobs.recruiter_id = auth.uid()
    )
  )
  with check (
    public.is_recruiter()
    and exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id and jobs.recruiter_id = auth.uid()
    )
  );

-- 10b. APPLICATION NOTES table (strictly isolated private recruiter notes — NEVER visible to seekers)
create table if not exists public.application_notes (
  application_id uuid primary key references public.applications (id) on delete cascade,
  recruiter_id uuid not null references public.profiles (id) on delete cascade,
  note text not null default '' check (char_length(note) <= 5000),
  updated_at timestamptz not null default now()
);

alter table public.application_notes enable row level security;

drop policy if exists "Owning recruiters can manage private application notes" on public.application_notes;
create policy "Owning recruiters can manage private application notes"
  on public.application_notes for all
  to authenticated
  using (
    public.is_admin()
    or (
      public.is_recruiter()
      and recruiter_id = auth.uid()
      and exists (
        select 1
        from public.applications a
        join public.jobs j on j.id = a.job_id
        where a.id = application_notes.application_id
          and j.recruiter_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_recruiter()
      and recruiter_id = auth.uid()
      and exists (
        select 1
        from public.applications a
        join public.jobs j on j.id = a.job_id
        where a.id = application_notes.application_id
          and j.recruiter_id = auth.uid()
      )
    )
  );

-- Migrate any legacy recruiter_notes column data into public.application_notes, then drop the exposed column
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'applications' and column_name = 'recruiter_notes'
  ) then
    insert into public.application_notes (application_id, recruiter_id, note)
    select a.id, j.recruiter_id, coalesce(a.recruiter_notes, '')
    from public.applications a
    join public.jobs j on j.id = a.job_id
    where coalesce(trim(a.recruiter_notes), '') <> ''
    on conflict (application_id) do nothing;

    alter table public.applications drop column recruiter_notes;
  end if;
end $$;

-- SAVED JOBS policies (idempotent + strict Seeker-only)
drop policy if exists "Seekers can manage own saved jobs" on public.saved_jobs;
create policy "Seekers can manage own saved jobs"
  on public.saved_jobs for all
  to authenticated
  using (seeker_id = auth.uid() and public.is_seeker())
  with check (seeker_id = auth.uid() and public.is_seeker());

-- 11. STORAGE BUCKET for resumes (PRIVATE bucket — served via short-lived signed URLs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  1048576,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 1048576,
  allowed_mime_types = array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

drop policy if exists "Authenticated users can upload their resume" on storage.objects;
create policy "Authenticated users can upload their resume"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own resume" on storage.objects;
create policy "Users can update their own resume"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Anyone can read resumes from bucket" on storage.objects;
drop policy if exists "Authorized users can read resumes" on storage.objects;
create policy "Authorized users can read resumes"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
      or (
        public.is_recruiter()
        and exists (
          select 1
          from public.applications a
          join public.jobs j on j.id = a.job_id
          where a.seeker_id::text = (storage.foldername(name))[1]
            and j.recruiter_id = auth.uid()
        )
      )
    )
  );

-- 12. SERVER-SIDE PAGINATED JOBS RPC (loads 10 at a time across ALL of India)
-- Prioritizes the seeker's interested_fields first, hides expired jobs, and puts featured jobs first.
drop function if exists public.get_paginated_jobs(integer, integer, text[], text, text);
create or replace function public.get_paginated_jobs(
  p_limit integer default 10,
  p_offset integer default 0,
  p_interests text[] default '{}',
  p_job_type text default null,
  p_state text default null
)
returns table (
  id uuid,
  job_code text,
  recruiter_id uuid,
  title text,
  company_name text,
  field text,
  location text,
  state text,
  work_mode text,
  job_type text,
  experience_min integer,
  experience_max integer,
  salary_min integer,
  salary_max integer,
  currency text,
  skills text[],
  description text,
  responsibilities text[],
  requirements text[],
  openings integer,
  screening_questions jsonb,
  walkin_date date,
  walkin_time text,
  walkin_venue text,
  walkin_map_url text,
  expires_at timestamptz,
  is_featured boolean,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  total_count bigint,
  is_interest_match boolean,
  is_verified_recruiter boolean
)
language sql
stable
security definer set search_path = public
as $$
  with filtered as (
    select
      j.*,
      coalesce(p.is_verified_recruiter, false) as is_verified_recruiter,
      case
        when coalesce(array_length(p_interests, 1), 0) = 0 then false
        else exists (
          select 1
          from unnest(p_interests) as i(val)
          where
            lower(coalesce(j.field, '')) like '%' || lower(i.val) || '%'
            or lower(j.title) like '%' || lower(split_part(i.val, ' ', 1)) || '%'
            or lower(array_to_string(coalesce(j.skills, '{}'), ' ')) like '%' || lower(split_part(i.val, ' ', 1)) || '%'
        )
      end as is_interest_match
    from public.jobs j
    left join public.profiles p on p.id = j.recruiter_id
    where j.status = 'open'
      and (j.expires_at is null or j.expires_at > now())
      and (p_job_type is null or p_job_type = '' or j.job_type = p_job_type)
      and (p_state is null or p_state = '' or p_state = 'all-openings' or j.state = p_state)
  )
  select
    f.id,
    f.job_code,
    f.recruiter_id,
    f.title,
    f.company_name,
    f.field,
    f.location,
    f.state,
    f.work_mode,
    f.job_type,
    f.experience_min,
    f.experience_max,
    f.salary_min,
    f.salary_max,
    f.currency,
    f.skills,
    f.description,
    f.responsibilities,
    f.requirements,
    f.openings,
    f.screening_questions,
    f.walkin_date,
    f.walkin_time,
    f.walkin_venue,
    f.walkin_map_url,
    f.expires_at,
    f.is_featured,
    f.status,
    f.created_at,
    f.updated_at,
    count(*) over () as total_count,
    f.is_interest_match,
    f.is_verified_recruiter
  from filtered f
  order by f.is_interest_match desc, f.is_featured desc, f.created_at desc
  limit greatest(1, least(coalesce(p_limit, 10), 50))
  offset greatest(0, coalesce(p_offset, 0));
$$;

grant execute on function public.get_paginated_jobs(integer, integer, text[], text, text) to anon, authenticated;

-- 13. EMAIL OTPS table (used by Brevo backend /api/otp/send & /api/otp/verify)
-- Strictly server-side only (service_role bypasses RLS; zero public/client access).
create table if not exists public.email_otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  purpose text not null check (purpose in ('register', 'reset_password')) default 'register',
  otp_hash text not null,
  attempts integer not null default 0,
  verified boolean not null default false,
  verified_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_email_otps_lookup
  on public.email_otps (email, purpose, created_at desc);

alter table public.email_otps enable row level security;
-- No anon/authenticated policies: only backend server routes (SUPABASE_SERVICE_ROLE_KEY) can read/write OTP hashes.

-- 14. LOGIN ATTEMPTS table (server-side brute-force lockout: 5 failed logins -> 10 min timeout)
-- Keyed by email and/or client IP so clearing localStorage or cookies CANNOT bypass it.
create table if not exists public.login_attempts (
  key text primary key,
  attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_login_attempts_locked_until
  on public.login_attempts (locked_until);

alter table public.login_attempts enable row level security;
-- Strictly server-side only (service_role bypasses RLS; zero public/client access).

-- 15. CONTACT MESSAGES table (stores submissions from /contact page with length bounds)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 160),
  subject text not null default '' check (char_length(subject) <= 160),
  message text not null check (char_length(message) between 10 and 3000),
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created
  on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "Anyone can submit contact messages" on public.contact_messages;
create policy "Anyone can submit contact messages"
  on public.contact_messages for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) between 2 and 120
    and position('@' in email) > 1
    and char_length(trim(message)) between 10 and 3000
  );

drop policy if exists "Only admins can read contact messages" on public.contact_messages;
create policy "Only admins can read contact messages"
  on public.contact_messages for select
  to authenticated
  using (public.is_admin());

-- 16. JOB ALERTS table (seekers subscribe ONLY their own verified account email)
create table if not exists public.job_alerts (
  id uuid primary key default gen_random_uuid(),
  seeker_id uuid references public.profiles (id) on delete cascade,
  email text not null,
  field text not null,
  state text not null default 'all-openings',
  active boolean not null default true,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (email, field, state)
);

create index if not exists idx_job_alerts_active
  on public.job_alerts (active, field, state);

alter table public.job_alerts enable row level security;

drop policy if exists "Seekers can manage own job alerts" on public.job_alerts;
create policy "Seekers can manage own job alerts"
  on public.job_alerts for all
  to authenticated
  using (seeker_id = auth.uid() and public.is_seeker())
  with check (
    seeker_id = auth.uid()
    and public.is_seeker()
    and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- 17. FEEDBACKS table (stores user/recruiter problem reports & feedback with length bounds)
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  user_name text not null default '' check (char_length(user_name) <= 120),
  user_email text not null default '' check (char_length(user_email) <= 160),
  user_role text not null default 'Guest' check (char_length(user_role) <= 40),
  page_url text not null default '' check (char_length(page_url) <= 300),
  problem text not null check (char_length(problem) between 5 and 3000),
  image_filename text not null default '' check (char_length(image_filename) <= 100),
  emailed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_feedbacks_created
  on public.feedbacks (created_at desc);

alter table public.feedbacks enable row level security;

drop policy if exists "Anyone can submit feedback" on public.feedbacks;
create policy "Anyone can submit feedback"
  on public.feedbacks for insert
  to anon, authenticated
  with check (char_length(trim(problem)) between 5 and 3000);

drop policy if exists "Only admins can read feedback" on public.feedbacks;
create policy "Only admins can read feedback"
  on public.feedbacks for select
  to authenticated
  using (public.is_admin());
