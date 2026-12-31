import { NextRequest, NextResponse } from "next/server";

async function fetchRepos(token: string) {
  const res = await fetch("https://api.github.com/user/repos?per_page=20&sort=updated", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return Array.isArray(data)
    ? data.map((r: { id: number; full_name: string; private: boolean }) => ({
        id: r.id,
        name: r.full_name,
        visibility: r.private ? "private" : "public",
      }))
    : [];
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get("dopie_gh_token")?.value;
  if (!token) return NextResponse.json({ connected: false, repos: [] });

  const repos = await fetchRepos(token);
  if (!repos) return NextResponse.json({ connected: false, repos: [] });
  return NextResponse.json({ connected: true, repos });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete("dopie_gh_token");
  return res;
}
