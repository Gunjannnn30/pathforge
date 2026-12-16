import { NextResponse, type NextRequest } from "next/server";
import { handleApi, requireUser } from "@/server/http";
import { getHub } from "@/server/services/learning";

export const runtime = "nodejs";

/** The adventurer's hub: level, quests, reviews, achievements, next action. */
export async function GET(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const hub = await getHub(user.id);
    return NextResponse.json(hub);
  });
}
