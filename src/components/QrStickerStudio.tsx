'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Printer } from 'lucide-react';
import { SALON_CONFIG } from '@/config/salon.config';
import { buildQrTargetUrl, generateQrPngDataUrl, generateQrSvg } from '@/lib/qr/sticker';

export function QrStickerStudio() {
  const [branchId, setBranchId] = useState(SALON_CONFIG.branches[0].id);
  const [masterSlug, setMasterSlug] = useState('');
  const [origin, setOrigin] = useState('http://localhost:3000');
  const [qrSvg, setQrSvg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const branch =
    SALON_CONFIG.branches.find((b) => b.id === branchId) ?? SALON_CONFIG.branches[0];

  const branchMasters = useMemo(
    () => SALON_CONFIG.masters.filter((m) => m.branchId === branch.id),
    [branch.id]
  );

  const selectedMaster = branchMasters.find((m) => m.slug === masterSlug);

  const targetUrl = useMemo(
    () => buildQrTargetUrl(origin, branch.slug, masterSlug || undefined),
    [origin, branch.slug, masterSlug]
  );

  useEffect(() => {
    let active = true;
    void generateQrSvg(targetUrl).then((svg) => {
      if (active) setQrSvg(svg);
    });
    return () => {
      active = false;
    };
  }, [targetUrl]);

  const handleDownloadPng = async () => {
    const pngUrl = await generateQrPngDataUrl(targetUrl, 1024);
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `tarven-qr-${branch.slug}${masterSlug ? `-${masterSlug}` : ''}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarven-qr-${branch.slug}${masterSlug ? `-${masterSlug}` : ''}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard permission errors
    }
  };

  return (
    <div className="ws-panel flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="ws-badge">Для друку на дзеркалі філії</span>
        <span className="text-xs" style={{ color: 'var(--p-muted)' }}>
          Справжній QR-код (PNG / SVG)
        </span>
      </div>

      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
        Готова QR-наліпка для друку
      </h2>

      {/* Branch + Chair selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="ws-label" htmlFor="qr-branch">
            Філія
          </label>
          <select
            id="qr-branch"
            className="ws-select"
            value={branch.id}
            onChange={(e) => {
              setBranchId(e.target.value);
              setMasterSlug('');
            }}
          >
            {SALON_CONFIG.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="ws-label" htmlFor="qr-chair">
            Точка розміщення
          </label>
          <select
            id="qr-chair"
            className="ws-select"
            value={masterSlug}
            onChange={(e) => setMasterSlug(e.target.value)}
          >
            <option value="">Рецепція / загальний зал</option>
            {branchMasters.map((m) => (
              <option key={m.id} value={m.slug}>
                Дзеркало — {m.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Branded Printable Sticker Preview */}
      <div
        className="ws-card flex flex-col items-center text-center gap-3 mx-auto w-full"
        style={{
          maxWidth: 340,
          padding: '22px 20px',
          border: '2px solid var(--p-ink)',
          background: 'var(--p-bg)',
        }}
      >
        <div
          className="inline-flex items-center gap-2"
          style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}
        >
          <span className="mark" data-mark="dots" aria-hidden="true" />
          <span>{SALON_CONFIG.brandName}</span>
        </div>

        <p className="m-0 text-xs font-medium" style={{ color: 'var(--p-action)' }}>
          {branch.name}
          {selectedMaster ? ` · ${selectedMaster.displayName}` : ''}
        </p>

        <div
          aria-label={`QR-код для ${branch.name}`}
          style={{
            width: 200,
            height: 200,
            padding: 8,
            background: '#ffffff',
            border: '1px solid rgba(34, 38, 31, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />

        <div>
          <p className="m-0 text-sm font-medium">Наведіть камеру телефону</p>
          <p className="mt-1 mb-0 text-xs" style={{ color: 'var(--p-muted)', lineHeight: 1.45 }}>
            Паспорт зачіски · Напій · Оцінка візиту · Запис у 1 клік
          </p>
        </div>
      </div>

      {/* URL & Print/Download Controls */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
        style={{
          background: 'var(--p-bg)',
          border: '1px solid rgba(34, 38, 31, 0.14)',
          overflow: 'hidden',
        }}
      >
        <code className="truncate" style={{ color: 'var(--p-action)' }}>
          {targetUrl}
        </code>
        <button
          type="button"
          onClick={() => {
            void handleCopy();
          }}
          className="inline-flex items-center gap-1 bg-transparent border-0 p-1 cursor-pointer shrink-0 text-xs font-medium"
          style={{ color: 'var(--p-ink)', fontFamily: 'var(--font-text)' }}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? 'Скопійовано' : 'Копіювати'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="ws-btn ws-btn--primary"
          style={{ minHeight: 40, fontSize: 14 }}
          onClick={() => {
            void handleDownloadPng();
          }}
        >
          <Download size={15} aria-hidden="true" />
          <span>Завантажити PNG (друк)</span>
        </button>
        <button
          type="button"
          className="ws-btn ws-btn--secondary"
          style={{ minHeight: 40, fontSize: 14 }}
          onClick={handleDownloadSvg}
        >
          <Download size={15} aria-hidden="true" />
          <span>SVG</span>
        </button>
        <button
          type="button"
          className="ws-btn ws-btn--secondary"
          style={{ minHeight: 40, fontSize: 14 }}
          onClick={() => window.print()}
        >
          <Printer size={15} aria-hidden="true" />
          <span>Друкувати</span>
        </button>
      </div>
    </div>
  );
}
