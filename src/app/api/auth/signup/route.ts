import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { hashPassword, signSession, SESSION_COOKIE_NAME } from "@/lib/security";
import { createLimiter, clientIp } from "@/lib/rateLimit";
import {
  isValidUsername,
  normalizeEmail,
  normalizeUsername,
  parseUserCode,
  formatUserCode,
} from "@/lib/accounts";

const signupLimiter = createLimiter(10, 10 * 60_000);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Pick the next "D-0007" code. user_code is UNIQUE, so two signups at the same
 * moment can compute the same value; the loser gets 23505 and the caller asks
 * again, which is why this reads the current max every time.
 */
async function nextCode(): Promise<string> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("tra_api_users")
    .select("user_code")
    .not("user_code", "is", null)
    .limit(1000);
  let max = 0;
  for (const row of data || []) {
    const n = parseUserCode((row as { user_code?: string }).user_code);
    if (n > max) max = n;
  }
  return formatUserCode(max + 1);
}

/**
 * One-shot admin bootstrap (kept from the email-based design, now keyed on
 * username since email is no longer a login credential).
 *
 * The first signup matching ADMIN_USERNAME (or the local part of ADMIN_EMAIL)
 * with the configured ADMIN_PASSWORD claims the admin_bootstrap_claim row
 * exactly once. The conditional update is the whole security check, so two
 * concurrent signups cannot both win, and a missing claim row can never grant
 * admin.
 */
async function claimAdminBootstrap(
  supabase: ReturnType<typeof getSupabase>,
  userId: string,
  username: string,
  password: string
): Promise<{ grant: boolean; reason?: string }> {
  const bootstrapEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const configuredUsername =
    (process.env.ADMIN_USERNAME || "").trim().toLowerCase() ||
    (bootstrapEmail ? bootstrapEmail.split("@")[0] : "");
  const bootstrapPassword = process.env.ADMIN_PASSWORD || "";

  if (!configuredUsername || username !== configuredUsername) {
    return { grant: false };
  }
  if (!bootstrapPassword) {
    return { grant: false, reason: "ADMIN_PASSWORD is not configured; admin bootstrap is disabled." };
  }
  if (password !== bootstrapPassword) {
    return { grant: false, reason: "Admin bootstrap requires the configured ADMIN_PASSWORD." };
  }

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
    const body = await req.json();
    const email = normalizeEmail(body.email);
    // Username is the credential. For an older client that only sends an email,
    // derive the username from the email's local part instead of rejecting.
    let username = normalizeUsername(body.username);
    if (!username && email && email.includes("@")) {
      username = normalizeUsername(email.split("@")[0]);
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!isValidUsername(username)) {
      return NextResponse.json(
        { error: "Username must be 3-32 characters: a-z, 0-9, dot, dash or underscore." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }
    if (email && !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Email address looks invalid." }, { status: 400 });
    }

    const supabase = getSupabase();

    // Is the username already taken?
    const { data: taken } = await supabase
      .from("tra_api_users")
      .select("id")
      .eq("username", username)
      .maybeSingle();
    if (taken) {
      return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
    }

    const password_hash = hashPassword(password);
    const displayName = name || username;

    interface CreatedRow {
      id: string;
      username: string;
      user_code: string;
      email: string | null;
      name: string;
    }
    let created = null as CreatedRow | null;
    let lastError = "";

    // Two attempts: a user_code collision just means someone else took that
    // number milliseconds earlier, so recompute and retry once.
    for (let attempt = 0; attempt < 3 && !created; attempt++) {
      const user_code = await nextCode();
      const { data, error } = await supabase
        .from("tra_api_users")
        .insert({ username, user_code, email: email || null, name: displayName, password_hash, role: "user" })
        .select("id, username, user_code, email, name")
        .single();

      if (data) {
        created = data as unknown as CreatedRow;
        break;
      }
      const code = (error as { code?: string } | null)?.code;
      lastError = error?.message || "insert failed";
      if (code === "23505") {
        // username vs user_code: tell them apart so the message is useful.
        if ((lastError || "").includes("username")) {
          return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
        }
        continue;
      }
      return NextResponse.json(
        { error: "Could not create the account (database error)." },
        { status: 500 }
      );
    }

    if (!created) {
      return NextResponse.json(
        { error: "Could not allocate an account ID. Please try again." },
        { status: 500 }
      );
    }

    let role = "user";
    let bootstrapNote: string | undefined;

    const claim = await claimAdminBootstrap(supabase, created.id, username, password);
    if (claim.grant) {
      const { error: promoteError } = await supabase
        .from("tra_api_users")
        .update({ role: "admin" })
        .eq("id", created.id);
      if (promoteError) {
        // Never hand out an admin session when the role was not persisted.
        bootstrapNote = "Admin promotion failed; account created as a normal user.";
      } else {
        role = "admin";
      }
    } else if (claim.reason) {
      bootstrapNote = claim.reason;
    }

    const token = signSession({
      userId: created.id,
      username: created.username,
      email: created.email || "",
      name: created.name,
      role,
    });

    const res = NextResponse.json({
      user: {
        id: created.id,
        username: created.username,
        user_code: created.user_code,
        email: created.email,
        name: created.name,
        role,
      },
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
