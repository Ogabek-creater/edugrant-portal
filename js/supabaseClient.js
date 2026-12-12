import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://orrwxisysbgubdrskgtx.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_kCuX0x0yydCcmY8P1YTzsQ_hKxRR8H1";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);