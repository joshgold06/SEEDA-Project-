import { z } from "zod";
import { getCaller } from "@/lib/supabase/caller";
import { createServiceClient } from "@/lib/supabase/service";

// DELETE /api/account: permanently deletes the signed-in person's account. Only that person can call it, and they must
// send the word DELETE as confirmation. Every table that holds their rows references the account with ON DELETE
// CASCADE, so removing the account removes their pipeline, drafts, contacts, research, settings and usage counts.
// Shared leads they found stay, with the finder set to empty; their private, unshared leads are removed first.

export const dynamic = "force-dynamic";

const Body = z.object({ confirm: z.literal("DELETE") });

export async function DELETE(request: Request) {
  const caller = await getCaller(request);
  if (caller instanceof Response) return caller;
  const { supabase, user } = caller;

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Type DELETE to confirm." }, { status: 400 });

  // Deleting a sign-in account needs the server's own key; it is never sent to the browser.
  const admin = createServiceClient();
  if (!admin) return Response.json({ error: "Account deletion isn't switched on: the server is missing its service key." }, { status: 503 });

  // Leads only this person can see would be left with no owner and nobody able to see them, so they go too. They are
  // listed first and removed only once the account is gone, so a failed deletion changes nothing.
  const { data: privateLeads } = await supabase.from("opportunities").select("id").eq("discovered_by", user.id).eq("in_scan", false);

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("EPCMst: account deletion failed.", JSON.stringify({ error: error.message }));
    return Response.json({ error: "Your account could not be deleted. Nothing was removed. Try again in a minute." }, { status: 500 });
  }
  const ids = (privateLeads ?? []).map((r: { id: string }) => r.id);
  if (ids.length) {
    const { error: leadError } = await admin.from("opportunities").delete().in("id", ids).is("discovered_by", null).eq("in_scan", false);
    if (leadError) console.warn("EPCMst: could not remove a deleted account's private leads.", leadError.message);
  }
  return Response.json({ deleted: true });
}
