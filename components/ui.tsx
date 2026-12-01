import Link from "next/link";
import { ChevronRight, ChevronLeft, Briefcase, Building2, Droplets, Flame, Pickaxe } from "lucide-react";

const AVATAR_PALETTE = ["bg-amber-800", "bg-sky-700", "bg-stone-500", "bg-emerald-700", "bg-rose-700", "bg-indigo-700", "bg-teal-700"];
function colorForInitials(initials: string) { let hash = 0; for (const ch of initials) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0; return AVATAR_PALETTE[hash % AVATAR_PALETTE.length]; }
export function Avatar({ initials, size = 22, src, title }: { initials: string; size?: number; src?: string; title?: string }) {
  if (src) return <img src={src} alt={title ?? initials} title={title ?? initials} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  return <span className={`inline-grid shrink-0 place-items-center rounded-full font-semibold text-white ${colorForInitials(initials)}`} style={{ width: size, height: size, fontSize: size * 0.38 }} title={title ?? initials}>{initials}</span>;
}
export function Score({ value, className = "" }: { value: number; className?: string }) {
  const tier = value >= 65 ? "border-brand-line bg-brand-soft text-brand-dark" : value >= 50 ? "border-line bg-neutral-100 text-neutral-700" : "border-line bg-surface text-neutral-500";
  return <span title={`Score ${value} out of 100`} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold ${tier} ${className}`}><span className="text-[9px] font-medium uppercase tracking-wider opacity-70">Score</span>{value}</span>;
}
export function SectorIcon({ category, className = "size-3.5" }: { category?: string; className?: string }) {
  const c = (category ?? "").toLowerCase();
  const Icon = c.includes("mining") ? Pickaxe : c.includes("water") ? Droplets : c.includes("infrastructure") ? Building2 : c.includes("energy") ? Flame : Briefcase;
  return <Icon className={className} aria-hidden />;
}
export function Tag({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "brand" }) { return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10.5px] font-medium ${tone === "brand" ? "border border-brand-line bg-brand-soft text-brand-dark" : "border border-neutral-200 bg-neutral-100 text-neutral-600"}`}>{children}</span>; }
export function Breadcrumbs({ items, back }: { items: { label: string; href?: string }[]; back?: string }) { return <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-neutral-600">{back && <Link href={back} aria-label="Back" className="mr-1 text-neutral-500 hover:text-ink"><ChevronLeft className="size-4" /></Link>}{items.map((item, i) => { const last = i === items.length - 1; return <span key={item.label} className="flex items-center gap-2">{item.href && !last ? <Link href={item.href} className="hover:text-ink">{item.label}</Link> : <span className={last ? "font-medium text-ink" : ""}>{item.label}</span>}{!last && <ChevronRight className="size-3.5 text-neutral-400" />}</span>; })}</nav>; }
export function TopBar({ left, right }: { left: React.ReactNode; right?: React.ReactNode }) { return <header className="no-print sticky top-0 z-10 flex min-h-[54px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-2 sm:px-7 sm:py-0"><div className="min-w-0 truncate">{left}</div><div className="flex flex-wrap items-center gap-2">{right}</div></header>; }
const BTN = { primary: "bg-action text-white hover:bg-action-hover", brand: "bg-brand text-white hover:bg-brand-hover", outline: "border border-line bg-surface text-ink hover:bg-neutral-50", ghost: "text-ink hover:bg-neutral-100" } as const;
export function Button({ variant = "outline", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BTN }) { return <button {...props} className={`inline-flex h-[30px] items-center justify-center gap-1.5 rounded px-3.5 text-[12.5px] font-medium transition-colors disabled:opacity-50 ${BTN[variant]} ${className}`} />; }
