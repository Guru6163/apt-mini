import { NextResponse } from "next/server";

const GONE = NextResponse.json(
  { error: "This endpoint has been retired. Use authenticated workspace APIs." },
  { status: 410 },
);

export async function GET() {
  return GONE;
}

export async function POST() {
  return GONE;
}
