import "server-only";

import {
  decisionDraftSchema,
  decisionSubmitSchema,
  changedDecisionFields,
  filledDecisionFields,
  type DecisionDraft,
} from "@/lib/decision/schema";
import { assertWorkspaceOwner, logActivityEvent } from "@/lib/activity/log";
import type { Tables } from "@/types/database";

export type DecisionRecord = {
  id: string;
  status: "draft" | "submitted";
  draft: DecisionDraft;
  updatedAt: string;
  createdAt: string;
};

function rowToDraft(row: Tables<"submissions">): DecisionDraft {
  return decisionDraftSchema.parse({
    problemStatement: row.problem_statement ?? row.summary ?? "",
    rootCause: row.root_cause ?? "",
    proposedSolution:
      row.proposed_solution ||
      (row.recommended_actions?.length
        ? row.recommended_actions.join("\n")
        : ""),
    risks: row.risk_assessment ?? "",
    validationPlan:
      row.validation_plan ||
      (row.claimed_evidence?.length ? row.claimed_evidence.join("\n") : ""),
    confidence: row.confidence ?? null,
  });
}

function draftToRow(draft: DecisionDraft) {
  const problem = draft.problemStatement;
  const solution = draft.proposedSolution;
  const validation = draft.validationPlan;

  return {
    problem_statement: problem,
    summary: problem,
    root_cause: draft.rootCause,
    proposed_solution: solution,
    recommended_actions: solution.trim() ? [solution.trim()] : [],
    risk_assessment: draft.risks.trim() ? draft.risks : null,
    validation_plan: validation,
    claimed_evidence: validation.trim() ? [validation.trim()] : [],
    confidence: draft.confidence,
  };
}

export function toDecisionRecord(row: Tables<"submissions">): DecisionRecord {
  return {
    id: row.id,
    status: row.status,
    draft: rowToDraft(row),
    updatedAt: row.updated_at,
    createdAt: row.created_at,
  };
}

export async function getDecision(
  workspaceId: string,
): Promise<DecisionRecord | null> {
  const { supabase } = await assertWorkspaceOwner(workspaceId);

  const { data, error } = await supabase
    .from("submissions")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ? toDecisionRecord(data) : null;
}

type SaveOptions = {
  draft: DecisionDraft;
  source: "autosave" | "manual_save" | "submit";
};

export async function saveDecisionDraft(
  workspaceId: string,
  options: SaveOptions,
): Promise<DecisionRecord> {
  const draft = decisionDraftSchema.parse(options.draft);
  const { supabase, workspace } = await assertWorkspaceOwner(workspaceId);

  if (!workspace.task_id) {
    throw new Error("Workspace is missing a task.");
  }

  if (workspace.status === "submitted" || workspace.status === "evaluated") {
    throw new Error("This investigation has already been submitted.");
  }

  const existing = await getDecision(workspaceId);

  if (existing?.status === "submitted") {
    throw new Error("This investigation has already been submitted.");
  }

  const rowFields = draftToRow(draft);
  const filled = filledDecisionFields(draft);

  let saved: Tables<"submissions">;

  if (!existing) {
    const { data, error } = await supabase
      .from("submissions")
      .insert({
        workspace_id: workspaceId,
        task_id: workspace.task_id,
        status: "draft",
        ...rowFields,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to create decision draft.");
    }

    saved = data;

    await logActivityEvent(workspaceId, {
      eventType: "submission_started",
      submissionId: saved.id,
      payload: {
        source: options.source,
        filled_fields: filled,
        field_count: filled.length,
      },
    });

    if (options.source === "manual_save" || filled.length > 0) {
      await logActivityEvent(workspaceId, {
        eventType: "decision_created",
        submissionId: saved.id,
        payload: {
          source: options.source,
          filled_fields: filled,
          field_count: filled.length,
          confidence: draft.confidence,
        },
      });
    }
  } else {
    const { data, error } = await supabase
      .from("submissions")
      .update({
        status: "draft",
        ...rowFields,
      })
      .eq("id", existing.id)
      .eq("status", "draft")
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to save decision draft.");
    }

    saved = data;

    // Meaningful events only — skip quiet autosaves.
    if (options.source === "manual_save") {
      const previousFilled = filledDecisionFields(existing.draft);
      const changed = changedDecisionFields(existing.draft, draft);
      const revised = previousFilled.length > 0 && changed.length > 0;

      await logActivityEvent(workspaceId, {
        eventType: revised ? "decision_updated" : "decision_created",
        submissionId: saved.id,
        payload: {
          source: options.source,
          filled_fields: filled,
          changed_fields: changed,
          field_count: filled.length,
          confidence: draft.confidence,
          revised,
        },
      });
    }
  }

  return toDecisionRecord(saved);
}

export async function submitDecision(
  workspaceId: string,
  draftInput: DecisionDraft,
): Promise<DecisionRecord> {
  const draft = decisionSubmitSchema.parse(draftInput);
  const { supabase, workspace } = await assertWorkspaceOwner(workspaceId);

  if (!workspace.task_id) {
    throw new Error("Workspace is missing a task.");
  }

  if (workspace.status === "submitted" || workspace.status === "evaluated") {
    throw new Error("This investigation has already been submitted.");
  }

  // Persist latest content as draft first (creates row if needed).
  const current = await saveDecisionDraft(workspaceId, {
    draft,
    source: "submit",
  });

  const rowFields = draftToRow(draft);
  const filled = filledDecisionFields(draft);

  const { data, error } = await supabase
    .from("submissions")
    .update({
      status: "submitted",
      ...rowFields,
    })
    .eq("id", current.id)
    .eq("status", "draft")
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to submit investigation.");
  }

  const submittedAt = new Date().toISOString();

  const { error: workspaceError } = await supabase
    .from("workspaces")
    .update({
      status: "submitted",
      submitted_at: submittedAt,
    })
    .eq("id", workspaceId)
    .eq("status", "active");

  if (workspaceError) {
    throw new Error(workspaceError.message);
  }

  await logActivityEvent(workspaceId, {
    eventType: "submission_created",
    submissionId: data.id,
    payload: {
      source: "submit",
      filled_fields: filled,
      field_count: filled.length,
      confidence: draft.confidence,
      submitted_at: submittedAt,
    },
  });

  return toDecisionRecord(data);
}
