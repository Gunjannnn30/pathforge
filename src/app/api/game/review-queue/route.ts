import { NextResponse, type NextRequest } from "next/server";
import { handleApi, requireUser } from "@/server/http";
import { getReviewQueue } from "@/server/services/mastery";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const queue = await getReviewQueue(user.id, 20);
    return NextResponse.json({ queue });
  });
}
