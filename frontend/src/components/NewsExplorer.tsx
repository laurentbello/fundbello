"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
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

type Shelf = "latest" | "saved" | "library";

interface Chip {
  ticker: string;
  slug: string;
  weight: number;
}

export interface ManagerBook {
  slug: string;
  name: string;
  manager: string | null;
  quarter: string;
  top: Chip[];
  fresh: Chip[];
  added: Chip[];
  items: number;
  latest: string | null;
}

const STORE = "beyond13f-news";

/** Saved and read marks live in this browser only; storage can be unavailable. */
function loadMarks(): { saved: string[]; read: string[] } {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORE) ?? "{}");
    return {
      saved: Array.isArray(raw.saved) ? raw.saved : [],
      read: Array.isArray(raw.read) ? raw.read : [],
    };
  } catch {
    return { saved: [], read: [] };
  }
}

function storeMarks(saved: Set<string>, read: Set<string>) {
  try {
    window.localStorage.setItem(
      STORE,
      JSON.stringify({ saved: [...saved], read: [...read] }),
    );
  } catch {
    /* private mode or full storage: marks last for this visit only */
  }
}

function Tickers({ label, chips, tone }: { label: string; chips: Chip[]; tone: string }) {
  if (chips.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="text-fg-faint">{label}</span>
      {chips.map((c) => (
        <Link
          key={c.slug}
          href={`/stocks/${c.slug}`}
          className={`rounded border px-1.5 py-px font-medium transition-colors hover:border-gold/60 hover:text-gold-soft ${tone}`}
        >
          {c.ticker}
          <span className="ml-1 font-normal text-fg-faint">{c.weight.toFixed(1)}%</span>
        </Link>
      ))}
    </span>
  );
}

/** Words next to actions: what this manager owns and did in the last filing. */
function Book({ book }: { book: ManagerBook }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-line/70 bg-ink/40 px-3 py-2 text-[11px]">
      <span className="font-medium tracking-wide text-fg-soft uppercase">
        Their book · {book.quarter}
      </span>
      <Tickers label="Largest" chips={book.top} tone="border-line text-fg" />
      <Tickers label="New" chips={book.fresh} tone="border-gain/40 text-gain" />
      <Tickers label="Added" chips={book.added} tone="border-sky-400/30 text-sky-300" />
    </div>
  );
}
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
      <span>
        {n.source}
        {host(n.url) && <span className="text-fg-faint/70"> · {host(n.url)}</span>}
      </span>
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
  books,
}: {
  items: NewsItem[];
  updated: string;
  books: ManagerBook[];
}) {
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [read, setRead] = useState<Set<string>>(new Set());
  const [unreadOnly, setUnreadOnly] = useState(false);

  useEffect(() => {
    const m = loadMarks();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(new Set(m.saved));
    setRead(new Set(m.read));
  }, []);

  const toggleSaved = (url: string) =>
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      storeMarks(next, read);
      return next;
    });

  const markRead = (url: string) =>
    setRead((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev).add(url);
      storeMarks(saved, next);
      return next;
    });

  const bookOf = useMemo(() => new Map(books.map((b) => [b.slug, b])), [books]);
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

  const filtering =
    type !== "all" || who !== "all" || query.trim() !== "" || unreadOnly || shelf === "saved";

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (n) =>
        (shelf === "saved" ? saved.has(n.url) : n.classic === (shelf === "library")) &&
        (!unreadOnly || !read.has(n.url)) &&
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
  }, [items, shelf, type, who, query, saved, read, unreadOnly]);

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

  // The portfolio strip appears once per manager, on their newest visible piece.
  const firstOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const n of visible)
      if (n.investorSlug && !m.has(n.investorSlug)) m.set(n.investorSlug, n.url);
    return m;
  }, [visible]);

  const newCount = items.filter(isNew).length;

  const pill = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs transition-colors ${
      active
        ? "border-gold/50 bg-gold/10 text-gold-soft"
        : "border-line text-fg-soft hover:text-fg"
    }`;

  const reset = () => setShown(PAGE);

  const rail = (active: boolean) =>
    `flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors disabled:cursor-default disabled:opacity-40 ${
      active ? "bg-gold/10 text-gold-soft" : "text-fg-soft enabled:hover:bg-raised enabled:hover:text-fg"
    }`;

  // Show the person; fall back to the fund where a name is missing or shared.
  const railName = (b: ManagerBook) =>
    b.manager && books.filter((x) => x.manager === b.manager).length === 1
      ? b.manager
      : b.name;

  // People on the page who are not one of the tracked managers.
  const others = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of items)
      if (!n.investorSlug) m.set(n.person, (m.get(n.person) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line text-sm">
        <div className="flex gap-6">
          {(
            [
              { key: "latest", label: "Latest" },
              { key: "saved", label: `Saved${saved.size ? ` · ${saved.size}` : ""}` },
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

      <div className="top-16 z-10 -mx-4 mt-4 lg:sticky flex flex-wrap items-center gap-3 bg-ink/90 px-4 py-3 backdrop-blur">
        <select
          value={who}
          onChange={(e) => {
            setWho(e.target.value);
            reset();
          }}
          className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-fg lg:hidden"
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
          <button
            type="button"
            onClick={() => {
              setUnreadOnly((u) => !u);
              reset();
            }}
            aria-pressed={unreadOnly}
            className={pill(unreadOnly)}
          >
            Unread only
          </button>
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

      <div className="mt-4 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
        <aside className="hidden lg:block">
          <div className="sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto pr-1 pb-4">
            <p className="px-2 text-[11px] font-medium tracking-widest text-fg-faint uppercase">
              Managers we track
            </p>
            <ul className="mt-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setWho("all");
                    reset();
                  }}
                  className={rail(who === "all")}
                >
                  Everyone
                </button>
              </li>
              {books.map((b) => (
                <li key={b.slug}>
                  <button
                    type="button"
                    disabled={b.items === 0}
                    onClick={() => {
                      setWho(who === b.name ? "all" : b.name);
                      reset();
                    }}
                    title={
                      b.items === 0
                        ? "Nothing published that we could link to at the source"
                        : `Latest: ${monthLabel(b.latest ?? updated)}`
                    }
                    className={rail(who === b.name)}
                  >
                    <span className="truncate">{railName(b)}</span>
                    <span className="ml-auto shrink-0 text-xs text-fg-faint tabular-nums">
                      {b.items || "–"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {others.length > 0 && (
              <>
                <p className="mt-5 px-2 text-[11px] font-medium tracking-widest text-fg-faint uppercase">
                  Also worth hearing
                </p>
                <ul className="mt-2 text-sm">
                  {others.map(([name, count]) => (
                    <li key={name}>
                      <button
                        type="button"
                        onClick={() => {
                          setWho(who === name ? "all" : name);
                          reset();
                        }}
                        className={rail(who === name)}
                      >
                        <span className="truncate">{name}</span>
                        <span className="ml-auto shrink-0 text-xs text-fg-faint tabular-nums">
                          {count}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </aside>
        <div className="min-w-0">
      {story && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/10 via-surface to-surface">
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
                  onClick={() => markRead(n.url)}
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
          {shelf === "saved" && saved.size === 0
            ? "Nothing saved yet. Press the bookmark on any piece to keep it here."
            : "Nothing matches those filters."}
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
                      onClick={() => markRead(n.url)}
                      className={`group inline-flex items-start gap-1.5 text-base font-medium hover:text-gold-soft ${
                        read.has(n.url) ? "text-fg-soft" : "text-fg"
                      }`}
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
                    {n.investorSlug && firstOf.get(n.investorSlug) === n.url && bookOf.get(n.investorSlug) && (
                      <Book book={bookOf.get(n.investorSlug)!} />
                    )}
                  </div>
                  <div className="flex shrink-0 items-start gap-3 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      onClick={() => toggleSaved(n.url)}
                      aria-pressed={saved.has(n.url)}
                      aria-label={saved.has(n.url) ? "Remove from saved" : "Save for later"}
                      title={saved.has(n.url) ? "Saved" : "Save for later"}
                      className={`rounded-lg border p-2 transition-colors ${
                        saved.has(n.url)
                          ? "border-gold/50 bg-gold/10 text-gold-soft"
                          : "border-line text-fg-faint hover:text-fg"
                      }`}
                    >
                      {saved.has(n.url) ? (
                        <BookmarkCheck size={15} aria-hidden="true" />
                      ) : (
                        <Bookmark size={15} aria-hidden="true" />
                      )}
                    </button>
                    {read.has(n.url) && (
                      <span className="pt-2 text-[11px] text-fg-faint sm:pt-0">Read</span>
                    )}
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
      </div>
    </div>
  );
}
