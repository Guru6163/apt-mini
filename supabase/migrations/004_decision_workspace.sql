-- Decision / work submission drafts
-- Enables autosave, revision, and structured reasoning capture.

-- ---------------------------------------------------------------------------
-- Extend submissions with decision fields + draft status
-- ---------------------------------------------------------------------------
alter table public.submissions
  add column if not exists problem_statement text not null default '',
  add column if not exists proposed_solution text not null default '',
  add column if not exists validation_plan text not null default '',
  add column if not exists confidence text,
  add column if not exists status text not null default 'draft';

-- Backfill from legacy columns when present
update public.submissions
set
  problem_statement = case
    when length(trim(problem_statement)) = 0 then summary
    else problem_statement
  end,
  proposed_solution = case
    when length(trim(proposed_solution)) = 0
      and cardinality(recommended_actions) > 0
      then array_to_string(recommended_actions, E'\n')
    else proposed_solution
  end,
  validation_plan = case
    when length(trim(validation_plan)) = 0
      and cardinality(claimed_evidence) > 0
      then array_to_string(claimed_evidence, E'\n')
    else validation_plan
  end;

-- Drafts may be incomplete — drop one-shot insert constraints
alter table public.submissions
  drop constraint if exists submissions_summary_min_length;
alter table public.submissions
  drop constraint if exists submissions_root_cause_min_length;
alter table public.submissions
  drop constraint if exists submissions_claimed_evidence_not_empty;
alter table public.submissions
  drop constraint if exists submissions_actions_not_empty;

alter table public.submissions
  alter column summary set default '';
alter table public.submissions
  alter column root_cause set default '';

alter table public.submissions
  drop constraint if exists submissions_status_check;
alter table public.submissions
  add constraint submissions_status_check
  check (status in ('draft', 'submitted'));

alter table public.submissions
  drop constraint if exists submissions_confidence_check;
alter table public.submissions
  add constraint submissions_confidence_check
  check (
    confidence is null
    or confidence in ('low', 'medium', 'high')
  );

-- Completeness enforced on submit (status = submitted)
create or replace function public.enforce_submitted_decision()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'submitted' then
    if length(trim(new.problem_statement)) < 20 then
      raise exception 'problem_statement must be at least 20 characters when submitted';
    end if;
    if length(trim(new.root_cause)) < 20 then
      raise exception 'root_cause must be at least 20 characters when submitted';
    end if;
    if length(trim(new.proposed_solution)) < 20 then
      raise exception 'proposed_solution must be at least 20 characters when submitted';
    end if;
    if new.risk_assessment is null or length(trim(new.risk_assessment)) < 10 then
      raise exception 'risk_assessment must be at least 10 characters when submitted';
    end if;
    if length(trim(new.validation_plan)) < 20 then
      raise exception 'validation_plan must be at least 20 characters when submitted';
    end if;
    if new.confidence is null then
      raise exception 'confidence is required when submitted';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists submissions_enforce_submitted on public.submissions;
create trigger submissions_enforce_submitted
before insert or update on public.submissions
for each row
execute function public.enforce_submitted_decision();

-- Owners can update drafts (including transitioning to submitted)
drop policy if exists submissions_update_own_draft on public.submissions;
create policy submissions_update_own_draft
  on public.submissions for update
  to authenticated
  using (
    public.is_workspace_owner(workspace_id)
    and status = 'draft'
  )
  with check (
    public.is_workspace_owner(workspace_id)
    and status in ('draft', 'submitted')
  );

-- ---------------------------------------------------------------------------
-- Activity: allow decision_updated for revisions
-- ---------------------------------------------------------------------------
alter table public.activity_events
  drop constraint if exists activity_events_type_check;

alter table public.activity_events
  add constraint activity_events_type_check
  check (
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
      'decision_updated',
      'submission_started',
      'submission_created'
    )
  );
