import { NextResponse } from "next/server";

/** Legacy unauthenticated session API — disabled. Use authenticated /workplace. */
export async function POST() {
  return NextResponse.json(
    { error: "This endpoint has been retired. Sign in and use /workplace." },
    { status: 410 },
  );
}
