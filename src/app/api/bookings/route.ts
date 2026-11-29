import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dispatchNotification } from '@/lib/notifications/adapter';

const bookingRequestSchema = z.object({
  clientName: z.string().trim().min(2, 'Вкажіть імʼя (від 2 символів)').max(120),
  clientContact: z.string().trim().min(5, 'Вкажіть телефон або електронну пошту').max(160),
  branchId: z.string().min(1),
  masterId: z.string().min(1),
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Оберіть дату у форматі РРРР-ММ-ДД'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Оберіть час у форматі ГГ:ХХ'),
  clientComment: z.string().max(500).optional().default(''),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Некоректний формат JSON.' }, { status: 400 });
  }

  const parsed = bookingRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Перевірте поля форми запису.',
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const channel = data.clientContact.includes('@') ? 'email' : 'sms';

  const notification = await dispatchNotification({
    recipientContact: data.clientContact,
    channel,
    subject: 'Заявку на стрижку у Тарвен отримано',
    message: `${data.clientName}, ваша заявка на ${data.date} о ${data.startTime} передана адміністратору.`,
  });

  return NextResponse.json(
    {
      ok: true,
      bookingId: `srv-req-${Date.now()}`,
      status: 'pending',
      notification,
    },
    { status: 201 }
  );
}
