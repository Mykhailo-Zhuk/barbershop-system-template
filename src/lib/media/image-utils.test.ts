import { describe, expect, it } from 'vitest';
import { isSafeImageUrl, MAX_UPLOAD_BYTES, validateImageFile } from './image-utils';

describe('reference photo validation helpers', () => {
  it('accepts valid image files and rejects non-images or oversized files', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 1024 * 500 })).toEqual({ valid: true });
    expect(validateImageFile({ type: 'image/webp', size: MAX_UPLOAD_BYTES })).toEqual({ valid: true });
    expect(validateImageFile({ type: 'application/pdf', size: 1024 }).valid).toBe(false);
    expect(validateImageFile({ type: 'image/png', size: MAX_UPLOAD_BYTES + 1 }).valid).toBe(false);
  });

  it('allows relative paths, https/http URLs, and image data URLs while blocking javascript: URLs', () => {
    expect(isSafeImageUrl('')).toBe(true);
    expect(isSafeImageUrl('/assets/img/photo-f118141964.webp')).toBe(true);
    expect(isSafeImageUrl('https://example.com/haircut.jpg')).toBe(true);
    expect(isSafeImageUrl('data:image/webp;base64,AAAA')).toBe(true);
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('//evil.example/x.png')).toBe(false);
  });
});
