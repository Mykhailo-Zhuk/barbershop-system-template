import Link from 'next/link';
import { SALON_CONFIG } from '@/config/salon.config';

export default function TermsPage() {
  return (
    <main className="ws-page" style={{ paddingTop: 48 }}>
      <div className="ws-container" style={{ maxWidth: 740 }}>
        <p style={{ marginBottom: 24 }}>
          <Link className="link" href="/">
            Повернутися на головну {SALON_CONFIG.brandName}
          </Link>
        </p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 36, marginBottom: 16 }}>
          Умови користування сервісом
        </h1>
        <p style={{ fontSize: 16, lineHeight: 1.65 }}>
          Заявка на запис підтверджується адміністратором {SALON_CONFIG.brandName} (або автоматично
          для перевірених постійних клієнтів). Якщо плани змінилися, скасуйте візит у кабінеті в
          один клік, щоб звільнена година могла дістатися клієнтам із листа очікування.
        </p>
        <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--p-muted)' }}>
          Пропозиції «гарячих вікон» зі знижкою діють за принципом першого підтвердження та
          автоматично закриваються після бронювання.
        </p>
      </div>
    </main>
  );
}
