-- Apt Mini core schema
-- Replaces the Phase-1 session/work_events prototype with a relational model
-- centered on activity_events for reconstructable work traces.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tear down Phase-1 prototype tables (open policies, no auth coupling)
-- ---------------------------------------------------------------------------
drop table if exists public.evaluations cascade;
drop table if exists public.submissions cascade;
drop table if exists public.work_events cascade;
drop table if exists public.sessions cascade;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Catalog: shared scenario content (readable by authenticated users)
-- ---------------------------------------------------------------------------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_email_not_blank check (length(trim(email)) > 0)
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  description text,
  industry text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companies_name_not_blank check (length(trim(name)) > 0),
  constraint companies_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint companies_slug_unique unique (slug)
);

create table public.scenarios (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  slug text not null,
  title text not null,
  role_title text not null,
  summary text not null,
  incident text not null,
  briefing_headline text not null,
  briefing_body text not null,
  expectations text[] not null default '{}',
  -- Evaluator-only content. Client APIs must never select this column.
  ground_truth text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint scenarios_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint scenarios_slug_unique unique (slug),
  constraint scenarios_title_not_blank check (length(trim(title)) > 0)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.scenarios (id) on delete cascade,
  title text not null,
  description text not null,
  instructions text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_not_blank check (length(trim(title)) > 0),
  constraint tasks_scenario_sort_unique unique (scenario_id, sort_order)
);

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.scenarios (id) on delete cascade,
  slug text not null,
  display_name text not null,
  title text not null,
  agent_kind text not null,
  system_prompt text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agents_kind_check check (agent_kind in ('coworker', 'manager', 'other')),
  constraint agents_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint agents_scenario_slug_unique unique (scenario_id, slug),
  constraint agents_display_name_not_blank check (length(trim(display_name)) > 0)
);

create table public.artifacts (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.scenarios (id) on delete cascade,
  kind text not null,
  name text not null,
  path text not null,
  description text,
  content text not null,
  -- Sparse typed extras for reports (customer, severity, invoice_id, amount, ...)
  metadata jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint artifacts_kind_check check (
    kind in ('doc', 'log', 'code', 'report', 'other')
  ),
  constraint artifacts_name_not_blank check (length(trim(name)) > 0),
  constraint artifacts_path_not_blank check (length(trim(path)) > 0),
  constraint artifacts_scenario_path_unique unique (scenario_id, path),
  constraint artifacts_metadata_object check (jsonb_typeof(metadata) = 'object')
);

-- ---------------------------------------------------------------------------
-- Candidate runtime: owned by authenticated users
-- ---------------------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  scenario_id uuid not null references public.scenarios (id) on delete restrict,
  task_id uuid references public.tasks (id) on delete set null,
  status text not null default 'intro',
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_status_check check (
    status in ('intro', 'active', 'submitted', 'evaluated', 'abandoned')
  ),
  constraint workspaces_submitted_requires_timestamp check (
    status not in ('submitted', 'evaluated')
    or submitted_at is not null
  )
);

-- Defined after workspaces so the function body can resolve the relation.
create or replace function public.is_workspace_owner(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspaces w
    where w.id = p_workspace_id
      and w.user_id = auth.uid()
  );
$$;

revoke all on function public.is_workspace_owner(uuid) from public;
grant execute on function public.is_workspace_owner(uuid) to authenticated;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  agent_id uuid not null references public.agents (id) on delete restrict,
  sender text not null,
  content text not null,
  created_at timestamptz not null default now(),
  constraint messages_sender_check check (sender in ('candidate', 'agent')),
  constraint messages_content_not_blank check (length(trim(content)) > 0)
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete restrict,
  summary text not null,
  root_cause text not null,
  -- Candidate-authored claims (free text). Trace-backed evidence lives in
  -- evaluation_evidence linked to activity_events.
  claimed_evidence text[] not null default '{}',
  recommended_actions text[] not null default '{}',
  risk_assessment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submissions_workspace_unique unique (workspace_id),
  constraint submissions_summary_min_length check (length(trim(summary)) >= 20),
  constraint submissions_root_cause_min_length check (length(trim(root_cause)) >= 20),
  constraint submissions_claimed_evidence_not_empty check (
    cardinality(claimed_evidence) >= 1
  ),
  constraint submissions_actions_not_empty check (
    cardinality(recommended_actions) >= 1
  )
);

-- Central product table: append-only work trace
create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  event_type text not null,
  task_id uuid references public.tasks (id) on delete set null,
  artifact_id uuid references public.artifacts (id) on delete set null,
  agent_id uuid references public.agents (id) on delete set null,
  message_id uuid references public.messages (id) on delete set null,
  submission_id uuid references public.submissions (id) on delete set null,
  -- Small contextual extras only (path preview, note snippet, UI surface, ...)
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint activity_events_type_check check (
    event_type in (
      'workspace_started',
      'intro_completed',
      'task_started',
      'file_opened',
      'artifact_viewed',
      'log_viewed',
      'customer_report_viewed',
      'note_added',
      'message_sent',
      'ai_message_received',
      'decision_created',
      'submission_started',
      'submission_created'
    )
  ),
  constraint activity_events_payload_object check (jsonb_typeof(payload) = 'object'),
  constraint activity_events_artifact_events_have_artifact check (
    event_type not in (
      'file_opened',
      'artifact_viewed',
      'log_viewed',
      'customer_report_viewed'
    )
    or artifact_id is not null
  ),
  constraint activity_events_message_events_have_message check (
    event_type not in ('message_sent', 'ai_message_received')
    or message_id is not null
  ),
  constraint activity_events_submission_events_have_submission check (
    event_type <> 'submission_created'
    or submission_id is not null
  )
);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  submission_id uuid not null references public.submissions (id) on delete cascade,
  model text not null,
  overall_summary text not null,
  investigation_quality text not null,
  communication_quality text not null,
  decision_quality text not null,
  ai_collaboration_quality text not null,
  recommended_hire_signal text not null,
  strengths text[] not null default '{}',
  gaps text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint evaluations_workspace_unique unique (workspace_id),
  constraint evaluations_submission_unique unique (submission_id),
  constraint evaluations_quality_check check (
    investigation_quality in ('low', 'medium', 'high')
    and communication_quality in ('low', 'medium', 'high')
    and decision_quality in ('low', 'medium', 'high')
    and ai_collaboration_quality in ('low', 'medium', 'high')
  ),
  constraint evaluations_hire_signal_check check (
    recommended_hire_signal in ('no', 'lean_no', 'lean_yes', 'yes')
  ),
  constraint evaluations_summary_not_blank check (
    length(trim(overall_summary)) > 0
  )
);

create table public.evaluation_evidence (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations (id) on delete cascade,
  activity_event_id uuid references public.activity_events (id) on delete set null,
  signal text not null,
  claim text not null,
  confidence text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint evaluation_evidence_confidence_check check (
    confidence in ('low', 'medium', 'high')
  ),
  constraint evaluation_evidence_signal_not_blank check (
    length(trim(signal)) > 0
  ),
  constraint evaluation_evidence_claim_not_blank check (
    length(trim(claim)) > 0
  )
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger users_set_updated_at
before update on public.users
for each row execute function public.set_updated_at();

create trigger companies_set_updated_at
before update on public.companies
for each row execute function public.set_updated_at();

create trigger scenarios_set_updated_at
before update on public.scenarios
for each row execute function public.set_updated_at();

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

create trigger agents_set_updated_at
before update on public.agents
for each row execute function public.set_updated_at();

create trigger artifacts_set_updated_at
before update on public.artifacts
for each row execute function public.set_updated_at();

create trigger workspaces_set_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();

create trigger submissions_set_updated_at
before update on public.submissions
for each row execute function public.set_updated_at();

-- Keep public.users in sync with auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(coalesce(new.raw_user_meta_data ->> 'full_name', ''), '')
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index companies_created_at_idx on public.companies (created_at desc);

create index scenarios_company_id_idx on public.scenarios (company_id);
create index scenarios_active_idx on public.scenarios (is_active) where is_active;

create index tasks_scenario_id_sort_idx on public.tasks (scenario_id, sort_order);

create index agents_scenario_id_idx on public.agents (scenario_id);
create index agents_scenario_kind_idx on public.agents (scenario_id, agent_kind);

create index artifacts_scenario_id_kind_idx
  on public.artifacts (scenario_id, kind, sort_order);
create index artifacts_metadata_gin_idx
  on public.artifacts using gin (metadata jsonb_path_ops);

create index workspaces_user_id_created_at_idx
  on public.workspaces (user_id, created_at desc);
create index workspaces_scenario_id_idx on public.workspaces (scenario_id);
create index workspaces_status_idx on public.workspaces (status);

create index messages_workspace_id_created_at_idx
  on public.messages (workspace_id, created_at);
create index messages_agent_id_idx on public.messages (agent_id);

create index submissions_task_id_idx on public.submissions (task_id);

-- Primary reconstruction path for the evaluator
create index activity_events_workspace_created_at_idx
  on public.activity_events (workspace_id, created_at);
create index activity_events_user_id_created_at_idx
  on public.activity_events (user_id, created_at desc);
create index activity_events_type_idx
  on public.activity_events (event_type);
create index activity_events_artifact_id_idx
  on public.activity_events (artifact_id)
  where artifact_id is not null;
create index activity_events_message_id_idx
  on public.activity_events (message_id)
  where message_id is not null;
create index activity_events_agent_id_idx
  on public.activity_events (agent_id)
  where agent_id is not null;
create index activity_events_payload_gin_idx
  on public.activity_events using gin (payload jsonb_path_ops);

create index evaluations_submission_id_idx on public.evaluations (submission_id);

create index evaluation_evidence_evaluation_id_sort_idx
  on public.evaluation_evidence (evaluation_id, sort_order);
create index evaluation_evidence_activity_event_id_idx
  on public.evaluation_evidence (activity_event_id)
  where activity_event_id is not null;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.companies enable row level security;
alter table public.scenarios enable row level security;
alter table public.tasks enable row level security;
alter table public.agents enable row level security;
alter table public.artifacts enable row level security;
alter table public.workspaces enable row level security;
alter table public.messages enable row level security;
alter table public.activity_events enable row level security;
alter table public.submissions enable row level security;
alter table public.evaluations enable row level security;
alter table public.evaluation_evidence enable row level security;

-- users: own profile only
create policy users_select_own
  on public.users for select
  to authenticated
  using (id = auth.uid());

create policy users_update_own
  on public.users for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Catalog: authenticated read, writes via service role only
create policy companies_select_authenticated
  on public.companies for select
  to authenticated
  using (true);

create policy scenarios_select_authenticated
  on public.scenarios for select
  to authenticated
  using (is_active = true);

-- Hide evaluator-only ground_truth from the authenticated role.
-- Service role bypasses RLS and retains full column access.
revoke all on table public.scenarios from authenticated;
grant select (
  id,
  company_id,
  slug,
  title,
  role_title,
  summary,
  incident,
  briefing_headline,
  briefing_body,
  expectations,
  is_active,
  created_at,
  updated_at
) on table public.scenarios to authenticated;

create policy tasks_select_authenticated
  on public.tasks for select
  to authenticated
  using (
    exists (
      select 1
      from public.scenarios s
      where s.id = tasks.scenario_id
        and s.is_active = true
    )
  );

-- Agents include system_prompt for server-side chat. Prefer reading agents
-- through a privileged server client; keep authenticated read for MVP shell.
create policy agents_select_authenticated
  on public.agents for select
  to authenticated
  using (
    exists (
      select 1
      from public.scenarios s
      where s.id = agents.scenario_id
        and s.is_active = true
    )
  );

revoke all on table public.agents from authenticated;
grant select (
  id,
  scenario_id,
  slug,
  display_name,
  title,
  agent_kind,
  created_at,
  updated_at
) on table public.agents to authenticated;

create policy artifacts_select_authenticated
  on public.artifacts for select
  to authenticated
  using (
    exists (
      select 1
      from public.scenarios s
      where s.id = artifacts.scenario_id
        and s.is_active = true
    )
  );

-- workspaces: owner CRUD
create policy workspaces_select_own
  on public.workspaces for select
  to authenticated
  using (user_id = auth.uid());

create policy workspaces_insert_own
  on public.workspaces for insert
  to authenticated
  with check (user_id = auth.uid());

create policy workspaces_update_own
  on public.workspaces for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- messages: owner read/insert (immutable after send)
create policy messages_select_own_workspace
  on public.messages for select
  to authenticated
  using (public.is_workspace_owner(workspace_id));

create policy messages_insert_own_workspace
  on public.messages for insert
  to authenticated
  with check (public.is_workspace_owner(workspace_id));

-- activity_events: append-only for owners
create policy activity_events_select_own_workspace
  on public.activity_events for select
  to authenticated
  using (
    user_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

create policy activity_events_insert_own_workspace
  on public.activity_events for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

-- submissions: owner read/insert (one per workspace)
create policy submissions_select_own_workspace
  on public.submissions for select
  to authenticated
  using (public.is_workspace_owner(workspace_id));

create policy submissions_insert_own_workspace
  on public.submissions for insert
  to authenticated
  with check (public.is_workspace_owner(workspace_id));

-- evaluations + evidence: owner read; writes via service role / edge functions
create policy evaluations_select_own_workspace
  on public.evaluations for select
  to authenticated
  using (public.is_workspace_owner(workspace_id));

create policy evaluation_evidence_select_own_workspace
  on public.evaluation_evidence for select
  to authenticated
  using (
    exists (
      select 1
      from public.evaluations e
      where e.id = evaluation_evidence.evaluation_id
        and public.is_workspace_owner(e.workspace_id)
    )
  );

-- ---------------------------------------------------------------------------
-- Safe candidate-facing scenario view (no ground_truth column)
-- ---------------------------------------------------------------------------
create or replace view public.scenarios_public
with (security_invoker = true)
as
select
  id,
  company_id,
  slug,
  title,
  role_title,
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
