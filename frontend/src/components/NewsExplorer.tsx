"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Lock,
  Mic,
  Newspaper,
  Play,
  Presentation,
} from "lucide-react";
import type { NewsItem, NewsType } from "@/lib/news";
import { formatNewsDate, NEWS_TOPICS, NEWS_TYPE_LABEL } from "@/lib/news";

type Shelf = "latest" | "library";
type TypeFilter = NewsType | "video" | "all";

const TYPES: { key: TypeFilter; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "letter", label: "Letters" },
  { key: "interview", label: "Interviews" },
  { key: "video", label: "Video" },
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

const TYPE_ICON: Record<NewsType, typeof FileText> = {
  letter: FileText,
  interview: Mic,
  presentation: Presentation,
  news: Newspaper,
  library: BookOpen,
};

const PAGE = 40;
const NEW_DAYS = 10;

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function monthLabel(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const isPdf = (url: string) => /\.pdf($|\?)/i.test(url);

/** A YouTube poster that only loads the player once it is pressed. */
function Video({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative mt-3 aspect-video w-full max-w-xl overflow-hidden rounded-xl border border-line bg-ink">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 h-full w-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
          <span className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gold text-ink shadow-lg transition-transform group-hover:scale-110">
            <Play size={22} fill="currentColor" aria-hidden="true" />
          </span>
          <span className="absolute bottom-3 left-4 text-xs font-medium text-fg">
            Watch here
          </span>
        </button>
      )}
    </div>
  );
}

function Meta({ n }: { n: NewsItem }) {
  const Icon = n.video ? Play : TYPE_ICON[n.type];
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-faint">
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${TYPE_TONE[n.type]}`}
      >
        <Icon size={11} aria-hidden="true" />
        {n.video ? "Video" : NEWS_TYPE_LABEL[n.type]}
      </span>
      {n.investorSlug ? (
        <Link
          href={`/investors/${n.investorSlug}`}
          className="text-fg-soft underline decoration-line underline-offset-4 hover:text-gold-soft"
        >
          {n.person} · see portfolio
        </Link>
      ) : (
        <span className="text-fg-soft">{n.person}</span>
      )}
      <span>{n.source}</span>
      {isPdf(n.url) && (
        <span className="rounded border border-line px-1.5 py-px text-[10px] tracking-wide">
          PDF
        </span>
      )}
      {n.paywalled && (
        <span className="inline-flex items-center gap-1">
          <Lock size={11} aria-hidden="true" /> subscription
        </span>
      )}
    </div>
  );
}

export default function NewsExplorer({
  items,
  updated,
}: {
  items: NewsItem[];
  updated: string;
}) {
  const [shelf, setShelf] = useState<Shelf>("latest");
  const [type, setType] = useState<TypeFilter>("all");
  const [who, setWho] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  const isNew = (n: NewsItem) =>
    !n.classic && n.type !== "library" && day(updated) - day(n.added) < NEW_DAYS;

  const people = useMemo(
    () => [...new Set(items.map((n) => n.investorName ?? n.person))].sort(),
    [items],
  );

  const filtering = type !== "all" || who !== "all" || query.trim() !== "";

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (n) =>
        n.classic === (shelf === "library") &&
        (type === "all" ||
          (type === "video" ? !!n.video : n.type === type) ||
          // archive pages are collections of letters
          (type === "letter" && n.type === "library")) &&
        (who === "all" || (n.investorName ?? n.person) === who) &&
        (!q ||
          n.title.toLowerCase().includes(q) ||
          n.person.toLowerCase().includes(q) ||
          (n.investorName ?? "").toLowerCase().includes(q) ||
          n.source.toLowerCase().includes(q) ||
          (n.note ?? "").toLowerCase().includes(q)),
    );
  }, [items, shelf, type, who, query]);

  // The story at the top: the most recent topic with at least three pieces.
  const story = useMemo(() => {
    if (shelf !== "latest" || filtering) return null;
    const latest = rows.find(
      (n) => n.topic && NEWS_TOPICS[n.topic] && day(updated) - day(n.added) < 30,
    );
    if (!latest?.topic) return null;
    const pieces = rows.filter((n) => n.topic === latest.topic);
    return pieces.length >= 3
      ? { ...NEWS_TOPICS[latest.topic], key: latest.topic, pieces }
      : null;
  }, [rows, shelf, filtering, updated]);

  const feed = story ? rows.filter((n) => n.topic !== story.key) : rows;
  const visible = feed.slice(0, shown);

  // Group the visible rows under month headings (the Library stays flat).
  const groups = useMemo(() => {
    const out: { label: string; rows: NewsItem[] }[] = [];
    for (const n of visible) {
      const label = shelf === "library" ? "" : monthLabel(n.date);
      const last = out[out.length - 1];
      if (last && last.label === label) last.rows.push(n);
      else out.push({ label, rows: [n] });
    }
    return out;
  }, [visible, shelf]);

  const newCount = items.filter(isNew).length;

  const pill = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs transition-colors ${
      active
        ? "border-gold/50 bg-gold/10 text-gold-soft"
        : "border-line text-fg-soft hover:text-fg"
    }`;

  const reset = () => setShown(PAGE);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line text-sm">
        <div className="flex gap-6">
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
        <p className="flex items-center gap-2 pb-3 text-xs text-fg-faint">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-gain" aria-hidden="true" />
          Updated {longDate(updated)}
          {newCount > 0 && <span>· {newCount} new</span>}
        </p>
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
          placeholder="Search investor, title or source"
          className="ml-auto w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-fg placeholder:text-fg-faint sm:w-72"
        />
      </div>

      {story && (
        <section className="mt-8 overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/10 via-surface to-surface">
          <div className="px-6 pt-7 pb-5 sm:px-8">
            <p className="text-xs font-medium tracking-widest text-gold uppercase">
              {story.kicker}
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-fg">
              {story.title}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-fg-soft">
              {story.blurb}
            </p>
          </div>
          <ul className="grid gap-px border-t border-gold/20 bg-gold/10 sm:grid-cols-2">
            {story.pieces.map((n) => (
              <li key={n.url} className="bg-surface sm:last:odd:col-span-2">
                <a
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col px-6 py-5 transition-colors hover:bg-raised sm:px-8"
                >
                  <span className="text-xs text-fg-faint">
                    {n.person} · {formatNewsDate(n)}
                    {isPdf(n.url) && " · PDF"}
                  </span>
                  <span className="mt-1.5 inline-flex items-start gap-1.5 font-display text-lg leading-snug font-semibold text-fg group-hover:text-gold-soft">
                    {n.title}
                    <ArrowUpRight
                      size={15}
                      className="mt-1.5 shrink-0 text-fg-faint group-hover:text-gold-soft"
                      aria-hidden="true"
                    />
                  </span>
                  {n.note && (
                    <span className="mt-1.5 text-sm leading-relaxed text-fg-soft">
                      {n.note}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {feed.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-line bg-surface/60 px-6 py-8 text-sm text-fg-soft">
          Nothing matches those filters.
        </p>
      ) : (
        groups.map((g, gi) => (
          <section key={g.label || "library"} className="mt-8">
            <div className="flex items-baseline justify-between gap-3 px-1 pb-3">
              <h2 className="font-display text-xl font-semibold text-fg">
                {g.label || "Worth rereading in any market"}
              </h2>
              {gi === 0 && (
                <p className="text-xs text-fg-faint">
                  Every link opens the original source
                </p>
              )}
            </div>
            <ul className="overflow-hidden rounded-2xl border border-line bg-surface/60">
              {g.rows.map((n) => (
                <li
                  key={n.url}
                  className="flex flex-col gap-2 border-b border-line/50 px-6 py-5 transition-colors last:border-0 hover:bg-raised/60 sm:flex-row sm:gap-6"
                >
                  <div
                    className="w-24 shrink-0 pt-0.5 text-xs text-fg-faint"
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatNewsDate(n)}
                    {isNew(n) && (
                      <span className="mt-1.5 block w-fit rounded bg-gain/15 px-1.5 py-px text-[10px] font-medium tracking-wide text-gain uppercase">
                        New
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <a
                      href={n.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-start gap-1.5 text-base font-medium text-fg hover:text-gold-soft"
                    >
                      <span>{n.title}</span>
                      <ArrowUpRight
                        size={14}
                        className="mt-1.5 shrink-0 text-fg-faint transition-colors group-hover:text-gold-soft"
                        aria-hidden="true"
                      />
                    </a>
                    {n.note && (
                      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-fg-soft">
                        {n.note}
                      </p>
                    )}
                    {n.video && <Video id={n.video} title={n.title} />}
                    <Meta n={n} />
                    <p className="mt-1 text-[11px] text-fg-faint">{host(n.url)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {feed.length > shown && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setShown((s) => s + PAGE)}
            className="rounded-full border border-line px-5 py-2 text-sm text-gold-soft hover:border-gold/50 hover:text-gold"
          >
            Show more
          </button>
        </div>
      )}
    </div>
  );
}
