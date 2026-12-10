import type { Metadata } from "next";
import { newsItems, newsUpdated } from "@/lib/news";
import { investors } from "@/lib/data";
import type { ManagerBook } from "@/components/NewsExplorer";
import Reveal from "@/components/Reveal";
import NewsExplorer from "@/components/NewsExplorer";

export const metadata: Metadata = {
  title: "News — letters, interviews and talks",
  description:
    "What the managers we track are writing and saying: shareholder letters, long-form interviews and talks, plus a library of the classics. Every item links to the original source.",
};

/** What each manager holds and did last quarter, shown beside their words. */
function books(): ManagerBook[] {
  const count = new Map<string, number>();
  const latest = new Map<string, string>();
  for (const n of newsItems) {
    if (!n.investorSlug || n.type === "library") continue;
    count.set(n.investorSlug, (count.get(n.investorSlug) ?? 0) + 1);
    if (!latest.has(n.investorSlug)) latest.set(n.investorSlug, n.date);
  }
  return investors
    .map((inv) => {
      const held = inv.holdings.filter((h) => h.action !== "exit" && h.weight > 0);
      const pick = (a: string) =>
        held
          .filter((h) => h.action === a)
          .sort((x, y) => y.weight - x.weight)
          .slice(0, 3)
          .map((h) => ({ ticker: h.ticker, slug: h.tickerSlug, weight: h.weight }));
      return {
        slug: inv.slug,
        name: inv.name,
        manager: inv.manager,
        quarter: inv.quarterLabel,
        top: [...held]
          .sort((x, y) => y.weight - x.weight)
          .slice(0, 3)
          .map((h) => ({ ticker: h.ticker, slug: h.tickerSlug, weight: h.weight })),
        fresh: pick("new"),
        added: pick("add"),
        items: count.get(inv.slug) ?? 0,
        latest: latest.get(inv.slug) ?? null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export default function NewsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6 lg:px-8">
      <Reveal className="max-w-2xl">
        <p className="text-xs font-medium tracking-widest text-gold uppercase">
          News
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
          In their own words
        </h1>
        <p className="mt-4 leading-relaxed text-fg-soft">
          A filing tells you what a manager bought. Their letters and
          interviews tell you why. Every item here is the original — the
          letter itself, the full interview, the video — from the managers we
          track and a few other investors worth hearing. No recaps, no market
          noise, no price targets.
        </p>
      </Reveal>
      <Reveal delay={100} className="mt-12">
        <NewsExplorer items={newsItems} updated={newsUpdated} books={books()} />
      </Reveal>
    </div>
  );
}
