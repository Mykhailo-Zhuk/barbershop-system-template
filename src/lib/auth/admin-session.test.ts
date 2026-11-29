import { describe, expect, it } from 'vitest';
import {
  createAdminSessionToken,
  verifyAdminPin,
  verifyAdminSessionToken,
} from './admin-session';

describe('admin-only session auth helpers', () => {
  it('verifies configured PIN in constant time and rejects wrong PINs', () => {
    const env = { ADMIN_ACCESS_PIN: '9876' };
    expect(verifyAdminPin('9876', env)).toBe(true);
    expect(verifyAdminPin(' 9876 ', env)).toBe(true);
    expect(verifyAdminPin('2026', env)).toBe(false);
    expect(verifyAdminPin('98765', env)).toBe(false);
  });

  it('signs and validates session tokens and rejects tampered or expired tokens', () => {
    const env = { ADMIN_SESSION_SECRET: 'unit-test-secret' };
    const now = 1_700_000_000_000;
    const token = createAdminSessionToken(now, env);

    expect(verifyAdminSessionToken(token, now + 1000, env)).toBe(true);
    expect(verifyAdminSessionToken(`${token}a`, now + 1000, env)).toBe(false);
    expect(verifyAdminSessionToken(token, now + 1000 * 60 * 60 * 24, env)).toBe(false);
    expect(verifyAdminSessionToken(token, now + 1000, { ADMIN_SESSION_SECRET: 'other' })).toBe(
      false
    );
  });
});
