import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

// SERVER ONLY. Who is calling an API route. Every route that touches a person's data starts here: the bearer token is
// checked with Supabase, and the client it returns acts as that person, so row-level security limits what it can read
// and change to their own rows.

export type Caller = { supabase: SupabaseClient; user: User };

export async function getCaller(request: Request): Promise<Caller | Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return Response.json({ error: "The server is missing its Supabase settings." }, { status: 500 });

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "Sign in first." }, { status: 401 });
  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "Your session expired. Sign in again." }, { status: 401 });
  return { supabase, user: data.user };
}
