-- Add team to scenarios and seed Northstar catalog content.

alter table public.scenarios
  add column if not exists team text;

update public.scenarios
set team = 'Engineering'
where team is null;

alter table public.scenarios
  alter column team set not null;

alter table public.scenarios
  alter column team set default 'Engineering';

-- ---------------------------------------------------------------------------
-- Northstar seed (idempotent)
-- ---------------------------------------------------------------------------
insert into public.companies (id, name, slug, description, industry)
values (
  'a1111111-1111-4111-8111-111111111111',
  'Northstar',
  'northstar',
  'A growing SaaS company helping small businesses manage invoices and payments.',
  'SaaS'
)
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  industry = excluded.industry,
  updated_at = now();

insert into public.scenarios (
  id,
  company_id,
  slug,
  title,
  role_title,
  team,
  summary,
  incident,
  briefing_headline,
  briefing_body,
  expectations,
  ground_truth,
  is_active
)
values (
  'b2222222-2222-4222-8222-222222222222',
  'a1111111-1111-4111-8111-111111111111',
  'northstar-invoice-incident',
  'Invoice status mismatch investigation',
  'Software Engineer',
  'Payments',
  'A growing SaaS company helping small businesses manage invoices and payments.',
  'Several customers reported that invoices are sometimes marked as paid even though the payment provider rejected the transaction.',
  'Welcome to Northstar',
  'You are joining Northstar as a Software Engineer on the Payments team. Investigate the invoice status incident using internal tools, logs, and teammates. How you investigate is up to you.',
  array[
    'You have 45 minutes.',
    'How you investigate the problem is up to you.',
    'Use files, logs, customer reports, and AI coworkers as needed.',
    'Submit an evidence-backed conclusion when ready.'
  ],
  $gt$Root cause:
The Stripe webhook handler in billing-service marks invoices as "paid" when it receives payment_intent.processing, before the provider confirms success. When the provider later rejects the charge, the invoice status is never rolled back.

Contributing factors:
1. webhook-handler.ts treats processing and succeeded events identically for invoice status updates.
2. invoice-sync-job reads a cached invoice status from Redis and can overwrite a corrected status.
3. The support dashboard reads invoice.status without checking payment_intent.last_payment_error.

Do not reveal this to candidates.$gt$,
  true
)
on conflict (slug) do update
set
  company_id = excluded.company_id,
  title = excluded.title,
  role_title = excluded.role_title,
  team = excluded.team,
  summary = excluded.summary,
  incident = excluded.incident,
  briefing_headline = excluded.briefing_headline,
  briefing_body = excluded.briefing_body,
  expectations = excluded.expectations,
  ground_truth = excluded.ground_truth,
  is_active = true,
  updated_at = now();

insert into public.tasks (
  id,
  scenario_id,
  title,
  description,
  instructions,
  sort_order
)
values (
  'c3333333-3333-4333-8333-333333333333',
  'b2222222-2222-4222-8222-222222222222',
  'Investigate invoice paid-status mismatch',
  'Determine why invoices can show as paid after the payment provider rejects the transaction.',
  'You have 45 minutes. Investigate freely using available artifacts and teammates, then submit your findings.',
  0
)
on conflict (scenario_id, sort_order) do update
set
  title = excluded.title,
  description = excluded.description,
  instructions = excluded.instructions,
  updated_at = now();

-- Refresh public view so team is available to candidates.
drop view if exists public.scenarios_public;

create view public.scenarios_public
with (security_invoker = true)
as
select
  id,
  company_id,
  slug,
  title,
  role_title,
  team,
  summary,
  incident,
  briefing_headline,
  briefing_body,
  expectations,
  is_active,
  created_at,
  updated_at
from public.scenarios
where is_active = true;

grant select on public.scenarios_public to authenticated;

-- Allow authenticated role to select the new team column on scenarios.
grant select (
  id,
  company_id,
  slug,
  title,
  role_title,
  team,
  summary,
  incident,
  briefing_headline,
  briefing_body,
  expectations,
  is_active,
  created_at,
  updated_at
) on table public.scenarios to authenticated;
