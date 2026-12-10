import raw from "@/data/news.json";
import { investors } from "@/lib/data";

/**
 * The News tab: a hand-curated reading list of letters, interviews and
 * talks from the managers on the site and a few other investors worth
 * hearing. Each entry links out to the original source — nothing is
 * republished here. To add an item, append it to src/data/news.json.
 */
export type NewsType = "letter" | "interview" | "presentation" | "news" | "library";

export interface NewsItem {
  date: string; // YYYY-MM-DD
  datePrecision: "day" | "month" | "year";
  title: string;
  type: NewsType;
  investorSlug: string | null; // a manager on the site, when there is one
  investorName: string | null;
  person: string; // who is speaking or writing
  source: string; // publisher
  url: string;
  classic: boolean; // timeless material, shown in the Library
  paywalled: boolean;
  note: string | null;
  video: string | null; // YouTube id, played in place when pressed
  topic: string | null; // groups items into one story, see NEWS_TOPICS
  added: string; // day the item went on the page
}

/** Stories that gather several items under one heading at the top of the page. */
export const NEWS_TOPICS: Record<
  string,
  { kicker: string; title: string; blurb: string }
> = {
  buffett: {
    kicker: "1930 – 2026",
    title: "Remembering Warren Buffett",
    blurb:
      "Warren Buffett died on 1 December 2026, aged 96. These are the tributes written by the investors he taught, each in their own words.",
  },
};

interface RawItem {
  date: string;
  date_precision?: "day" | "month" | "year";
  title: string;
  type: NewsType;
  investor_slug?: string | null;
  person: string;
  source: string;
  url: string;
  classic?: boolean;
  paywalled?: boolean;
  note?: string | null;
  video?: string | null;
  topic?: string | null;
  added?: string;
}

const bySlug = new Map(investors.map((i) => [i.slug, i.name]));

export const newsItems: NewsItem[] = (raw as RawItem[])
  .map((r) => {
    // Only link to a manager page that exists on the site.
    const slug = r.investor_slug && bySlug.has(r.investor_slug) ? r.investor_slug : null;
    return {
      date: r.date,
      datePrecision: r.date_precision ?? "day",
      title: r.title,
      type: r.type,
      investorSlug: slug,
      investorName: slug ? bySlug.get(slug) ?? null : null,
      person: r.person,
      source: r.source,
      url: r.url,
      classic: r.classic ?? false,
      paywalled: r.paywalled ?? false,
      note: r.note ?? null,
      video: r.video ?? null,
      topic: r.topic ?? null,
      added: r.added ?? r.date,
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

/** The day the page last gained an item — shown so readers can see it is kept current. */
export const newsUpdated: string = newsItems
  .filter((n) => !n.classic && n.type !== "library")
  .reduce((max, n) => (n.added > max ? n.added : max), "");

export function investorNews(slug: string): NewsItem[] {
  return newsItems.filter((n) => n.investorSlug === slug);
}

export function formatNewsDate(
  n: Pick<NewsItem, "date" | "datePrecision" | "type">,
): string {
  if (n.type === "library") return "Ongoing"; // archive pages have no single date
  const d = new Date(`${n.date}T00:00:00Z`);
  if (n.datePrecision === "year") return String(d.getUTCFullYear());
  return d.toLocaleDateString("en-GB", {
    day: n.datePrecision === "day" ? "numeric" : undefined,
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const NEWS_TYPE_LABEL: Record<NewsType, string> = {
  letter: "Letter",
  interview: "Interview",
  presentation: "Talk",
  news: "News",
  library: "Archive",
};
