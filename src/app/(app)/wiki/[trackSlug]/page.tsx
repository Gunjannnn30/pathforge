import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { getTrackCached, getUserTrackProgress } from "@/server/services/wiki";
import { accent, Chip, Crumb, ProgressBar, SearchBox } from "../_ui";

const PAGE_SIZE = 24;

export default async function TrackPage({
  params,
  searchParams,
}: {
  params: Promise<{ trackSlug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const { trackSlug } = await params;
  const { page } = await searchParams;
  const detail = await getTrackCached(trackSlug);
  if (!detail) notFound();

  const progress = await getUserTrackProgress(user.id, detail.track.id);
  const tone = accent(detail.track.theme);

  const allTopics = detail.groups.flatMap((group) => group.topics);
  const pageNumber = Math.max(1, Number(page ?? "1") || 1);
  const totalPages = Math.max(1, Math.ceil(allTopics.length / PAGE_SIZE));
  const current = Math.min(pageNumber, totalPages);
  const sliceStart = (current - 1) * PAGE_SIZE;
  const visible = new Set(allTopics.slice(sliceStart, sliceStart + PAGE_SIZE).map((topic) => topic.id));

  return (
    <div className="space-y-6">
      <Crumb items={[{ label: "Wiki", href: "/wiki" }, { label: detail.track.title }]} />

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-[10px] uppercase tracking-[0.18em] ${tone.text}`}>{detail.track.role ?? "Subject"}</span>
          <Chip>{detail.track.difficulty.toLowerCase()}</Chip>
          <Chip>{detail.track.topicCount} entries</Chip>
          {progress.noteCount > 0 && <Chip tone="note">{progress.noteCount} notes</Chip>}
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{detail.track.title}</h1>
        <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">{detail.track.description}</p>
        <div className="max-w-xl">
          <SearchBox compact />
        </div>
        <div className="max-w-md">
          <ProgressBar value={progress.passedCount} total={detail.track.topicCount} tone={detail.track.theme === "xp" ? "xp" : "signal"} />
        </div>
        <p className="text-[11px] text-muted-foreground">
          Topic tree from{" "}
          <a
            href={detail.track.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="underline decoration-dotted hover:text-foreground"
          >
            roadmap.sh ↗
          </a>
          . The explanations are written here.
        </p>
      </header>

      <div className="space-y-6">
        {detail.groups.map((group) => {
          const topics = group.topics.filter((topic) => visible.has(topic.id));
          if (topics.length === 0) return null;
          return (
            <section key={group.title} className="space-y-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-display text-lg font-semibold tracking-tight">{group.title}</h2>
                <span className="text-[10.5px] text-muted-foreground">{group.topics.length} entries</span>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {topics.map((topic) => {
                  const passed = topic.quizId ? progress.passedQuizIds.has(topic.quizId) : false;
                  const notes = progress.noteCountByTopic.get(topic.id) ?? 0;
                  return (
                    <li key={topic.id}>
                      <Link
                        href={`/wiki/${detail.track.slug}/${topic.slug}`}
                        className="panel group flex h-full flex-col gap-1.5 p-3.5 transition hover:border-white/20"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[13px] font-medium leading-snug text-foreground">{topic.title}</span>
                          {passed && <span className="mt-0.5 shrink-0 text-[11px] text-[hsl(152_68%_66%)]">✓</span>}
                        </div>
                        <p className="text-[11.5px] leading-relaxed text-muted-foreground">{topic.summary}</p>
                        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                          {topic.depth === "core" && <Chip tone="core">deep dive</Chip>}
                          <Chip>{topic.readMinutes} min</Chip>
                          {topic.questionCount > 0 && <Chip>{topic.questionCount} questions</Chip>}
                          {notes > 0 && <Chip tone="note">{notes} note{notes === 1 ? "" : "s"}</Chip>}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {totalPages > 1 && (
        <nav className="flex items-center justify-between text-[12px]" aria-label="Pages">
          <Link
            href={current > 1 ? `/wiki/${detail.track.slug}?page=${current - 1}` : `/wiki/${detail.track.slug}`}
            aria-disabled={current === 1}
            className={`rounded-lg border border-white/10 px-3 py-1.5 ${current === 1 ? "pointer-events-none opacity-40" : "hover:border-white/25"}`}
          >
            ← Previous
          </Link>
          <span className="numeric text-muted-foreground">
            Page {current} of {totalPages}
          </span>
          <Link
            href={`/wiki/${detail.track.slug}?page=${Math.min(current + 1, totalPages)}`}
            aria-disabled={current === totalPages}
            className={`rounded-lg border border-white/10 px-3 py-1.5 ${current === totalPages ? "pointer-events-none opacity-40" : "hover:border-white/25"}`}
          >
            Next →
          </Link>
        </nav>
      )}
    </div>
  );
}
