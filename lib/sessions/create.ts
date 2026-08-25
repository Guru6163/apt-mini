import { createServiceClient } from "@/lib/supabase/server";
import { northstarScenario } from "@/lib/scenarios/northstar";
import type { Session } from "@/types/session";

export async function createSession(candidateName?: string): Promise<Session> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("sessions")
    .insert({
      scenario_id: northstarScenario.id,
      role: northstarScenario.role,
      candidate_name: candidateName ?? null,
      status: "intro",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create session.");
  }

  await supabase.from("work_events").insert({
    session_id: data.id,
    type: "session.started",
    payload: {
      scenarioId: northstarScenario.id,
      role: northstarScenario.role,
    },
  });

  return data;
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateSessionStatus(
  sessionId: string,
  status: Session["status"],
) {
  const supabase = createServiceClient();

  const updates: Partial<Session> = { status };

  if (status === "submitted") {
    updates.submitted_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from("sessions")
    .update(updates)
    .eq("id", sessionId);

  if (error) {
    throw new Error(error.message);
  }
}
