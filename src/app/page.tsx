import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { Starfield } from "@/components/world/world-map";

export default async function LandingPage() {
  const user = await getSessionUser();
  if (user) redirect("/hub");

  return (
    <div className="cosmos relative min-h-dvh overflow-hidden">
      <Starfield />
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-5xl flex-col justify-center px-6 py-16">
        <div className="eyebrow">A learning world that answers to evidence</div>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
          Pathforge
        </h1>
        <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
          Regions of knowledge, territories you can walk, and skill nodes that only brighten when you demonstrate
          them. XP, quests, and boss encounters exist to make the learning stick — not to decorate it.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/auth/register"
            className="rounded-xl bg-[hsl(196_90%_58%)] px-5 py-2.5 text-[13px] font-semibold text-[hsl(240_40%_8%)] transition hover:brightness-110"
          >
            Begin your journey
          </Link>
          <Link
            href="/auth/login"
            className="rounded-xl border border-white/15 px-5 py-2.5 text-[13px] font-medium text-foreground transition hover:border-white/30"
          >
            Sign in
          </Link>
        </div>

        <div className="mt-14 grid gap-3 sm:grid-cols-3">
          {[
            { title: "Demonstrated, not clicked", copy: "Mastery tiers are computed from assessment evidence and spaced review." },
            { title: "A world that remembers", copy: "Every node keeps its state: available, practised, demonstrated, mastered, or due for review." },
            { title: "Rewards you can audit", copy: "Each XP award is an idempotent ledger entry tied to the event that earned it." },
          ].map((item) => (
            <div key={item.title} className="panel p-4">
              <div className="text-[12.5px] font-semibold text-foreground">{item.title}</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{item.copy}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
