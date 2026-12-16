import { NextResponse, type NextRequest } from "next/server";
import { handleApi, requireUser } from "@/server/http";
import { getWorld } from "@/server/services/world";

export const runtime = "nodejs";

/** Backwards-compatible alias for /api/game/world. */
export async function GET(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const world = await getWorld(user.id);
    return NextResponse.json({ world });
  });
}
