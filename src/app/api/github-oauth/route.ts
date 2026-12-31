import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const origin = new URL(req.url).origin;

  if (!clientId) {
    return NextResponse.redirect(`${origin}/mcp?github_error=missing_oauth_config`);
  }

  const redirectUri = `${origin}/api/github-oauth/callback`;
  const url = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(
    clientId
  )}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=repo,read:user`;

  return NextResponse.redirect(url);
}
