"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Compass,
  LayoutDashboard,
  RefreshCcw,
  Route,
  ScrollText,
  Trophy,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/hub", label: "Hub", icon: LayoutDashboard },
  { href: "/world", label: "World", icon: Compass },
  { href: "/wiki", label: "Wiki", icon: BookOpen },
  { href: "/roadmaps", label: "Roadmaps", icon: Route },
  { href: "/quests", label: "Quests", icon: ScrollText },
  { href: "/review", label: "Review", icon: RefreshCcw },
  { href: "/achievements", label: "Awards", icon: Trophy },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function SideNav({ reviewDue }: { reviewDue: number }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition",
              active
                ? "bg-white/[0.06] text-foreground"
                : "text-muted-foreground hover:bg-white/[0.035] hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full transition-opacity",
                active ? "bg-signal opacity-100" : "opacity-0",
              )}
            />
            <Icon className="h-4 w-4" strokeWidth={1.6} />
            <span className="flex-1">{item.label}</span>
            {item.href === "/review" && reviewDue > 0 && (
              <span className="numeric rounded-full bg-orange-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-200">
                {reviewDue}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({ reviewDue }: { reviewDue: number }) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) =>
    ["/hub", "/world", "/wiki", "/quests", "/profile"].includes(i.href),
  );

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[hsl(240_24%_5%/0.92)] backdrop-blur-xl md:hidden">
      <div className="flex items-stretch justify-around">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px]",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
              {item.label}
              {item.href === "/review" && reviewDue > 0 && (
                <span className="absolute right-3 top-1.5 h-1.5 w-1.5 rounded-full bg-orange-300" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
