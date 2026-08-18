import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "./session";

export function attachSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export function clearSessionCookieOn(response: NextResponse) {
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
