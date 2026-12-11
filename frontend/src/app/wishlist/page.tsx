import type { Metadata } from "next";
import Link from "next/link";
import { getStock, investors, tickerSlug } from "@/lib/data";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Christmas wish list",
  description:
    "A letter to Father Christmas: twelve businesses with moats nobody can copy, wanted at a fair price.",
};

interface Wish {
  /** Businesses that share the same moat; the first is the one asked for. */
  names: { name: string; ticker?: string }[];
  protects: string;
  breaks: string;
}

const WISHES: Wish[] = [
  {
    names: [{ name: "TSMC", ticker: "TSM" }],
    protects:
      "Makes most of the world's advanced chips. Its scale pays for the next factory, and customers share the savings.",
    breaks: "Taiwan, and subsidised rivals trying to catch up.",
  },
  {
    names: [{ name: "ASML", ticker: "ASML" }],
    protects: "The only maker of the EUV machines every advanced chip needs.",
    breaks: "Export bans that shrink its market in China.",
  },
  {
    names: [{ name: "S&P Global", ticker: "SPGI" }],
    protects:
      "With Moody's, rates most of the world's debt. Borrowers need the rating to borrow cheaply.",
    breaks: "Private lending that skips ratings, regulators, and its own acquisitions.",
  },
  {
    names: [{ name: "Moody's", ticker: "MCO" }],
    protects: "The same ratings duopoly, in purer form.",
    breaks: "The same.",
  },
  {
    names: [
      { name: "Safran", ticker: "SAF" },
      { name: "GE Aerospace", ticker: "GE" },
    ],
    protects:
      "Partners in the engine on most single-aisle jets. Each engine sold brings decades of spare parts.",
    breaks: "A new aircraft or engine design, and airlines pushing back on parts prices.",
  },
  {
    names: [{ name: "CME Group", ticker: "CME" }],
    protects:
      "US interest-rate and equity futures clear in one pool, and traders stay where their collateral offsets are.",
    breaks: "A new exchange challenging it in rate futures.",
  },
  {
    names: [{ name: "Deutsche Börse", ticker: "DB1" }],
    protects: "Owns euro bond futures and the clearing house behind them.",
    breaks: "European clearing rules, which are still unsettled.",
  },
  {
    names: [
      { name: "Linde", ticker: "LIN" },
      { name: "Air Liquide", ticker: "AI" },
    ],
    protects:
      "Gas plants built on the customer's site under long contracts, joined by pipelines no rival would duplicate.",
    breaks: "Heavy industry shrinking in Europe, and hydrogen projects that do not earn their cost.",
  },
  {
    names: [
      { name: "Vulcan Materials", ticker: "VMC" },
      { name: "Martin Marietta", ticker: "MLM" },
    ],
    protects:
      "Quarries near growing cities. New permits are close to impossible, and stone is too heavy to truck far.",
    breaks: "Debt from large deals, and costs rising faster than prices.",
  },
  {
    names: [
      { name: "Waste Management", ticker: "WM" },
      { name: "Waste Connections", ticker: "WCN" },
      { name: "Republic Services", ticker: "RSG" },
    ],
    protects: "Landfill permits that are rarely granted any more.",
    breaks: "Rules that push waste away from landfill.",
  },
  {
    names: [{ name: "Canadian Pacific Kansas City", ticker: "CP" }],
    protects: "The only single railway linking Canada, the United States and Mexico.",
    breaks: "Tariffs on cross-border trade, and one day driverless trucks.",
  },
  {
    names: [{ name: "Ferrovial", ticker: "FER" }],
    protects: "The 407 ETR toll road in Toronto and express lanes in the United States.",
    breaks: "Politics, and overbidding for new roads.",
  },
];

const TESTS = [
  "A rival with deep pockets could not build or buy the same asset within ten years.",
  "Any threat has a name: a competitor, a technology or a regulator.",
  "It could raise prices a little faster than inflation and customers would stay.",
  "Customers need it. It is not fashion.",
  "It should be stronger in ten years than it is today.",
  "The moat sits in assets and contracts, not in one person or a run of acquisitions.",
];

const link =
  "text-fg underline decoration-line underline-offset-4 hover:text-gold-soft";

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-32 pb-24 sm:px-6 lg:px-8">
      <p className="text-xs font-medium tracking-widest text-gold uppercase">
        Christmas 2026
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
        Dear Father Christmas
      </h1>

      <div className="mt-6 space-y-5 leading-relaxed text-fg-soft">
        <p>
          This year I would like no surprises. I would like businesses nobody
          can copy, and I do not mind waiting for them.
        </p>
        <p>
          Please bring each one at a fair price. Not all at once: start at the
          top of the list.
        </p>
        <p>
          I have tried to be good. Before selling anything I asked what had
          changed in the business, other than the price. Most of the time.
        </p>
        <p className="font-display text-lg text-fg">Laurent</p>
      </div>

      <h2 className="mt-14 font-display text-2xl font-semibold text-fg">
        The list
      </h2>
      <p className="mt-3 leading-relaxed text-fg-soft">
        Twelve wishes, ranked on the strength of the moat alone. Price plays no
        part in the order. Where two or three businesses share the same moat,
        one of them is enough.
      </p>

      <ol className="mt-8 space-y-4">
        {WISHES.map((w, i) => {
          const holders = new Set<string>();
          for (const n of w.names) {
            const stock = n.ticker ? getStock(tickerSlug(n.ticker)) : undefined;
            stock?.holders.forEach((h) => holders.add(h.investor.slug));
          }
          return (
            <li
              key={w.names[0].name}
              className="rounded-xl border border-line bg-surface/40 p-5"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-display text-xl font-semibold text-gold tabular-nums">
                  {i + 1}
                </span>
                <h3 className="font-display text-xl font-semibold text-fg">
                  {w.names.map((n, j) => {
                    const stock = n.ticker
                      ? getStock(tickerSlug(n.ticker))
                      : undefined;
                    return (
                      <span key={n.name}>
                        {j > 0 && (
                          <span className="font-sans text-sm font-normal text-fg-faint">
                            {" "}
                            or{" "}
                          </span>
                        )}
                        {stock ? (
                          <Link
                            href={`/stocks/${stock.tickerSlug}`}
                            className="hover:text-gold-soft"
                          >
                            {n.name}
                          </Link>
                        ) : (
                          n.name
                        )}
                      </span>
                    );
                  })}
                </h3>
              </div>
              <dl className="mt-3 space-y-2 text-sm leading-relaxed">
                <div>
                  <dt className="inline font-medium text-fg">What protects it. </dt>
                  <dd className="inline text-fg-soft">{w.protects}</dd>
                </div>
                <div>
                  <dt className="inline font-medium text-fg">What could break it. </dt>
                  <dd className="inline text-fg-soft">{w.breaks}</dd>
                </div>
              </dl>
              {holders.size > 0 && (
                <p className="mt-3 text-xs text-fg-faint">
                  Held by {holders.size} of the {investors.length} managers
                  tracked on {SITE_NAME}.
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-14 space-y-5 leading-relaxed text-fg-soft">
        <h2 className="font-display text-2xl font-semibold text-fg">
          How a business gets on the list
        </h2>
        <ol className="list-decimal space-y-2 pl-5">
          {TESTS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">
          A wish list, not advice
        </h2>
        <p>
          This is a personal list of businesses I would like to own for a long
          time, written on 11 December 2026. It says nothing about whether any
          of them is cheap or expensive today, and it is not a recommendation
          to buy or sell anything. I already own several of them, personally
          and for clients. The reasoning may be wrong. Do your own work before
          investing, and see the{" "}
          <Link href="/about" className={link}>
            About
          </Link>{" "}
          page for how this site should be read.
        </p>
      </div>
    </div>
  );
}
