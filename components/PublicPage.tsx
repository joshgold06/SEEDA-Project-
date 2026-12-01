import Link from "next/link";
import { EpcmstLogo } from "./EpcmstLogo";
import { PublicNavAction } from "./PublicNavAction";

/** The header and footer shared by the pages anyone can open without an account: the home page and the privacy note. */
export function PublicPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-[1080px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="EPCMst home">
            <EpcmstLogo className="h-7 w-auto" />
          </Link>
          <nav className="flex items-center gap-1 text-[13px] font-medium sm:gap-2">
            <Link href="/#how-it-works" className="hidden rounded px-2.5 py-1.5 text-neutral-600 hover:text-ink sm:inline">
              How it works
            </Link>
            <Link href="/privacy" className="hidden rounded px-2.5 py-1.5 text-neutral-600 hover:text-ink sm:inline">
              Privacy
            </Link>
            <PublicNavAction />
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-2 px-4 py-6 text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>EPCMst is built for SEEDA&apos;s EPCMst specialist network. It uses public records and news only.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-ink hover:underline">
              Privacy note
            </Link>
            <Link href="/login" className="hover:text-ink hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
