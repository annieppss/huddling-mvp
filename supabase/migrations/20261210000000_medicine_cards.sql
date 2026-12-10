-- Medicine cards: table, private photo bucket and row level security.
-- Apply once in the Supabase SQL Editor (or with the Supabase CLI).
-- Anonymous sign-ins must be enabled: Authentication > Sign In / Providers > Anonymous.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------
create table if not exists public.medicine_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '',
  purpose text not null default '',
  instructions text not null default '',
  expiry_date date,
  category text not null default '모름'
    check (category in ('모름', '일반의약품', '처방약', '의약품 아님')),
  source text not null default '미확인'
    check (source in ('미확인', '제품 설명서', '판매자나 약사 설명', '기억이나 메모')),
  classification_evidence text
    check (classification_evidence in ('제품 포장의 표시', '공식 설명서', '약사나 판매자에게 확인')),
  photo_path text not null,
  created_at timestamptz not null default now(),
  -- Evidence only makes sense for categories that can be exported as PNG.
  constraint medicine_cards_evidence_only_when_exportable
    check (classification_evidence is null or category in ('일반의약품', '의약품 아님'))
);

create index if not exists medicine_cards_user_created_idx
  on public.medicine_cards (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row level security: a session can only touch its own cards
-- ---------------------------------------------------------------------------
alter table public.medicine_cards enable row level security;

revoke all on public.medicine_cards from anon;
grant select, insert, update, delete on public.medicine_cards to authenticated;

drop policy if exists "medicine_cards_select_own" on public.medicine_cards;
create policy "medicine_cards_select_own"
  on public.medicine_cards for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "medicine_cards_insert_own" on public.medicine_cards;
create policy "medicine_cards_insert_own"
  on public.medicine_cards for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "medicine_cards_update_own" on public.medicine_cards;
create policy "medicine_cards_update_own"
  on public.medicine_cards for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "medicine_cards_delete_own" on public.medicine_cards;
create policy "medicine_cards_delete_own"
  on public.medicine_cards for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Private bucket for card photos: objects live under "<user id>/<card id>"
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'card-photos',
  'card-photos',
  false,
  10000000,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "card_photos_select_own" on storage.objects;
create policy "card_photos_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'card-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "card_photos_insert_own" on storage.objects;
create policy "card_photos_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'card-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "card_photos_update_own" on storage.objects;
create policy "card_photos_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'card-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'card-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "card_photos_delete_own" on storage.objects;
create policy "card_photos_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'card-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
