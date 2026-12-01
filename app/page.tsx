"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, FileSearch, Mail, Radar, ShieldCheck, Sparkles } from "lucide-react";
import { PublicPage } from "@/components/PublicPage";
import { useAuth } from "@/lib/AuthContext";

// The home page. Anyone can open it: it says what EPCMst is and who it is for. A signed-in person goes straight to
// their Morning Scan. It is a client page rather than a server redirect because Supabase can land a sign-in on "/"
// carrying a ?code=, which a server redirect would strip; staying here lets AuthProvider finish the sign-in first.

const STEPS = [
  {
    icon: Radar,
    title: "It watches the sources every day",
    text: "News about major projects, the BC and federal environmental assessment registers, Calgary and Edmonton building permits, and federal tenders. A scheduled scan runs each morning, so nobody has to remember to.",
  },
  {
    icon: Sparkles,
    title: "It scores each project and flags what changed",
    text: "Every project gets a score you can see the reasons for: where it is, what kind of signal it is, its size, how recent it is. Triggers point out a project moving to a new stage, new coverage, or a contractor being named.",
  },
  {
    icon: FileSearch,
    title: "It finds the owner, contractors and people",
    text: "One click searches the web and an AI reads the pages. Every company or person it suggests comes with the exact sentence it was found in and a link, and nothing is kept until you accept it.",
  },
  {
    icon: Bot,
    title: "It prepares the first email, and you decide",
    text: "A prep agent researches the best new projects and drafts an outreach email for you to review. It never sends anything. You edit, move the project through your pipeline, and choose who to contact.",
  },
];

/** Whether this browser holds a Supabase sign-in, read without waiting for the network. */
function hasStoredSession(): boolean {
  try {
    return Object.keys(window.localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
  } catch {
    return false;
  }
}

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  // A first-time visitor sees the page at once. Only a browser that already holds a sign-in waits, blank, for the
  // check to finish, so a signed-in person is not shown the home page for a moment on their way to the app.
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    if (hasStoredSession() || new URLSearchParams(window.location.search).has("code")) setReturning(true);
  }, []);

  useEffect(() => {
    if (!loading && user) router.replace("/scan");
  }, [loading, user, router]);

  if (user || (loading && returning)) return <div className="min-h-screen bg-canvas" />;

  return (
    <PublicPage>
      <section className="bg-rail text-white">
        <div className="mx-auto w-full max-w-[1080px] px-4 py-14 sm:px-6 sm:py-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/60">For SEEDA&apos;s business development team</p>
          <h1 className="mt-4 max-w-[760px] text-[30px] leading-[1.15] font-bold sm:text-[44px]">
            Find the capital projects worth calling about, before the request for proposals goes out.
          </h1>
          <p className="mt-5 max-w-[640px] text-[15px] leading-relaxed text-white/75 sm:text-[16.5px]">
            EPCMst watches public records and news across Western Canada and Ontario, scores each project for SEEDA&apos;s specialist network, finds who owns and builds it, and drafts the first email for you to review.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="rounded bg-brand px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-hover">
              Create an account
            </Link>
            <Link href="/login" className="rounded border border-white/25 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white/10">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1080px] px-4 py-14 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-[22px] font-bold">The problem</h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-neutral-700">
              SEEDA places pre-vetted engineering specialists on projects that need short-term expertise. The best time to offer that is early, while an owner is still planning, long before a public tender. But the early signals are scattered across news sites, government registers and permit lists, and they rarely say who to contact. Finding them by hand takes hours every week, and most of what turns up is noise.
            </p>
          </div>
          <div>
            <h2 className="text-[22px] font-bold">Who it is for</h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-neutral-700">
              A business-development person at SEEDA who needs a short list of real projects each morning, the company and person behind each one, and a sensible first message. It covers private-sector oil and gas, pipelines, mining, power and industrial projects in Alberta, British Columbia, Saskatchewan, Manitoba and Ontario.
            </p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-line bg-surface">
        <div className="mx-auto w-full max-w-[1080px] px-4 py-14 sm:px-6">
          <h2 className="text-[22px] font-bold">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-dark">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold">
                    {i + 1}. {title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-neutral-600">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1080px] px-4 py-14 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-2 text-[18px] font-bold">
              <Mail className="size-5 text-brand-dark" aria-hidden />
              What it does not do
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-neutral-700">
              <li>It never sends an email or a message for you.</li>
              <li>It does not buy contact lists or scrape private data. It only reads public records, news and public web pages.</li>
              <li>It does not replace your judgement: AI suggestions are checked against their sources, and you accept or dismiss each one.</li>
              <li>It covers Western Canada and Ontario only, for now.</li>
            </ul>
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-[18px] font-bold">
              <ShieldCheck className="size-5 text-brand-dark" aria-hidden />
              Your data
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-neutral-700">
              EPCMst keeps only your name, your email and the choices you make in the app. Your pipeline, drafts and saved contacts are visible to you alone. You can download everything or delete your account at any time from Settings.{" "}
              <Link href="/privacy" className="font-medium text-brand-dark underline">
                Read the privacy note
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </PublicPage>
  );
}
