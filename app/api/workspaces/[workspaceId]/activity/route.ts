import { NextResponse } from "next/server";

import {
  listActivityEvents,
  logActivityEvent,
  logActivityInputSchema,
} from "@/lib/activity/log";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/activity">,
) {
  try {
    const { workspaceId } = await context.params;
    const events = await listActivityEvents(workspaceId);
    return NextResponse.json({ events });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load activity.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/activity">,
) {
  try {
    const { workspaceId } = await context.params;
    const body = await request.json();
    const parsed = logActivityInputSchema.parse(body);
    const event = await logActivityEvent(workspaceId, parsed);
    return NextResponse.json({ event });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to log activity.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
