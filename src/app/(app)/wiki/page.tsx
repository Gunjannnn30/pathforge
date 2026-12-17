import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { listTracksCached, getTrackProgressTotals, getWikiStats, listNotes } from "@/server/services/wiki";
import { accent, ProgressBar, SearchBox } from "./_ui";

export const metadata = { title: "Wiki — Pathforge" };

export default async function WikiIndexPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const [tracks, progress, stats, recentNotes] = await Promise.all([
    listTracksCached(),
    getTrackProgressTotals(user.id),
    getWikiStats(),
    listNotes(user.id, { limit: 4 }),
  ]);

  const totalTopics = tracks.reduce((sum, track) => sum + track.topicCount, 0);

  return (
    <div className="space-y-7">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">Wiki</span>
          <span>{tracks.length} subjects · {totalTopics} entries · {stats.questions} quiz questions</span>
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-[34px]">
          Everything worth knowing, written down once.
        </h1>
        <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
          Seven subjects, each a path of short entries. Read one, check yourself with the quiz, then keep your own
          notes on the same page. Search finds the topic or the note, whichever you remember.
        </p>
        <div className="max-w-xl">
          <SearchBox />
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tracks.map((track) => {
          const tone = accent(track.theme);
          const passed = progress.passedByTrack.get(track.id) ?? 0;
          return (
            <Link
              key={track.id}
              href={`/wiki/${track.slug}`}
              className="panel group relative flex flex-col gap-3 p-4 transition hover:border-white/20"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className={`text-[10px] uppercase tracking-[0.18em] ${tone.text}`}>{track.role ?? "Subject"}</div>
                  <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground">
                    {track.title}
                  </h2>
                </div>
                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${tone.dot}`} />
              </div>
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">{track.tagline}</p>
              <div className="mt-auto space-y-2">
                <div className="flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                  <span className="rounded-full border border-white/10 px-2 py-0.5">{track.topicCount} entries</span>
                  <span className="rounded-full border border-white/10 px-2 py-0.5">{track.coreCount} deep</span>
                </div>
                <ProgressBar value={passed} total={track.topicCount} tone={track.theme === "xp" ? "xp" : "signal"} />
              </div>
            </Link>
          );
        })}
      </div>

      <section className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <div className="eyebrow">How this works</div>
            <Link href="/wiki/notes" className="text-[11px] text-[hsl(196_90%_74%)] hover:text-[hsl(196_90%_84%)]">
              All your notes →
            </Link>
          </div>
          <ol className="mt-3 grid gap-2 sm:grid-cols-3">
            {[
              ["Read the entry", "What it is, why it matters, the key ideas, and a worked example where it helps."],
              ["Take the quiz", "Four or more questions, checked on the server. Wrong answers link back to the paragraph."],
              ["Write your own note", "Markdown, saved to your account, searchable. The page becomes your working copy."],
            ].map(([title, body], index) => (
              <li key={title} className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
                <div className="numeric text-[11px] text-muted-foreground">0{index + 1}</div>
                <div className="mt-1 text-[12.5px] font-medium text-foreground">{title}</div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Topic trees come from <a className="underline decoration-dotted" href="https://roadmap.sh" target="_blank" rel="noreferrer noopener">roadmap.sh</a>,
            with credit and a link on every subject. The words are written here, not copied.
          </p>
        </div>

        <div className="panel p-4">
          <div className="eyebrow">Recent notes</div>
          {recentNotes.length === 0 ? (
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              Nothing yet. Open any entry and write one line, even just the bit you had to read twice.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {recentNotes.map((note) => (
                <li key={note.id} className="text-[12px]">
                  <Link
                    href={note.topicSlug && note.trackSlug ? `/wiki/${note.trackSlug}/${note.topicSlug}#notes` : "/wiki/notes"}
                    className="text-foreground/85 hover:text-foreground"
                  >
                    {note.title}
                  </Link>
                  <div className="text-[10.5px] text-muted-foreground">
                    {note.topicTitle ?? note.trackTitle ?? "Note"} · {new Date(note.updatedAt).toLocaleDateString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
