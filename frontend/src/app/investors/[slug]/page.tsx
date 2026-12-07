import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { investors, getInvestor, LATEST_QUARTER } from "@/lib/data";
import { formatMoney, formatPct, formatShares } from "@/lib/format";
import Reveal from "@/components/Reveal";
import ActionBadge from "@/components/ActionBadge";
import TierBadge from "@/components/TierBadge";
import SectorBar from "@/components/SectorBar";
import { rollUpModels, investorActivity } from "@/lib/data";
import ActivityHistory from "@/components/ActivityHistory";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { investorNews, formatNewsDate, NEWS_TYPE_LABEL } from "@/lib/news";

export function generateStaticParams() {
  return investors.map((inv) => ({ slug: inv.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const inv = getInvestor(slug);
  if (!inv) return {};
  return {
    title: `${inv.name} — Portfolio`,
    description: `Track ${inv.name}'s portfolio: holdings and the latest ${inv.quarterLabel} trading activity.`,
  };
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function InvestorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const investor = getInvestor(slug);
  if (!investor) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-20 sm:px-6 lg:px-8">
      <Reveal>
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 text-sm text-fg-soft transition-colors hover:text-gold-soft"
        >
          <ArrowLeft
            size={15}
            className="transition-transform duration-200 group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          All managers
        </Link>

        {/* Header */}
        <div className="mt-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {investor.name}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-fg-soft">
            <span>
              {investor.manager ? `${investor.manager} · ` : ""}
              As filed {investor.quarterLabel} ({formatDate(investor.asOf)})
            </span>
            <TierBadge tier={investor.tier} />
            <Link
              href="/rankings"
              className="text-xs text-gold-soft hover:text-gold"
              title="Filing-record score, 0-100"
            >
              score {investor.ranking.score}
            </Link>
          </p>
          {investor.note && (
            <p className="mt-3 inline-block rounded-lg border border-line bg-raised/60 px-3 py-2 text-xs text-fg-soft">
              {investor.note}
            </p>
          )}
          {investor.offCycle && investor.isLatest && (
            <p className="mt-3 inline-block rounded-lg border border-line bg-raised/60 px-3 py-2 text-xs text-fg-soft">
              Reports off the calendar-quarter cycle — this filing is dated{" "}
              {formatDate(investor.asOf)}, where most managers report at the
              quarter end.
            </p>
          )}
          {!investor.isLatest && (
            <p className="mt-3 inline-block rounded-lg border border-line bg-raised/60 px-3 py-2 text-xs text-fg-soft">
              No {LATEST_QUARTER} filing yet — showing the most recent quarter
              this manager has reported.
            </p>
          )}
        </div>

        {/* Stats strip */}
        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line/60 sm:grid-cols-5">
          {[
            { label: "Portfolio", value: formatMoney(investor.aum) },
            {
              label: "QoQ change",
              value:
                investor.qoqChange == null
                  ? "—"
                  : formatPct(investor.qoqChange, true),
              tone:
                investor.qoqChange == null
                  ? undefined
                  : investor.qoqChange >= 0
                    ? "gain"
                    : "loss",
            },
            { label: "Holdings", value: String(investor.holdingsCount) },
            {
              label: "Top-10 weight",
              value: formatPct(investor.concentration),
            },
            { label: "As of", value: formatDate(investor.asOf) },
          ].map((s) => (
            <div key={s.label} className="bg-surface/90 px-4 py-4">
              <dt className="text-[11px] tracking-widest text-fg-faint uppercase">
                {s.label}
              </dt>
              <dd
                className={`mt-1 text-sm font-semibold sm:text-base ${
                  s.tone === "gain"
                    ? "text-gain"
                    : s.tone === "loss"
                      ? "text-loss"
                      : "text-fg"
                }`}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </Reveal>

      <Reveal delay={60} className="mt-8">
        <SectorBar
          sectors={investor.sectors}
          models={rollUpModels(investor.sectors)}
          title="Sector mix"
          subtitle={<>by portfolio weight · <Link href="/classification" className="underline decoration-line underline-offset-2 hover:text-fg">custom classification, not GICS</Link></>}
        />
      </Reveal>

      {/* Holdings table */}
      <Reveal delay={80}>
        <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface/60">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line px-6 py-4">
            <h2 className="font-display text-lg font-semibold text-fg">
              Holdings
            </h2>
            <p className="text-xs text-fg-faint">
              As filed · {investor.quarterLabel} · click a security for its
              full position history
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] tracking-widest text-fg-faint uppercase">
                  <th scope="col" className="px-6 py-3 font-medium">
                    Security
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Weight
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Value
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Shares
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Δ Shares
                  </th>
                  <th scope="col" className="px-6 py-3 text-right font-medium">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody style={{ fontVariantNumeric: "tabular-nums" }}>
                {investor.holdings.map((h) => (
                  <tr
                    key={h.ticker}
                    className="border-b border-line/50 transition-colors last:border-0 hover:bg-raised/60"
                  >
                    <td className="px-6 py-3.5">
                      <Link
                        href={`/investors/${investor.slug}/${h.tickerSlug}`}
                        className="group flex flex-col"
                        title={`${h.ticker} position history`}
                      >
                        <span className="font-semibold text-fg transition-colors group-hover:text-gold-soft">
                          {h.ticker}
                        </span>
                        <span className="text-xs text-fg-faint">
                          {h.company}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <span
                          className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-line sm:block"
                          aria-hidden="true"
                        >
                          <span
                            className="block h-full rounded-full bg-gold/70"
                            style={{
                              width: `${Math.min(h.weight * 3, 100)}%`,
                            }}
                          />
                        </span>
                        <span className="font-medium text-fg">
                          {formatPct(h.weight)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right text-fg-soft">
                      {formatMoney(h.value)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-fg-soft">
                      {formatShares(h.shares)}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-medium ${
                        h.changePct == null || h.changePct === 0
                          ? "text-fg-faint"
                          : h.changePct > 0
                            ? "text-gain"
                            : "text-loss"
                      }`}
                    >
                      {h.changePct == null || h.changePct === 0
                        ? "—"
                        : h.action === "new"
                          ? "NEW"
                          : formatPct(h.changePct, true)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <ActionBadge action={h.action} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </Reveal>

      {/* Activity history — every quarter we hold */}
      <Reveal delay={120} className="mt-8">
        <ActivityHistory
          events={investorActivity(investor.slug)}
          by="stock"
          title="Activity history"
          subtitle="Every filing we hold · impact = share of the portfolio bought or sold"
        />
      </Reveal>

      {/* Letters, interviews and talks — links out to the original source */}
      {investorNews(investor.slug).length > 0 && (
        <Reveal delay={140}>
          <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface/60">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-fg">
                In their own words
              </h2>
              <Link href="/news" className="text-xs text-fg-faint hover:text-gold-soft">
                All letters and interviews
              </Link>
            </div>
            <ul>
              {investorNews(investor.slug).map((n) => (
                <li
                  key={n.url}
                  className="flex flex-col gap-1 border-b border-line/50 px-6 py-3 text-sm last:border-0 sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <span className="w-28 shrink-0 text-xs text-fg-faint">
                    {formatNewsDate(n)}
                  </span>
                  <a
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex min-w-0 flex-1 items-start gap-1.5 font-medium text-fg hover:text-gold-soft"
                  >
                    <span>{n.title}</span>
                    <ArrowUpRight size={14} className="mt-1 shrink-0 text-fg-faint" aria-hidden="true" />
                  </a>
                  <span className="shrink-0 text-xs text-fg-faint">
                    {NEWS_TYPE_LABEL[n.type]} · {n.source}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      )}
    </div>
  );
}
