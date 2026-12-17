-- Run as postgres in Supabase SQL Editor. Fixtures roll back; no grants change.
begin;
do $$
begin
  if has_any_column_privilege('anon', 'public.app_feedback', 'INSERT, SELECT, UPDATE')
     or has_table_privilege('anon', 'public.app_feedback', 'DELETE')
     or has_any_column_privilege('authenticated', 'public.app_feedback', 'SELECT, UPDATE')
     or has_table_privilege('authenticated', 'public.app_feedback', 'DELETE')
     or has_column_privilege('authenticated', 'public.app_feedback', 'response_key', 'INSERT')
     or has_column_privilege('authenticated', 'public.app_feedback', 'submitted_at', 'INSERT')
  then raise exception 'Unexpected feedback privileges'; end if;
end $$;

set local role authenticated;
do $$
begin
  if not row_security_active('public.app_feedback') then raise exception 'RLS inactive'; end if;
  perform set_config('request.jwt.claims', '{}', true);
  begin
    insert into public.app_feedback (understood_at, difficulties, reuse_intent)
    values ('써 본 뒤', array['없었어요'], '네');
    raise exception 'Missing identity accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid())::text, true);
  begin
    insert into public.app_feedback (understood_at, difficulties, reuse_intent)
    values ('써 본 뒤', array['없었어요','사진 등록'], '네');
    raise exception 'Conflicting options accepted';
  exception when check_violation then null;
  end;
  insert into public.app_feedback (understood_at, difficulties, reuse_intent)
  values ('써 본 뒤', array['없었어요'], '네');
  begin
    insert into public.app_feedback (understood_at, difficulties, reuse_intent)
    values ('써 본 뒤', array['내용 입력'], '네');
    raise exception 'Duplicate response accepted';
  exception when unique_violation then null;
  end;

  -- Do not let an old form become a second submission via the new one.
  begin
    insert into public.app_feedback (understood_at, difficulties, reuse_intent, guide_helpfulness, name_feedback, design_issues)
    values ('써 본 뒤', array['없었어요'], '네', '네', '어색해요', array['글자 크기']);
    raise exception 'Second version accepted';
  exception when unique_violation then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid())::text, true);
  begin
    insert into public.app_feedback (understood_at, difficulties, reuse_intent, guide_helpfulness)
    values ('써 본 뒤', array['없었어요'], '네', '네');
    raise exception 'Partial submission accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.app_feedback (understood_at, difficulties, reuse_intent, guide_helpfulness, name_feedback, design_issues)
    values ('써 본 뒤', array['없었어요'], '네', '네', '어색해요', array['글자 크기','없었어요']);
    raise exception 'Conflicting design options accepted';
  exception when check_violation then null;
  end;
  insert into public.app_feedback (understood_at, difficulties, reuse_intent, guide_helpfulness, name_feedback, design_issues, improvement)
  values ('첫 화면에서', array['사진 등록'], '네', '건너뛰었어요', '자연스러워요', array['글자 크기','색상'], 'Test');
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid())::text, true);
  insert into public.app_feedback (understood_at, difficulties, reuse_intent, guide_helpfulness, name_feedback, design_issues)
  values ('써 본 뒤', array['없었어요'], '네', '네', '뜻을 모르겠어요', array['없었어요']);
  begin
    perform 1 from public.app_feedback;
    raise exception 'Author can query';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid())::text, true);
  begin
    perform 1 from public.app_feedback;
    raise exception 'Other user can query';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.app_feedback set reuse_intent = '아니요' where false;
    raise exception 'Other user can update';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.app_feedback where false;
    raise exception 'Other user can delete';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
