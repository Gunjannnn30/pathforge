import { NextResponse } from "next/server";
import { getDatabaseStatus } from "@/lib/prisma";

export const runtime = "nodejs";

/**
 * Liveness plus an honest database state. A missing or unreachable database is
 * reported as 503 with the reason, never as an unexplained 500.
 */
export async function GET() {
  const database = await getDatabaseStatus();
  const body = {
    status: database.state === "ok" ? "ok" : "degraded",
    database: {
      state: database.state,
      configured: database.configured,
      reachable: database.reachable,
    },
  };
  return NextResponse.json(body, { status: database.state === "ok" ? 200 : 503 });
}
