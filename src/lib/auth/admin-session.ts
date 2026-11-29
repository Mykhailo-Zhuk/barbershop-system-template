import crypto from 'node:crypto';

export const ADMIN_COOKIE_NAME = 'tarven_admin_session';
const DEFAULT_DEV_PIN = '2026';
const DEFAULT_DEV_SECRET = 'tarven-local-dev-session-secret-change-in-env';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getExpectedPin(env: Record<string, string | undefined> = process.env): string {
  return env.ADMIN_ACCESS_PIN?.trim() || DEFAULT_DEV_PIN;
}

function getSigningSecret(env: Record<string, string | undefined> = process.env): string {
  return env.ADMIN_SESSION_SECRET?.trim() || DEFAULT_DEV_SECRET;
}

export function isUsingDefaultDemoPin(
  env: Record<string, string | undefined> = process.env
): boolean {
  return !env.ADMIN_ACCESS_PIN?.trim();
}

export function verifyAdminPin(
  candidatePin: string,
  env: Record<string, string | undefined> = process.env
): boolean {
  const expected = Buffer.from(getExpectedPin(env), 'utf8');
  const provided = Buffer.from(candidatePin.trim(), 'utf8');
  if (expected.length !== provided.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, provided);
}

export function createAdminSessionToken(
  nowMs: number = Date.now(),
  env: Record<string, string | undefined> = process.env
): string {
  const expiresAt = nowMs + SESSION_TTL_MS;
  const payload = `admin:${expiresAt}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret(env))
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  nowMs: number = Date.now(),
  env: Record<string, string | undefined> = process.env
): boolean {
  if (!token) return false;
  const dotIdx = token.lastIndexOf('.');
  if (dotIdx <= 0) return false;

  const payload = token.slice(0, dotIdx);
  const sigHex = token.slice(dotIdx + 1);
  if (!payload.startsWith('admin:')) return false;

  const expiresAt = Number(payload.slice('admin:'.length));
  if (!Number.isFinite(expiresAt) || expiresAt <= nowMs) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', getSigningSecret(env))
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const providedBuf = Buffer.from(sigHex, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
