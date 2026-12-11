import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { Landmark } from "lucide-react";

export default function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-xl">
      <nav
        className="mx-auto flex h-14 max-w-7xl items-center px-4 sm:px-6 lg:px-8"
        aria-label="Main"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-fg transition-opacity hover:opacity-80"
        >
          <span className="flex size-7 items-center justify-center rounded-md border border-gold/40 bg-gold/10 text-gold">
            <Landmark size={14} aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">
            {SITE_NAME}
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-5 text-sm text-fg-soft">
          <Link href="/stocks" className="transition-colors hover:text-fg">
            Holdings
          </Link>
          <Link href="/activity" className="transition-colors hover:text-fg">
            Activity
          </Link>
          <Link href="/news" className="transition-colors hover:text-fg">
            News
          </Link>
          <Link href="/rankings" className="transition-colors hover:text-fg">
            Rankings
          </Link>
          <Link href="/classification" className="transition-colors hover:text-fg">
            Method
          </Link>
          <Link
            href="/wishlist"
            className="hidden text-gold transition-colors hover:text-gold-soft sm:inline"
          >
            Wish list
          </Link>
        </div>
      </nav>
    </header>
  );
}
