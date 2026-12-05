import Link from 'next/link';
import Script from 'next/script';
import { SALON_CONFIG } from '@/config/salon.config';

const ARROW_SVG = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
);

export default function HomePage() {
  const podil = SALON_CONFIG.branches[0];
  const pechersk = SALON_CONFIG.branches[1];
  const haircuts = SALON_CONFIG.services.filter((s) => s.category === 'haircuts');
  const beardAndCare = SALON_CONFIG.services.filter((s) => s.category !== 'haircuts');

  return (
    <>
      <link rel="stylesheet" href="/assets/motion/motion.css" precedence="default" />
      <link rel="stylesheet" href="/assets/layout/layout.css" precedence="default" />
      {/*
        type: place
        deal: hero place, nav nav-split, close close-photo, footer footer-visit, rhythm surface-pairs, buttons arrow, mark dots, offer pair, place story, type-moment address
        palette: clay-pine (#efe9e0 / #e2d9cb / #22261f / #2e5b44) — warm stone, timber and studio foliage
        typeface: lora (Lora / Nunito Sans — Cyrillic-native)
        moments: picture-develops (film) in #story
      */}
      <header className="nav nav--split">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">
            Перейти до змісту
          </a>
          <nav className="nav__links" aria-label="Головне меню">
            <div className="nav__item">
              <a className="nav__link" href="#visit">
                Візит
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#services">
                Послуги
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#story">
                Кабінет
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#experts-preview">
                Експерти
              </a>
            </div>
          </nav>
          <a className="nav__logo" href="#top">
            <span className="mark" data-mark="dots" aria-hidden="true" />
            {SALON_CONFIG.brandName}
          </a>
          <div className="nav__actions">
            <Link prefetch={false} className="nav__link" href="/cabinet">
              Кабінет
            </Link>
            <Link prefetch={false} className="btn btn--primary" href="/book">
              {SALON_CONFIG.primaryActionLabel}
              {ARROW_SVG}
            </Link>
          </div>
          <button
            className="nav__toggle"
            type="button"
            aria-expanded="false"
            aria-label="Меню"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M2 5h14M2 13h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* Screen 1: Place Hero (Recipe 3) */}
        <section className="hero hero--place" data-enter="" aria-labelledby="hero-h">
          <picture className="hero__bg" data-phone-fill="">
            <source
              media="(max-width: 639px)"
              srcSet="/assets/img/photo-f152759009-780x975.webp 780w"
              sizes="100vw"
            />
            <img
              src="/assets/img/photo-f152759009.webp"
              srcSet="/assets/img/photo-f152759009-960.webp 960w, /assets/img/photo-f152759009-1280.webp 1280w, /assets/img/photo-f152759009.webp 1920w"
              sizes="100vw"
              width={1920}
              height={1079}
              alt="Зала перукарні Тарвен із деревʼяною підлогою, шкіряними кріслами та світлими дзеркалами"
              fetchPriority="high"
              decoding="async"
              data-source="stand-in"
              data-subject="stand-in"
              style={{ objectPosition: '50% 52%' }}
            />
          </picture>
          <div className="wrap">
            <div className="hero-text">
              <div className="hero__text">
                <h1 id="hero-h">Перукарня Тарвен на Подолі</h1>
                <p className="hero__lead">
                  Стрижки, борода й тонування з паспортом зачіски. Пн–Пт 09:00–20:30.
                </p>
                <div className="btn-row">
                  <Link prefetch={false} className="btn btn--primary" href="/book">
                    {SALON_CONFIG.primaryActionLabel}
                    {ARROW_SVG}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: Visit & Multi-Branch Panel + Address Type Moment */}
        <section className="section" id="visit" data-place="visit" aria-labelledby="visit-h">
          <div className="wrap">
            <h2 id="visit-h" style={{ marginBottom: 12 }}>
              Філії та години роботи
            </h2>
            <p className="type-moment">
              <a href={podil.googleMapsReviewUrl} target="_blank" rel="noreferrer">
                {podil.street}, Поділ
              </a>
            </p>
            <div className="grid grid--top">
              <div className="visit-panel span-6">
                <div className="grid">
                  <div className="span-6 stack-4">
                    <p className="t-label">Дві локації в Києві</p>
                    <p style={{ fontSize: 16, lineHeight: 1.5, margin: 0 }}>
                      {podil.name}: {podil.street}, {podil.district}
                    </p>
                    <p style={{ fontSize: 16, lineHeight: 1.5, margin: 0 }}>
                      {pechersk.name}: {pechersk.street}, {pechersk.district}
                    </p>
                    <div>
                      <a
                        className="btn btn--secondary"
                        href={podil.googleMapsReviewUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Відкрити маршрут
                      </a>
                    </div>
                  </div>
                  <div className="span-6 start-7 stack-4">
                    <p className="t-label">Години роботи</p>
                    <dl className="hours" data-assumed="">
                      <dt data-days="mon-fri">Пн–Пт</dt>
                      <dd>09:00–20:30</dd>
                      <dt data-days="sat-sun">Сб–Нд</dt>
                      <dd>10:00–19:30</dd>
                    </dl>
                    <div className="story-links" style={{ marginTop: 8, gap: 16 }}>
                      <Link prefetch={false} className="link" href="/cabinet">
                        Кабінет клієнта
                      </Link>
                      <Link prefetch={false} className="link" href="/master">
                        Екран майстра
                      </Link>
                      <Link prefetch={false} className="link" href="/admin">
                        Адмін-панель
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
              <figure className="visit-photo span-6 start-7">
                <img
                  src="/assets/img/photo-f125486006.webp"
                  srcSet="/assets/img/photo-f125486006-500.webp 500w, /assets/img/photo-f125486006-960.webp 960w, /assets/img/photo-f125486006.webp 1280w"
                  sizes="(max-width: 639px) 342px, (max-width: 1023px) 672px, 588px"
                  width={1280}
                  height={719}
                  alt="Світла вітрина перукарні Тарвен із робочими дзеркалами та кріслами"
                  loading="lazy"
                  decoding="async"
                  data-source="stand-in"
                  data-subject="stand-in"
                />
              </figure>
            </div>
          </div>
        </section>

        {/* Screen 3: Offer / Services on surface-pairs ground with Pair composition */}
        <section
          className="section ground-surface"
          id="services"
          aria-labelledby="services-h"
        >
          <div className="wrap">
            <div className="section-head" style={{ marginBottom: 32 }}>
              <h2 id="services-h">Послуги та ціни</h2>
              <p>
                Кожна шоста стрижка у кабінеті за пів ціни.{' '}
                <Link prefetch={false} className="link" href="/book">
                  Обрати вільний час
                </Link>
              </p>
            </div>

            <div className="grid grid--top">
              <div className="span-3">
                <p className="t-label" style={{ marginBottom: 12 }}>
                  Стрижки
                </p>
                <ul className="rows">
                  {haircuts.map((service) => (
                    <li key={service.id}>
                      <span className="rows__name">
                        {service.name}
                        <small>{service.durationMin} хв</small>
                      </span>
                      <span className="rows__value" data-assumed="">
                        {service.priceUah}&nbsp;грн
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="span-3 start-4">
                <p className="t-label" style={{ marginBottom: 12 }}>
                  Борода і фарбування
                </p>
                <ul className="rows">
                  {beardAndCare.map((service) => (
                    <li key={service.id}>
                      <span className="rows__name">
                        {service.name}
                        <small>{service.durationMin} хв</small>
                      </span>
                      <span className="rows__value" data-assumed="">
                        {service.priceUah}&nbsp;грн
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="span-6 start-7 pair-photos">
                <Link prefetch={false} className="pair-photos__link" href="/book">
                  <img
                    src="/assets/img/photo-f145783454.webp"
                    srcSet="/assets/img/photo-f145783454-500.webp 500w, /assets/img/photo-f145783454-960.webp 960w, /assets/img/photo-f145783454.webp 1280w"
                    sizes="(max-width: 639px) 342px, 282px"
                    width={1280}
                    height={643}
                    alt="Професійні перукарські ножиці на деревʼяній поверхні у Тарвен"
                    loading="lazy"
                    decoding="async"
                    data-source="stand-in"
                    data-subject="stand-in"
                  />
                </Link>
                <Link prefetch={false} className="pair-photos__link" href="/book">
                  <img
                    src="/assets/img/photo-f85184047.webp"
                    srcSet="/assets/img/photo-f85184047-500.webp 500w, /assets/img/photo-f85184047-960.webp 960w, /assets/img/photo-f85184047.webp 1280w"
                    sizes="(max-width: 639px) 342px, 282px"
                    width={1280}
                    height={853}
                    alt="Помазки та станки для оформлення бороди на підставці"
                    loading="lazy"
                    decoding="async"
                    data-source="stand-in"
                    data-subject="stand-in"
                  />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 4: Story — Haircut Passport & Hot Slots (-15%) + Dealt picture-develops moment */}
        <section className="section" id="story" aria-labelledby="story-h">
          <div className="wrap grid grid--top">
            <div className="span-6">
              <div className="section-head">
                <h2 id="story-h">Паспорт зачіски і гарячі вікна</h2>
              </div>
              <div className="stack-4" style={{ maxWidth: '52ch' }}>
                <p style={{ fontSize: 18, lineHeight: 1.6, margin: 0 }}>
                  У кабінеті клієнта ви раз позначаєте нюанси стрижки, режим тиші, улюблений напій
                  та фото-референс. Майстер відкриває картку до початку візиту й після роботи
                  зберігає насадки чи формулу фарби.
                </p>
                <p style={{ fontSize: 16, lineHeight: 1.6, margin: 0 }}>
                  Коли у філії скасовується візит, підписники поруч і лист очікування отримують
                  пропозицію на вільну годину зі знижкою 15%. Постійні гості повторюють запис в один
                  клік і отримують нагадування за власним циклом стрижки.
                </p>
              </div>
              <div className="story-links">
                <Link prefetch={false} className="link" href="/cabinet">
                  Відкрити паспорт зачіски
                </Link>
                <Link prefetch={false} className="link" href="/qr">
                  QR-доступ у кріслі
                </Link>
              </div>
            </div>
            <figure className="develop span-6 start-7" data-moment="picture-develops">
              <img
                src="/assets/img/photo-f102145781.webp"
                srcSet="/assets/img/photo-f102145781-500.webp 500w, /assets/img/photo-f102145781-960.webp 960w, /assets/img/photo-f102145781.webp 1280w"
                sizes="(max-width: 639px) 342px, (max-width: 1023px) 672px, 588px"
                width={1280}
                height={853}
                alt="Руки майстра виконують точний зріз волосся ножицями"
                loading="lazy"
                decoding="async"
                data-source="stand-in"
                data-subject="stand-in"
              />
            </figure>
          </div>
        </section>

        {/* Screen 5: Masters Expertise, Masterclasses, Promos & Socials (6/6 split) */}
        <section
          className="section ground-surface"
          id="experts-preview"
          aria-labelledby="experts-h"
        >
          <div className="wrap grid grid--top">
            <div className="span-6">
              <div className="section-head" style={{ marginBottom: 24 }}>
                <h2 id="experts-h">Майстри, майстер-класи та акції</h2>
                <p>
                  Відеорозбори засобів і фарб, живі практикуми у філіях, міні-квіз підбору послуги
                  та останні пости соцмереж.
                </p>
              </div>
              <ul className="rows">
                {SALON_CONFIG.masters.map((master) => (
                  <li key={master.id}>
                    <span className="rows__name">
                      {master.displayName}
                      <small>{master.roleTitle}</small>
                    </span>
                    <span className="rows__value">{master.experienceYears}&nbsp;р.</span>
                  </li>
                ))}
              </ul>
              <div className="story-links">
                <Link prefetch={false} className="link" href="/experts">
                  Перейти до хабу експертів
                </Link>
                <Link prefetch={false} className="link" href="/cabinet">
                  Акції та подарункові сертифікати
                </Link>
              </div>
            </div>
            <figure className="experts-photo span-6 start-7">
              <Link prefetch={false} href="/experts" style={{ display: 'block', width: '100%', height: '100%' }}>
                <img
                  src="/assets/img/photo-f3415468.webp"
                  srcSet="/assets/img/photo-f3415468-500.webp 500w, /assets/img/photo-f3415468-960.webp 960w, /assets/img/photo-f3415468.webp 1280w"
                  sizes="(max-width: 639px) 342px, (max-width: 1023px) 672px, 588px"
                  width={1280}
                  height={1032}
                  alt="Класичний набір для гоління з деревʼяним помазком і чашею у Тарвен"
                  loading="lazy"
                  decoding="async"
                  data-source="stand-in"
                  data-subject="stand-in"
                />
              </Link>
            </figure>
          </div>
        </section>
      </main>

      {/* Screen 6: Closing + Footer Visit (close-photo + footer-visit) */}
      <footer className="footer closing footer--visit" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--photo">
            <div className="section-head--split">
              <div>
                <h2 id="close-h">Вільні години вже відкриті</h2>
                <p className="t-lead">
                  Оберіть майстра онлайн — адміністратор підтвердить час і надішле сповіщення.
                </p>
              </div>
              <Link prefetch={false} className="btn btn--primary" href="/book">
                {SALON_CONFIG.primaryActionLabel}
                {ARROW_SVG}
              </Link>
            </div>
            <div className="close__media">
              <img
                src="/assets/img/photo-f66692090.webp"
                srcSet="/assets/img/photo-f66692090-500.webp 500w, /assets/img/photo-f66692090-960.webp 960w, /assets/img/photo-f66692090.webp 1280w"
                sizes="(max-width: 639px) 342px, 1200px"
                width={1280}
                height={962}
                alt="Зона миття голови в перукарні Тарвен"
                loading="lazy"
                decoding="async"
                data-source="stand-in"
                data-subject="stand-in"
              />
            </div>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-4">
                <address className="footer__address">
                  {podil.street}, {podil.district}
                </address>
                <p style={{ margin: 0 }}>
                  <a
                    className="link"
                    href={podil.googleMapsReviewUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Прокласти маршрут
                  </a>
                </p>
              </div>
              <div className="span-3 start-7 footer__col">
                <h3>Навігація</h3>
                <ul>
                  <li>
                    <Link prefetch={false} href="/book">Онлайн-запис</Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/cabinet">Кабінет клієнта</Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/experts">Експерти та події</Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/master">Екран майстра</Link>
                  </li>
                </ul>
              </div>
              <div className="span-3 footer__col">
                <h3>Керування</h3>
                <ul>
                  <li>
                    <Link prefetch={false} href="/admin">Панель адміністратора</Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/qr">QR на рецепції</Link>
                  </li>
                  <li>
                    <a href={`mailto:${SALON_CONFIG.contactEmailStandIn}`}>Написати нам</a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="footer__legal">
              <span>&copy; 2026 {SALON_CONFIG.brandName}</span>
              <Link prefetch={false} href="/privacy">Конфіденційність</Link>
              <Link prefetch={false} href="/terms">Умови</Link>
              <details className="credits">
                <summary>Фотографії з Wikimedia Commons (CC0, CC BY, CC BY-SA)</summary>
                <p>
                  Тимчасові стенд-ін фотографії інтерʼєру та інструментів з Wikimedia Commons
                  (Daderot CC0, Ka23 13 CC BY-SA 4.0, Pittigrilli CC0, geehairimages CC BY 2.0,
                  East Midtown CC BY-SA 2.0, Hustvedt CC BY-SA 3.0, johnrosman CC BY 2.0).
                  Замінюються власними фото салону при запуску.
                </p>
              </details>
            </div>
          </div>
        </div>
      </footer>

      <nav className="actionbar" aria-label="Швидкий запис">
        <Link prefetch={false} className="btn btn--primary" href="/book">
          {SALON_CONFIG.primaryActionLabel}
        </Link>
      </nav>
      <Script type="module" src="/assets/system.js" strategy="afterInteractive" />
      <Script type="module" src="/assets/motion/motion.js" strategy="afterInteractive" />
    </>
  );
}
