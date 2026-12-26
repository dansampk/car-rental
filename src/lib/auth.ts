import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { sessionClient } from "@/lib/supabase/server";

/**
 * Gate for every admin page and action. Row level security enforces the same
 * rule in the database, so a missed call here can't expose or change data.
 */
export async function requireAdmin() {
  // Session checks compare token expiry with the clock, so they need a real request.
  await connection();
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login?error=not-admin");
  return { supabase, email: data.user.email ?? "" };
}
