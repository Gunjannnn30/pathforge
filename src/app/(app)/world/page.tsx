import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { getWorld } from "@/server/services/world";
import { regionColors, STATE_STYLE, AREA_STYLE } from "@/lib/visuals";
import { PageHeader } from "@/components/shell/page-header";
import { StateLegend, WorldMap } from "@/components/world/world-map";
import { WorldBrowser, type BrowserItem } from "@/components/world/world-browser";

export const metadata = { title: "World — Pathforge" };

export default async function WorldPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const world = await getWorld(user.id);

  const browserItems: BrowserItem[] = [];
  for (const region of world.regions) {
    for (const territory of region.territories) {
      browserItems.push({
        kind: "territory",
        id: territory.id,
        title: territory.title,
        subtitle: `${territory.nodeCount} nodes · ${territory.progressPct}%`,
        region: region.title,
        state:
          territory.state === "completed"
            ? "demonstrated"
            : territory.state === "unexplored"
              ? "unknown"
              : (territory.state as BrowserItem["state"]),
        href: `/world/roadmaps/${territory.id}`,
      });
      for (const node of territory.nodes) {
        browserItems.push({
          kind: "node",
          id: node.id,
          title: node.title,
          subtitle: `${territory.title} · ${node.difficulty.toLowerCase()}`,
          region: region.title,
          state: node.state,
          href: `/topics/${node.id}`,
        });
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="The learning world"
        title="Regions, territories, and nodes"
        description="Every region is a knowledge domain, every territory a role-based roadmap, every node a skill you can demonstrate. The map brightens only when the evidence is real."
      />

      <WorldMap world={world} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StateLegend />
        <span className="text-[10.5px] text-muted-foreground">
          Unexplored places stay visible. Nothing is hidden behind a purchase.
        </span>
      </div>

      <WorldBrowser items={browserItems} />

      <div className="space-y-4">
        {world.regions.map((region) => {
          const colors = regionColors(region.slug);
          const area = AREA_STYLE[region.state];
          return (
            <section key={region.id} id={region.slug} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: colors.core, boxShadow: `0 0 12px ${colors.soft}` }}
                    />
                    <h2 className="font-display text-lg font-semibold" style={{ color: colors.text }}>
                      {region.title}
                    </h2>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] ${area.chip}`}>
                      {area.label}
                    </span>
                    {!region.unlocked && (
                      <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-muted-foreground">
                        Opens at level {region.unlockLevel}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted-foreground">
                    {region.description}
                  </p>
                </div>
                <div className="text-right">
                  <div className="numeric font-display text-xl font-semibold" style={{ color: colors.core }}>
                    {region.progressPct}%
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    demonstrated
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {region.territories.map((territory) => {
                  const territoryStyle =
                    territory.state === "unexplored" ? STATE_STYLE.unknown : STATE_STYLE[
                      territory.state === "completed" ? "demonstrated" : (territory.state as keyof typeof STATE_STYLE)
                    ];
                  return (
                    <Link
                      key={territory.id}
                      href={`/world/roadmaps/${territory.id}`}
                      className="group panel-tight p-4 transition hover:border-white/20"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-semibold text-foreground">
                            {territory.title}
                          </div>
                          <div className="mt-0.5 text-[10.5px] text-muted-foreground">
                            {territory.role ?? "General"} · {territory.difficulty.toLowerCase()}
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] ${territoryStyle.chip}`}>
                          {territoryStyle.label}
                        </span>
                      </div>

                      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${territory.progressPct}%`, background: territoryStyle.color }}
                        />
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span className="numeric">
                          {territory.demonstratedCount}/{territory.nodeCount} demonstrated
                        </span>
                        <span className="opacity-0 transition group-hover:opacity-100">Enter →</span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {territory.nodes.slice(0, 8).map((node) => {
                          const nodeStyle = STATE_STYLE[node.state];
                          return (
                            <span
                              key={node.id}
                              title={`${node.title} — ${nodeStyle.label}`}
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ background: nodeStyle.color, opacity: node.state === "unknown" ? 0.35 : 1 }}
                            />
                          );
                        })}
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
