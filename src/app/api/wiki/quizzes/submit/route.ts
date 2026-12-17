import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser, enforceRate } from "@/server/http";
import { submitWikiQuizSchema } from "@/lib/schemas";
import { submitWikiQuiz } from "@/server/services/wiki";

export const runtime = "nodejs";

/**
 * Check a wiki quiz. The score is computed here from the stored answers, and a
 * pass awards XP through the same idempotent ledger as every other reward.
 */
export async function POST(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    enforceRate(`wiki-quiz:${user.id}`, 60, 60_000);
    const { quizId, answers } = await parseBody(req, submitWikiQuizSchema);
    const result = await submitWikiQuiz({ userId: user.id, quizId, answers });
    return NextResponse.json(result);
  });
}
