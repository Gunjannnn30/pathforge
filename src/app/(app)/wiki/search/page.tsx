import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { searchWiki } from "@/server/services/wiki";
import { Chip, Crumb, SearchBox } from "../_ui";

export const metadata = { title: "Search — Pathforge wiki" };

export default async function WikiSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const { q, page } = await searchParams;
  const query = (q ?? "").trim();
  const pageNumber = Math.max(1, Number(page ?? "1") || 1);
  const limit = 20;

  const results = query
    ? await searchWiki(user.id, query, { limit, offset: (pageNumber - 1) * limit })
    : { query: "", topics: [], notes: [], totalTopics: 0, totalNotes: 0 };

  const topicPages = Math.ceil(results.totalTopics / limit);

  return (
    <div className="space-y-6">
      <Crumb items={[{ label: "Wiki", href: "/wiki" }, { label: "Search" }]} />

      <header className="space-y-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Search</h1>
        <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          Searches every entry and your own notes. Plain words work best, for example <em>database index</em> or{" "}
          <em>prompt injection</em>.
        </p>
        <div className="max-w-xl">
          <SearchBox initial={query} />
        </div>
      </header>

      {query.length === 0 ? (
        <p className="panel p-5 text-[13px] text-muted-foreground">
          Type something above. A phrase you remember from a note is enough.
        </p>
      ) : results.topics.length === 0 && results.notes.length === 0 ? (
        <div className="panel p-6 text-center">
          <p className="font-display text-lg font-semibold">Nothing matched “{query}”.</p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
            Try fewer words, or a plainer one. Search looks at the entry text and your notes, not at the code inside
            your notes.
          </p>
          <Link href="/wiki" className="mt-3 inline-flex text-[12px] text-[hsl(196_90%_74%)] hover:text-[hsl(196_90%_84%)]">
            Browse the subjects instead →
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {results.notes.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-display text-lg font-semibold tracking-tight">In your notes</h2>
                <span className="text-[10.5px] text-muted-foreground">{results.totalNotes} match{results.totalNotes === 1 ? "" : "es"}</span>
              </div>
              <ul className="space-y-2">
                {results.notes.map((note) => (
                  <li key={note.id} className="panel p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium text-foreground">{note.title}</span>
                      {note.topicTitle && <Chip tone="note">{note.topicTitle}</Chip>}
                      <span className="ml-auto text-[10.5px] text-muted-foreground">
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{note.snippet}</p>
                    {note.topicSlug && note.trackSlug && (
                      <Link
                        href={`/wiki/${note.trackSlug}/${note.topicSlug}#notes`}
                        className="mt-1.5 inline-flex text-[11.5px] text-[hsl(196_90%_74%)] hover:text-[hsl(196_90%_84%)]"
                      >
                        Open the topic →
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {results.topics.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-display text-lg font-semibold tracking-tight">Entries</h2>
                <span className="text-[10.5px] text-muted-foreground">{results.totalTopics} match{results.totalTopics === 1 ? "" : "es"}</span>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {results.topics.map((topic) => (
                  <li key={`${topic.trackSlug}-${topic.slug}`}>
                    <Link
                      href={`/wiki/${topic.trackSlug}/${topic.slug}`}
                      className="panel flex h-full flex-col gap-1 p-3.5 transition hover:border-white/20"
                    >
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        <span>{topic.trackTitle}</span>
                        <span aria-hidden>·</span>
                        <span>{topic.groupTitle}</span>
                      </div>
                      <span className="text-[13px] font-medium text-foreground">{topic.title}</span>
                      <p className="text-[11.5px] leading-relaxed text-muted-foreground">{topic.snippet}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {topicPages > 1 && (
            <nav className="flex items-center justify-between text-[12px]" aria-label="Pages">
              <Link
                href={`/wiki/search?q=${encodeURIComponent(query)}&page=${Math.max(1, pageNumber - 1)}`}
                className={`rounded-lg border border-white/10 px-3 py-1.5 ${pageNumber === 1 ? "pointer-events-none opacity-40" : "hover:border-white/25"}`}
              >
                ← Previous
              </Link>
              <span className="numeric text-muted-foreground">Page {pageNumber} of {topicPages}</span>
              <Link
                href={`/wiki/search?q=${encodeURIComponent(query)}&page=${Math.min(topicPages, pageNumber + 1)}`}
                className={`rounded-lg border border-white/10 px-3 py-1.5 ${pageNumber >= topicPages ? "pointer-events-none opacity-40" : "hover:border-white/25"}`}
              >
                Next →
              </Link>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
