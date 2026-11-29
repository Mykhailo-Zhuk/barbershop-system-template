'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { AppShell } from '@/components/AppShell';
import {
  computeSalonAnalytics,
  exportAnalyticsToCsv,
  type AnalyticsPeriod,
} from '@/lib/domain/analytics';
import { useSalon } from '@/lib/store/salon-context';

const PERIOD_LABELS: Record<AnalyticsPeriod, string> = {
  all: 'Увесь час',
  '30d': 'Останні 30 днів',
  '7d': 'Останні 7 днів',
};

function AnalyticsDashboard() {
  const { state } = useSalon();
  const [period, setPeriod] = useState<AnalyticsPeriod>('all');

  const report = useMemo(() => computeSalonAnalytics(state, period), [state, period]);

  const handleDownloadCsv = () => {
    const csv = exportAnalyticsToCsv(report);
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarven-analytics-${period}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const maxServiceRevenue = Math.max(1, ...report.services.map((s) => s.revenueUah));

  return (
    <div className="flex flex-col gap-6">
      {/* Period filter + Actions */}
      <div className="ws-panel flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium mr-1">Період:</span>
          {(['all', '30d', '7d'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`ws-chip ${period === p ? 'ws-chip--active' : ''}`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="ws-btn ws-btn--secondary"
            style={{ minHeight: 40, fontSize: 14 }}
            onClick={handleDownloadCsv}
          >
            <Download size={15} aria-hidden="true" />
            <span>Експорт CSV</span>
          </button>
          <Link
            href="/admin"
            className="ws-btn ws-btn--secondary"
            style={{ minHeight: 40, fontSize: 14 }}
          >
            До керування записами
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="ws-panel flex flex-col gap-1" style={{ padding: 20 }}>
          <span className="text-xs font-medium" style={{ color: 'var(--p-muted)' }}>
            Виручка (підтверджені + завершені)
          </span>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 32,
              lineHeight: 1.15,
              margin: '6px 0 4px',
            }}
          >
            {report.revenueTotalUah.toLocaleString('uk-UA')} грн
          </p>
          <span className="text-sm" style={{ color: 'var(--p-muted)' }}>
            Середній чек: <strong>{report.averageCheckUah} грн</strong>
          </span>
        </div>

        <div className="ws-panel flex flex-col gap-1" style={{ padding: 20 }}>
          <span className="text-xs font-medium" style={{ color: 'var(--p-muted)' }}>
            Записи та дисципліна
          </span>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 32,
              lineHeight: 1.15,
              margin: '6px 0 4px',
            }}
          >
            {report.totalAppointments}
          </p>
          <span className="text-sm" style={{ color: 'var(--p-muted)' }}>
            Підтв.: {report.confirmedCount} · Заверш.: {report.completedCount} · Скас.:{' '}
            <strong>{report.cancellationRatePercent}%</strong>
          </span>
        </div>

        <div className="ws-panel flex flex-col gap-1" style={{ padding: 20 }}>
          <span className="text-xs font-medium" style={{ color: 'var(--p-muted)' }}>
            Гарячі вікна (-15%)
          </span>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 32,
              lineHeight: 1.15,
              margin: '6px 0 4px',
            }}
          >
            {report.hotSlots.conversionPercent}%
          </p>
          <span className="text-sm" style={{ color: 'var(--p-muted)' }}>
            Забрано {report.hotSlots.claimed} з {report.hotSlots.total} · врятовано{' '}
            <strong>{report.hotSlots.savedRevenueUah} грн</strong>
          </span>
        </div>

        <div className="ws-panel flex flex-col gap-1" style={{ padding: 20 }}>
          <span className="text-xs font-medium" style={{ color: 'var(--p-muted)' }}>
            Утримання та Паспорти зачіски
          </span>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 32,
              lineHeight: 1.15,
              margin: '6px 0 4px',
            }}
          >
            {report.loyalty.retentionRatePercent}%
          </p>
          <span className="text-sm" style={{ color: 'var(--p-muted)' }}>
            Постійні/VIP: {report.loyalty.regularsCount + report.loyalty.vipCount} з{' '}
            {report.loyalty.totalClients} · Паспорти: <strong>{report.loyalty.passportAdoptionPercent}%</strong>
          </span>
        </div>
      </section>

      {/* Branches & Top Services */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Показники по філіях
          </h2>
          <div className="flex flex-col gap-3">
            {report.branches.map((branch) => (
              <div key={branch.branchId} className="ws-card flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <strong>{branch.branchName}</strong>
                  <span className="ws-badge ws-badge--accent">{branch.sharePercent}% виручки</span>
                </div>
                <div className="flex items-center justify-between text-sm" style={{ color: 'var(--p-muted)' }}>
                  <span>Активних записів: {branch.bookingsCount}</span>
                  <strong>{branch.revenueUah.toLocaleString('uk-UA')} грн</strong>
                </div>
                <div
                  style={{
                    height: 8,
                    width: '100%',
                    background: 'var(--p-surface)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.max(branch.sharePercent, branch.bookingsCount > 0 ? 8 : 0)}%`,
                      background: 'var(--p-action)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Популярність послуг і внесок у виручку
          </h2>
          <div className="flex flex-col gap-3">
            {report.services.map((srv) => {
              const barWidth = Math.round((srv.revenueUah / maxServiceRevenue) * 100);
              return (
                <div key={srv.serviceId} className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium">{srv.serviceName}</span>
                    <span style={{ color: 'var(--p-muted)' }}>
                      {srv.bookingsCount} зап. · <strong>{srv.revenueUah} грн</strong> ({srv.sharePercent}%)
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      width: '100%',
                      background: 'var(--p-bg)',
                      border: '1px solid rgba(34, 38, 31, 0.1)',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${barWidth}%`,
                        background: 'var(--p-action)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Masters Table & Service Quality Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Ефективність майстрів і майстер-класів
          </h2>
          <div className="overflow-x-auto">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(34, 38, 31, 0.2)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 8px 10px 0', fontWeight: 500 }}>Майстер</th>
                  <th style={{ padding: '10px 8px', fontWeight: 500 }}>Записи</th>
                  <th style={{ padding: '10px 8px', fontWeight: 500 }}>Виручка</th>
                  <th style={{ padding: '10px 8px', fontWeight: 500 }}>Оцінка</th>
                  <th style={{ padding: '10px 8px', fontWeight: 500 }}>Алерти</th>
                  <th style={{ padding: '10px 0 10px 8px', fontWeight: 500 }}>Майстер-класи</th>
                </tr>
              </thead>
              <tbody>
                {report.masters.map((m) => (
                  <tr key={m.masterId} style={{ borderBottom: '1px solid rgba(34, 38, 31, 0.12)' }}>
                    <td style={{ padding: '12px 8px 12px 0' }}>
                      <strong className="block">{m.displayName}</strong>
                      <span className="text-xs" style={{ color: 'var(--p-muted)' }}>
                        {m.roleTitle}
                      </span>
                    </td>
                    <td style={{ padding: '12px 8px' }}>{m.bookingsCount}</td>
                    <td style={{ padding: '12px 8px' }}>
                      {m.revenueUah.toLocaleString('uk-UA')} грн
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      {m.avgRating !== null ? `${m.avgRating}★ (${m.reviewsCount})` : '—'}
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      {m.privateAlertsCount > 0 ? (
                        <span className="ws-badge ws-badge--alert">{m.privateAlertsCount}</span>
                      ) : (
                        '0'
                      )}
                    </td>
                    <td style={{ padding: '12px 0 12px 8px' }}>
                      {m.masterclassFillPercent !== null ? `${m.masterclassFillPercent}% місць` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-4 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Якість сервісу та допродажі
          </h2>
          <div className="flex flex-col gap-3">
            <div className="ws-card flex items-center justify-between gap-2" style={{ padding: 14 }}>
              <span className="text-sm">Публічні відгуки (4–5★)</span>
              <strong>
                {report.serviceQuality.publicReviewsCount}{' '}
                {report.serviceQuality.avgPublicRating
                  ? `(${report.serviceQuality.avgPublicRating}★)`
                  : ''}
              </strong>
            </div>
            <div className="ws-card flex items-center justify-between gap-2" style={{ padding: 14 }}>
              <span className="text-sm">Перехоплений негатив (1–3★)</span>
              <span
                className={`ws-badge ${
                  report.serviceQuality.privateAlertsUnresolved > 0 ? 'ws-badge--alert' : ''
                }`}
              >
                {report.serviceQuality.privateAlertsTotal} (відкрито:{' '}
                {report.serviceQuality.privateAlertsUnresolved})
              </span>
            </div>
            <div className="ws-card flex items-center justify-between gap-2" style={{ padding: 14 }}>
              <span className="text-sm">Рецепти догляду на рецепції</span>
              <strong>
                {report.serviceQuality.careRecipesReserved} / {report.serviceQuality.careRecipesTotal}
              </strong>
            </div>
            <div className="ws-card flex items-center justify-between gap-2" style={{ padding: 14 }}>
              <span className="text-sm">Черга листа очікування</span>
              <strong>{report.serviceQuality.waitlistWaitingCount} клієнтів</strong>
            </div>
            <div className="ws-card flex items-center justify-between gap-2" style={{ padding: 14 }}>
              <span className="text-sm">Подарункові сертифікати</span>
              <strong>
                {report.serviceQuality.certificatesCount} шт. (
                {report.serviceQuality.certificatesRevenueUah} грн)
              </strong>
            </div>
            <div className="ws-card flex items-center justify-between gap-2" style={{ padding: 14 }}>
              <span className="text-sm">Середній цикл повернення</span>
              <strong>{report.loyalty.avgCycleDays} днів</strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  return (
    <AppShell
      title="Аналітика салону"
      subtitle="Закритий розділ лише для адміністратора: виручка, завантаження філій і майстрів, конверсія «Гарячих вікон -15%», лояльність та якість сервісу."
    >
      <AdminGuard>{() => <AnalyticsDashboard />}</AdminGuard>
    </AppShell>
  );
}
