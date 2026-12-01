"use client";

import { Loader2, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import { CountUp } from "@/components/CountUp";
import { Disclosure } from "@/components/Disclosure";
import { DiscoverPanel } from "@/components/DiscoverPanel";
import { EpcmstMark } from "@/components/EpcmstLogo";
import { TunePanel, useTuneSummary } from "@/components/TunePanel";
import { Breadcrumbs, TopBar } from "@/components/ui";
import { useAuth } from "@/lib/AuthContext";
import { isFound } from "@/lib/data";
import { useFilters } from "@/lib/filters";
import { getPreviousVisit, isNewSince } from "@/lib/lastVisit";
import { pickDistinct } from "@/lib/research/pick";
import { useResearchQueue } from "@/lib/research/queue";
import { ACTIVE_REGION_SENTENCE } from "@/lib/leads/taxonomy";
import { useStore } from "@/lib/store";
import { useAutoRefresh } from "@/lib/useAutoRefresh";
import { useWeights } from "@/lib/weights";

const formatMoney = (n: number) => (n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${Math.round(n / 1e6)}M` : n > 0 ? `$${Math.round(n / 1000)}k` : "$0");
const sinceLabel = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric" });

export default function ScanHome() {
  const { opportunities, loaded } = useStore();
  const { profile, user } = useAuth();
  const { scoreOf } = useWeights();
  const tuneSummary = useTuneSummary();

  const { matches } = useFilters();
  const { batch: researchBatch, enqueue: enqueueResearch, busy: researching } = useResearchQueue();
  const { researchFor } = useStore();

  const signals = opportunities.filter((o) => o.inScan && !o.dismissed);
  // The five best leads (under the current filters) that haven't been researched yet.
  // Several outlets often report one project, so near-duplicates are skipped to cover five different projects.
  const topToResearch = pickDistinct(
    signals.filter((o) => isFound(o) && matches(o) && !researchFor(o.id) && !researching.has(o.id)).sort((a, b) => scoreOf(b) - scoreOf(a)),
    5
  );
  const refresh = useAutoRefresh(signals.length);
  const previousVisit = user ? getPreviousVisit(user.id) : null;
  const newCount = signals.filter((o) => isNewSince(o.createdAt, previousVisit)).length;
  const top = [...signals].sort((a, b) => scoreOf(b) - scoreOf(a))[0];
  // The largest single figure, not a sum: one project is often reported by several outlets.
  // Figures above $50B are usually regional or industry totals ("energy projects pass $100B"), not one project.
  const biggest = signals.reduce<(typeof signals)[number] | undefined>((best, o) => ((o.value ?? 0) <= 50e9 && (o.value ?? 0) > (best?.value ?? 0) ? o : best), undefined);

  const summary = !loaded
    ? "Loading your leads…"
    : signals.length === 0
      ? refresh.running
        ? "Scanning public news and official records for major projects. Leads appear here as each search finishes."
        : "No leads yet. Run a search below to pull in real projects from public news and official records."
      : `${signals.length} project signal${signals.length === 1 ? "" : "s"} across ${ACTIVE_REGION_SENTENCE}. Pick one from the list to start triaging.`;

  const stats = [
    {
      label: "Top match",
      value: top ? <><CountUp value={scoreOf(top)} /><span className="text-[14px] font-medium text-white/60"> / 100</span></> : "-",
      note: top ? (top.title.length > 58 ? `${top.title.slice(0, 57)}…` : top.title) : "No leads yet",
    },
    {
      label: "New since last visit",
      value: <CountUp value={previousVisit ? newCount : signals.length} />,
      note: previousVisit ? `since ${sinceLabel(previousVisit)}` : "First visit: everything is new to you",
    },
    {
      label: "Largest project",
      value: biggest?.value ? <CountUp value={biggest.value} format={formatMoney} /> : "-",
      note: biggest ? (biggest.title.length > 58 ? `${biggest.title.slice(0, 57)}…` : biggest.title) : "No values stated yet",
    },
  ];

  return (
    <>
      <TopBar left={<Breadcrumbs items={[{ label: "Western Canada & Ontario" }, { label: "Capital projects" }]} />} right={<></>} />
      <div className="mx-auto w-full max-w-[920px] px-4 sm:px-8 py-8">
        <section className="rise-in overflow-hidden rounded-2xl bg-linear-to-br from-rail via-navy to-brand p-6 text-white shadow-md">
          <div className="flex items-center gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface"><EpcmstMark className="size-7" /></span>
            <h1 className="text-[24px] leading-tight font-bold">Good morning{profile?.firstName ? `, ${profile.firstName}` : ""}</h1>
          </div>
          <p className="mt-3 max-w-[560px] text-[13.5px] leading-relaxed text-white/75">{summary}</p>

          <div className="mt-4 min-h-[30px]" aria-live="polite">
            {refresh.running ? (
              <div className="max-w-[420px]">
                <div className="flex items-center gap-2 text-[12px] text-white/85">
                  <Loader2 className="size-3.5 animate-spin" />
                  Scanning public sources: search {Math.min(refresh.done + 1, refresh.total)} of {refresh.total}
                  {refresh.added > 0 && <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10.5px]">+{refresh.added} new</span>}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-surface transition-all duration-500" style={{ width: `${(refresh.done / refresh.total) * 100}%` }} />
                </div>
              </div>
            ) : (
              loaded && (
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-white/80">
                  {refresh.finished && (refresh.added > 0 || !refresh.error) && <span>{refresh.added > 0 ? `Scan finished: ${refresh.added} new lead${refresh.added === 1 ? "" : "s"} found.` : "Scan finished: nothing new since the last one."}</span>}
                  {refresh.error && <span className="text-amber-200">Some searches failed: {refresh.error}</span>}
                  <button onClick={() => refresh.refresh()} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 font-medium text-white transition-colors hover:bg-white/25">
                    <RefreshCw className="size-3" />
                    Scan all searches now
                  </button>
                  {researchBatch ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 font-medium text-white" role="status">
                      {researchBatch.done + researchBatch.failed < researchBatch.total && !researchBatch.stoppedBecause && <Loader2 className="size-3 animate-spin" />}
                      {researchBatch.stoppedBecause
                        ? `Research stopped: ${researchBatch.stoppedBecause} ${researchBatch.done} of ${researchBatch.total} done.`
                        : researchBatch.done + researchBatch.failed >= researchBatch.total
                          ? `Research finished: ${researchBatch.done} of ${researchBatch.total} done${researchBatch.failed ? `, ${researchBatch.failed} failed` : ""}.`
                          : `Researching ${researchBatch.done + researchBatch.failed + 1} of ${researchBatch.total}…`}
                    </span>
                  ) : (
                    <button
                      onClick={() => enqueueResearch(topToResearch.map((o) => o.id), { batch: true })}
                      disabled={topToResearch.length === 0}
                      title={topToResearch.length ? `Researches your ${topToResearch.length} best leads that haven't been researched yet. Uses ${topToResearch.length * 3} searches.` : "Every top lead has already been researched."}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 font-medium text-white transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Search className="size-3" />
                      Research top {Math.max(1, topToResearch.length)}
                    </button>
                  )}
                </div>
              )
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                <div className="font-mono text-[11px] uppercase tracking-wider text-white/65">{s.label}</div>
                {loaded ? (
                  <>
                    <div className="mt-1.5 font-mono text-[22px] leading-none font-bold">{s.value}</div>
                    <p className="mt-2 truncate text-[11.5px] text-white/65">{s.note}</p>
                  </>
                ) : (
                  <div className="mt-2 animate-pulse space-y-2"><div className="h-6 w-16 rounded bg-white/20" /><div className="h-2.5 w-3/4 rounded bg-white/10" /></div>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="mt-5 space-y-3">
          <Disclosure id="home-tune" title="Tune the ranking" icon={<SlidersHorizontal className="size-4" />} summary={tuneSummary}>
            <TunePanel />
          </Disclosure>
          <Disclosure id="home-search" title="Find new signals" icon={<Search className="size-4" />} summary="Run a search or type your own">
            <DiscoverPanel locked={refresh.running} />
          </Disclosure>
        </div>
      </div>
    </>
  );
}
