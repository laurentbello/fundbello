import type { Metadata } from "next";
import Link from "next/link";
import { investors } from "@/lib/data";
import { ADVERTISE_EMAIL } from "@/data/sponsor";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: `What ${SITE_NAME} tracks, where the data comes from and how to get in touch.`,
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-32 pb-24 sm:px-6 lg:px-8">
      <p className="text-xs font-medium tracking-widest text-gold uppercase">About</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
        A short list of investors worth studying
      </h1>
      <div className="mt-6 space-y-5 leading-relaxed text-fg-soft">
        <p>
          {SITE_NAME} follows the portfolios of {investors.length} fund managers,
          chosen for the quality of their long-term records rather than their
          size or fame. The list is deliberately short. A manager is added only
          if their portfolio is worth learning from, and removed if it stops
          being so.
        </p>
        <p>
          For each manager the site shows what they hold, what they bought and
          sold each quarter, and which stocks several of them own at once. If
          you know Dataroma, the idea is similar, with a smaller list of
          managers and, where a manager discloses them, holdings that a US 13F
          filing leaves out.
        </p>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">
          Where the data comes from
        </h2>
        <p>
          Holdings are taken from public regulatory filings, mainly the
          quarterly 13F reports that large managers file with the US Securities
          and Exchange Commission, and from funds&apos; own published reports.
          A 13F lists US-listed positions only, is filed up to 45 days after
          the quarter ends, and leaves out cash, short positions and most
          foreign holdings. A portfolio shown here can therefore be incomplete
          or already out of date.
        </p>
        <p>
          Eddy Elfenbein&apos;s Buy List is followed through the ETF that runs
          it, which publishes its own holdings, so its date can be later than
          the quarterly filings.
        </p>
        <p>
          How businesses are grouped is explained on the{" "}
          <Link href="/classification" className="text-fg underline decoration-line underline-offset-4 hover:text-gold-soft">
            Method
          </Link>{" "}
          page.
        </p>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">
          Not investment advice
        </h2>
        <p>
          Everything on this site is general information for research. The
          tiers and scores are the site&apos;s own opinion of how useful a
          manager&apos;s filings are to study. They are not a recommendation to
          buy or sell any security. The data may contain errors. Check the
          original filings and do your own work before investing.
        </p>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">Contact</h2>
        <p>
          Corrections, questions and advertising enquiries:{" "}
          <a
            href={`mailto:${ADVERTISE_EMAIL}`}
            className="text-fg underline decoration-line underline-offset-4 hover:text-gold-soft"
          >
            {ADVERTISE_EMAIL}
          </a>
          .
        </p>
        <p className="text-sm text-fg-faint">
          {SITE_NAME} is independent. It is not affiliated with Dataroma or
          with any fund manager shown on the site.
        </p>
      </div>
    </div>
  );
}
