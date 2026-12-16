import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser } from "@/server/http";
import { submitChallengeSchema } from "@/lib/schemas";
import { recordChallengeCompletion } from "@/server/services/learning";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const { challengeId, submittedWorkReference, idempotencyKey } = await parseBody(
      req,
      submitChallengeSchema,
    );

    const summary = await recordChallengeCompletion({
      userId: user.id,
      challengeId,
      workReference: submittedWorkReference ?? null,
      idempotencyKey,
    });

    return NextResponse.json(summary);
  });
}
