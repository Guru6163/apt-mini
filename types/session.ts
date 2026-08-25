export type SessionStatus = "intro" | "active" | "submitted" | "evaluated";

export type Session = {
  id: string;
  scenario_id: string;
  role: string;
  candidate_name: string | null;
  status: SessionStatus;
  started_at: string;
  submitted_at: string | null;
};
