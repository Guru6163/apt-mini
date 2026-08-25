import { NextResponse } from "next/server";
import { ZodError } from "zod";

/**
 * Map thrown errors to safe JSON API responses.
 * Avoid leaking unexpected internal/DB details in production.
 */
export function apiErrorResponse(
  error: unknown,
  fallback: string,
): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? "Invalid request." },
      { status: 400 },
    );
  }

  const message = error instanceof Error ? error.message : fallback;

  if (message === "Unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (message === "Workspace not found.") {
    return NextResponse.json({ error: message }, { status: 404 });
  }

  const isProd = process.env.NODE_ENV === "production";
  const safeMessage =
    isProd && looksInternal(message) ? fallback : message || fallback;

  return NextResponse.json({ error: safeMessage }, { status: 400 });
}

function looksInternal(message: string): boolean {
  return (
    /permission denied|jwt|row-level security|duplicate key|violates|postgres|supabase|ECONNREFUSED|fetch failed/i.test(
      message,
    ) || message.length > 280
  );
}
