import { z } from "zod";

/** Shared allowlist for browser-initiated activity events (no server-only import). */
export const clientActivityEventTypeSchema = z.enum([
  "file_opened",
  "artifact_viewed",
  "log_viewed",
  "customer_report_viewed",
  "note_added",
]);
