'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { SALON_CONFIG } from '@/config/salon.config';
import { applyDiscount, getAvailableSlots, getLoyaltyDiscountPercent } from '@/lib/domain/booking';
import { useSalon } from '@/lib/store/salon-context';
import type { PaymentProviderId, WaitlistEntry } from '@/types/domain';

function todayIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function BookingContent() {
  const searchParams = useSearchParams();
  const { state, activeClient, createBooking, joinWaitlist, createGiftCertificate } = useSalon();

  const initialMasterId = searchParams.get('master') || activeClient.preferredMasterId || SALON_CONFIG.masters[0].id;
  const initialMaster = SALON_CONFIG.masters.find((m) => m.id === initialMasterId) ?? SALON_CONFIG.masters[0];
  const initialServiceId = searchParams.get('service') || SALON_CONFIG.services[0].id;
  const initialWorkId = searchParams.get('work') || '';

  const [branchId, setBranchId] = useState(initialMaster.branchId);
  const [masterId, setMasterId] = useState(initialMaster.id);
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [date, setDate] = useState(todayIso(0));
  const [selectedTime, setSelectedTime] = useState('');
  const [clientName, setClientName] = useState(activeClient.fullName);
  const [clientContact, setClientContact] = useState(activeClient.email || activeClient.phone || '');
  const [clientComment, setClientComment] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Waitlist state
  const [waitlistWindow, setWaitlistWindow] = useState<WaitlistEntry['timeWindow']>('evening');
  const [waitlistDone, setWaitlistDone] = useState(false);

  // Gift certificate state
  const [certRecipient, setCertRecipient] = useState('');
  const [certAmount, setCertAmount] = useState(1000);
  const [certProvider, setCertProvider] = useState<PaymentProviderId>('pay_at_salon');
  const [createdCertCode, setCreatedCertCode] = useState('');

  const branchMasters = useMemo(
    () => SALON_CONFIG.masters.filter((m) => m.branchId === branchId),
    [branchId]
  );

  const selectedMaster =
    branchMasters.find((m) => m.id === masterId) ?? branchMasters[0] ?? SALON_CONFIG.masters[0];
  const selectedService =
    SALON_CONFIG.services.find((s) => s.id === serviceId) ?? SALON_CONFIG.services[0];
  const referencedWork = SALON_CONFIG.galleryWorks.find((w) => w.id === initialWorkId);

  const slots = useMemo(
    () =>
      getAvailableSlots(selectedMaster, state.appointments, date, selectedService.durationMin, 30),
    [selectedMaster, state.appointments, date, selectedService.durationMin]
  );

  const isSixthVisit =
    (activeClient.visitsCount + 1) % SALON_CONFIG.loyaltyRules.freeOrHalfOffEveryNthVisit === 0;
  const discountPercent = isSixthVisit ? 50 : getLoyaltyDiscountPercent(activeClient.loyaltyTier);
  const finalPrice = applyDiscount(selectedService.priceUah, discountPercent);

  const handleBranchChange = (nextBranchId: string) => {
    setBranchId(nextBranchId);
    const firstMaster = SALON_CONFIG.masters.find((m) => m.branchId === nextBranchId);
    if (firstMaster) setMasterId(firstMaster.id);
    setSelectedTime('');
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!selectedTime) {
      setErrorMessage('Оберіть вільну годину зі списку нижче.');
      return;
    }
    if (clientName.trim().length < 2 || clientContact.trim().length < 5) {
      setErrorMessage('Вкажіть ваше імʼя та контакт (телефон або електронну пошту).');
      return;
    }

    setSubmitting(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      const apiRes = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName,
          clientContact,
          branchId,
          masterId: selectedMaster.id,
          serviceId: selectedService.id,
          date,
          startTime: selectedTime,
          clientComment,
        }),
        signal: controller.signal,
      });
      if (!apiRes.ok) {
        const body = (await apiRes.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(body.error || 'Не вдалося надіслати заявку.');
        return;
      }

      const appt = createBooking({
        branchId,
        masterId: selectedMaster.id,
        serviceId: selectedService.id,
        date,
        startTime: selectedTime,
        clientName,
        clientContact,
        clientComment,
        referenceWorkId: referencedWork?.id,
      });

      setSelectedTime('');
      setClientComment('');
      setStatusMessage(
        appt.status === 'confirmed'
          ? `Запис на ${appt.date} о ${appt.startTime} автоматично підтверджено для постійного клієнта.`
          : `Заявку на ${appt.date} о ${appt.startTime} створено. Адміністратор побачить її у панелі та надішле підтвердження.`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage('Час очікування відповіді сервера вичерпано. Спробуйте ще раз.');
      } else {
        setErrorMessage(
          'Не вдалося зʼєднатися із сервером запису. Оновіть сторінку та спробуйте ще раз.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSubmitting(false);
    }
  };

  const handleWaitlist = () => {
    joinWaitlist({
      branchId,
      masterId: selectedMaster.id,
      desiredDate: date,
      timeWindow: waitlistWindow,
    });
    setWaitlistDone(true);
  };

  const handleCreateCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certRecipient.trim()) return;
    const cert = createGiftCertificate({
      purchaserName: clientName || activeClient.fullName,
      recipientName: certRecipient.trim(),
      amountUah: certAmount,
      paymentProvider: certProvider,
    });
    setCreatedCertCode(cert.code);
    setCertRecipient('');
  };

  return (
    <AppShell
      title="Онлайн-запис та вільні години"
      subtitle="Оберіть філію, послугу та майстра. Заявка одразу потрапляє до адміністратора, а підтвердження приходить сповіщенням у кабінет."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleBookingSubmit} className="lg:col-span-8 ws-panel flex flex-col gap-6">
          {referencedWork ? (
            <div className="ws-card flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--p-action)' }}>
                  Референс із галереї «До / Після»
                </p>
                <p className="m-0 font-medium">{referencedWork.title}</p>
                <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                  {referencedWork.formulaSummary}
                </p>
              </div>
              <span className="ws-badge ws-badge--accent">Прикріплено до заявки</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="ws-label" htmlFor="bk-branch">
                Філія
              </label>
              <select
                id="bk-branch"
                className="ws-select"
                value={branchId}
                onChange={(e) => handleBranchChange(e.target.value)}
              >
                {SALON_CONFIG.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.street})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="ws-label" htmlFor="bk-master">
                Майстер
              </label>
              <select
                id="bk-master"
                className="ws-select"
                value={selectedMaster.id}
                onChange={(e) => {
                  setMasterId(e.target.value);
                  setSelectedTime('');
                }}
              >
                {branchMasters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName} — {m.roleTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="ws-label" htmlFor="bk-service">
                Послуга
              </label>
              <select
                id="bk-service"
                className="ws-select"
                value={serviceId}
                onChange={(e) => {
                  setServiceId(e.target.value);
                  setSelectedTime('');
                }}
              >
                {SALON_CONFIG.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.durationMin} хв · {s.priceUah} грн)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="ws-label" htmlFor="bk-date">
                Дата візиту
              </label>
              <select
                id="bk-date"
                className="ws-select"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedTime('');
                  setWaitlistDone(false);
                }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((offset) => {
                  const iso = todayIso(offset);
                  const label =
                    offset === 0 ? `Сьогодні (${iso})` : offset === 1 ? `Завтра (${iso})` : iso;
                  return (
                    <option key={iso} value={iso}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <p className="ws-label m-0">
                Вільні години ({selectedMaster.displayName})
              </p>
              <span className="text-xs" style={{ color: 'var(--p-muted)' }}>
                Доступно: {slots.filter((s) => s.available).length} із {slots.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Вільний час">
              {slots.map((slot) => (
                <button
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.available}
                  aria-pressed={selectedTime === slot.startTime}
                  onClick={() => {
                    setSelectedTime(slot.startTime);
                    setErrorMessage('');
                  }}
                  className={`ws-chip ${selectedTime === slot.startTime ? 'ws-chip--active' : ''}`}
                  style={!slot.available ? { opacity: 0.35, cursor: 'not-allowed', textDecoration: 'line-through' } : undefined}
                >
                  {slot.startTime}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="ws-label" htmlFor="bk-name">
                Ваше імʼя
              </label>
              <input
                id="bk-name"
                type="text"
                autoComplete="name"
                className="ws-input"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="ws-label" htmlFor="bk-contact">
                Телефон або електронна пошта
              </label>
              <input
                id="bk-contact"
                type="text"
                autoComplete="email"
                className="ws-input"
                value={clientContact}
                onChange={(e) => setClientContact(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="ws-label" htmlFor="bk-comment">
              Коментар до запису (ваш Паспорт зачіски підтягнеться автоматично)
            </label>
            <textarea
              id="bk-comment"
              className="ws-textarea"
              value={clientComment}
              onChange={(e) => setClientComment(e.target.value)}
              placeholder="Наприклад: хочу освіжити скроні, без змін зверху"
            />
          </div>

          <div className="ws-card flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                {isSixthVisit
                  ? 'Спрацювала знижка -50% на 6-й візит постійного клієнта'
                  : discountPercent > 0
                    ? `Знижка постійного клієнта: -${discountPercent}%`
                    : 'Оплата на місці в салоні'}
              </p>
              <p className="m-0 text-xl font-medium">
                {finalPrice} грн{' '}
                {discountPercent > 0 ? (
                  <span className="text-sm line-through" style={{ color: 'var(--p-muted)' }}>
                    {selectedService.priceUah} грн
                  </span>
                ) : null}
              </p>
            </div>
            <button type="submit" className="ws-btn ws-btn--primary" disabled={submitting}>
              {submitting ? 'Надсилаємо...' : 'Надіслати заявку на запис'}
            </button>
          </div>

          {errorMessage ? (
            <p role="alert" className="m-0 text-sm" style={{ color: '#8f261e' }}>
              {errorMessage}
            </p>
          ) : null}

          {statusMessage ? (
            <div className="ws-card" role="status" aria-live="polite" style={{ borderColor: 'var(--p-action)' }}>
              <p className="m-0 font-medium">{statusMessage}</p>
              <div className="flex flex-wrap gap-4 mt-3">
                <Link className="link" href="/cabinet">
                  Відкрити кабінет клієнта
                </Link>
                <Link className="link" href="/admin">
                  Перевірити заявку в адмінці
                </Link>
              </div>
            </div>
          ) : null}
        </form>

        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="ws-panel flex flex-col gap-4">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
              Лист очікування (Waitlist)
            </h2>
            <p className="m-0 text-sm" style={{ color: 'var(--p-muted)', lineHeight: 1.55 }}>
              Немає зручної години? Станьте в чергу — отримаєте першочергове сповіщення про «Гаряче
              вікно -15%», щойно хтось скасує візит.
            </p>
            <div>
              <label className="ws-label" htmlFor="wl-window">
                Зручний час доби
              </label>
              <select
                id="wl-window"
                className="ws-select"
                value={waitlistWindow}
                onChange={(e) => setWaitlistWindow(e.target.value as WaitlistEntry['timeWindow'])}
              >
                <option value="morning">Ранок (09:00–12:00)</option>
                <option value="afternoon">День (12:00–17:00)</option>
                <option value="evening">Вечір (17:00–20:30)</option>
                <option value="any">Будь-яка година</option>
              </select>
            </div>
            <button type="button" className="ws-btn ws-btn--secondary" onClick={handleWaitlist}>
              Стати в лист очікування на {date}
            </button>
            {waitlistDone ? (
              <p role="status" aria-live="polite" className="m-0 text-sm" style={{ color: 'var(--p-action)' }}>
                Ви в пріоритеті №1 на {date} для {selectedMaster.displayName}.
              </p>
            ) : null}
          </div>

          <form onSubmit={handleCreateCert} className="ws-panel flex flex-col gap-4">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
              Подарунковий сертифікат
            </h2>
            <p className="m-0 text-sm" style={{ color: 'var(--p-muted)', lineHeight: 1.55 }}>
              Електронний сертифікат із унікальним кодом. Оплата в салоні або через український
              еквайринг.
            </p>
            <div>
              <label className="ws-label" htmlFor="cert-recipient">
                Імʼя отримувача
              </label>
              <input
                id="cert-recipient"
                className="ws-input"
                value={certRecipient}
                onChange={(e) => setCertRecipient(e.target.value)}
                placeholder="Наприклад: Богдан"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="ws-label" htmlFor="cert-amount">
                  Номінал
                </label>
                <select
                  id="cert-amount"
                  className="ws-select"
                  value={certAmount}
                  onChange={(e) => setCertAmount(Number(e.target.value))}
                >
                  <option value={750}>750 грн</option>
                  <option value={1000}>1 000 грн</option>
                  <option value={1500}>1 500 грн</option>
                  <option value={2500}>2 500 грн</option>
                </select>
              </div>
              <div>
                <label className="ws-label" htmlFor="cert-pay">
                  Спосіб оплати
                </label>
                <select
                  id="cert-pay"
                  className="ws-select"
                  value={certProvider}
                  onChange={(e) => setCertProvider(e.target.value as PaymentProviderId)}
                >
                  <option value="pay_at_salon">У салоні</option>
                  <option value="monobank">Monobank</option>
                  <option value="liqpay">LiqPay</option>
                  <option value="wayforpay">WayForPay</option>
                </select>
              </div>
            </div>
            <button type="submit" className="ws-btn ws-btn--secondary">
              Оформити сертифікат
            </button>
            {createdCertCode ? (
              <div className="ws-card" role="status" aria-live="polite">
                <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                  Код електронного сертифіката
                </p>
                <p className="m-0 text-lg font-medium">{createdCertCode}</p>
              </div>
            ) : null}
          </form>
        </aside>
      </div>
    </AppShell>
  );
}

export default function BookPage() {
  return (
    <Suspense
      fallback={
        <div className="ws-page">
          <div className="ws-container">Завантаження розкладу...</div>
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  );
}
