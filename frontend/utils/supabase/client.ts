import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "../../lib/env";

const { supabaseUrl, supabaseKey } = getSupabaseConfig();

export const createClient = () =>
  createBrowserClient(
    supabaseUrl!,
    supabaseKey!,
  );
