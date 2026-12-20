import { NextResponse } from "next/server";
import {
  appOrigin,
  encodeLocalSession,
  googleOAuthConfigured,
  LOCAL_SESSION_COOKIE,
} from "@/lib/local-session";
import { sendAuthNotice } from "@/lib/mail";
import { SessionUser } from "@/lib/types";

type GoogleToken = {
  access_token?: string;
  id_token?: string;
  error?: string;
};

type GoogleProfile = {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
  email_verified?: boolean;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = appOrigin(request);
  const code = searchParams.get("code");
  const role = searchParams.get("state") === "teacher" ? "teacher" : "student";
  const oauthError = searchParams.get("error");

  if (!googleOAuthConfigured() || oauthError || !code) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  const redirectUri = `${origin}/api/auth/google/callback`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const token = (await tokenRes.json()) as GoogleToken;
  if (!tokenRes.ok || !token.access_token) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  const profile = (await profileRes.json()) as GoogleProfile;
  if (!profile.email) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  const user: SessionUser = {
    id: `g-${profile.sub || profile.email}`,
    email: profile.email.toLowerCase(),
    name: profile.name || profile.email.split("@")[0],
    role,
    avatar: profile.picture,
  };

  await sendAuthNotice({
    to: user.email,
    name: user.name,
    kind: "login",
  }).catch(() => undefined);

  const res = NextResponse.redirect(`${origin}/dashboard`);
  res.cookies.set(LOCAL_SESSION_COOKIE, encodeLocalSession(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: origin.startsWith("https://"),
    maxAge: 60 * 60 * 24 * 14,
  });
  return res;
}
