import { NextResponse } from "next/server";
import { clearSessionCookieOn } from "@/lib/session-cookie";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  return clearSessionCookieOn(response);
}
