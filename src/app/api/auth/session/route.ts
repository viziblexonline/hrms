import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  decodeLocalSession,
  LOCAL_SESSION_COOKIE,
} from "@/lib/local-session";

export async function GET() {
  const token = cookies().get(LOCAL_SESSION_COOKIE)?.value;
  const user = decodeLocalSession(token);
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({ user });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(LOCAL_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
