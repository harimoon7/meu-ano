import { createClient } from '@supabase/supabase-js';

// Os valores "placeholder" só existem para o build não quebrar se as variáveis
// ainda não foram cadastradas na Vercel. Sem as variáveis reais o app não conecta.
// Aceita os nomes da integração oficial Supabase + Vercel e os nomes antigos.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  key || 'placeholder',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
);

export const configured = Boolean(url && key);
