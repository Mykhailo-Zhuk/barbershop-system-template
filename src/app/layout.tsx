import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { SalonProvider } from '@/lib/store/salon-context';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: 'Тарвен: перукарня та барбершоп на Подолі й Печерську',
  description:
    'Стрижки, борода й тонування з паспортом зачіски у Києві. Онлайн-запис, кабінет клієнта, гарячі вікна зі знижкою та поради майстрів.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    type: 'website',
    title: 'Тарвен: перукарня та барбершоп на Подолі й Печерську',
    description:
      'Стрижки, борода й тонування з паспортом зачіски у Києві. Онлайн-запис та гарячі вікна зі знижкою.',
    images: ['/assets/img/photo-f152759009-1280.webp'],
  },
  twitter: {
    card: 'summary_large_image',
  },
  other: {
    'site-kind': 'other',
    'page-type': 'place',
    'page-kind': 'place',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#efe9e0',
};

const TASTE_TOKENS_CSS = `
:root {
  --p-bg: #efe9e0;
  --p-surface: #e2d9cb;
  --p-ink: #22261f;
  --p-muted: #5a5c53;
  --p-accent: #2e5b44;
  --p-accent-ink: #ffffff;
  --p-action: #2e5b44;
  --p-action-ink: #ffffff;
  --p-inv-bg: #22261f;
  --p-inv-surface: #2e322a;
  --p-inv-ink: #efe9e0;
  --p-inv-muted: #a19e96;
  --p-inv-accent: #efe9e0;
  --p-inv-accent-ink: #22261f;
  --p-inv-action: #efe9e0;
  --p-inv-action-ink: #22261f;
  --font-display: "Lora", Georgia, serif;
  --font-text: "Nunito Sans", system-ui, sans-serif;
  --display-weight: 400;
  --display-tracking: -0.015em;
}
html[data-type="place"] .start-4,
html[data-type="place"] .start-5,
html[data-type="place"] .start-6,
html[data-type="place"] .start-7,
html[data-type="place"] .start-8,
html[data-type="place"] .start-9,
html[data-type="place"] .start-10 {
  inset-inline-start: auto;
}
html[data-type="place"] .hero--place .hero__text h1 {
  font-size: clamp(30px, 1.1vw + 24px, 40px);
  line-height: 1.12;
}
/* Compact vertical rhythm between sections on / (remove forced 100svh empty tails) */
html[data-type="place"] main#top > section.hero.hero--place {
  height: auto;
  min-height: 0;
  padding-bottom: 56px;
}
html[data-type="place"] main#top > section.section {
  height: auto;
  min-height: 0;
  padding-block: 68px;
}
html[data-type="place"] main#top > section.section > .wrap,
html[data-type="place"] main#top > section.hero.hero--place > .wrap,
html[data-type="place"] footer.closing > .wrap {
  height: auto;
}
html[data-type="place"] footer.closing {
  height: auto;
  min-height: 0;
  padding: 68px 0 calc(44px + var(--bar));
}
html[data-type="place"] footer.closing > .wrap {
  grid-template-rows: auto auto;
  row-gap: 44px;
}
html[data-type="place"] .closing__cta > .close__media {
  flex: none;
  height: 240px;
}
html[data-type="place"] .section-head {
  margin-bottom: 28px;
}
@media (max-width: 639px) {
  html[data-type="place"] main#top > section.hero.hero--place {
    padding-bottom: 40px;
  }
  html[data-type="place"] main#top > section.section {
    padding-block: 48px;
  }
  html[data-type="place"] footer.closing {
    padding: 48px 0 calc(36px + var(--bar));
  }
}
html[data-type="place"] figure { margin: 0; }
html[data-type="place"] .visit-panel { background: var(--g-alt, var(--p-surface)); padding: 36px; }
html[data-type="place"] .type-moment {
  font: var(--display-weight) clamp(32px, 3.8vw, 56px)/1.08 var(--font-display);
  letter-spacing: -0.025em;
  margin: 0 0 28px;
}
html[data-type="place"] .type-moment a {
  display: inline;
  color: inherit;
  text-decoration: none;
}
html[data-type="place"] .visit-photo {
  margin: 0;
  width: 100%;
  aspect-ratio: 16 / 10;
  max-height: 390px;
  overflow: hidden;
}
html[data-type="place"] .visit-photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
html[data-type="place"] .experts-photo {
  margin: 0;
  width: 100%;
  height: 500px;
  overflow: hidden;
}
html[data-type="place"] .experts-photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
html[data-type="place"] .pair-photos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
  align-items: start;
}
html[data-type="place"] .pair-photos__link {
  display: block;
  overflow: hidden;
  aspect-ratio: 4 / 3;
}
html[data-type="place"] .pair-photos__link img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 600ms var(--ease);
}
html[data-type="place"] .pair-photos__link:hover img { transform: scale(1.03); }
html[data-type="place"] .develop {
  margin: 0;
  width: 100%;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  max-height: 490px;
}
html[data-type="place"] .develop > img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
html[data-type="place"] .rows .rows__name small {
  display: block;
  font-weight: 400;
  color: var(--p-muted);
  font-size: 16px;
  line-height: 1.45;
  margin-top: 2px;
}
html[data-type="place"] .story-links {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-top: 28px;
}
/* Let Tailwind v4 @layer utilities control grids inside interactive workspace pages (.ws-page) */
.ws-page .grid {
  grid-template-columns: revert-layer;
  column-gap: revert-layer;
  row-gap: revert-layer;
}
.ws-page .grid > * {
  grid-column: revert-layer;
}
@media (max-width: 1023px) {
  html[data-type="place"] .visit-panel { padding: 28px; }
  html[data-type="place"] .visit-photo { max-height: 360px; }
  html[data-type="place"] .experts-photo { height: auto; aspect-ratio: 4 / 3; max-height: 360px; }
  html[data-type="place"] .develop { max-height: 360px; }
}
@media (max-width: 639px) {
  html[data-type="place"] .visit-panel { padding: 24px; }
  html[data-type="place"] .visit-photo { aspect-ratio: 16 / 10; max-height: 215px; }
  html[data-type="place"] .pair-photos { grid-template-columns: 1fr; gap: 16px; }
  html[data-type="place"] .close__media { aspect-ratio: 4 / 3; height: auto; max-height: 256px; }
}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="uk"
      data-type="place"
      data-radius="sharp"
      data-buttons="arrow"
      data-motion=""
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Lora:wght@400..600&family=Nunito+Sans:wght@400..600&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/assets/system.css" />
        <link rel="stylesheet" href="/assets/ui/cards.css" />
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        <link rel="stylesheet" href="/assets/layout/layout.css" />
        <style dangerouslySetInnerHTML={{ __html: TASTE_TOKENS_CSS }} />
        <link rel="modulepreload" href="/assets/moments/moments.js" />
        <link rel="modulepreload" href="/assets/moments/lib.js" />
        <link rel="modulepreload" href="/assets/moments/picture-develops/moment.js" />
      </head>
      <body>
        <Script id="taste-init-flags" strategy="beforeInteractive">
          {`document.documentElement.classList.add('m-enter','mo-js');setTimeout(function(){document.documentElement.classList.add('m-enter-done')},700);setTimeout(function(){document.documentElement.classList.add('mo-safe')},2500);`}
        </Script>
        <SalonProvider>{children}</SalonProvider>
        <Script type="module" src="/assets/system.js" strategy="afterInteractive" />
        <Script type="module" src="/assets/motion/motion.js" strategy="afterInteractive" />
        <Script type="module" src="/assets/layout/layout.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
