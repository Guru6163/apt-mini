import { NextResponse } from "next/server";
import { z } from "zod";

import { createSession } from "@/lib/sessions/create";

const createSessionSchema = z.object({
  candidateName: z.string().trim().min(1).max(120).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = createSessionSchema.parse(body);
    const session = await createSession(parsed.candidateName);

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create session.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
