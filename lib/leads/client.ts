import { failureMessage, readJson } from "../http";

export interface DiscoverResult {
  /** "official" for a register or permit source, "news" for a Google News search. */
  kind?: "news" | "official";
  found: number;
  added: number;
  alreadySaved: number;
  duplicatesMerged: number;
  /** Official records that matched a project another register already lists. */
  sameProjectLinked?: number;
  lowRelevance: number;
  rejected: number;
  rejectionReasons: Record<string, number>;
}

export type DiscoverOutcome = { ok: true; result: DiscoverResult } | { ok: false; error: string };

export async function runDiscover(token: string, payload: { presetId?: string; query?: string }, assignee?: string): Promise<DiscoverOutcome> {
  try {
    const res = await fetch("/api/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...payload, assignee }),
    });
    const data = await readJson(res);
    if (!res.ok) return { ok: false, error: failureMessage(res, data, "The search failed.") };
    return { ok: true, result: data as unknown as DiscoverResult };
  } catch {
    return { ok: false, error: "Couldn't reach the server. Check your connection and try again." };
  }
}
