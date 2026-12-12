-- =====================================================================
-- IRFAN KUSNADI - Digital CV & Portfolio
-- Jalankan SELURUH file ini di Supabase Dashboard > SQL Editor.
-- Aman dijalankan ulang (data yang sudah ada tidak ditimpa).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Daftar admin ----------
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- Konten ----------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  full_name text not null default '',
  profession text not null default '',
  headline text not null default '',
  bio text not null default '',
  background text not null default '',
  interests text not null default '',
  career_summary text not null default '',
  profile_image text not null default '',
  profile_image_path text not null default '',
  location text not null default '',
  availability_status text not null default ''
    check (availability_status in ('', 'available', 'limited', 'unavailable')),
  whatsapp_number text not null default ''
    check (whatsapp_number = '' or whatsapp_number ~ '^[1-9][0-9]{8,14}$'),
  updated_at timestamptz not null default now()
);

create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'work' check (kind in ('work', 'organization')),
  company text not null check (length(trim(company)) > 0),
  position text not null default '',
  location text not null default '',
  start_date date,
  end_date date,
  is_current boolean not null default false,
  period_label text not null default '',
  description text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'formal' check (kind in ('formal', 'pesantren', 'course')),
  institution text not null check (length(trim(institution)) > 0),
  degree text not null default '',
  start_year integer check (start_year between 1950 and 2100),
  end_year integer check (end_year between 1950 and 2100),
  description text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  category text not null default 'Design Skills',
  description text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  category text not null default '',
  image_url text not null check (image_url ~ '^https://'),
  image_path text not null default '',
  project_year integer check (project_year between 1950 and 2100),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------- updated_at otomatis ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.site_settings;
create trigger settings_touch before update on public.site_settings
  for each row execute function public.touch_updated_at();

-- ---------- Pengecekan admin ----------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.app_admins a where a.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Row Level Security ----------
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;
-- app_admins sengaja tanpa policy: hanya bisa diubah dari SQL Editor / Dashboard.

do $$
declare
  t text;
  public_rule text;
begin
  foreach t in array array['profiles','experiences','education','skills','projects','site_settings'] loop
    public_rule := case when t in ('profiles','site_settings') then 'true' else 'is_published' end;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "public_read" on public.%I', t);
    execute format('drop policy if exists "admin_all" on public.%I', t);
    execute format('create policy "public_read" on public.%I for select to anon, authenticated using (%s)', t, public_rule);
    execute format('create policy "admin_all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Bucket publik: gambar dapat dibuka lewat URL-nya. Daftar file, upload,
-- ubah, dan hapus hanya untuk admin, di folder profile/ dan projects/.
drop policy if exists "portfolio_admin_select" on storage.objects;
drop policy if exists "portfolio_admin_insert" on storage.objects;
drop policy if exists "portfolio_admin_update" on storage.objects;
drop policy if exists "portfolio_admin_delete" on storage.objects;

create policy "portfolio_admin_select" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
create policy "portfolio_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and public.is_admin()
              and (storage.foldername(name))[1] in ('profile','projects'));
create policy "portfolio_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio' and public.is_admin())
  with check (bucket_id = 'portfolio' and public.is_admin()
              and (storage.foldername(name))[1] in ('profile','projects'));
create policy "portfolio_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());

-- ---------- Data awal (hanya fakta; sisanya diisi lewat Admin Panel) ----------
insert into public.profiles (full_name, profession, headline, bio, background, career_summary)
values (
  'Irfan Kusnadi',
  'Graphic Designer',
  'Graphic Designer dengan latar belakang Ilmu Komputer.',
  'Saya Irfan Kusnadi, seorang Graphic Designer.',
  'Lulusan S1 Ilmu Komputer Universitas Ibrahimy, dengan riwayat pendidikan di Ponpes Salafiyah Syafi''iyah Sukorejo Situbondo.',
  'Pernah menjadi Guru Produktif DKV di SMK An Nafiah Tempeh dan Operator di Percetakan DPrint Bondowoso.'
) on conflict (singleton) do nothing;

insert into public.experiences (kind, company, position, location, period_label, description, sort_order, is_published)
select * from (values
  ('work', 'SMK An Nafiah Tempeh', 'Guru Produktif DKV', 'Lumajang', '', '', 1, true),
  ('work', 'Percetakan DPrint', 'Operator', 'Bondowoso', 'Sekitar 5 bulan', 'Operator percetakan, dengan pengalaman membantu pekerjaan desain.', 2, true),
  ('organization', 'Organisasi Santri', 'Divisi Infokom', '', '', 'Membuat poster kegiatan.', 3, true)
) v where not exists (select 1 from public.experiences);

insert into public.education (kind, institution, degree, start_year, end_year, description, sort_order, is_published)
select * from (values
  ('formal', 'Universitas Ibrahimy', 'S1 Ilmu Komputer', 2019, 2024, '', 1, true),
  ('pesantren', 'Ponpes Salafiyah Syafi''iyah Sukorejo Situbondo', 'Pondok Pesantren', null::int, null::int, '', 2, true),
  ('course', 'Ruang Edit', 'Kelas Desain', null::int, null::int, '', 3, true)
) v where not exists (select 1 from public.education);

insert into public.skills (name, category, sort_order, is_published)
select 'Desain Poster', 'Design Skills', 1, true
where not exists (select 1 from public.skills);

insert into public.site_settings (setting_key, setting_value) values
  ('whatsapp_message', 'Halo Irfan, saya tertarik untuk mengetahui lebih lanjut mengenai profil dan karya Anda.'),
  ('contact_email', ''),
  ('instagram_url', ''),
  ('external_portfolio_url', ''),
  ('cv_show_photo', 'true')
on conflict (setting_key) do nothing;

-- ---------- MENAMBAHKAN ADMIN ----------
-- 1) Buat user di Authentication > Users > Add user (centang Auto Confirm User).
-- 2) Ganti email di bawah, hapus tanda "--", lalu jalankan baris ini saja.
--
-- insert into public.app_admins (user_id)
-- select id from auth.users where email = 'email-kamu@contoh.com'
-- on conflict do nothing;
