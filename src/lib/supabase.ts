
import { createClient } from '@supabase/supabase-js'

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://cuitouskcxwhadereqte.supabase.co'

const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_pF-h_cEJcCk1Bz-K4Ca-pg_d1FMP4BF'

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
)

