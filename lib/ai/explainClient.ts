import { failureMessage, readJson } from "../http";
import type { Explained } from "./explain";

export type ExplainOutcome = { ok: true; summary: Explained } | { ok: false; error: string; code?: string };

export async function requestExplain(token: string, opportunityId: string): Promise<ExplainOutcome> {
  try {
    const res = await fetch("/api/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ opportunityId }),
    });
    const data = await readJson(res);
    if (!res.ok) return { ok: false, error: failureMessage(res, data, "The AI summary failed."), code: data.code as string | undefined };
    return { ok: true, summary: data as unknown as Explained };
  } catch {
    return { ok: false, error: "Couldn't reach the server. Check your connection and try again." };
  }
}
