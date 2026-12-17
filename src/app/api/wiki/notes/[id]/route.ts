import { NextResponse, type NextRequest } from "next/server";
import { handleApi, parseBody, requireUser, enforceRate } from "@/server/http";
import { updateNoteSchema } from "@/lib/schemas";
import { deleteNote, updateNote } from "@/server/services/wiki";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handleApi(async () => {
    const user = await requireUser(req);
    enforceRate(`wiki-note:${user.id}`, 120, 60_000);
    const { id } = await context.params;
    const input = await parseBody(req, updateNoteSchema);
    const note = await updateNote({ userId: user.id, noteId: id, ...input });
    return NextResponse.json(note);
  });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const { id } = await context.params;
    const result = await deleteNote(user.id, id);
    return NextResponse.json(result);
  });
}
