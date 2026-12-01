import { getCaller } from "@/lib/supabase/caller";
import { createServiceClient } from "@/lib/supabase/service";

// DELETE /api/leads/[id]: permanently deletes a lead the caller added by hand. Shared leads (the ones the scans find)
// belong to everyone, so they cannot be deleted here; a person removes those from their own pipeline instead.
// The database lets no one delete leads directly, so the check happens here and the delete uses the server's key.
// Everything attached to the lead (the caller's stage, draft, contacts and research for it) goes with it.

export const dynamic = "force-dynamic";

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const caller = await getCaller(request);
  if (caller instanceof Response) return caller;
  const { supabase, user } = caller;
  const { id } = await ctx.params;
  if (!id || id.length > 80) return Response.json({ error: "That lead couldn't be found." }, { status: 404 });

  // Read as the caller: row-level security already hides other people's private leads.
  const { data: lead } = await supabase.from("opportunities").select("id, discovered_by, in_scan").eq("id", id).maybeSingle();
  if (!lead) return Response.json({ error: "That lead couldn't be found. It may already be deleted." }, { status: 404 });
  if (lead.in_scan || lead.discovered_by !== user.id) {
    return Response.json({ error: "Only leads you added yourself can be deleted. Remove a shared lead from your pipeline instead." }, { status: 403 });
  }

  const admin = createServiceClient();
  if (!admin) return Response.json({ error: "Deleting leads isn't switched on: the server is missing its service key." }, { status: 503 });
  const { error } = await admin.from("opportunities").delete().eq("id", id).eq("discovered_by", user.id).eq("in_scan", false);
  if (error) {
    console.error("EPCMst: could not delete a lead.", JSON.stringify({ lead: id, error: error.message }));
    return Response.json({ error: "The lead could not be deleted. Nothing was changed. Try again in a minute." }, { status: 500 });
  }
  return Response.json({ deleted: true });
}
