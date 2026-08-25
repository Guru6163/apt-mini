-- Apt evaluation engine: store full Zod-validated report JSON
-- alongside legacy quality columns (derived from dimension scores).

alter table public.evaluations
  add column if not exists report jsonb not null default '{}'::jsonb;

alter table public.evaluations
  drop constraint if exists evaluations_report_object;

alter table public.evaluations
  add constraint evaluations_report_object
  check (jsonb_typeof(report) = 'object');

comment on column public.evaluations.report is
  'Full Apt evaluation report (Zod-validated). Source of truth for dimension scores.';
