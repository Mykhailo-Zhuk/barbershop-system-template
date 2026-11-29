import Link from 'next/link';
import { SALON_CONFIG } from '@/config/salon.config';

export default function PrivacyPage() {
  return (
    <main className="ws-page" style={{ paddingTop: 48 }}>
      <div className="ws-container" style={{ maxWidth: 740 }}>
        <p style={{ marginBottom: 24 }}>
          <Link className="link" href="/">
            Повернутися на головну {SALON_CONFIG.brandName}
          </Link>
        </p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 36, marginBottom: 16 }}>
          Політика конфіденційності
        </h1>
        <p style={{ fontSize: 16, lineHeight: 1.65 }}>
          Перукарня {SALON_CONFIG.brandName} збирає лише мінімальні дані для запису та кабінету
          клієнта: імʼя, один контакт (телефон або електронна пошта), побажання в паспорті зачіски
          та налаштування сповіщень.
        </p>
        <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--p-muted)' }}>
          Ви можете будь-коли вимкнути пропозиції «гарячих вікон» у своєму кабінеті або попросити
          адміністратора видалити ваш профіль і нотатки майстрів.
        </p>
      </div>
    </main>
  );
}
