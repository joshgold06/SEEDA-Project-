"use client";

import Link from "next/link";
import { useState } from "react";
import { Clock, Ellipsis, Funnel, Loader2, Trash2, X } from "lucide-react";
import { Disclosure } from "@/components/Disclosure";
import { PipelineStats, staleLeads } from "@/components/PipelineStats";
import { useToast } from "@/components/Toast";
import { Avatar, Button, Score, Tag, TopBar } from "@/components/ui";
import { contactsToCsv, downloadCsv } from "@/lib/contacts";
import { Opportunity, Stage, STAGES } from "@/lib/data";
import { useAuth } from "@/lib/AuthContext";
import { useStore } from "@/lib/store";

function formatValue(n: number) { if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`; if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`; if (n >= 1000) return `$${Math.round(n / 1000)}k`; return `$${n}`; }
function hrefFor(o: Opportunity) { return o.stage === "outreach" ? `/shortlist/${o.id}` : o.inScan ? `/scan/${o.id}` : `/shortlist/${o.id}`; }
function LeadCard({ o, stale, onDragStart, onRemove }: { o: Opportunity; stale: boolean; onDragStart: (id: string) => void; onRemove: (o: Opportunity) => void }) {
  const ready = o.stage === "outreach";
  const manual = o.type === "Manual";
  return (
    <div
      draggable
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", o.id); e.dataTransfer.effectAllowed = "move"; onDragStart(o.id); }}
      className={`relative cursor-grab rounded border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-shadow hover:shadow-md active:cursor-grabbing ${ready ? "border-brand border-l-4" : "border-line"}`}
    >
      <Link href={hrefFor(o)} draggable={false} className="block p-4 pr-10">
        <div className="flex items-center justify-between">{ready ? <><span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-brand">Draft Ready</span><Score value={o.score} className="!text-[10px]" /></> : <><Score value={o.score} className="!text-[10px]" />{o.pipelineTime && <span className={`flex items-center gap-1 text-[10.5px] ${stale ? "font-semibold text-warn" : "text-neutral-500"}`} title={stale ? "No change in a while" : undefined}>{o.pipelineTime.endsWith("ago") && <Clock className="size-3" />}{o.pipelineTime}</span>}</>}</div>
        <h3 className="mt-2 text-[13px] leading-snug font-semibold">{o.title}</h3>
        <div className="mt-3 flex items-center justify-between gap-2">{o.pipelineNote ? <span className="text-[11px] font-semibold text-brand">{o.pipelineNote}</span> : o.pipelineTags && ready ? <span className="flex gap-1.5">{o.pipelineTags.map((t) => <Tag key={t} tone={t === "RFP" ? "brand" : "neutral"}>{t}</Tag>)}</span> : <span className="text-[11px] text-neutral-500">{manual ? `${o.location} · added by you` : o.location}</span>}<Avatar initials={o.assignee} /></div>
      </Link>
      <button
        type="button"
        onClick={() => onRemove(o)}
        title={manual ? "Delete this lead" : "Remove from your pipeline"}
        aria-label={manual ? `Delete ${o.title}` : `Remove ${o.title} from your pipeline`}
        className="absolute top-2.5 right-2.5 rounded p-1 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:text-red-600"
      >
        {manual ? <Trash2 className="size-3.5" /> : <X className="size-3.5" />}
      </button>
    </div>
  );
}

/** Confirms deleting a lead the person added by hand. It cannot be undone, so it asks first and says what goes with it. */
function DeleteLeadModal({ lead, onClose, onDeleted }: { lead: Opportunity; onClose: () => void; onDeleted: () => void }) {
  const { deleteLead } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirm = async () => {
    setBusy(true);
    setError(null);
    const result = await deleteLead(lead.id);
    setBusy(false);
    if (result.ok) onDeleted();
    else setError(result.error);
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" onMouseDown={() => !busy && onClose()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="delete-lead-title" onMouseDown={(e) => e.stopPropagation()} className="w-full max-w-md rounded-lg bg-surface p-6 shadow-xl">
        <h2 id="delete-lead-title" className="text-[16px] font-bold">Delete this lead?</h2>
        <p className="mt-2 text-[13px] font-semibold">{lead.title}</p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-neutral-600">
          This permanently deletes the lead you added, with your outreach draft, saved contacts and research for it. It cannot be undone.
        </p>
        {error && <p role="alert" className="mt-3 text-[12.5px] text-red-600">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="button" onClick={confirm} disabled={busy} autoFocus className="!bg-red-600 !text-white hover:!bg-red-700">
            {busy && <Loader2 className="size-3.5 animate-spin" />}
            Delete permanently
          </Button>
        </div>
      </div>
    </div>
  );
}

function AddLeadModal({ onClose, onAdd, assigneeInitials }: { onClose: () => void; onAdd: (o: Opportunity) => void; assigneeInitials: string }) { const [form, setForm] = useState({ title: "", owner: "", location: "", score: 75, value: "", stage: "spotted" as Stage }); const field = "mt-1 h-9 w-full rounded border border-line px-3 text-[13px] outline-none focus:border-neutral-500"; const submit = (e: React.FormEvent) => { e.preventDefault(); if (!form.title.trim()) return; const now = Date.now(); const value = Number(form.value.replace(/[^0-9.]/g, "")) || undefined; onAdd({ id: `manual-${now}`, ref: `OPP-MAN-${String(now).slice(-3)}`, type: "Manual", score: form.score, title: form.title.trim(), owner: form.owner.trim() || "Unknown owner", location: form.location.trim() || "Alberta", timing: "Added just now", timingIcon: "clock", daysLeft: null, phaseTag: "Manual", inScan: false, stage: form.stage, watched: false, dismissed: false, value, pipelineTime: "Just now", assignee: assigneeInitials, contactRole: form.owner.trim() || undefined }); onClose(); }; return <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" onMouseDown={onClose}><form onSubmit={submit} onMouseDown={(e) => e.stopPropagation()} className="w-full max-w-md rounded-lg bg-surface p-6 shadow-xl" aria-label="Add manual lead"><div className="flex items-center justify-between"><h2 className="font-mono text-[15px] font-bold uppercase tracking-wider">Add Manual Lead</h2><button type="button" onClick={onClose} aria-label="Close" className="text-neutral-500 hover:text-ink"><X className="size-4" /></button></div><div className="mt-5 space-y-4 text-[12px] font-medium text-neutral-700"><label className="block">Project name *<input required autoFocus className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label><div className="grid grid-cols-2 gap-3"><label className="block">Owner<input className={field} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></label><label className="block">Location<input className={field} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label></div><div className="grid grid-cols-3 gap-3"><label className="block">Score<input type="number" min={0} max={100} className={field} value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} /></label><label className="block">Est. value<input placeholder="$500k" className={field} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></label><label className="block">Stage<select className={field} value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as Stage })}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label></div></div><div className="mt-6 flex justify-end gap-2"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary">Add Lead</Button></div></form></div>; }

export default function PipelinePage() { const { opportunities, loaded, setStage, addLead, contacts } = useStore(); const [staleDays, setStaleDays] = useState(7); const { profile } = useAuth(); const toast = useToast(); const moveWithUndo = (id: string, to: Stage) => { const o = opportunities.find((x) => x.id === id); if (!o || o.stage === to) return; const previous = o.stage; setStage(id, to); toast.push({ message: `Moved "${o.title.length > 40 ? `${o.title.slice(0, 39)}…` : o.title}" to ${STAGES.find((s) => s.id === to)?.label}`, onAction: () => setStage(id, previous) }); }; const [dragging, setDragging] = useState<string | null>(null); const [over, setOver] = useState<Stage | null>(null); const [sorted, setSorted] = useState<Partial<Record<Stage, boolean>>>({}); const [showAdd, setShowAdd] = useState(false); const [deleting, setDeleting] = useState<Opportunity | null>(null); const short = (t: string) => (t.length > 40 ? `${t.slice(0, 39)}…` : t); const removeCard = (o: Opportunity) => { if (o.type === "Manual") { setDeleting(o); return; } const previous = o.stage; setStage(o.id, null); toast.push({ message: `Removed "${short(o.title)}" from your pipeline. It is still in the Morning Scan.`, onAction: () => setStage(o.id, previous) }); }; const active = opportunities.filter((o) => o.stage); const staleIds = new Set(staleLeads(active, staleDays).map((x) => x.o.id)); const exportContacts = () => downloadCsv("saved-contacts.csv", contactsToCsv(contacts, opportunities)); const total = active.reduce((sum, o) => sum + (o.value ?? 0), 0); const exportCsv = () => { const rows = [["Stage", "Title", "Owner", "Location", "Score", "Est. Value"], ...active.map((o) => [STAGES.find((s) => s.id === o.stage)?.label ?? "", o.title, o.owner, o.location, String(o.score), o.value ? String(o.value) : ""])]; const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "opportunity-pipeline.csv"; a.click(); }; return <main className="min-w-0 flex-1"><TopBar left={<div className="flex items-center gap-5"><h1 className="font-mono text-[14px] font-bold tracking-[0.14em] uppercase">Opportunity Pipeline</h1><span className="h-5 w-px bg-line" /><span className="text-[12.5px] text-neutral-600">Total Active: <strong className="text-ink">{loaded ? active.length : "…"}</strong></span><span className="text-[12.5px] text-neutral-600">Est. Value: <strong className="font-mono text-brand">{loaded ? formatValue(total) : "…"}</strong></span></div>} right={<><Button onClick={exportContacts} disabled={contacts.length === 0} title="Download every saved contact as a spreadsheet">Export Contacts</Button><Button onClick={exportCsv}>Export Board</Button><Button variant="primary" onClick={() => setShowAdd(true)}>Add Manual Lead</Button></>} /><div className="px-6 pt-6"><Disclosure id="pipeline-stats" title="Funnel and stale leads" icon={<Funnel className="size-4" />} summary={!loaded ? "Loading…" : active.length === 0 ? "Shortlist a lead to see how it moves" : `${staleIds.size} quiet for ${staleDays}+ days`}><PipelineStats leads={active} staleDays={staleDays} onStaleDays={setStaleDays} /></Disclosure></div><div className="flex gap-4 overflow-x-auto px-6 pt-5 pb-6">{STAGES.map((stage) => { let cards = active.filter((o) => o.stage === stage.id); if (sorted[stage.id]) cards = [...cards].sort((a, b) => b.score - a.score); return <section key={stage.id} onDragOver={(e) => { e.preventDefault(); setOver(stage.id); }} onDragLeave={() => setOver((s) => s === stage.id ? null : s)} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain") || dragging; if (id) moveWithUndo(id, stage.id); setDragging(null); setOver(null); }} className={`flex w-[272px] shrink-0 flex-col rounded-md p-1 transition-colors ${over === stage.id && dragging ? "bg-brand-soft" : ""}`} aria-label={stage.label}><header className="flex items-center justify-between px-1 pb-3"><h2 className="flex items-center gap-2 font-mono text-[12px] font-semibold uppercase tracking-wider text-neutral-600">{stage.label}<span className="grid size-[18px] place-items-center rounded-full bg-neutral-200 text-[10px] text-neutral-700">{cards.length}</span></h2><button onClick={() => setSorted((s) => ({ ...s, [stage.id]: !s[stage.id] }))} title={sorted[stage.id] ? "Clear sort" : "Sort by score"} aria-label={`Sort ${stage.label} by score`} className={`rounded p-0.5 hover:bg-neutral-200 ${sorted[stage.id] ? "text-brand" : "text-neutral-600"}`}><Ellipsis className="size-4" /></button></header><div className="space-y-3" onDragEnd={() => { setDragging(null); setOver(null); }}>{cards.map((o) => <LeadCard key={o.id} o={o} stale={staleIds.has(o.id)} onDragStart={setDragging} onRemove={removeCard} />)}{(stage.id === "pipeline" || (dragging && cards.length === 0)) && <div className="grid h-[86px] place-items-center rounded border border-dashed border-neutral-300 text-[11px] text-neutral-500 italic">Drop leads here to advance</div>}</div></section>; })}</div>{deleting && <DeleteLeadModal lead={deleting} onClose={() => setDeleting(null)} onDeleted={() => { toast.push({ message: `Deleted "${short(deleting.title)}".` }); setDeleting(null); }} />}{showAdd && <AddLeadModal onClose={() => setShowAdd(false)} onAdd={addLead} assigneeInitials={profile?.initials ?? "U"} />}</main>; }
