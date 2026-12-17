import Link from "next/link";
import type { ReactNode } from "react";
import type { DatabaseStatus } from "@/lib/prisma";

function Code({ children }: { children: ReactNode }) {
  return (
    <code className="break-all rounded bg-white/[0.06] px-1 py-0.5 text-[11.5px]">{children}</code>
  );
}

/**
 * Rendered instead of the app shell when Postgres is missing or unreachable.
 * The app boots and serves this page rather than failing, and it says exactly
 * what is wrong instead of showing a generic error.
 */
export function DatabaseUnavailable({ status }: { status: DatabaseStatus }) {
  const notConfigured = status.state === "not_configured";

  return (
    <div className="cosmos grid min-h-dvh place-items-center px-4 py-16 sm:px-6">
      <div className="w-full min-w-0 max-w-xl">
        <div className="eyebrow">Pathforge</div>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {notConfigured ? "No database configured yet" : "Database not reachable"}
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{status.message}</p>

        <div className="panel mt-6 p-5">
          <div className="eyebrow">What still works</div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
            The app builds, boots, and serves this page. Regions, roadmaps, quests, reviews, progress
            and accounts all live in PostgreSQL, so they stay empty until a database is connected.
          </p>
        </div>

        <div className="panel mt-3 p-5">
          <div className="eyebrow">Connect a database</div>
          <ol className="mt-2 min-w-0 space-y-2 break-words text-[12.5px] leading-relaxed text-muted-foreground">
            <li>
              1. Set <Code>DATABASE_URL</Code> in <Code>.env</Code>, for example{" "}
              <Code>postgresql://postgres:postgres@localhost:5432/pathforge?schema=public</Code>.
            </li>
            <li>
              2. Start PostgreSQL, then apply migrations and seed content: <Code>npm run db:start</Code>{" "}
              and <Code>npm run db:setup</Code>.
            </li>
            <li>3. Restart the app. The README has the same steps under &quot;Running PostgreSQL locally&quot;.</li>
          </ol>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-[hsl(196_90%_58%)] px-4 py-2 text-[12.5px] font-semibold text-[hsl(240_40%_8%)] transition hover:brightness-110"
          >
            Try again
          </Link>
          <a
            href="/api/health"
            className="rounded-xl border border-white/15 px-4 py-2 text-[12.5px] font-medium text-foreground transition hover:border-white/30"
          >
            Health check
          </a>
        </div>
      </div>
    </div>
  );
}
