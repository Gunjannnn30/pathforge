import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { getWorld } from "@/server/services/world";
import { regionColors, STATE_STYLE } from "@/lib/visuals";
import { PageHeader } from "@/components/shell/page-header";

export const metadata = { title: "Roadmaps — Pathforge" };

export default async function RoadmapsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const world = await getWorld(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Conventional view"
        title="Roadmaps"
        description="The same content as the map, as a plain list. Same states, same prerequisites, same evidence."
      />

      <div className="space-y-5">
        {world.regions.map((region) => {
          const colors = regionColors(region.slug);
          return (
            <section key={region.id}>
              <div className="mb-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: colors.core }} />
                <h2 className="font-display text-[15px] font-semibold" style={{ color: colors.text }}>
                  {region.title}
                </h2>
                <span className="text-[10.5px] text-muted-foreground">{region.progressPct}%</span>
              </div>
              <div className="panel divide-y divide-white/[0.05] p-0">
                {region.territories.map((territory) => {
                  const style = STATE_STYLE[
                    territory.state === "unexplored"
                      ? "unknown"
                      : territory.state === "completed"
                        ? "demonstrated"
                        : (territory.state as keyof typeof STATE_STYLE)
                  ];
                  return (
                    <Link
                      key={territory.id}
                      href={`/world/roadmaps/${territory.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-white/[0.03]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13px] font-medium text-foreground">{territory.title}</span>
                          <span className={`rounded-full border px-1.5 py-0.5 text-[9.5px] ${style.chip}`}>
                            {style.label}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-muted-foreground">
                          {territory.role ?? "General"} · {territory.nodeCount} nodes · {territory.bossCount} boss
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-1 w-24 overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${territory.progressPct}%`, background: style.color }}
                          />
                        </div>
                        <span className="numeric text-[10.5px] text-muted-foreground">{territory.progressPct}%</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
