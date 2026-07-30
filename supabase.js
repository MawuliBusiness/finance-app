import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const sleutel = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const configOk = Boolean(url && sleutel);

export const supabase = configOk
  ? createClient(url, sleutel, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
