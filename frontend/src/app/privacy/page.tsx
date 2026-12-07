import type { Metadata } from "next";
import { ADVERTISE_EMAIL } from "@/data/sponsor";
import {
  CLOUDFLARE_TOKEN,
  GA_MEASUREMENT_ID,
  PLAUSIBLE_DOMAIN,
} from "@/data/analytics";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${SITE_NAME} does and does not collect about visitors.`,
};

export default function PrivacyPage() {
  const cookieless = Boolean(CLOUDFLARE_TOKEN || PLAUSIBLE_DOMAIN);
  const google = Boolean(GA_MEASUREMENT_ID);
  return (
    <div className="mx-auto max-w-3xl px-4 pt-32 pb-24 sm:px-6 lg:px-8">
      <p className="text-xs font-medium tracking-widest text-gold uppercase">Privacy</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
        What this site collects
      </h1>
      <div className="mt-6 space-y-5 leading-relaxed text-fg-soft">
        <p>
          {SITE_NAME} has no accounts, no sign-up forms and no payments. You can
          read every page without telling the site who you are.
        </p>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">Hosting</h2>
        <p>
          The site is hosted on GitHub Pages. Like any web host, GitHub records
          technical details of each request, such as your IP address, for
          security and operations. That is covered by GitHub&apos;s own privacy
          statement.
        </p>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">Analytics</h2>
        {!cookieless && !google && (
          <p>The site does not currently run any analytics or tracking scripts.</p>
        )}
        {cookieless && (
          <p>
            The site counts page views with a privacy-friendly analytics
            service that sets no cookies and does not identify individual
            visitors.
          </p>
        )}
        {google && (
          <p>
            The site uses Google Analytics to measure visits. It loads in a
            restricted mode and only stores analytics cookies if you accept
            them in the consent banner.
          </p>
        )}

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">Advertising</h2>
        <p>
          Sponsor placements on the site are plain links, clearly labelled, with
          no advertising scripts or tracking of their own. If you follow one,
          the destination site&apos;s privacy policy applies.
        </p>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">Email</h2>
        <p>
          If you email the site, your address and message are used only to
          reply to you.
        </p>

        <h2 className="pt-4 font-display text-2xl font-semibold text-fg">Questions</h2>
        <p>
          Write to{" "}
          <a
            href={`mailto:${ADVERTISE_EMAIL}`}
            className="text-fg underline decoration-line underline-offset-4 hover:text-gold-soft"
          >
            {ADVERTISE_EMAIL}
          </a>
          . This page will be updated if any of the above changes.
        </p>
      </div>
    </div>
  );
}
