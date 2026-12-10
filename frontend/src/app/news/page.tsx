import type { Metadata } from "next";
import { newsItems, newsUpdated } from "@/lib/news";
import Reveal from "@/components/Reveal";
import NewsExplorer from "@/components/NewsExplorer";

export const metadata: Metadata = {
  title: "News — letters, interviews and talks",
  description:
    "What the managers we track are writing and saying: shareholder letters, long-form interviews and talks, plus a library of the classics. Every item links to the original source.",
};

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
        <NewsExplorer items={newsItems} updated={newsUpdated} />
      </Reveal>
    </div>
  );
}
