import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser } from "@/server/http";
import { submitAssessmentSchema } from "@/lib/schemas";
import { recordAssessmentAttempt } from "@/server/services/learning";

export const runtime = "nodejs";

/**
 * Submit an assessment (comprehension check, topic assessment, or boss).
 * A failed attempt returns feedback and gaps with no XP and no penalty.
 */
export async function POST(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const { assessmentId, answers, idempotencyKey } = await parseBody(
      req,
      submitAssessmentSchema,
    );

    const summary = await recordAssessmentAttempt({
      userId: user.id,
      assessmentId,
      answers,
      idempotencyKey,
    });

    return NextResponse.json(summary);
  });
}
