import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser } from "@/server/http";
import { reviewSessionSchema } from "@/lib/schemas";
import { recordReviewSession } from "@/server/services/learning";

export const runtime = "nodejs";

/** Record a spaced review of a demonstrated topic. */
export async function POST(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const { skillNodeId, idempotencyKey } = await parseBody(req, reviewSessionSchema);

    const summary = await recordReviewSession({
      userId: user.id,
      skillNodeId,
      idempotencyKey,
    });

    return NextResponse.json(summary);
  });
}
