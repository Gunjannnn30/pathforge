import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser } from "@/server/http";
import { completeMilestoneSchema } from "@/lib/schemas";
import { recordMilestoneCompletion } from "@/server/services/learning";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const { milestoneId, evidenceUrl, idempotencyKey } = await parseBody(
      req,
      completeMilestoneSchema,
    );

    const summary = await recordMilestoneCompletion({
      userId: user.id,
      milestoneId,
      evidenceUrl: evidenceUrl ?? null,
      idempotencyKey,
    });

    return NextResponse.json(summary);
  });
}
