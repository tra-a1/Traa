import { NextRequest, NextResponse } from "next/server";
import { authenticateAndLog } from "@/lib/apiAuth";

export async function GET(req: NextRequest) {
  const auth = await authenticateAndLog(req, "/api/v1/ping");
  if (auth.error) return auth.error;

  await auth.logSuccess(200);
  return NextResponse.json({
    status: "ok",
    service: "TRA API Studio",
    timestamp: new Date().toISOString(),
  });
}
