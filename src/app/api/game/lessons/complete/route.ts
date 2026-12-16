import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser } from "@/server/http";
import { completeLessonSchema } from "@/lib/schemas";
import { recordLessonCompletion } from "@/server/services/learning";

export const runtime = "nodejs";

/**
 * Complete a lesson. The server validates the event, records mastery evidence,
 * advances quests, awards XP exactly once, and returns the full reward summary.
 */
export async function POST(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const { lessonId, idempotencyKey } = await parseBody(req, completeLessonSchema);

    const summary = await recordLessonCompletion({
      userId: user.id,
      lessonId,
      idempotencyKey,
    });

    return NextResponse.json(summary);
  });
}
