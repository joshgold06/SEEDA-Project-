import Link from "next/link";
import { PublicPage } from "@/components/PublicPage";

export const metadata = { title: "Privacy note | EPCMst" };

// Plain-language privacy note. It describes what the code actually stores; keep it in step with the tables in
// supabase/migrations and with what the AI routes send to Google.

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="text-[17px] font-bold">{title}</h2>
      <div className="mt-2.5 space-y-2.5 text-[14px] leading-relaxed text-neutral-700">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <PublicPage>
      <article className="mx-auto w-full max-w-[760px] px-4 py-12 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Privacy note</p>
        <h1 className="mt-2 text-[28px] font-bold leading-tight">What EPCMst keeps, why, and who can see it</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-neutral-600">
          EPCMst is a tool for SEEDA&apos;s business development team. It is built to keep as little personal information as it can and still do its job.
        </p>

        <Section title="What we keep about you">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Your account:</strong> your name, your email address and, if you sign in with Google, the profile picture Google provides. Passwords are handled by our sign-in provider and are never visible to us.
            </li>
            <li>
              <strong>What you do in the app:</strong> which projects you shortlist, watch or dismiss, the outreach drafts you write, the contacts you save, the research you accept or dismiss, your settings and saved filters.
            </li>
            <li>
              <strong>A usage count:</strong> the time of each AI request you make, so each person can be held to a fair daily limit. The content of the request is not kept in that count.
            </li>
          </ul>
          <p>We do not use advertising, analytics or tracking cookies. Your browser keeps your sign-in session and a few display preferences (such as your theme and filters) on your own device.</p>
        </Section>

        <Section title="Who can see it">
          <p>
            Your pipeline, drafts, saved contacts, research choices and settings are private to your account. The database enforces this with row-level security, so even another signed-in person cannot read them.
          </p>
          <p>
            The project records themselves (news headlines, public register entries, permits and tenders), the triggers and the AI summaries of those records are shared with every signed-in person, because they come from public sources.
          </p>
        </Section>

        <Section title="Information about other people">
          <p>
            Research can suggest people named on public web pages, such as a project director quoted in a press release. Each suggestion shows the sentence and link it came from, and nothing is saved until you accept it. Please save only work details that you found in a public source, and only the people you actually intend to contact. You can delete a saved contact at any time.
          </p>
        </Section>

        <Section title="Services we use">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Supabase</strong> stores the database and handles sign-in.
            </li>
            <li>
              <strong>Vercel</strong> hosts the website.
            </li>
            <li>
              <strong>Google Gemini</strong> (an AI model) reads the text of public records and web pages to write summaries and find companies and people. When you ask it to draft an email, it also receives the name you sign with and the name and role of the person you are writing to.
            </li>
            <li>
              <strong>Tavily</strong> (a web search service) receives the project names we search for. It does not receive anything about you.
            </li>
          </ul>
          <p>These services may store or process data outside Canada.</p>
        </Section>

        <Section title="How long we keep it, and your choices">
          <p>
            Your information is kept for as long as you have an account. In{" "}
            <Link href="/settings" className="font-medium text-brand-dark underline">
              Settings
            </Link>
            , you can download a copy of everything stored about you, or delete your account. Deleting your account permanently removes your pipeline, drafts, contacts, research, settings and usage counts. Projects you added to the shared list stay, without your name on them.
          </p>
        </Section>

        <Section title="Questions">
          <p>If you have a question about your data, contact the person at SEEDA who gave you access to EPCMst.</p>
        </Section>

        <p className="mt-10 text-[12px] text-muted">Last updated November 30, 2026.</p>
      </article>
    </PublicPage>
  );
}
