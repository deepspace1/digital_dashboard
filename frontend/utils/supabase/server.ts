import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "../../lib/env";

const { supabaseUrl, supabaseKey } = getSupabaseConfig();

type CookieStore = Awaited<ReturnType<typeof cookies>>

export const createClient = (cookieStore: CookieStore) => {
  return createServerClient(
    supabaseUrl!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            const mutableCookieStore = cookieStore as CookieStore & {
              set: (name: string, value: string, options: Record<string, unknown>) => void
            }
            cookiesToSet.forEach(({ name, value, options }) => mutableCookieStore.set(name, value, options))
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    },
  );
};
