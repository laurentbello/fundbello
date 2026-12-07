"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Lock } from "lucide-react";
import type { NewsItem, NewsType } from "@/lib/news";
import { formatNewsDate, NEWS_TYPE_LABEL } from "@/lib/news";

type Shelf = "latest" | "library";
type TypeFilter = NewsType | "all";

const TYPES: { key: TypeFilter; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "letter", label: "Letters" },
  { key: "interview", label: "Interviews" },
  { key: "presentation", label: "Talks" },
  { key: "news", label: "News" },
];

const TYPE_TONE: Record<NewsType, string> = {
  letter: "border-gold/40 text-gold-soft",
  interview: "border-sky-400/30 text-sky-300",
  presentation: "border-violet-400/30 text-violet-300",
  news: "border-line text-fg-soft",
  library: "border-gain/30 text-gain",
};

const PAGE = 40;

export default function NewsExplorer({ items }: { items: NewsItem[] }) {
  const [shelf, setShelf] = useState<Shelf>("latest");
  const [type, setType] = useState<TypeFilter>("all");
  const [who, setWho] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  const people = useMemo(
    () => [...new Set(items.map((n) => n.investorName ?? n.person))].sort(),
    [items],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (n) =>
        n.classic === (shelf === "library") &&
        (type === "all" ||
          n.type === type ||
          // archive pages are collections of letters
          (type === "letter" && n.type === "library")) &&
        (who === "all" || (n.investorName ?? n.person) === who) &&
        (!q ||
          n.title.toLowerCase().includes(q) ||
          n.person.toLowerCase().includes(q) ||
          (n.investorName ?? "").toLowerCase().includes(q) ||
          n.source.toLowerCase().includes(q)),
    );
  }, [items, shelf, type, who, query]);

  const pill = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs transition-colors ${
      active
        ? "border-gold/50 bg-gold/10 text-gold-soft"
        : "border-line text-fg-soft hover:text-fg"
    }`;

  const reset = () => setShown(PAGE);

  return (
    <div>
      <div className="flex gap-6 border-b border-line text-sm">
        {(
          [
            { key: "latest", label: "Latest" },
            { key: "library", label: "Library — the classics" },
          ] as { key: Shelf; label: string }[]
        ).map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => {
              setShelf(s.key);
              reset();
            }}
            aria-pressed={shelf === s.key}
            className={`-mb-px border-b-2 pb-3 transition-colors ${
              shelf === s.key
                ? "border-gold text-fg"
                : "border-transparent text-fg-soft hover:text-fg"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select
          value={who}
          onChange={(e) => {
            setWho(e.target.value);
            reset();
          }}
          className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-fg"
          aria-label="Investor"
        >
          <option value="all">All investors</option>
          {people.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setType(t.key);
                reset();
              }}
              className={pill(type === t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            reset();
          }}
          placeholder="Filter by investor, title or source"
          className="ml-auto w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-fg placeholder:text-fg-faint sm:w-72"
        />
      </div>

      <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface/60">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-fg">
            {rows.length} {rows.length === 1 ? "item" : "items"}
          </h2>
          <p className="text-xs text-fg-faint">
            {shelf === "latest"
              ? "Newest first · every link opens the original source"
              : "Worth rereading in any market · every link opens the original source"}
          </p>
        </div>
        {rows.length === 0 ? (
          <p className="px-6 py-8 text-sm text-fg-soft">
            Nothing matches those filters.
          </p>
        ) : (
          <ul>
            {rows.slice(0, shown).map((n) => (
              <li
                key={n.url}
                className="flex flex-col gap-2 border-b border-line/50 px-6 py-4 transition-colors last:border-0 hover:bg-raised/60 sm:flex-row sm:gap-6"
              >
                <div
                  className="w-28 shrink-0 pt-0.5 text-xs text-fg-faint"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {formatNewsDate(n)}
                </div>
                <div className="min-w-0 flex-1">
                  <a
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-start gap-1.5 font-medium text-fg hover:text-gold-soft"
                  >
                    <span>{n.title}</span>
                    <ArrowUpRight
                      size={14}
                      className="mt-1 shrink-0 text-fg-faint transition-colors group-hover:text-gold-soft"
                      aria-hidden="true"
                    />
                  </a>
                  {n.note && (
                    <p className="mt-1 text-sm leading-relaxed text-fg-soft">
                      {n.note}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-faint">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] ${TYPE_TONE[n.type]}`}
                    >
                      {NEWS_TYPE_LABEL[n.type]}
                    </span>
                    {n.investorSlug ? (
                      <Link
                        href={`/investors/${n.investorSlug}`}
                        className="text-fg-soft hover:text-gold-soft"
                      >
                        {n.person} · portfolio
                      </Link>
                    ) : (
                      <span className="text-fg-soft">{n.person}</span>
                    )}
                    <span>{n.source}</span>
                    {n.paywalled && (
                      <span className="inline-flex items-center gap-1">
                        <Lock size={11} aria-hidden="true" /> subscription
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {rows.length > shown && (
          <div className="border-t border-line px-6 py-4 text-center">
            <button
              type="button"
              onClick={() => setShown((s) => s + PAGE)}
              className="text-sm text-gold-soft hover:text-gold"
            >
              Show more
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
