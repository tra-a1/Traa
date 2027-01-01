import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { hashPassword, signSession, SESSION_COOKIE_NAME } from "@/lib/security";
import { createLimiter, clientIp } from "@/lib/rateLimit";

const signupLimiter = createLimiter(10, 10 * 60_000);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Admin bootstrapping without email verification.
 *
 * Previously any signup whose email matched ADMIN_EMAIL became an admin — so
 * whoever registered that address first owned the panel. Now the first admin is
 * claimed exactly once through the admin_bootstrap_claim singleton:
 *   - claim row starts empty (token_hash NULL, claimed_by NULL)
 *   - an admin signs up with ADMIN_EMAIL + ADMIN_PASSWORD -> row is filled
 *   - from then on the row is taken: no further signup (not even another
 *     ADMIN_EMAIL match) can become admin
 * If the claim row is missing the database rejects the request instead of
 * silently granting admin.
 */
async function claimAdminBootstrap(
  supabase: ReturnType<typeof getSupabase>,
  userId: string,
  email: string,
  password: string
): Promise<{ grant: boolean; reason?: string }> {
  const bootstrapEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const bootstrapPassword = process.env.ADMIN_PASSWORD || "";

  if (!bootstrapEmail || email !== bootstrapEmail) {
    return { grant: false };
  }
  if (!bootstrapPassword) {
    return { grant: false, reason: "ADMIN_PASSWORD is not configured; admin bootstrap is disabled." };
  }
  if (password !== bootstrapPassword) {
    return { grant: false, reason: "Admin bootstrap requires the configured ADMIN_PASSWORD." };
  }

  // Conditional update is the whole security check: it only matches while the
  // claim row is still unclaimed, so two concurrent signups cannot both win.
  const stamp = new Date().toISOString();
  const { data: claimed, error: updateError } = await supabase
    .from("admin_bootstrap_claim")
    .update({ claimed_by: userId, claimed_at: stamp })
    .eq("singleton", true)
    .is("claimed_by", null)
    .select("claimed_by");

  if (updateError) {
    return { grant: false, reason: "Could not claim admin bootstrap." };
  }
  // Zero rows matched: either the claim row is missing (bootstrap not
  // initialised) or somebody already claimed it. Never grant in that case.
  if (!claimed || claimed.length !== 1) {
    return { grant: false, reason: "Admin account already claimed." };
  }
  return { grant: true };
}

export async function POST(req: NextRequest) {
  const limit = signupLimiter(clientIp(req));
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many signup attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const { email, name, password } = await req.json();
    const cleanEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanPassword = typeof password === "string" ? password : "";

    if (!cleanEmail || !EMAIL_RE.test(cleanEmail) || !cleanName || cleanPassword.length < 6) {
      return NextResponse.json(
        { error: "Valid name, email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    // Never grant admin at insert time — the role is decided after the row exists.
    const password_hash = hashPassword(cleanPassword);

    const { data, error } = await supabase
      .from("tra_api_users")
      .insert({ email: cleanEmail, name: cleanName, password_hash, role: "user" })
      .select("id, email, name, role")
      .single();

    if (error || !data) {
      // Only a unique-email violation is a 409; anything else (bad schema,
      // unreachable database, RLS, ...) is a server error and must say so.
      const code = (error as { code?: string } | null)?.code;
      const isDuplicate = code === "23505";
      return NextResponse.json(
        {
          error: isDuplicate
            ? "Email already registered."
            : "Could not create the account (database error).",
        },
        { status: isDuplicate ? 409 : 500 }
      );
    }

    let role = data.role;
    let bootstrapNote: string | undefined;

    const claim = await claimAdminBootstrap(supabase, data.id, cleanEmail, cleanPassword);
    if (claim.grant) {
      role = "admin";
      const { error: promoteError } = await supabase
        .from("tra_api_users")
        .update({ role: "admin" })
        .eq("id", data.id);
      if (promoteError) {
        // Do not hand out an admin session when the role was never persisted.
        role = "user";
        bootstrapNote = "Admin promotion failed; account created as a normal user.";
      }
    } else if (claim.reason) {
      bootstrapNote = claim.reason;
    }

    const token = signSession({ userId: data.id, email: data.email, name: data.name, role });
    const res = NextResponse.json({
      user: { id: data.id, email: data.email, name: data.name, role },
      ...(bootstrapNote ? { note: bootstrapNote } : {}),
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
