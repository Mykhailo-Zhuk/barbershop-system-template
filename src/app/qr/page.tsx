'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { QrStickerStudio } from '@/components/QrStickerStudio';
import { SALON_CONFIG } from '@/config/salon.config';
import { useSalon } from '@/lib/store/salon-context';

function QrMirrorContent() {
  const searchParams = useSearchParams();
  const { activeClient } = useSalon();

  const branchSlug = searchParams.get('branch');
  const masterSlug = searchParams.get('master');
  const scannedBranch = SALON_CONFIG.branches.find((b) => b.slug === branchSlug);
  const scannedMaster = SALON_CONFIG.masters.find((m) => m.slug === masterSlug);

  return (
    <AppShell
      title="QR-точка у кріслі та на рецепції"
      subtitle="Клієнт сканує QR на дзеркалі під час або після стрижки — і за один дотик відкриває свій Паспорт зачіски, залишає оцінку чи записується на наступний візит."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 ws-panel flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="ws-badge ws-badge--accent">Екран клієнта в кріслі</span>
            {scannedBranch ? <span className="ws-badge">{scannedBranch.name}</span> : null}
            {scannedMaster ? <span className="ws-badge">{scannedMaster.displayName}</span> : null}
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, margin: 0 }}>
            Вітаємо, {activeClient.fullName.split(' ')[0]}
          </h2>
          <p className="m-0 text-sm" style={{ color: 'var(--p-muted)', lineHeight: 1.55 }}>
            Оберіть потрібну дію — усі зміни одразу синхронізуються з планшетом вашого майстра та
            адміністратором.
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/cabinet" className="ws-btn ws-btn--primary">
              Відкрити Паспорт зачіски та напій
            </Link>
            <Link href="/cabinet#rev-text" className="ws-btn ws-btn--secondary">
              Оцінити візит за 10 секунд
            </Link>
            <Link
              href={scannedMaster ? `/book?master=${scannedMaster.id}` : '/book'}
              className="ws-btn ws-btn--secondary"
            >
              Записатися на наступний візит
            </Link>
            <Link href="/experts" className="ws-btn ws-btn--secondary">
              Поради майстрів та гарячі пропозиції
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <QrStickerStudio />
        </div>
      </div>
    </AppShell>
  );
}

export default function QrMirrorPage() {
  return (
    <Suspense
      fallback={
        <div className="ws-page">
          <div className="ws-container">Завантаження QR-точки...</div>
        </div>
      }
    >
      <QrMirrorContent />
    </Suspense>
  );
}
