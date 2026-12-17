import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { getTopicCached, getUserTopicState } from "@/server/services/wiki";
import { WikiDiagram } from "@/components/wiki/diagram";
import { QuizRunner } from "@/components/wiki/quiz";
import { NotesPanel } from "@/components/wiki/notes";
import { accent, Chip, Crumb } from "../../_ui";
import type { Diagram } from "../../../../../../prisma/wiki/types";

export default async function TopicPage({
  params,
}: {
  params: Promise<{ trackSlug: string; topicSlug: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const { trackSlug, topicSlug } = await params;
  const topic = await getTopicCached(trackSlug, topicSlug);
  if (!topic) notFound();

  const state = await getUserTopicState(user.id, topic.id, topic.quiz?.id ?? null);
  const tone = accent(topic.track.theme);
  const previous = topic.neighbours[0] ?? null;
  const next = topic.neighbours[1] ?? null;

  const sections = [
    { id: "what-it-is", label: "What it is" },
    { id: "why-it-matters", label: "Why it matters" },
    { id: "key-ideas", label: "Key ideas" },
    ...(topic.example || topic.code ? [{ id: "worked-example", label: "Worked example" }] : []),
    { id: "common-mistakes", label: "Common mistakes" },
    { id: "sources", label: "Sources" },
    ...(topic.quiz ? [{ id: "quiz", label: "Quiz" }] : []),
    { id: "notes", label: "Your notes" },
  ];

  return (
    <div className="space-y-6">
      <Crumb
        items={[
          { label: "Wiki", href: "/wiki" },
          { label: topic.track.title, href: `/wiki/${topic.track.slug}` },
          { label: topic.title },
        ]}
      />

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-[10px] uppercase tracking-[0.18em] ${tone.text}`}>{topic.groupTitle}</span>
          {topic.depth === "core" && <Chip tone="core">deep dive</Chip>}
          <Chip>{topic.readMinutes} min read</Chip>
          {state.attempt?.passed && <Chip tone="passed">quiz passed · {state.attempt.score}%</Chip>}
          {state.notes.length > 0 && <Chip tone="note">{state.notes.length} note{state.notes.length === 1 ? "" : "s"}</Chip>}
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-[36px]">{topic.title}</h1>
        <p className="max-w-3xl text-[14px] leading-relaxed text-foreground/80">{topic.summary}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="space-y-5">
          <section id="what-it-is" className="panel scroll-mt-24 p-5">
            <div className="eyebrow">What it is</div>
            <p className="mt-2 text-[14px] leading-[1.8] text-foreground/85">{topic.summary}</p>
          </section>

          <section id="why-it-matters" className="panel scroll-mt-24 p-5">
            <div className="eyebrow">Why it matters</div>
            <p className="mt-2 text-[14px] leading-[1.8] text-foreground/85">{topic.why}</p>
          </section>

          <section id="key-ideas" className="panel scroll-mt-24 p-5">
            <div className="eyebrow">Key ideas</div>
            <ul className="mt-3 space-y-2">
              {topic.ideas.map((idea, index) => (
                <li key={idea} className="flex gap-3">
                  <span className="numeric mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/12 text-[10px] text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="text-[13.5px] leading-relaxed text-foreground/85">{idea}</span>
                </li>
              ))}
            </ul>
            {topic.diagram ? <WikiDiagram diagram={topic.diagram as Diagram} /> : null}
          </section>

          {(topic.example || topic.code) && (
            <section id="worked-example" className="panel scroll-mt-24 p-5">
              <div className="eyebrow">Worked example</div>
              {topic.example && (
                <p className="mt-2 text-[13.5px] leading-[1.8] text-foreground/85">{topic.example}</p>
              )}
              {topic.code && (
                <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-3 text-[12px] leading-relaxed text-foreground/90">
                  <code>{topic.code}</code>
                </pre>
              )}
              {topic.codeLanguage && (
                <div className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{topic.codeLanguage}</div>
              )}
            </section>
          )}

          <section id="common-mistakes" className="panel scroll-mt-24 p-5">
            <div className="eyebrow text-[hsl(352_80%_76%)]">Common mistakes</div>
            <ul className="mt-3 space-y-2">
              {topic.mistakes.map((mistake) => (
                <li key={mistake} className="flex gap-2.5 text-[13px] leading-relaxed text-foreground/85">
                  <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[hsl(352_74%_64%)]" />
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </section>

          <section id="sources" className="panel scroll-mt-24 p-5">
            <div className="eyebrow">Sources</div>
            <ul className="mt-2.5 space-y-1.5">
              {topic.sources.map(([label, url]) => (
                <li key={url} className="text-[12.5px]">
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-[hsl(196_90%_74%)] underline decoration-dotted hover:text-[hsl(196_90%_84%)]"
                  >
                    {label} ↗
                  </a>
                </li>
              ))}
            </ul>
            {topic.seeAlso.length > 0 && (
              <div className="mt-3 border-t border-white/[0.06] pt-3">
                <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Go deeper</div>
                <ul className="mt-1.5 space-y-1">
                  {topic.seeAlso.map(([label, href]) => (
                    <li key={href} className="text-[12.5px]">
                      <Link href={href} className="text-foreground/85 underline decoration-dotted hover:text-foreground">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Topic from{" "}
              <a href={topic.track.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline decoration-dotted">
                roadmap.sh
              </a>
              . The explanation is written for Pathforge.
            </p>
          </section>

          {topic.quiz && (
            <QuizRunner
              quiz={topic.quiz}
              previous={state.attempt ? { score: state.attempt.score, passed: state.attempt.passed } : null}
            />
          )}

          <NotesPanel
            topicId={topic.id}
            topicTitle={topic.title}
            initialNotes={state.notes.map((note) => ({
              id: note.id,
              title: note.title,
              body: note.body,
              updatedAt: note.updatedAt.toISOString(),
            }))}
          />

          <nav className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
            {previous ? (
              <Link
                href={`/wiki/${topic.track.slug}/${previous.slug}`}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:border-white/25"
              >
                ← {previous.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/wiki/${topic.track.slug}/${next.slug}`}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:border-white/25"
              >
                {next.title} →
              </Link>
            ) : (
              <Link href={`/wiki/${topic.track.slug}`} className="rounded-lg border border-white/10 px-3 py-1.5 hover:border-white/25">
                Back to {topic.track.title} →
              </Link>
            )}
          </nav>
        </article>

        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <section className="panel p-4">
            <div className="eyebrow">In this entry</div>
            <ol className="mt-2 space-y-1">
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="text-[12px] text-muted-foreground transition hover:text-foreground">
                    {section.label}
                  </a>
                </li>
              ))}
            </ol>
          </section>

          {topic.covers.length > 0 && (
            <section className="panel p-4">
              <div className="eyebrow">Covers</div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Roadmap.sh nodes answered by this entry.
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {topic.covers.map((label) => (
                  <li key={label} className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-muted-foreground">
                    {label}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {topic.related.length > 0 && (
            <section className="panel p-4">
              <div className="eyebrow">Nearby</div>
              <ul className="mt-2 space-y-2">
                {topic.related.map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`/wiki/${topic.track.slug}/${item.slug}`}
                      className="text-[12px] text-foreground/85 hover:text-foreground"
                    >
                      {item.title}
                    </Link>
                    <p className="text-[10.5px] leading-relaxed text-muted-foreground">{item.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
