import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://nuzgtawbozfwrmuyvcnh.supabase.co',
  import.meta.env.VITE_SUPABASE_ANON_KEY || ''
)
export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
