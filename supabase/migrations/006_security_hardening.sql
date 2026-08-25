-- Security hardening: candidate cannot forge agent messages, scoring-critical
-- activity, or mutable workspace identity / status beyond active→submitted.

-- ---------------------------------------------------------------------------
-- Messages: candidates may only insert their own messages
-- ---------------------------------------------------------------------------
drop policy if exists messages_insert_own_workspace on public.messages;
create policy messages_insert_own_workspace
  on public.messages for insert
  to authenticated
  with check (
    public.is_workspace_owner(workspace_id)
    and sender = 'candidate'
  );

-- ---------------------------------------------------------------------------
-- Activity: authenticated inserts limited to investigation/view events.
-- Scoring-critical events (messages, decisions, submissions) are written
-- by the service role after server-side ownership checks.
-- ---------------------------------------------------------------------------
drop policy if exists activity_events_insert_own_workspace on public.activity_events;
create policy activity_events_insert_own_workspace
  on public.activity_events for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
    and event_type in (
      'file_opened',
      'artifact_viewed',
      'log_viewed',
      'customer_report_viewed',
      'note_added'
    )
  );

-- ---------------------------------------------------------------------------
-- Workspaces: owners may only transition active → submitted.
-- Identity columns are immutable. Other status changes require service role.
-- ---------------------------------------------------------------------------
create or replace function public.protect_workspace_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  -- Service role may perform full updates (e.g. mark evaluated).
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  if new.user_id is distinct from old.user_id then
    raise exception 'workspace user_id is immutable';
  end if;

  if new.scenario_id is distinct from old.scenario_id then
    raise exception 'workspace scenario_id is immutable';
  end if;

  if new.task_id is distinct from old.task_id then
    raise exception 'workspace task_id is immutable';
  end if;

  if new.status is distinct from old.status then
    if not (old.status = 'active' and new.status = 'submitted') then
      raise exception 'workspace status change not allowed';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists workspaces_protect_updates on public.workspaces;
create trigger workspaces_protect_updates
before update on public.workspaces
for each row
execute function public.protect_workspace_updates();

-- ---------------------------------------------------------------------------
-- Evaluations: ensure no authenticated write paths exist
-- ---------------------------------------------------------------------------
drop policy if exists evaluations_insert_own on public.evaluations;
drop policy if exists evaluations_update_own on public.evaluations;
drop policy if exists evaluations_delete_own on public.evaluations;
drop policy if exists evaluation_evidence_insert_own on public.evaluation_evidence;
drop policy if exists evaluation_evidence_update_own on public.evaluation_evidence;
drop policy if exists evaluation_evidence_delete_own on public.evaluation_evidence;

-- Legacy open policies from early MVP (if tables still present)
do $$
begin
  if to_regclass('public.sessions') is not null then
    drop policy if exists "Allow public read sessions" on public.sessions;
    drop policy if exists "Allow public insert sessions" on public.sessions;
    drop policy if exists "Allow public update sessions" on public.sessions;
  end if;
  if to_regclass('public.work_events') is not null then
    drop policy if exists "Allow public read work_events" on public.work_events;
    drop policy if exists "Allow public insert work_events" on public.work_events;
  end if;
end $$;
