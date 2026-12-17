import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser, enforceRate } from "@/server/http";
import { createNoteSchema } from "@/lib/schemas";
import { createNote, listNotes } from "@/server/services/wiki";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const topicId = req.nextUrl.searchParams.get("topicId") ?? undefined;
    const notes = await listNotes(user.id, { topicId });
    return NextResponse.json({ notes });
  });
}

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    enforceRate(`wiki-note:${user.id}`, 60, 60_000);
    const input = await parseBody(req, createNoteSchema);
    const note = await createNote({
      userId: user.id,
      topicId: input.topicId ?? null,
      trackId: input.trackId ?? null,
      title: input.title ?? "Untitled note",
      body: input.body,
    });
    return NextResponse.json(note, { status: 201 });
  });
}
