import { NextResponse } from "next/server";

import {
  clientLogActivityInputSchema,
  listActivityEvents,
  logClientActivityEvent,
} from "@/lib/activity/log";
import { apiErrorResponse } from "@/lib/api/errors";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/activity">,
) {
  try {
    const { workspaceId } = await context.params;
    const events = await listActivityEvents(workspaceId);
    return NextResponse.json({ events });
  } catch (error) {
    return apiErrorResponse(error, "Failed to load activity.");
  }
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/activity">,
) {
  try {
    const { workspaceId } = await context.params;
    const body = await request.json();
    const parsed = clientLogActivityInputSchema.parse(body);
    const event = await logClientActivityEvent(workspaceId, parsed);
    return NextResponse.json({ event });
  } catch (error) {
    return apiErrorResponse(error, "Failed to log activity.");
  }
}
