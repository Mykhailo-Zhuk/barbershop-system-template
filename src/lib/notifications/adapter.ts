import type { NotificationChannel } from '@/types/domain';

export interface NotificationDispatchRequest {
  recipientContact: string;
  channel: NotificationChannel;
  subject: string;
  message: string;
}

export interface NotificationDispatchResult {
  delivered: boolean;
  channel: NotificationChannel;
  mode: 'live' | 'simulated';
  detail: string;
}

export function buildTelegramConnectLink(
  linkToken: string,
  botUsername: string | undefined = process.env.TELEGRAM_BOT_USERNAME
): string {
  const safeBot = (botUsername || 'tarven_salon_bot').replace(/^@/, '');
  return `https://t.me/${safeBot}?start=${encodeURIComponent(linkToken)}`;
}

export async function dispatchNotification(
  req: NotificationDispatchRequest,
  env: Record<string, string | undefined> = process.env
): Promise<NotificationDispatchResult> {
  if (req.channel === 'email' && env.RESEND_API_KEY) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.NOTIFICATION_FROM_EMAIL || 'hello@tarven.example',
          to: [req.recipientContact],
          subject: req.subject,
          text: req.message,
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        return {
          delivered: false,
          channel: 'email',
          mode: 'live',
          detail: `Email provider returned HTTP ${response.status}`,
        };
      }
      return {
        delivered: true,
        channel: 'email',
        mode: 'live',
        detail: 'Лист надіслано через Resend.',
      };
    } catch {
      return {
        delivered: false,
        channel: 'email',
        mode: 'live',
        detail: 'Не вдалося зʼєднатися з поштовим сервісом.',
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  if (req.channel === 'telegram' && env.TELEGRAM_BOT_TOKEN) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: req.recipientContact,
            text: `${req.subject}\n\n${req.message}`,
          }),
          signal: controller.signal,
        }
      );
      return {
        delivered: response.ok,
        channel: 'telegram',
        mode: 'live',
        detail: response.ok
          ? 'Повідомлення надіслано в Telegram.'
          : `Telegram API HTTP ${response.status}`,
      };
    } catch {
      return {
        delivered: false,
        channel: 'telegram',
        mode: 'live',
        detail: 'Помилка мережі при надсиланні в Telegram.',
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    delivered: true,
    channel: req.channel,
    mode: 'simulated',
    detail: `Сповіщення зафіксовано у журналі (${req.channel}) — підключіть ключі в .env для live-відправки.`,
  };
}
