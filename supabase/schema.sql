-- Computer Engineering Portfolio: Supabase schema + row-level security.
-- Run this entire file in Supabase Dashboard > SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

create table if not exists public.portfolio_content (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null default '',
  description text not null default '',
  category text not null default 'Other Projects',
  technologies text[] not null default '{}',
  cover_url text not null default '',
  gallery_urls text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  featured boolean not null default false,
  completed_at date,
  github_url text not null default '',
  demo_url text not null default '',
  documentation_url text not null default '',
  sort_order integer not null default 0,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects add column if not exists sort_order integer not null default 0;

create index if not exists projects_public_order_idx
  on public.projects (sort_order, status, featured desc, completed_at desc, created_at desc);
create index if not exists projects_category_idx on public.projects (category);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 100),
  email text not null check (char_length(trim(email)) between 3 and 254),
  subject text not null default '' check (char_length(subject) <= 180),
  message text not null check (char_length(trim(message)) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

-- Keep updated_at current for admin edits.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists portfolio_content_set_updated_at on public.portfolio_content;
create trigger portfolio_content_set_updated_at
before update on public.portfolio_content
for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- Explicit API grants. RLS policies below further restrict each operation.
grant usage on schema public to anon, authenticated;
grant select on public.portfolio_content to anon, authenticated;
grant insert, update on public.portfolio_content to authenticated;
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;
grant select on public.admin_users to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, delete on public.contact_messages to authenticated;

-- Row-level security is enabled on every application table.
alter table public.admin_users enable row level security;
alter table public.portfolio_content enable row level security;
alter table public.projects enable row level security;
alter table public.contact_messages enable row level security;

-- Administrators can verify only their own admin record. No public enumeration.
drop policy if exists "Admins can read their own admin record" on public.admin_users;
create policy "Admins can read their own admin record"
on public.admin_users for select
to authenticated
using (user_id = auth.uid());

-- Public visitors can read site content. Only verified admins may insert/update it.
drop policy if exists "Public can read portfolio content" on public.portfolio_content;
create policy "Public can read portfolio content"
on public.portfolio_content for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert portfolio content" on public.portfolio_content;
create policy "Admins can insert portfolio content"
on public.portfolio_content for insert
to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins can update portfolio content" on public.portfolio_content;
create policy "Admins can update portfolio content"
on public.portfolio_content for update
to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

-- Published projects are public. Drafts are visible only to administrators.
drop policy if exists "Public can read published projects and admins all projects" on public.projects;
create policy "Public can read published projects and admins all projects"
on public.projects for select
to anon, authenticated
using (status = 'published' or public.is_portfolio_admin());

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects"
on public.projects for insert
to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
on public.projects for update
to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
on public.projects for delete
to authenticated
using (public.is_portfolio_admin());

-- Anyone may submit a contact form; only administrators can read/delete submissions.
drop policy if exists "Visitors can submit contact messages" on public.contact_messages;
create policy "Visitors can submit contact messages"
on public.contact_messages for insert
to anon, authenticated
with check (
  char_length(trim(name)) between 1 and 100
  and char_length(trim(email)) between 3 and 254
  and char_length(subject) <= 180
  and char_length(trim(message)) between 1 and 5000
);

drop policy if exists "Admins can read contact messages" on public.contact_messages;
create policy "Admins can read contact messages"
on public.contact_messages for select
to authenticated
using (public.is_portfolio_admin());

drop policy if exists "Admins can delete contact messages" on public.contact_messages;
create policy "Admins can delete contact messages"
on public.contact_messages for delete
to authenticated
using (public.is_portfolio_admin());

-- Public image/document delivery; uploads and modifications are admin-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-images', 'project-images', true, 12582912, array['image/jpeg','image/png','image/webp','image/gif']),
  ('project-documents', 'project-documents', true, 12582912, array['application/pdf']),
  ('profile-assets', 'profile-assets', true, 12582912, array['image/jpeg','image/png','image/webp','image/gif','application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio assets" on storage.objects;
create policy "Public can view portfolio assets"
on storage.objects for select
to anon, authenticated
using (bucket_id in ('project-images', 'project-documents', 'profile-assets'));

drop policy if exists "Admins can upload portfolio assets" on storage.objects;
create policy "Admins can upload portfolio assets"
on storage.objects for insert
to authenticated
with check (
  bucket_id in ('project-images', 'project-documents', 'profile-assets')
  and public.is_portfolio_admin()
);

drop policy if exists "Admins can update portfolio assets" on storage.objects;
create policy "Admins can update portfolio assets"
on storage.objects for update
to authenticated
using (
  bucket_id in ('project-images', 'project-documents', 'profile-assets')
  and public.is_portfolio_admin()
)
with check (
  bucket_id in ('project-images', 'project-documents', 'profile-assets')
  and public.is_portfolio_admin()
);

drop policy if exists "Admins can delete portfolio assets" on storage.objects;
create policy "Admins can delete portfolio assets"
on storage.objects for delete
to authenticated
using (
  bucket_id in ('project-images', 'project-documents', 'profile-assets')
  and public.is_portfolio_admin()
);

-- Optional initial singleton row; the app will render its editable defaults until you save content.
insert into public.portfolio_content (id, data)
values (1, '{}'::jsonb)
on conflict (id) do nothing;
