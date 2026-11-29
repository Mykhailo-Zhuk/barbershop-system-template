import QRCode from 'qrcode';

export function buildQrTargetUrl(
  origin: string,
  branchSlug: string,
  masterSlug?: string
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const params = new URLSearchParams({ branch: branchSlug });
  if (masterSlug) {
    params.set('master', masterSlug);
  }
  return `${cleanOrigin}/qr?${params.toString()}`;
}

export async function generateQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 240,
    color: {
      dark: '#22261f',
      light: '#ffffff',
    },
  });
}

export async function generateQrPngDataUrl(url: string, width = 1024): Promise<string> {
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    margin: 3,
    width,
    color: {
      dark: '#22261f',
      light: '#ffffff',
    },
  });
}
