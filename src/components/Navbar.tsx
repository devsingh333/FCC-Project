"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud, GitCompare, BookOpen, FolderKanban, Sparkles } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Advisor", icon: Sparkles },
  { href: "/scenarios", label: "Saved Scenarios", icon: FolderKanban },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm group-hover:bg-blue-700 transition-colors">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 tracking-tight text-lg leading-none">
                CloudWise
              </span>
              <span className="hidden sm:inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200">
                Problem 2
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Service-Model &amp; Cost Advisor
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 shrink-0">
          <span className="font-semibold text-slate-800">DEV SINGH</span>
          <span className="text-slate-400">·</span>
          <span className="font-mono text-slate-700">2500320100430</span>
        </div>
      </div>
    </header>
  );
}
