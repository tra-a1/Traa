import { NextRequest, NextResponse } from "next/server";
import { authenticateAndLog } from "@/lib/apiAuth";

async function handleEcho(req: NextRequest) {
  const auth = await authenticateAndLog(req, "/api/v1/echo");
  if (auth.error) return auth.error;

  let body: unknown = null;
  if (req.method !== "GET") {
    try {
      body = await req.json();
    } catch {
      body = null;
    }
  }

  await auth.logSuccess(200);
  return NextResponse.json({
    method: req.method,
    echo: body,
    timestamp: new Date().toISOString(),
  });
}

export const GET = handleEcho;
export const POST = handleEcho;
export const PUT = handleEcho;
export const DELETE = handleEcho;
