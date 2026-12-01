import { getCaller } from "@/lib/supabase/caller";

// GET /api/account/export: everything EPCMst stores about the signed-in person, as one JSON file. Each table is read
// with the person's own client, so row-level security guarantees it is only their rows.

export const dynamic = "force-dynamic";

const OWN_TABLES = ["lead_actions", "outreach_drafts", "lead_contacts", "lead_research", "saved_views", "user_settings", "ai_usage"] as const;

export async function GET(request: Request) {
  const caller = await getCaller(request);
  if (caller instanceof Response) return caller;
  const { supabase, user } = caller;

  const tables: Record<string, unknown> = {};
  for (const table of OWN_TABLES) {
    const { data, error } = await supabase.from(table).select("*").eq("user_id", user.id);
    if (error) {
      console.error("EPCMst: export could not read a table.", JSON.stringify({ table, error: error.message }));
      return Response.json({ error: "The export could not be completed. Try again in a minute." }, { status: 500 });
    }
    tables[table] = data;
  }
  // Leads this person added by hand or found with a search: the shared ones carry their id as the finder.
  const { data: found } = await supabase.from("opportunities").select("id, title, type, location, created_at, in_scan").eq("discovered_by", user.id);

  const meta = user.user_metadata ?? {};
  const body = {
    exported_at: new Date().toISOString(),
    note: "Everything EPCMst stores about your account. Shared project records from public sources are not included.",
    account: {
      email: user.email,
      name: meta.full_name ?? meta.name ?? ([meta.first_name, meta.last_name].filter(Boolean).join(" ") || null),
      created_at: user.created_at,
      sign_in_methods: user.app_metadata?.providers ?? [],
    },
    leads_you_found: found ?? [],
    ...tables,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="epcmst-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
