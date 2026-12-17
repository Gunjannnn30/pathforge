import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { listNotes } from "@/server/services/wiki";
import { Crumb, SearchBox } from "../_ui";

export const metadata = { title: "Notes — Pathforge wiki" };

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const notes = await listNotes(user.id, { query: query || undefined, limit: 100 });

  return (
    <div className="space-y-6">
      <Crumb items={[{ label: "Wiki", href: "/wiki" }, { label: "Your notes" }]} />

      <header className="space-y-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Your notes</h1>
        <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          Everything you have written against a topic, newest first. Open a note to edit it on the page it belongs to.
        </p>
        <form action="/wiki/notes" method="get" className="max-w-xl">
          <SearchBox initial={query} compact />
        </form>
      </header>

      {notes.length === 0 ? (
        <div className="panel p-6 text-center">
          <p className="font-display text-lg font-semibold">
            {query ? `No notes match “${query}”.` : "No notes yet."}
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
            {query
              ? "Try a shorter phrase, or search the whole wiki from the search page."
              : "Open any entry and write one line. The bit you had to read twice is the note worth keeping."}
          </p>
          <Link href="/wiki" className="mt-3 inline-flex text-[12px] text-[hsl(196_90%_74%)] hover:text-[hsl(196_90%_84%)]">
            Pick a subject →
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {notes.map((note) => (
            <li key={note.id} className="panel p-4">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-[13px] font-medium text-foreground">{note.title}</span>
                <span className="text-[10.5px] text-muted-foreground">
                  {note.trackTitle ?? "Note"}
                  {note.topicTitle ? ` · ${note.topicTitle}` : ""} ·{" "}
                  {new Date(note.updatedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </div>
              <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-[12.5px] leading-relaxed text-muted-foreground">
                {note.body.slice(0, 400)}
              </p>
              {note.topicSlug && note.trackSlug && (
                <Link
                  href={`/wiki/${note.trackSlug}/${note.topicSlug}#notes`}
                  className="mt-1.5 inline-flex text-[11.5px] text-[hsl(196_90%_74%)] hover:text-[hsl(196_90%_84%)]"
                >
                  Open and edit →
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
