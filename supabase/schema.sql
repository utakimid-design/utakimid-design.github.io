-- =====================================================================
-- UTA Portfolio CMS — Supabase 스키마
-- Supabase 대시보드 → SQL Editor 에 붙여넣고 실행하세요.
-- 실행 전, 아래 'YOUR_ADMIN_EMAIL@example.com' 을 관리자 이메일로 모두 바꿔주세요. (4곳)
-- =====================================================================

-- 1) 사이트 콘텐츠: 문서 1개(id='main')에 jsonb 로 저장
create table if not exists public.site_content (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

-- 누구나 읽기 (배포 사이트)
drop policy if exists "site_content public read" on public.site_content;
create policy "site_content public read"
  on public.site_content for select
  using (true);

-- 관리자 계정만 쓰기
drop policy if exists "site_content admin insert" on public.site_content;
create policy "site_content admin insert"
  on public.site_content for insert to authenticated
  with check ((auth.jwt() ->> 'email') = 'YOUR_ADMIN_EMAIL@example.com');

drop policy if exists "site_content admin update" on public.site_content;
create policy "site_content admin update"
  on public.site_content for update to authenticated
  using ((auth.jwt() ->> 'email') = 'YOUR_ADMIN_EMAIL@example.com')
  with check ((auth.jwt() ->> 'email') = 'YOUR_ADMIN_EMAIL@example.com');

-- 2) 이미지 저장소: 공개 버킷 'media'
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media public read" on storage.objects;
create policy "media public read"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "media admin write" on storage.objects;
create policy "media admin write"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (auth.jwt() ->> 'email') = 'YOUR_ADMIN_EMAIL@example.com');
