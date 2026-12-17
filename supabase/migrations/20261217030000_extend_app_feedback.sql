-- Keep the same table, primary key and write-only policy, including for open v1 tabs.
begin;
set local lock_timeout = '3s';
alter table public.app_feedback
  add column guide_helpfulness text,
  add column name_feedback text,
  add column design_issues text[],
  add column improvement text,
  add constraint feedback_answer_set check (
    (guide_helpfulness is null and name_feedback is null and design_issues is null and improvement is null)
    or (guide_helpfulness is not null and name_feedback is not null and design_issues is not null)
  ) not valid,
  add constraint feedback_guide check (guide_helpfulness in ('네', '보통이에요', '아니요', '건너뛰었어요')) not valid,
  add constraint feedback_name check (name_feedback in ('자연스러워요', '어색해요', '뜻을 모르겠어요')) not valid,
  add constraint feedback_design check (
    design_issues is null or design_issues = array['없었어요'] or (
      array_ndims(design_issues) = 1 and cardinality(design_issues) between 1 and 5
      and cardinality(design_issues) = num_nonnulls(
        array_position(design_issues, '글자 크기'), array_position(design_issues, '버튼 위치'),
        array_position(design_issues, '사진 크기'), array_position(design_issues, '색상'),
        array_position(design_issues, '기타')
      )
    )
  ) not valid,
  add constraint feedback_note check (char_length(improvement) between 1 and 300) not valid;

grant insert (guide_helpfulness, name_feedback, design_issues, improvement) on public.app_feedback to authenticated;
notify pgrst, 'reload schema';
commit;

-- Validate after releasing the short exclusive DDL lock.
alter table public.app_feedback
  validate constraint feedback_answer_set,
  validate constraint feedback_guide,
  validate constraint feedback_name,
  validate constraint feedback_design,
  validate constraint feedback_note;
