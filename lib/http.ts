// What a person sees when one of our own API routes fails. A route that answers normally sends { error }, written for
// people. A request the hosting platform stopped (it allows 60 seconds) comes back as an error page with no { error },
// so the status is turned into plain words instead of a vague "failed".

export async function readJson(res: Response): Promise<Record<string, unknown>> {
  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

export function failureMessage(res: Response, data: Record<string, unknown>, fallback: string): string {
  if (typeof data.error === "string" && data.error) return data.error;
  if (res.status === 504 || res.status === 408) return "This took longer than the server allows, usually because the AI service was slow. Nothing was changed. Try again in a minute.";
  if (res.status === 401) return "Your session expired. Sign in again.";
  if (res.status === 429) return "Too many requests right now. Try again in a minute.";
  if (res.status >= 500) return `${fallback} The server had a problem (${res.status}). Try again in a minute.`;
  return fallback;
}
