-- One insert per authenticated browser identity, independent of medicine cards.
-- Only the project administrator reads results in the Supabase Table Editor.
begin;
set local lock_timeout = '3s';

create table public.app_feedback (
  submitted_at timestamptz not null default now(),
  understood_at text not null check (understood_at in ('첫 화면에서', '써 본 뒤', '아직 몰라요')),
  difficulties text[] not null,
  reuse_intent text not null check (reuse_intent in ('네', '글쎄요', '아니요')),
  -- Server-only deduplication key. Do not store the raw account or card ID.
  response_key text primary key default encode(sha256(convert_to('app-feedback-v1:' || auth.uid()::text, 'UTF8')), 'hex'),
  -- Each allowed option must occur once at most. 'None' must stand alone.
  constraint valid_difficulties check (
    difficulties = array['없었어요'] or (
      array_ndims(difficulties) = 1 and cardinality(difficulties) between 1 and 5
      and cardinality(difficulties) = num_nonnulls(
        array_position(difficulties, '기록 버튼'), array_position(difficulties, '사진 등록'),
        array_position(difficulties, '내용 입력'), array_position(difficulties, '분류 선택'),
        array_position(difficulties, '기타')
      )
    )
  )
);

alter table public.app_feedback enable row level security;
revoke all on public.app_feedback from public, anon, authenticated, service_role;
grant insert (understood_at, difficulties, reuse_intent) on public.app_feedback to authenticated;
create policy submit_feedback on public.app_feedback
  for insert to authenticated with check ((select auth.uid()) is not null);

notify pgrst, 'reload schema';
commit;
