import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function isSupabaseServerConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SECRET_KEY);
}

/**
 * Server-only Supabase client using the Secret key (sb_secret_...).
 * Never import or call this from Client Components.
 */
export function getSupabaseServerClient(
  env: Record<string, string | undefined> = process.env
): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('getSupabaseServerClient must only be called on the server');
  }
  if (!isSupabaseServerConfigured(env)) {
    return null;
  }
  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL as string,
    env.SUPABASE_SECRET_KEY as string,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
