import { describe, expect, it } from 'vitest';
import { isSupabaseConfigured } from './client';
import { getSupabaseServerClient, isSupabaseServerConfigured } from './server';

describe('Supabase Publishable & Secret key configuration', () => {
  it('detects publishable key configuration cleanly', () => {
    expect(isSupabaseConfigured({})).toBe(false);
    expect(
      isSupabaseConfigured({
        NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
      })
    ).toBe(false);
    expect(
      isSupabaseConfigured({
        NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key',
      })
    ).toBe(true);
  });

  it('detects server secret key configuration and returns null when unconfigured', () => {
    expect(isSupabaseServerConfigured({})).toBe(false);
    expect(getSupabaseServerClient({})).toBeNull();
    expect(
      isSupabaseServerConfigured({
        NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
        SUPABASE_SECRET_KEY: 'sb_secret_demo_key',
      })
    ).toBe(true);
  });
});
