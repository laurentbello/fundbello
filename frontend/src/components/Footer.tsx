import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface/40">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="font-display font-semibold text-fg">{SITE_NAME}</p>
          <nav aria-label="Footer" className="flex gap-5 text-sm text-fg-soft">
            <Link href="/wishlist" className="transition-colors hover:text-fg">
              Wish list
            </Link>
            <Link href="/about" className="transition-colors hover:text-fg">
              About
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-fg">
              Privacy
            </Link>
          </nav>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-fg-faint">
          © {new Date().getFullYear()} {SITE_NAME}. Data is derived from
          public 13F and fund filings and is provided for research purposes
          only. It may contain errors or be out of date. Nothing on this site
          constitutes investment advice.
        </p>
      </div>
    </footer>
  );
}
