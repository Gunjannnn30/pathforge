import { NextResponse, type NextRequest } from "next/server";
import { handleApi, requireUser } from "@/server/http";
import { getWorld } from "@/server/services/world";

export const runtime = "nodejs";

/** The learner's world: regions, territories, locations, nodes and states. */
export async function GET(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const world = await getWorld(user.id);
    return NextResponse.json(world);
  });
}
