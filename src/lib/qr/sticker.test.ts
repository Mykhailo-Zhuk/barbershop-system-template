import { describe, expect, it } from 'vitest';
import { buildQrTargetUrl, generateQrSvg } from './sticker';

describe('QR mirror sticker generator', () => {
  it('builds clean branch and master URLs without double slashes', () => {
    expect(buildQrTargetUrl('https://tarven.example/', 'podil')).toBe(
      'https://tarven.example/qr?branch=podil'
    );
    expect(buildQrTargetUrl('http://localhost:3000', 'pechersk', 'dmytro-lysenko')).toBe(
      'http://localhost:3000/qr?branch=pechersk&master=dmytro-lysenko'
    );
  });

  it('generates a real scannable SVG QR code', async () => {
    const svg = await generateQrSvg('https://tarven.example/qr?branch=podil');
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox=');
    expect(svg).toContain('#22261f');
  });
});
