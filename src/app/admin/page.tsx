'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { SocialPostsFeed } from '@/components/SocialPostsFeed';
import { SALON_CONFIG } from '@/config/salon.config';
import { rankClientsForHotSlot } from '@/lib/domain/booking';
import { useSalon } from '@/lib/store/salon-context';
import type { SocialPostItem } from '@/types/domain';

export default function AdminPage() {
  const {
    state,
    updateAppointmentStatus,
    launchHotSlotFromCancelled,
    launchManualHotSlot,
    resolveReviewAlert,
    addPromotion,
    togglePromotion,
    addSocialPost,
    removeSocialPost,
    toggleAutoConfirmRegulars,
    resetDemoState,
  } = useSalon();

  // Manual hot slot launcher state
  const [hotBranchId, setHotBranchId] = useState(SALON_CONFIG.branches[0].id);
  const [hotMasterId, setHotMasterId] = useState(SALON_CONFIG.masters[0].id);
  const [hotServiceId, setHotServiceId] = useState(SALON_CONFIG.services[0].id);
  const [hotDate, setHotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hotTime, setHotTime] = useState('15:00');
  const [hotDiscount, setHotDiscount] = useState(15);
  const [hotFeedback, setHotFeedback] = useState('');

  // Promo form
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscountLabel, setPromoDiscountLabel] = useState('-15%');
  const [promoUntil, setPromoUntil] = useState('2026-12-31');

  // Social post form
  const [socialPlatform, setSocialPlatform] = useState<SocialPostItem['platform']>('instagram');
  const [socialTitle, setSocialTitle] = useState('');
  const [socialUrl, setSocialUrl] = useState('https://instagram.com');
  const [socialCoverUrl, setSocialCoverUrl] = useState('');

  const pendingAppointments = useMemo(
    () => state.appointments.filter((a) => a.status === 'pending'),
    [state.appointments]
  );

  const cancelledAppointments = useMemo(
    () => state.appointments.filter((a) => a.status === 'cancelled'),
    [state.appointments]
  );

  const unresolvedAlerts = useMemo(
    () => state.reviews.filter((r) => !r.isPublic && !r.adminAlertResolved),
    [state.reviews]
  );

  const targetPreview = useMemo(
    () =>
      rankClientsForHotSlot(state.clients, state.waitlist, {
        branchId: hotBranchId,
        masterId: hotMasterId,
        date: hotDate,
      }),
    [state.clients, state.waitlist, hotBranchId, hotMasterId, hotDate]
  );

  const handleLaunchManualHot = (e: React.FormEvent) => {
    e.preventDefault();
    const offer = launchManualHotSlot({
      branchId: hotBranchId,
      masterId: hotMasterId,
      serviceId: hotServiceId,
      date: hotDate,
      startTime: hotTime,
      discountPercent: hotDiscount,
    });
    setHotFeedback(
      `Гаряче вікно -${offer.discountPercent}% на ${offer.date} о ${offer.startTime} розіслано ${offer.notifiedCount} пріоритетним клієнтам.`
    );
  };

  const handleAddPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoTitle.trim() || !promoDesc.trim()) return;
    addPromotion({
      title: promoTitle.trim(),
      description: promoDesc.trim(),
      promoCode: promoCode.trim().toUpperCase() || 'TARVEN',
      discountLabel: promoDiscountLabel.trim() || '-15%',
      validUntil: promoUntil,
    });
    setPromoTitle('');
    setPromoDesc('');
    setPromoCode('');
  };

  const handleAddSocial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socialTitle.trim() || !socialUrl.trim()) return;
    addSocialPost({
      platform: socialPlatform,
      title: socialTitle.trim(),
      url: socialUrl.trim(),
      coverUrl: socialCoverUrl.trim() || undefined,
    });
    setSocialTitle('');
    setSocialCoverUrl('');
  };

  return (
    <AppShell
      title="Панель адміністратора"
      subtitle="Підтвердження заявок в 1 клік, миттєвий запуск «Гарячих вікон -15%» при скасуванні, керування промо, соцмережами та приватними алертами відгуків."
    >
      {/* Top Admin Controls */}
      <div className="ws-panel mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            aria-pressed={state.autoConfirmRegulars}
            onClick={toggleAutoConfirmRegulars}
            className={`ws-chip ${state.autoConfirmRegulars ? 'ws-chip--active' : ''}`}
          >
            {state.autoConfirmRegulars ? '✓ ' : ''}Автопідтвердження для перевірених постійних клієнтів
          </button>
          <span className="ws-badge">Заявок у черзі: {pendingAppointments.length}</span>
          <span className="ws-badge ws-badge--accent">
            Відкритих гарячих вікон: {state.hotSlots.filter((h) => h.status === 'open').length}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/analytics"
            className="ws-btn ws-btn--primary"
            style={{ minHeight: 42, fontSize: 14 }}
          >
            Аналітика (лише адмін)
          </Link>
          <button
            type="button"
            className="ws-btn ws-btn--secondary"
            style={{ minHeight: 42, fontSize: 14 }}
            onClick={resetDemoState}
          >
            Скинути демо-дані
          </button>
        </div>
      </div>

      {/* Private Review Alerts (1-3 stars) */}
      {unresolvedAlerts.length > 0 ? (
        <section
          className="ws-panel mb-8"
          style={{ borderColor: '#8f261e', background: '#f6e8e5' }}
        >
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: '0 0 12px', color: '#8f261e' }}>
            Приватні алерти відгуків (1–3★ — не опубліковано на сайті)
          </h2>
          <div className="flex flex-col gap-3">
            {unresolvedAlerts.map((rev) => {
              const master = SALON_CONFIG.masters.find((m) => m.id === rev.masterId);
              return (
                <div key={rev.id} className="ws-card flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="m-0 font-medium">
                      {rev.clientName} · оцінка {rev.rating}★ · майстер {master?.displayName}
                    </p>
                    <p className="mt-1 mb-0 text-sm">{rev.comment}</p>
                  </div>
                  <button
                    type="button"
                    className="ws-btn ws-btn--primary"
                    onClick={() => resolveReviewAlert(rev.id)}
                  >
                    Питання вирішено
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Main Grid: Bookings Queue + Hot Slot Launcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-start">
        {/* Bookings Queue */}
        <section className="lg:col-span-7 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 400, margin: 0 }}>
            Записи та вхідні заявки
          </h2>

          {cancelledAppointments.length > 0 ? (
            <div className="ws-card" style={{ borderColor: 'var(--p-action)' }}>
              <p className="m-0 text-sm font-medium mb-2">
                Скасовані слоти — перетворіть на «Гаряче вікно -15%» в 1 клік:
              </p>
              <div className="flex flex-col gap-2">
                {cancelledAppointments.map((appt) => {
                  const master = SALON_CONFIG.masters.find((m) => m.id === appt.masterId);
                  return (
                    <div
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <span>
                        {appt.date} о {appt.startTime} ({master?.displayName})
                      </span>
                      <button
                        type="button"
                        className="ws-btn ws-btn--primary"
                        style={{ minHeight: 42, fontSize: 14, padding: '0 14px' }}
                        onClick={() => {
                          const offer = launchHotSlotFromCancelled(appt.id, 15);
                          if (offer) {
                            setHotFeedback(
                              `Слот ${offer.date} о ${offer.startTime} розіслано зі знижкою -15% (${offer.notifiedCount} клієнтам).`
                            );
                          }
                        }}
                      >
                        Запустити гаряче вікно -15%
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            {state.appointments.map((appt) => {
              const master = SALON_CONFIG.masters.find((m) => m.id === appt.masterId);
              const service = SALON_CONFIG.services.find((s) => s.id === appt.serviceId);
              const branch = SALON_CONFIG.branches.find((b) => b.id === appt.branchId);
              return (
                <div key={appt.id} className="ws-card flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>
                      {appt.date} · {appt.startTime} — {appt.clientName}
                    </strong>
                    <span
                      className={`ws-badge ${
                        appt.status === 'confirmed'
                          ? 'ws-badge--accent'
                          : appt.status === 'pending'
                            ? 'ws-badge--warn'
                            : appt.status === 'cancelled'
                              ? 'ws-badge--alert'
                              : ''
                      }`}
                    >
                      {appt.status === 'pending'
                        ? 'Очікує підтвердження'
                        : appt.status === 'confirmed'
                          ? 'Підтверджено'
                          : appt.status === 'completed'
                            ? 'Завершено'
                            : 'Скасовано'}
                    </span>
                  </div>
                  <p className="m-0 text-sm">
                    {branch?.name} · {master?.displayName} · {service?.name} ({appt.priceUah} грн)
                  </p>
                  {appt.clientComment ? (
                    <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                      {appt.clientComment}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-2 mt-1">
                    {appt.status === 'pending' ? (
                      <button
                        type="button"
                        className="ws-btn ws-btn--primary"
                        style={{ minHeight: 42, fontSize: 14, padding: '0 14px' }}
                        onClick={() => updateAppointmentStatus(appt.id, 'confirmed', 'admin')}
                      >
                        Підтвердити і сповістити
                      </button>
                    ) : null}
                    {appt.status === 'confirmed' ? (
                      <button
                        type="button"
                        className="ws-btn ws-btn--secondary"
                        style={{ minHeight: 42, fontSize: 14, padding: '0 14px' }}
                        onClick={() => updateAppointmentStatus(appt.id, 'completed', 'admin')}
                      >
                        Завершити візит (+бонуси)
                      </button>
                    ) : null}
                    {appt.status === 'pending' || appt.status === 'confirmed' ? (
                      <button
                        type="button"
                        className="ws-btn ws-btn--danger"
                        style={{ minHeight: 42, fontSize: 14, padding: '0 14px' }}
                        onClick={() => updateAppointmentStatus(appt.id, 'cancelled', 'admin')}
                      >
                        Скасувати
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hot Slot Manual Launcher + Targeting Preview */}
        <form onSubmit={handleLaunchManualHot} className="lg:col-span-5 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Запустити «Гаряче вікно» вручну
          </h2>
          <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
            Оберіть звільнений час — система автоматично визначить чергу пріоритету для клієнтів
            поруч.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="ws-label" htmlFor="hs-branch">
                Філія
              </label>
              <select
                id="hs-branch"
                className="ws-select"
                value={hotBranchId}
                onChange={(e) => {
                  setHotBranchId(e.target.value);
                  const m = SALON_CONFIG.masters.find((item) => item.branchId === e.target.value);
                  if (m) setHotMasterId(m.id);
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
              <label className="ws-label" htmlFor="hs-master">
                Майстер
              </label>
              <select
                id="hs-master"
                className="ws-select"
                value={hotMasterId}
                onChange={(e) => setHotMasterId(e.target.value)}
              >
                {SALON_CONFIG.masters
                  .filter((m) => m.branchId === hotBranchId)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="ws-label" htmlFor="hs-service">
              Послуга
            </label>
            <select
              id="hs-service"
              className="ws-select"
              value={hotServiceId}
              onChange={(e) => setHotServiceId(e.target.value)}
            >
              {SALON_CONFIG.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="ws-label" htmlFor="hs-date">
                Дата
              </label>
              <input
                id="hs-date"
                className="ws-input"
                value={hotDate}
                onChange={(e) => setHotDate(e.target.value)}
              />
            </div>
            <div>
              <label className="ws-label" htmlFor="hs-time">
                Година
              </label>
              <input
                id="hs-time"
                className="ws-input"
                value={hotTime}
                onChange={(e) => setHotTime(e.target.value)}
              />
            </div>
            <div>
              <label className="ws-label" htmlFor="hs-disc">
                Знижка %
              </label>
              <input
                id="hs-disc"
                type="number"
                min={5}
                max={50}
                className="ws-input"
                value={hotDiscount}
                onChange={(e) => setHotDiscount(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="ws-card">
            <p className="m-0 text-xs font-medium mb-2" style={{ color: 'var(--p-muted)' }}>
              Кому прийде пропозиція (розумний пріоритет: {targetPreview.length} клієнтів):
            </p>
            {targetPreview.length === 0 ? (
              <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                Немає підписників у цій філії.
              </p>
            ) : (
              <ul className="m-0 pl-4 text-sm flex flex-col gap-1">
                {targetPreview.map((r) => (
                  <li key={r.client.id}>
                    <strong>Пріоритет {r.priority}:</strong> {r.client.fullName} — {r.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button type="submit" className="ws-btn ws-btn--primary">
            Розіслати гаряче вікно (-{hotDiscount}%)
          </button>

          {hotFeedback ? (
            <p role="status" aria-live="polite" className="m-0 text-sm font-medium" style={{ color: 'var(--p-action)' }}>
              {hotFeedback}
            </p>
          ) : null}
        </form>
      </div>

      {/* CMS: Promos & Social Posts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Промо та акції
          </h2>
          <form onSubmit={handleAddPromo} className="flex flex-col gap-3">
            <input
              aria-label="Назва акції"
              className="ws-input"
              placeholder="Назва акції"
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              required
            />
            <textarea
              aria-label="Короткі умови акції"
              className="ws-textarea"
              style={{ minHeight: 72 }}
              placeholder="Короткі умови акції"
              value={promoDesc}
              onChange={(e) => setPromoDesc(e.target.value)}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                aria-label="Промокод"
                className="ws-input"
                placeholder="Промокод"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
              />
              <input
                aria-label="Бейдж знижки"
                className="ws-input"
                placeholder="Бейдж (-15%)"
                value={promoDiscountLabel}
                onChange={(e) => setPromoDiscountLabel(e.target.value)}
              />
              <input
                aria-label="Діє до (РРРР-ММ-ДД)"
                className="ws-input"
                placeholder="Діє до (РРРР-ММ-ДД)"
                value={promoUntil}
                onChange={(e) => setPromoUntil(e.target.value)}
              />
            </div>
            <button type="submit" className="ws-btn ws-btn--secondary">
              Опублікувати акцію
            </button>
          </form>

          <div className="flex flex-col gap-2">
            {state.promotions.map((p) => (
              <div key={p.id} className="ws-card flex items-center justify-between gap-3">
                <div>
                  <p className="m-0 font-medium">{p.title}</p>
                  <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                    Код: {p.promoCode} · {p.discountLabel} · до {p.validUntil}
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={p.isActive}
                  className={`ws-chip ${p.isActive ? 'ws-chip--active' : ''}`}
                  onClick={() => togglePromotion(p.id)}
                >
                  {p.isActive ? 'Активна' : 'Прихована'}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Останні пости соцмереж
          </h2>
          <form onSubmit={handleAddSocial} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                aria-label="Платформа соцмережі"
                className="ws-select"
                value={socialPlatform}
                onChange={(e) => setSocialPlatform(e.target.value as SocialPostItem['platform'])}
              >
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="youtube">YouTube</option>
                <option value="facebook">Facebook</option>
              </select>
              <input
                aria-label="Посилання на пост або відео"
                type="url"
                className="ws-input sm:col-span-2"
                placeholder="Посилання на пост або відео"
                value={socialUrl}
                onChange={(e) => setSocialUrl(e.target.value)}
                required
              />
            </div>
            <input
              aria-label="Короткий заголовок поста"
              className="ws-input"
              placeholder="Короткий заголовок поста"
              value={socialTitle}
              onChange={(e) => setSocialTitle(e.target.value)}
              required
            />
            <input
              aria-label="Посилання на обкладинку (опціонально)"
              type="url"
              className="ws-input"
              placeholder="Посилання на обкладинку (опціонально)"
              value={socialCoverUrl}
              onChange={(e) => setSocialCoverUrl(e.target.value)}
            />
            <button type="submit" className="ws-btn ws-btn--secondary">
              Додати пост на сайт
            </button>
          </form>

          <SocialPostsFeed
            posts={state.socialPosts}
            embedded
            onDelete={removeSocialPost}
          />
        </section>
      </div>
    </AppShell>
  );
}
