'use client';

import { useMemo, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { SALON_CONFIG } from '@/config/salon.config';
import { useSalon } from '@/lib/store/salon-context';

const COMFORT_TEXT = {
  chat: 'Любить поспілкуватися',
  quiet: 'Тиха стрижка (без зайвих розмов)',
  depends: 'За настроєм',
} as const;

export default function MasterPage() {
  const {
    state,
    addMasterNote,
    addCareRecipe,
    updateAppointmentStatus,
  } = useSalon();

  const [selectedMasterId, setSelectedMasterId] = useState(SALON_CONFIG.masters[0].id);
  const [selectedClientId, setSelectedClientId] = useState(state.clients[0]?.id ?? '');

  // 30-second technical note form
  const [guardSizes, setGuardSizes] = useState('');
  const [dyeFormula, setDyeFormula] = useState('');
  const [hairGrowthNotes, setHairGrowthNotes] = useState('');
  const [visibleToClient, setVisibleToClient] = useState(true);
  const [noteSaved, setNoteSaved] = useState(false);

  // Personal care recipe form
  const [productName, setProductName] = useState('');
  const [usageInstructions, setUsageInstructions] = useState('');
  const [productPrice, setProductPrice] = useState(540);
  const [recipeSaved, setRecipeSaved] = useState(false);

  const master =
    SALON_CONFIG.masters.find((m) => m.id === selectedMasterId) ?? SALON_CONFIG.masters[0];

  const masterAppointments = useMemo(
    () =>
      state.appointments.filter(
        (a) => a.masterId === master.id && a.status !== 'cancelled'
      ),
    [state.appointments, master.id]
  );

  const selectedClient =
    state.clients.find((c) => c.id === selectedClientId) ?? state.clients[0];
  const passport = selectedClient ? state.passports[selectedClient.id] : undefined;
  const clientTechNotes = useMemo(
    () => state.masterNotes.filter((n) => n.clientId === selectedClient?.id),
    [state.masterNotes, selectedClient?.id]
  );

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || (!guardSizes.trim() && !dyeFormula.trim() && !hairGrowthNotes.trim())) {
      return;
    }
    addMasterNote({
      clientId: selectedClient.id,
      masterId: master.id,
      guardSizes: guardSizes.trim(),
      dyeFormula: dyeFormula.trim(),
      hairGrowthNotes: hairGrowthNotes.trim(),
      isVisibleToClient: visibleToClient,
    });
    setGuardSizes('');
    setDyeFormula('');
    setHairGrowthNotes('');
    setNoteSaved(true);
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !productName.trim() || !usageInstructions.trim()) return;
    addCareRecipe({
      clientId: selectedClient.id,
      masterId: master.id,
      productName: productName.trim(),
      usageInstructions: usageInstructions.trim(),
      priceUah: productPrice,
    });
    setProductName('');
    setUsageInstructions('');
    setRecipeSaved(true);
  };

  return (
    <AppShell
      title="Кабінет майстра"
      subtitle="Мобільний робочий екран: розклад на день, миттєвий доступ до Паспорта зачіски перед візитом та фіксація тех-формули за 30 секунд."
    >
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <span className="text-sm font-medium">Оберіть майстра:</span>
        {SALON_CONFIG.masters.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelectedMasterId(m.id)}
            className={`ws-chip ${m.id === master.id ? 'ws-chip--active' : ''}`}
          >
            {m.displayName}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Schedule Column */}
        <section className="lg:col-span-5 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Записи — {master.displayName}
          </h2>
          {masterAppointments.length === 0 ? (
            <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
              Немає активних записів для цього майстра.
            </p>
          ) : (
            masterAppointments.map((appt) => {
              const service = SALON_CONFIG.services.find((s) => s.id === appt.serviceId);
              const isSelected = appt.clientId === selectedClient?.id;
              return (
                <div
                  key={appt.id}
                  className="ws-card flex flex-col gap-2"
                  style={isSelected ? { borderColor: 'var(--p-action)', borderWidth: 2 } : undefined}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong>
                      {appt.date} · {appt.startTime}
                    </strong>
                    <span className="ws-badge">
                      {appt.status === 'confirmed'
                        ? 'Підтверджено'
                        : appt.status === 'completed'
                          ? 'Завершено'
                          : 'Заявка'}
                    </span>
                  </div>
                  <p className="m-0 font-medium">{appt.clientName}</p>
                  <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                    {service?.name} ({appt.durationMin} хв)
                  </p>
                  {appt.clientComment ? (
                    <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                      Коментар: «{appt.clientComment}»
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-2 mt-1">
                    <button
                      type="button"
                      className="ws-btn ws-btn--secondary"
                      style={{ minHeight: 36, fontSize: 13, padding: '0 12px' }}
                      onClick={() => {
                        setSelectedClientId(appt.clientId);
                        setNoteSaved(false);
                        setRecipeSaved(false);
                      }}
                    >
                      Відкрити паспорт
                    </button>
                    {appt.status === 'confirmed' ? (
                      <button
                        type="button"
                        className="ws-btn ws-btn--primary"
                        style={{ minHeight: 36, fontSize: 13, padding: '0 12px' }}
                        onClick={() => updateAppointmentStatus(appt.id, 'completed', 'master')}
                      >
                        Завершити візит
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Client Haircut Passport + 30-sec Note + Care Recipe */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          {selectedClient ? (
            <>
              <div className="ws-panel flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                      Паспорт зачіски клієнта
                    </p>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, margin: '2px 0 0' }}>
                      {selectedClient.fullName}
                    </h2>
                  </div>
                  <span className="ws-badge ws-badge--accent">
                    Візитів: {selectedClient.visitsCount}
                  </span>
                </div>

                {passport ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-2">
                      {passport.styleChips.length > 0 ? (
                        passport.styleChips.map((chip) => (
                          <span key={chip} className="ws-badge">
                            {chip}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm" style={{ color: 'var(--p-muted)' }}>
                          Клієнт ще не обрав чіпси побажань.
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="ws-card" style={{ padding: 14 }}>
                        <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                          Режим комфорту
                        </p>
                        <p className="m-0 font-medium">{COMFORT_TEXT[passport.comfortMode]}</p>
                      </div>
                      <div className="ws-card" style={{ padding: 14 }}>
                        <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                          Улюблений напій
                        </p>
                        <p className="m-0 font-medium">{passport.favoriteDrink}</p>
                      </div>
                    </div>

                    {passport.clientNotes ? (
                      <div className="ws-card">
                        <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                          Нотатка клієнта
                        </p>
                        <p className="mt-1 mb-0 text-sm">{passport.clientNotes}</p>
                      </div>
                    ) : null}

                    {passport.referencePhotoUrl ? (
                      <div className="ws-card flex flex-col sm:flex-row gap-3 items-start sm:items-center" style={{ padding: 14 }}>
                        <div
                          style={{
                            width: 132,
                            aspectRatio: '4 / 3',
                            overflow: 'hidden',
                            flexShrink: 0,
                            border: '1px solid rgba(34, 38, 31, 0.14)',
                          }}
                        >
                          <img
                            src={passport.referencePhotoUrl}
                            alt={`Фото-референс клієнта ${selectedClient.fullName}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        </div>
                        <div>
                          <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                            Фото-референс від клієнта
                          </p>
                          <p className="mt-1 mb-0 text-sm">
                            Збережено у Паспорті зачіски — орієнтир форми для цього візиту.
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div>
                  <p className="ws-label">Попередні тех-записи майстрів</p>
                  <div className="flex flex-col gap-2">
                    {clientTechNotes.map((n) => (
                      <div key={n.id} className="ws-card" style={{ padding: 14 }}>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <strong className="text-sm">
                            {SALON_CONFIG.masters.find((m) => m.id === n.masterId)?.displayName}
                          </strong>
                          <span className="ws-badge">
                            {n.isVisibleToClient ? 'Видно клієнту' : 'Лише для майстрів'}
                          </span>
                        </div>
                        {n.guardSizes ? <p className="m-0 text-sm">Насадки: {n.guardSizes}</p> : null}
                        {n.dyeFormula ? <p className="m-0 text-sm">Фарба: {n.dyeFormula}</p> : null}
                        {n.hairGrowthNotes ? (
                          <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                            {n.hairGrowthNotes}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 30-second technical note */}
              <form onSubmit={handleSaveNote} className="ws-panel flex flex-col gap-4">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
                  Додати тех-нотатку за 30 секунд
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="ws-label" htmlFor="mn-guards">
                      Насадки та перехід
                    </label>
                    <input
                      id="mn-guards"
                      className="ws-input"
                      value={guardSizes}
                      onChange={(e) => {
                        setGuardSizes(e.target.value);
                        setNoteSaved(false);
                      }}
                      placeholder="Напр.: 1.5–3 мм скроні, верх 4 см"
                    />
                  </div>
                  <div>
                    <label className="ws-label" htmlFor="mn-dye">
                      Формула фарби / тонування
                    </label>
                    <input
                      id="mn-dye"
                      className="ws-input"
                      value={dyeFormula}
                      onChange={(e) => {
                        setDyeFormula(e.target.value);
                        setNoteSaved(false);
                      }}
                      placeholder="Напр.: 6.1 + оксид 1.9%, 15 хв"
                    />
                  </div>
                </div>
                <div>
                  <label className="ws-label" htmlFor="mn-growth">
                    Особливості росту волосся / вихори / нотатка
                  </label>
                  <textarea
                    id="mn-growth"
                    className="ws-textarea"
                    value={hairGrowthNotes}
                    onChange={(e) => {
                      setHairGrowthNotes(e.target.value);
                      setNoteSaved(false);
                    }}
                    placeholder="Що важливо знати на наступний візит"
                  />
                </div>
                <label className="flex items-center gap-3 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleToClient}
                    onChange={(e) => setVisibleToClient(e.target.checked)}
                    style={{ width: 18, height: 18 }}
                  />
                  <span>Показувати цю тех-формулу клієнту в його кабінеті (зняти = лише майстрам)</span>
                </label>
                <div className="flex items-center gap-4">
                  <button type="submit" className="ws-btn ws-btn--primary">
                    Зберегти тех-нотатку
                  </button>
                  {noteSaved ? (
                    <span className="text-sm font-medium" style={{ color: 'var(--p-action)' }}>
                      Додано до картки клієнта
                    </span>
                  ) : null}
                </div>
              </form>

              {/* Assign Care Recipe */}
              <form onSubmit={handleSaveRecipe} className="ws-panel flex flex-col gap-4">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
                  Призначити «Рецепт догляду» в кабінет клієнта
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="ws-label" htmlFor="cr-name">
                      Засіб догляду або фарба
                    </label>
                    <input
                      id="cr-name"
                      className="ws-input"
                      value={productName}
                      onChange={(e) => {
                        setProductName(e.target.value);
                        setRecipeSaved(false);
                      }}
                      placeholder="Напр.: Спрей із морською сіллю 150 мл"
                      required
                    />
                  </div>
                  <div>
                    <label className="ws-label" htmlFor="cr-price">
                      Ціна (грн)
                    </label>
                    <input
                      id="cr-price"
                      type="number"
                      min={0}
                      className="ws-input"
                      value={productPrice}
                      onChange={(e) => setProductPrice(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div>
                  <label className="ws-label" htmlFor="cr-usage">
                    Як наносити вдома
                  </label>
                  <textarea
                    id="cr-usage"
                    className="ws-textarea"
                    value={usageInstructions}
                    onChange={(e) => {
                      setUsageInstructions(e.target.value);
                      setRecipeSaved(false);
                    }}
                    placeholder="2–3 натискання на вологе волосся перед сушкою феном"
                    required
                  />
                </div>
                <div className="flex items-center gap-4">
                  <button type="submit" className="ws-btn ws-btn--secondary">
                    Надіслати рецепт у кабінет
                  </button>
                  {recipeSaved ? (
                    <span className="text-sm font-medium" style={{ color: 'var(--p-action)' }}>
                      Рецепт додано — клієнт отримав сповіщення
                    </span>
                  ) : null}
                </div>
              </form>
            </>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
