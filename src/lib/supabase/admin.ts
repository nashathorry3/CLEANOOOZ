import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client – server only. Bypasses RLS; used for Storage uploads
// and admin user management. Never import from client components.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? "cleanflow";
