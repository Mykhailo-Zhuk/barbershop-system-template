'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { SocialPostsFeed } from '@/components/SocialPostsFeed';
import { SALON_CONFIG } from '@/config/salon.config';
import { useSalon } from '@/lib/store/salon-context';
import type { GalleryWorkItem } from '@/types/domain';

type HairFilter = 'Усі' | GalleryWorkItem['hairType'];

export default function ExpertsPage() {
  const { state, activeClient, registerForMasterclass } = useSalon();

  // Interactive 3-step Service / Care Quiz
  const [quizHair, setQuizHair] = useState<'thin' | 'thick' | 'wavy' | 'beard'>('wavy');
  const [quizGoal, setQuizGoal] = useState<'shape' | 'color' | 'beard'>('shape');
  const [quizEffort, setQuizEffort] = useState<'minimal' | 'styled'>('minimal');

  // Gallery filter
  const [hairFilter, setHairFilter] = useState<HairFilter>('Усі');
  const [mcFeedback, setMcFeedback] = useState<Record<string, string>>({});

  const quizRecommendation = useMemo(() => {
    if (quizGoal === 'color') {
      return {
        master: SALON_CONFIG.masters[1],
        service: SALON_CONFIG.services.find((s) => s.id === 'srv-color-care') ?? SALON_CONFIG.services[0],
        guide: SALON_CONFIG.expertPosts[0],
        tip: 'Рекомендуємо безаміачне тонування з фіксацією формули оксиду у вашому Паспорті зачіски.',
      };
    }
    if (quizGoal === 'beard' || quizHair === 'beard') {
      return {
        master: SALON_CONFIG.masters[2],
        service: SALON_CONFIG.services.find((s) => s.id === 'srv-combo') ?? SALON_CONFIG.services[0],
        guide: SALON_CONFIG.expertPosts[2],
        tip: 'Комплекс із гарячим рушником та підбором 1 базового засобу під ваш тип шкіри.',
      };
    }
    return {
      master: SALON_CONFIG.masters[0],
      service:
        quizEffort === 'minimal'
          ? SALON_CONFIG.services.find((s) => s.id === 'srv-scissors-only') ?? SALON_CONFIG.services[0]
          : SALON_CONFIG.services[0],
      guide: SALON_CONFIG.expertPosts[1],
      tip: 'Стрижка прямим зрізом без надмірного філірування тримає форму 3–4 тижні без складної укладки.',
    };
  }, [quizHair, quizGoal, quizEffort]);

  const filteredGallery = useMemo(() => {
    if (hairFilter === 'Усі') return SALON_CONFIG.galleryWorks;
    return SALON_CONFIG.galleryWorks.filter((w) => w.hairType === hairFilter);
  }, [hairFilter]);

  const activePromotions = state.promotions.filter((p) => p.isActive);
  const publicReviews = state.reviews.filter((r) => r.isPublic);

  return (
    <AppShell
      title="Експерти, відеохаб та майстер-класи"
      subtitle="Досвід наших майстрів працює на вас ще до візиту: дивіться розбори засобів і фарб, проходьте підбір послуги, обирайте референс у галереї «До / Після» або записуйтеся на живі майстер-класи."
    >
      {/* Interactive 3-step Service & Care Finder Quiz */}
      <section className="ws-panel mb-8">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 400, margin: '0 0 16px' }}>
          Гід підбору послуги, майстра та догляду
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div>
              <p className="ws-label">1. Особливість волосся або запит</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['thin', 'Тонке волосся'],
                    ['thick', 'Густе волосся'],
                    ['wavy', 'Хвилясте / вихори'],
                    ['beard', 'Фокус на бороді'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={quizHair === val}
                    onClick={() => setQuizHair(val)}
                    className={`ws-chip ${quizHair === val ? 'ws-chip--active' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="ws-label">2. Головна мета візиту</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['shape', 'Форма, що довго тримається'],
                    ['color', 'Делікатне фарбування / тонування'],
                    ['beard', 'Стрижка + моделювання бороди'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={quizGoal === val}
                    onClick={() => setQuizGoal(val)}
                    className={`ws-chip ${quizGoal === val ? 'ws-chip--active' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="ws-label">3. Скільки часу готові витрачати на укладку щодня</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={quizEffort === 'minimal'}
                  onClick={() => setQuizEffort('minimal')}
                  className={`ws-chip ${quizEffort === 'minimal' ? 'ws-chip--active' : ''}`}
                >
                  До 2 хвилин (мінімум зусиль)
                </button>
                <button
                  type="button"
                  aria-pressed={quizEffort === 'styled'}
                  onClick={() => setQuizEffort('styled')}
                  className={`ws-chip ${quizEffort === 'styled' ? 'ws-chip--active' : ''}`}
                >
                  Люблю чітку укладку феном і глиною
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 ws-card flex flex-col gap-3" style={{ borderColor: 'var(--p-action)' }}>
            <span className="ws-badge ws-badge--accent self-start">Персональна рекомендація</span>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
              {quizRecommendation.service.name}
            </h3>
            <p className="m-0 text-sm" style={{ color: 'var(--p-muted)', lineHeight: 1.55 }}>
              {quizRecommendation.tip}
            </p>
            <p className="m-0 text-sm">
              <strong>Рекомендований майстер:</strong> {quizRecommendation.master.displayName} (
              {quizRecommendation.master.experienceYears} років досвіду)
            </p>
            <p className="m-0 text-sm">
              <strong>Орієнтир ціни:</strong> {quizRecommendation.service.priceUah} грн ·{' '}
              {quizRecommendation.service.durationMin} хв
            </p>
            <Link
              href={`/book?master=${quizRecommendation.master.id}&service=${quizRecommendation.service.id}`}
              className="ws-btn ws-btn--primary mt-1"
            >
              Записатися до {quizRecommendation.master.displayName}
            </Link>
          </div>
        </div>
      </section>

      {/* Expert Videos & Guides */}
      <section className="mb-8">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, margin: '0 0 16px' }}>
          Відеоролики та гайди від майстрів
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SALON_CONFIG.expertPosts.map((post) => {
            const master = SALON_CONFIG.masters.find((m) => m.id === post.masterId);
            return (
              <article key={post.id} className="ws-panel flex flex-col justify-between gap-4" style={{ padding: 16 }}>
                <div className="flex flex-col gap-2.5">
                  <div style={{ aspectRatio: '4 / 3', overflow: 'hidden' }}>
                    <img
                      src={post.photoUrl}
                      alt={post.title}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="ws-badge">{post.topic}</span>
                    <span className="text-xs" style={{ color: 'var(--p-muted)' }}>
                      {post.format === 'video' ? 'Відеорозбір' : 'Гайд майстра'}
                    </span>
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 400, margin: 0, lineHeight: 1.3 }}>
                    {post.title}
                  </h3>
                  <p className="m-0 text-sm" style={{ color: 'var(--p-muted)', lineHeight: 1.5 }}>
                    {post.summary}
                  </p>
                  <p className="m-0 text-xs" style={{ lineHeight: 1.5 }}>
                    {post.body}
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-3" style={{ borderTop: '1px solid rgba(34, 38, 31, 0.14)' }}>
                  <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                    Автор: <strong>{master?.displayName}</strong>
                  </p>
                  <Link
                    href={`/book?master=${post.masterId}&service=${post.recommendedServiceId}`}
                    className="ws-btn ws-btn--secondary"
                    style={{ minHeight: 42, fontSize: 14 }}
                  >
                    Записатися до цього майстра
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Masterclasses & Live Events */}
      <section className="ws-panel mb-8">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 400, margin: '0 0 16px' }}>
          Події та живі майстер-класи
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {state.masterclasses.map((mc) => {
            const master = SALON_CONFIG.masters.find((m) => m.id === mc.masterId);
            const branch = SALON_CONFIG.branches.find((b) => b.id === mc.branchId);
            const isRegistered = mc.registeredClientIds.includes(activeClient.id);
            const spotsLeft = Math.max(0, mc.capacity - mc.bookedCount);
            return (
              <div key={mc.id} className="ws-card flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="ws-badge ws-badge--accent">
                      Вільно місць: {spotsLeft} з {mc.capacity}
                    </span>
                    <span className="text-sm font-medium">{mc.priceUah} грн</span>
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 400, margin: '0 0 8px' }}>
                    {mc.title}
                  </h3>
                  <p className="m-0 text-sm" style={{ color: 'var(--p-muted)', lineHeight: 1.55 }}>
                    {mc.description}
                  </p>
                  <p className="mt-3 mb-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                    {mc.date} о {mc.time} · {branch?.name} · ведучий(а): {master?.displayName}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    disabled={isRegistered || spotsLeft === 0}
                    className="ws-btn ws-btn--primary"
                    onClick={() => {
                      const res = registerForMasterclass(mc.id);
                      setMcFeedback((prev) => ({ ...prev, [mc.id]: res.message }));
                    }}
                  >
                    {isRegistered ? 'Ви вже записані' : 'Забронювати місце в 1 клік'}
                  </button>
                  {mcFeedback[mc.id] ? (
                    <p role="status" aria-live="polite" className="mt-2 mb-0 text-sm" style={{ color: 'var(--p-action)' }}>
                      {mcFeedback[mc.id]}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Before / After Gallery with Reference-Attach CTA */}
      <section className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, margin: 0 }}>
            Галерея робіт із формулами («Хочу такий результат»)
          </h2>
          <div className="flex flex-wrap gap-2">
            {(['Усі', 'Тонке', 'Густе', 'Хвилясте', 'Борода'] as const).map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={hairFilter === tag}
                onClick={() => setHairFilter(tag)}
                className={`ws-chip ${hairFilter === tag ? 'ws-chip--active' : ''}`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredGallery.map((work) => {
            const master = SALON_CONFIG.masters.find((m) => m.id === work.masterId);
            return (
              <div key={work.id} className="ws-panel flex flex-col justify-between gap-3" style={{ padding: 16 }}>
                <div className="flex flex-col gap-2">
                  <div style={{ aspectRatio: '4 / 3', overflow: 'hidden' }}>
                    <img
                      src={work.photoUrl}
                      alt={work.title}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <span className="ws-badge">{work.hairType}</span>
                    <span className="ws-badge">{work.styleTag}</span>
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 400, margin: 0 }}>
                    {work.title}
                  </h3>
                  <p className="m-0 text-xs" style={{ color: 'var(--p-muted)', lineHeight: 1.5 }}>
                    {work.formulaSummary}
                  </p>
                  <p className="m-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                    Майстер: {master?.displayName}
                  </p>
                </div>
                <Link
                  href={`/book?master=${work.masterId}&service=${work.serviceId}&work=${work.id}`}
                  className="ws-btn ws-btn--secondary"
                  style={{ minHeight: 42, fontSize: 14 }}
                >
                  Хочу такий результат
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Promos, Subscriptions, Social Posts & Public Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 ws-panel flex flex-col gap-4">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
            Актуальні промоакції та абонементи
          </h2>
          {activePromotions.map((p) => (
            <div key={p.id} className="ws-card">
              <div className="flex items-center justify-between gap-2 mb-1">
                <strong>{p.title}</strong>
                <span className="ws-badge ws-badge--accent">{p.discountLabel}</span>
              </div>
              <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                {p.description}
              </p>
              <p className="mt-2 mb-0 text-xs">
                Промокод: <strong>{p.promoCode}</strong> · діє до {p.validUntil}
              </p>
            </div>
          ))}
          {SALON_CONFIG.subscriptionPlans.map((plan) => (
            <div key={plan.id} className="ws-card">
              <div className="flex items-center justify-between gap-2 mb-1">
                <strong>{plan.name}</strong>
                <span>{plan.priceUah} грн</span>
              </div>
              <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
                {plan.description}
              </p>
            </div>
          ))}
        </section>

        <section className="lg:col-span-6 flex flex-col gap-6">
          <SocialPostsFeed posts={state.socialPosts} />

          <div className="ws-panel flex flex-col gap-3">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, margin: 0 }}>
              Підтверджені відгуки гостей кабінету
            </h2>
            {publicReviews.map((rev) => {
              const master = SALON_CONFIG.masters.find((m) => m.id === rev.masterId);
              return (
                <div key={rev.id} className="ws-card">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <strong>{rev.clientName}</strong>
                    <span className="ws-badge">{rev.rating}★</span>
                  </div>
                  <p className="m-0 text-sm">{rev.comment}</p>
                  <p className="mt-1 mb-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                    Майстер: {master?.displayName}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
