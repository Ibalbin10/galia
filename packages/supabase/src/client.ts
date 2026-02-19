import {
  createClient,
  type SupabaseClient,
  type SupportedStorage,
} from "@supabase/supabase-js";

export function createSupabaseClient(
  url: string,
  anonKey: string,
  options?: { storage?: SupportedStorage }
): SupabaseClient {
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      ...(options?.storage && { storage: options.storage }),
    },
  });
}
