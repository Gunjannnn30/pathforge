"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, FileText, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { Markdown } from "@/components/game/markdown";

export interface NoteClient {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

/**
 * Notes, next to the thing they are about.
 *
 * One note per idea, written in Markdown so a snippet, a table or a worked
 * example sits inside the note the same way it does in the wiki entry. Saving
 * is explicit, because autosave on a long note is how text gets lost.
 */
export function NotesPanel({
  topicId,
  topicTitle,
  initialNotes,
}: {
  topicId: string;
  topicTitle: string;
  initialNotes: NoteClient[];
}) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [editing, setEditing] = useState<string | "new" | null>(initialNotes.length === 0 ? "new" : null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startNew() {
    setEditing("new");
    setTitle("");
    setBody("");
    setPreview(false);
    setError(null);
  }

  function startEdit(note: NoteClient) {
    setEditing(note.id);
    setTitle(note.title);
    setBody(note.body);
    setPreview(false);
    setError(null);
  }

  async function save() {
    if (!body.trim()) {
      setError("Write something first, even one line.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const isNew = editing === "new";
      const response = await fetch(isNew ? "/api/wiki/notes" : `/api/wiki/notes/${editing}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim() || `Notes on ${topicTitle}`, body, topicId }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error?.message ?? "Could not save the note.");
      const saved = data as NoteClient;
      setNotes((prev) =>
        isNew
          ? [saved, ...prev]
          : prev.map((note) => (note.id === saved.id ? saved : note)),
      );
      setEditing(null);
      setTitle("");
      setBody("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the note.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/wiki/notes/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error?.message ?? "Could not delete the note.");
      }
      setNotes((prev) => prev.filter((note) => note.id !== id));
      if (editing === id) setEditing(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the note.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="notes" className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="eyebrow">Your notes</div>
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">
            {notes.length === 0 ? "Your working copy" : `${notes.length} note${notes.length === 1 ? "" : "s"} on this topic`}
          </h2>
          <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">
            Markdown works: a code fence for a snippet, a list for the steps you keep forgetting. Saved to your
            account, searchable from anywhere in the wiki.
          </p>
        </div>
        {editing === null && (
          <Button variant="signal" onClick={startNew} className="shrink-0">
            <Plus className="mr-1.5 h-4 w-4" /> New note
          </Button>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-[hsl(352_74%_60%/0.35)] bg-[hsl(352_74%_60%/0.08)] px-3 py-2 text-[12px] text-foreground/85">
          {error}
        </p>
      )}

      {editing !== null && (
        <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={`Notes on ${topicTitle}`}
            aria-label="Note title"
            className="mb-2"
          />
          <div className="flex items-center gap-2 pb-2">
            <button
              type="button"
              onClick={() => setPreview(false)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition ${!preview ? "bg-white/10 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Pencil className="h-3 w-3" /> Write
            </button>
            <button
              type="button"
              onClick={() => setPreview(true)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition ${preview ? "bg-white/10 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Eye className="h-3 w-3" /> Preview
            </button>
          </div>
          {preview ? (
            <div className="min-h-[160px] rounded-lg border border-white/10 bg-white/[0.02] p-3">
              {body.trim() ? <Markdown source={body} /> : (
                <p className="text-[12px] text-muted-foreground">Nothing to preview yet.</p>
              )}
            </div>
          ) : (
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={10}
              placeholder={"What clicked?\n\n```python\n# a snippet you want to keep\n```"}
              className="w-full resize-y rounded-lg border border-input bg-transparent p-3 text-[13px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button variant="signal" onClick={save} disabled={busy}>
              <Save className="mr-1.5 h-4 w-4" /> {busy ? "Saving…" : "Save note"}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>
              <X className="mr-1.5 h-4 w-4" /> Cancel
            </Button>
            <span className="text-[11px] text-muted-foreground">Markdown: **bold**, `code`, ``` fences, - lists.</span>
          </div>
        </div>
      )}

      {notes.length === 0 && editing === null && (
        <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-[12.5px] text-muted-foreground">
          No notes here yet. The first one is usually the sentence you had to read twice.
        </p>
      )}

      <ul className="mt-4 space-y-2">
        {notes.map((note) => (
          <li key={note.id} className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{note.title}</span>
                </div>
                <div className="mt-0.5 text-[10.5px] text-muted-foreground">
                  {new Date(note.updatedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(note)}
                  aria-label={`Edit ${note.title}`}
                  className="rounded-md p-1.5 text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(note.id)}
                  aria-label={`Delete ${note.title}`}
                  className="rounded-md p-1.5 text-muted-foreground transition hover:bg-[hsl(352_74%_60%/0.15)] hover:text-[hsl(352_80%_74%)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {editing !== note.id && (
              <div className="mt-2 border-t border-white/[0.06] pt-2">
                <Markdown source={note.body} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
