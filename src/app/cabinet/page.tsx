'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { ReferencePhotoPicker } from '@/components/ReferencePhotoPicker';
import { SALON_CONFIG } from '@/config/salon.config';
import { calculateDaysUntilNextCut } from '@/lib/domain/booking';
import { buildTelegramConnectLink } from '@/lib/notifications/adapter';
import { useSalon } from '@/lib/store/salon-context';
import type { ComfortMode } from '@/types/domain';

const TIER_LABEL = {
  newcomer: 'Новачок',
  regular: 'Постійний клієнт (-5%)',
  vip: 'VIP-клієнт (-10% + пріоритет)',
} as const;

export default function CabinetPage() {
  const {
    state,
    activeClient,
    signInQuick,
    switchDemoClient,
    updateClientPrefs,
    savePassport,
    repeatLastBooking,
    updateAppointmentStatus,
    claimHotSlot,
    reserveCareRecipe,
    submitSmartReview,
  } = useSalon();

  // Quick 2-field cabinet creation
  const [quickName, setQuickName] = useState('');
  const [quickContact, setQuickContact] = useState('');
  const [quickBranch, setQuickBranch] = useState(SALON_CONFIG.branches[0].id);
  const [quickNotice, setQuickNotice] = useState('');

  // Haircut Passport local edit state synced with activeClient
  const currentPassport = state.passports[activeClient.id];
  const [styleChips, setStyleChips] = useState<string[]>(currentPassport?.styleChips ?? []);
  const [comfortMode, setComfortMode] = useState<ComfortMode>(
    currentPassport?.comfortMode ?? 'depends'
  );
  const [favoriteDrink, setFavoriteDrink] = useState(
    currentPassport?.favoriteDrink ?? 'Вода без газу'
  );
  const [clientNotes, setClientNotes] = useState(currentPassport?.clientNotes ?? '');
  const [referencePhotoUrl, setReferencePhotoUrl] = useState(
    currentPassport?.referencePhotoUrl ?? ''
  );
  const [passportSaved, setPassportSaved] = useState(false);

  // Hot slot claim feedback
  const [hotSlotMessage, setHotSlotMessage] = useState('');

  // Repeat booking feedback
  const [repeatMessage, setRepeatMessage] = useState('');

  // Smart Review form
  const [reviewMasterId, setReviewMasterId] = useState(activeClient.preferredMasterId);
  const [reviewRating, setReviewRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState<{
    text: string;
    isAlert: boolean;
    showGoogleLink: boolean;
  } | null>(null);

  useEffect(() => {
    const p = state.passports[activeClient.id];
    setStyleChips(p?.styleChips ?? []);
    setComfortMode(p?.comfortMode ?? 'depends');
    setFavoriteDrink(p?.favoriteDrink ?? 'Вода без газу');
    setClientNotes(p?.clientNotes ?? '');
    setReferencePhotoUrl(p?.referencePhotoUrl ?? '');
    setReviewMasterId(activeClient.preferredMasterId);
    setPassportSaved(false);
  }, [activeClient.id, activeClient.preferredMasterId, state.passports]);

  const myAppointments = useMemo(
    () => state.appointments.filter((a) => a.clientId === activeClient.id),
    [state.appointments, activeClient.id]
  );

  const visibleMasterNotes = useMemo(
    () =>
      state.masterNotes.filter(
        (n) => n.clientId === activeClient.id && n.isVisibleToClient
      ),
    [state.masterNotes, activeClient.id]
  );

  const myCareRecipes = useMemo(
    () => state.careRecipes.filter((r) => r.clientId === activeClient.id),
    [state.careRecipes, activeClient.id]
  );

  const myNotifications = useMemo(
    () => state.notifications.filter((n) => n.recipientId === activeClient.id).slice(0, 6),
    [state.notifications, activeClient.id]
  );

  const openHotSlots = useMemo(
    () => state.hotSlots.filter((h) => h.status === 'open'),
    [state.hotSlots]
  );

  const daysUntilNextCut = calculateDaysUntilNextCut(
    activeClient.lastVisitAt,
    activeClient.avgVisitCycleDays
  );

  const visitsToHalfOff =
    SALON_CONFIG.loyaltyRules.freeOrHalfOffEveryNthVisit -
    (activeClient.visitsCount % SALON_CONFIG.loyaltyRules.freeOrHalfOffEveryNthVisit);

  const preferredBranch =
    SALON_CONFIG.branches.find((b) => b.id === activeClient.preferredBranchId) ??
    SALON_CONFIG.branches[0];

  const handleToggleChip = (chip: string) => {
    setStyleChips((prev) =>
      prev.includes(chip) ? prev.filter((item) => item !== chip) : [...prev, chip]
    );
    setPassportSaved(false);
  };

  const handleSavePassport = (e: React.FormEvent) => {
    e.preventDefault();
    savePassport({
      clientId: activeClient.id,
      styleChips,
      comfortMode,
      favoriteDrink,
      clientNotes,
      referencePhotoUrl,
    });
    setPassportSaved(true);
  };

  const handleQuickSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickName.trim().length < 2 || quickContact.trim().length < 5) return;
    const created = signInQuick(quickName, quickContact, quickBranch);
    setQuickNotice(`Кабінет активовано для ${created.fullName}. Паролі не потрібні.`);
    setQuickName('');
    setQuickContact('');
  };

  const handleRepeatLast = () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const created = repeatLastBooking(tomorrow, '11:00');
    if (created) {
      setRepeatMessage(
        `Повторний запис на ${created.date} о ${created.startTime} створено (${created.status === 'confirmed' ? 'автопідтверджено' : 'очікує підтвердження'}).`
      );
    }
  };

  const handleClaimHotSlot = (offerId: string) => {
    const res = claimHotSlot(offerId);
    setHotSlotMessage(res.message);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    const { routing } = submitSmartReview({
      masterId: reviewMasterId,
      rating: reviewRating,
      comment: reviewComment,
    });
    setReviewComment('');
    if (routing.publishPublicly) {
      setReviewFeedback({
        text: `Дякуємо за оцінку ${reviewRating}★. Відгук опубліковано на сайті, а на рахунок нараховано +${routing.bonusPointsAwarded} бонусів.`,
        isAlert: false,
        showGoogleLink: true,
      });
    } else {
      setReviewFeedback({
        text: 'Дякуємо за чесний зворотний звʼязок. Ваше звернення миттєво передано приватно керівнику філії для швидкого вирішення.',
        isAlert: true,
        showGoogleLink: false,
      });
    }
  };

  return (
    <AppShell
      title="Кабінет клієнта"
      subtitle="Ваш Паспорт зачіски, гарячі вікна зі знижкою -15%, історія формул майстрів, персональний догляд та програма лояльності."
    >
      {/* Top Bar: Quick 2-field Cabinet Creation + Demo Profile Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <form onSubmit={handleQuickSignIn} className="lg:col-span-7 ws-panel flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
              Швидкий вхід або створення кабінету за 2 полями
            </h2>
            <span className="ws-badge">Без паролів</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="ws-label" htmlFor="q-name">
                Імʼя
              </label>
              <input
                id="q-name"
                autoComplete="name"
                className="ws-input"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="Тарас"
                required
              />
            </div>
            <div>
              <label className="ws-label" htmlFor="q-contact">
                Телефон або Email
              </label>
              <input
                id="q-contact"
                autoComplete="email"
                className="ws-input"
                value={quickContact}
                onChange={(e) => setQuickContact(e.target.value)}
                placeholder="name@tarven.example"
                required
              />
            </div>
            <div>
              <label className="ws-label" htmlFor="q-branch">
                Ближча філія
              </label>
              <select
                id="q-branch"
                className="ws-select"
                value={quickBranch}
                onChange={(e) => setQuickBranch(e.target.value)}
              >
                {SALON_CONFIG.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="submit" className="ws-btn ws-btn--primary">
              Увійти / Створити кабінет
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs" style={{ color: 'var(--p-muted)' }}>
                Демо-профілі:
              </span>
              {state.clients.slice(0, 3).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === activeClient.id}
                  onClick={() => switchDemoClient(c.id)}
                  className={`ws-chip ${c.id === activeClient.id ? 'ws-chip--active' : ''}`}
                  style={{ minHeight: 40, padding: '4px 12px', fontSize: 13 }}
                >
                  {c.fullName.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
          {quickNotice ? (
            <p role="status" aria-live="polite" className="m-0 text-sm" style={{ color: 'var(--p-action)' }}>
              {quickNotice}
            </p>
          ) : null}
        </form>

        {/* Loyalty & Retention Summary */}
        <div className="lg:col-span-5 ws-panel flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="m-0 text-xs font-medium" style={{ color: 'var(--p-muted)' }}>
                Статус постійного клієнта
              </p>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 400, margin: '4px 0 0' }}>
                {TIER_LABEL[activeClient.loyaltyTier]}
              </h2>
            </div>
            <span className="ws-badge ws-badge--accent">{activeClient.bonusPoints} балів</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="ws-card" style={{ padding: 14 }}>
              <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                Візитів у Тарвен
              </p>
              <p className="m-0 text-xl font-medium">
                {activeClient.visitsCount}{' '}
                <span className="text-xs font-normal" style={{ color: 'var(--p-muted)' }}>
                  (до -50%: {visitsToHalfOff})
                </span>
              </p>
            </div>
            <div className="ws-card" style={{ padding: 14 }}>
              <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                Цикл стрижки ({activeClient.avgVisitCycleDays} дн.)
              </p>
              <p className="m-0 text-base font-medium">
                {daysUntilNextCut === null
                  ? 'Перший запис'
                  : daysUntilNextCut <= 3
                    ? `Час оновити (${Math.max(daysUntilNextCut, 0)} дн.)`
                    : `Через ${daysUntilNextCut} дн.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="ws-btn ws-btn--primary" onClick={handleRepeatLast}>
              Повторити останній запис в 1 клік
            </button>
            <span className="text-xs" style={{ color: 'var(--p-muted)' }}>
              Промокод другу -15%: <strong>{activeClient.referralCode}</strong>
            </span>
          </div>
          {repeatMessage ? (
            <p role="status" aria-live="polite" className="m-0 text-sm" style={{ color: 'var(--p-action)' }}>
              {repeatMessage}
            </p>
          ) : null}
        </div>
      </div>

      {/* Hot Slots (-15%) Live Banner */}
      <section className="ws-panel mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 400, margin: 0 }}>
              Гарячі вікна зі знижкою -15%
            </h2>
            <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
              Коли хтось скасовує візит, слот одразу пропонується клієнтам поруч із філією. Хто
              перший натисне — того й година.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={activeClient.isNearbyBranch}
              onClick={() => updateClientPrefs({ isNearbyBranch: !activeClient.isNearbyBranch })}
              className={`ws-chip ${activeClient.isNearbyBranch ? 'ws-chip--active' : ''}`}
            >
              {activeClient.isNearbyBranch ? '✓ ' : ''}Живу/працюю поруч ({preferredBranch.district})
            </button>
            <button
              type="button"
              aria-pressed={activeClient.hotSlotsOptIn}
              onClick={() => updateClientPrefs({ hotSlotsOptIn: !activeClient.hotSlotsOptIn })}
              className={`ws-chip ${activeClient.hotSlotsOptIn ? 'ws-chip--active' : ''}`}
            >
              {activeClient.hotSlotsOptIn ? '✓ ' : ''}Отримувати гарячі вікна
            </button>
            <a
              href={buildTelegramConnectLink(activeClient.id)}
              target="_blank"
              rel="noreferrer"
              className="ws-btn ws-btn--secondary"
              style={{ minHeight: 40, fontSize: 14 }}
            >
              {activeClient.telegramConnected ? 'Telegram підключено' : 'Підключити Telegram-бота'}
            </a>
          </div>
        </div>

        {openHotSlots.length === 0 ? (
          <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
            Зараз вільних гарячих вікон немає. Спробуйте скасувати запис нижче і запустити вікно в{' '}
            <Link className="link" href="/admin">
              адмін-панелі
            </Link>
            .
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {openHotSlots.map((slot) => {
              const master = SALON_CONFIG.masters.find((m) => m.id === slot.masterId);
              const branch = SALON_CONFIG.branches.find((b) => b.id === slot.branchId);
              const service = SALON_CONFIG.services.find((s) => s.id === slot.serviceId);
              return (
                <div
                  key={slot.id}
                  className="ws-card flex flex-wrap items-center justify-between gap-4"
                  style={{ borderColor: 'var(--p-action)' }}
                >
                  <div>
                    <span className="ws-badge ws-badge--accent mb-2">-{slot.discountPercent}% сьогодні</span>
                    <p className="m-0 font-medium text-lg">
                      {slot.date} о {slot.startTime} — {master?.displayName}
                    </p>
                    <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                      {branch?.name} · {service?.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ws-btn ws-btn--primary"
                    onClick={() => handleClaimHotSlot(slot.id)}
                  >
                    Забрати вікно
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {hotSlotMessage ? (
          <p role="status" aria-live="polite" className="mt-3 mb-0 text-sm font-medium" style={{ color: 'var(--p-action)' }}>
            {hotSlotMessage}
          </p>
        ) : null}
      </section>

      {/* Main 2-column grid: Haircut Passport + Appointments / Care Recipe / Smart Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Haircut Passport */}
        <form onSubmit={handleSavePassport} className="lg:col-span-7 ws-panel flex flex-col gap-5">
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 400, margin: '0 0 6px' }}>
              Паспорт зачіски
            </h2>
            <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
              Заповніть один раз — майстер бачить усі нюанси перед початком стрижки і не перепитує
              одне й те саме щоразу.
            </p>
          </div>

          <div>
            <p className="ws-label">Ключові нюанси стрижки</p>
            <div className="flex flex-wrap gap-2">
              {SALON_CONFIG.styleChips.map((chip) => {
                const active = styleChips.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleChip(chip)}
                    className={`ws-chip ${active ? 'ws-chip--active' : ''}`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="ws-label" htmlFor="p-comfort">
                Режим комфорту в кріслі
              </label>
              <select
                id="p-comfort"
                className="ws-select"
                value={comfortMode}
                onChange={(e) => {
                  setComfortMode(e.target.value as ComfortMode);
                  setPassportSaved(false);
                }}
              >
                {SALON_CONFIG.comfortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="ws-label" htmlFor="p-drink">
                Улюблений напій
              </label>
              <select
                id="p-drink"
                className="ws-select"
                value={favoriteDrink}
                onChange={(e) => {
                  setFavoriteDrink(e.target.value);
                  setPassportSaved(false);
                }}
              >
                {SALON_CONFIG.drinkOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="ws-label" htmlFor="p-notes">
              Ваші особисті нотатки для майстра
            </label>
            <textarea
              id="p-notes"
              className="ws-textarea"
              value={clientNotes}
              onChange={(e) => {
                setClientNotes(e.target.value);
                setPassportSaved(false);
              }}
              placeholder="Наприклад: чутлива шкіра на шиї, вихор зліва, не використовувати лак..."
            />
          </div>

          <ReferencePhotoPicker
            value={referencePhotoUrl}
            onChange={(nextUrl) => {
              setReferencePhotoUrl(nextUrl);
              setPassportSaved(false);
            }}
          />

          <div className="flex items-center gap-4">
            <button type="submit" className="ws-btn ws-btn--primary">
              Зберегти паспорт зачіски
            </button>
            {passportSaved ? (
              <span role="status" aria-live="polite" className="text-sm font-medium" style={{ color: 'var(--p-action)' }}>
                Збережено — майстер бачить оновлену картку
              </span>
            ) : null}
          </div>

          {/* Visible Master Technical Notes */}
          <div style={{ borderTop: '1px solid rgba(34, 38, 31, 0.14)', paddingTop: 20 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 400, margin: '0 0 12px' }}>
              Технічні формули від ваших майстрів
            </h3>
            {visibleMasterNotes.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                Після першого візиту майстер додасть сюди насадки, формулу фарби та особливості
                росту волосся.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {visibleMasterNotes.map((note) => {
                  const master = SALON_CONFIG.masters.find((m) => m.id === note.masterId);
                  return (
                    <div key={note.id} className="ws-card">
                      <p className="m-0 text-xs font-medium" style={{ color: 'var(--p-action)' }}>
                        {master?.displayName}
                      </p>
                      {note.guardSizes ? (
                        <p className="mt-1 mb-1 text-sm">
                          <strong>Насадки / форма:</strong> {note.guardSizes}
                        </p>
                      ) : null}
                      {note.dyeFormula ? (
                        <p className="mt-1 mb-1 text-sm">
                          <strong>Формула фарби:</strong> {note.dyeFormula}
                        </p>
                      ) : null}
                      {note.hairGrowthNotes ? (
                        <p className="mt-1 mb-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                          {note.hairGrowthNotes}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </form>

        {/* Right column: Appointments + Care Recipe + Smart Review + Notifications */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Appointments (Anti-NoShow 1-click cancel/confirm) */}
          <div className="ws-panel flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
                Мої записи
              </h2>
              <Link className="link text-sm" href="/book">
                Новий запис
              </Link>
            </div>
            {myAppointments.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                Поки немає активних записів.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {myAppointments.map((appt) => {
                  const master = SALON_CONFIG.masters.find((m) => m.id === appt.masterId);
                  const service = SALON_CONFIG.services.find((s) => s.id === appt.serviceId);
                  return (
                    <div key={appt.id} className="ws-card flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">
                          {appt.date} · {appt.startTime}
                        </span>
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
                          {appt.status === 'confirmed'
                            ? 'Підтверджено'
                            : appt.status === 'pending'
                              ? 'Очікує адміна'
                              : appt.status === 'completed'
                                ? 'Завершено'
                                : 'Скасовано'}
                        </span>
                      </div>
                      <p className="m-0 text-sm">
                        {service?.name} — {master?.displayName}
                      </p>
                      <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                        {appt.priceUah} грн{' '}
                        {appt.discountPercent > 0 ? `(знижка -${appt.discountPercent}%)` : ''}
                      </p>
                      {appt.status === 'pending' || appt.status === 'confirmed' ? (
                        <div className="flex flex-wrap gap-2 mt-1">
                          <button
                            type="button"
                            className="ws-btn ws-btn--danger"
                            style={{ minHeight: 42, fontSize: 14, padding: '0 14px' }}
                            onClick={() => updateAppointmentStatus(appt.id, 'cancelled', 'client')}
                          >
                            Скасувати в 1 клік
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Personal Care Recipe */}
          <div className="ws-panel flex flex-col gap-3">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
              Персональний рецепт догляду
            </h2>
            {myCareRecipes.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                Після візиту майстер додасть сюди 1–2 засоби, що підходять саме вашому волоссю.
              </p>
            ) : (
              myCareRecipes.map((rec) => {
                const master = SALON_CONFIG.masters.find((m) => m.id === rec.masterId);
                return (
                  <div key={rec.id} className="ws-card flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <strong>{rec.productName}</strong>
                      <span>{rec.priceUah} грн</span>
                    </div>
                    <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                      {rec.usageInstructions}
                    </p>
                    <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                      Рекомендував(ла): {master?.displayName}
                    </p>
                    <button
                      type="button"
                      disabled={rec.reservedAtReception}
                      className="ws-btn ws-btn--secondary"
                      style={{ minHeight: 42, fontSize: 14 }}
                      onClick={() => reserveCareRecipe(rec.id)}
                    >
                      {rec.reservedAtReception
                        ? 'Заброньовано на рецепції'
                        : 'Відкласти на рецепції до візиту'}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Smart Post-Visit Review */}
          <form onSubmit={handleReviewSubmit} className="ws-panel flex flex-col gap-4">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
              Оцінити візит за 10 секунд
            </h2>
            <div>
              <label className="ws-label" htmlFor="rev-master">
                Майстер
              </label>
              <select
                id="rev-master"
                className="ws-select"
                value={reviewMasterId}
                onChange={(e) => setReviewMasterId(e.target.value)}
              >
                {SALON_CONFIG.masters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="ws-label">Оцінка (4–5★ на сайт + бонус; 1–3★ приватно власнику)</p>
              <div className="flex gap-2">
                {([1, 2, 3, 4, 5] as const).map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-pressed={reviewRating === star}
                    onClick={() => setReviewRating(star)}
                    className={`ws-chip ${reviewRating === star ? 'ws-chip--active' : ''}`}
                  >
                    {star}★
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="ws-label" htmlFor="rev-text">
                Ваш відгук
              </label>
              <textarea
                id="rev-text"
                className="ws-textarea"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Що сподобалося або що варто врахувати наступного разу?"
                required
              />
            </div>
            <button type="submit" className="ws-btn ws-btn--primary">
              Надіслати оцінку
            </button>
            {reviewFeedback ? (
              <div className="ws-card" role="status" aria-live="polite">
                <p className="m-0 text-sm">{reviewFeedback.text}</p>
                {reviewFeedback.showGoogleLink ? (
                  <a
                    className="link text-sm mt-2 inline-block"
                    href={preferredBranch.googleMapsReviewUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Продублювати відгук на карті
                  </a>
                ) : null}
              </div>
            ) : null}
          </form>

          {/* Notifications Log */}
          <div className="ws-panel flex flex-col gap-3">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 400, margin: 0 }}>
              Останні сповіщення
            </h2>
            {myNotifications.length === 0 ? (
              <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                Поки сповіщень немає.
              </p>
            ) : (
              myNotifications.map((n) => (
                <div key={n.id} className="ws-card" style={{ padding: 14 }}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm">{n.title}</strong>
                    <span className="ws-badge">{n.channel}</span>
                  </div>
                  <p className="mt-1 mb-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                    {n.body}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
