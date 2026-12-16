"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { STATE_STYLE, type NodeStateName } from "@/lib/visuals";

export interface BrowserItem {
  kind: "territory" | "node";
  id: string;
  title: string;
  subtitle: string;
  region: string;
  state: NodeStateName;
  href: string;
}

/**
 * The conventional way through the world: search and a list. The map is the
 * surface, not a gate — every node stays reachable from here.
 */
export function WorldBrowser({ items }: { items: BrowserItem[] }) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.subtitle.toLowerCase().includes(q) ||
            item.region.toLowerCase().includes(q),
        )
      : items;
    return filtered.slice(0, 40);
  }, [items, query]);

  return (
    <div className="panel p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="eyebrow">Browse the world</div>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {items.length} places across {new Set(items.map((i) => i.region)).size} regions.
          </p>
        </div>
        <label className="relative flex w-full items-center sm:w-72">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search topics, territories, regions"
            aria-label="Search the world"
            className="h-9 w-full rounded-lg border border-white/10 bg-black/25 pl-9 pr-3 text-[12.5px] text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-[hsl(196_90%_60%/0.6)]"
          />
        </label>
      </div>

      <ul className="mt-3 divide-y divide-white/[0.05]">
        {results.map((item) => {
          const style = STATE_STYLE[item.state];
          return (
            <li key={`${item.kind}-${item.id}`}>
              <Link
                href={item.href}
                className="flex items-center gap-3 py-2.5 transition hover:bg-white/[0.025]"
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: style.color, boxShadow: `0 0 8px ${style.glow}` }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] text-foreground">{item.title}</span>
                  <span className="block truncate text-[10.5px] text-muted-foreground">
                    {item.region} · {item.subtitle}
                  </span>
                </span>
                <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  {style.label}
                </span>
              </Link>
            </li>
          );
        })}
        {results.length === 0 && (
          <li className="py-4 text-[12px] text-muted-foreground">
            Nothing matches “{query}”. Try a concept name such as “CSS” or “retrieval”.
          </li>
        )}
      </ul>
    </div>
  );
}
