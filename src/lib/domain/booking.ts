import { SALON_CONFIG } from '@/config/salon.config';
import type {
  Appointment,
  ClientProfile,
  HotSlotOffer,
  LoyaltyTier,
  MasterProfile,
  WaitlistEntry,
} from '@/types/domain';

export interface AvailableSlot {
  startTime: string;
  available: boolean;
}

export interface RankedHotSlotRecipient {
  client: ClientProfile;
  priority: 1 | 2 | 3;
  reason: string;
}

export interface SmartReviewRouting {
  publishPublicly: boolean;
  promptGoogleMapsBonus: boolean;
  triggerPrivateAdminAlert: boolean;
  bonusPointsAwarded: number;
}

function toMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  return Number(hStr) * 60 + Number(mStr);
}

function fromMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function getAvailableSlots(
  master: Pick<MasterProfile, 'id' | 'workStartHour' | 'workEndHour'>,
  appointments: ReadonlyArray<Appointment>,
  date: string,
  durationMin: number,
  stepMin = 30
): AvailableSlot[] {
  const startMin = master.workStartHour * 60;
  const endMin = master.workEndHour * 60;
  const blocking = appointments.filter(
    (a) =>
      a.masterId === master.id &&
      a.date === date &&
      (a.status === 'pending' || a.status === 'confirmed')
  );

  const slots: AvailableSlot[] = [];
  for (let current = startMin; current + durationMin <= endMin; current += stepMin) {
    const slotEnd = current + durationMin;
    const overlaps = blocking.some((appt) => {
      const apptStart = toMinutes(appt.startTime);
      const apptEnd = apptStart + appt.durationMin;
      return current < apptEnd && slotEnd > apptStart;
    });
    slots.push({
      startTime: fromMinutes(current),
      available: !overlaps,
    });
  }
  return slots;
}

export function calculateLoyaltyTier(visitsCount: number): LoyaltyTier {
  if (visitsCount >= SALON_CONFIG.loyaltyRules.vipThresholdVisits) {
    return 'vip';
  }
  if (visitsCount >= SALON_CONFIG.loyaltyRules.regularThresholdVisits) {
    return 'regular';
  }
  return 'newcomer';
}

export function getLoyaltyDiscountPercent(tier: LoyaltyTier): number {
  if (tier === 'vip') return SALON_CONFIG.loyaltyRules.vipDiscountPercent;
  if (tier === 'regular') return SALON_CONFIG.loyaltyRules.regularDiscountPercent;
  return 0;
}

export function calculateDaysUntilNextCut(
  lastVisitAt: string | null,
  avgCycleDays: number,
  now: Date = new Date()
): number | null {
  if (!lastVisitAt) return null;
  const lastMs = new Date(lastVisitAt).getTime();
  if (Number.isNaN(lastMs)) return null;
  const elapsedDays = Math.floor((now.getTime() - lastMs) / (1000 * 60 * 60 * 24));
  return avgCycleDays - elapsedDays;
}

export function applyDiscount(priceUah: number, discountPercent: number): number {
  const clamped = Math.max(0, Math.min(100, discountPercent));
  return Math.round((priceUah * (100 - clamped)) / 100);
}

/**
 * Priority ranking for "Hot Slot" (-15% last-minute cancelled slot):
 * 1) Active Waitlist entry matching branch (and date/master)
 * 2) Client opted-in for hot slots, nearby this branch, and due for a haircut (>= 75% of cycle)
 * 3) Any other opted-in client whose preferred branch matches (VIP/Regular ranked first)
 */
export function rankClientsForHotSlot(
  clients: ReadonlyArray<ClientProfile>,
  waitlist: ReadonlyArray<WaitlistEntry>,
  offer: Pick<HotSlotOffer, 'branchId' | 'masterId' | 'date'>,
  now: Date = new Date()
): RankedHotSlotRecipient[] {
  const waitlistClientIds = new Set(
    waitlist
      .filter(
        (w) =>
          w.status === 'waiting' &&
          w.branchId === offer.branchId &&
          (w.masterId === null || w.masterId === offer.masterId) &&
          w.desiredDate === offer.date
      )
      .map((w) => w.clientId)
  );

  const ranked: RankedHotSlotRecipient[] = [];

  for (const client of clients) {
    if (client.role !== 'client') continue;

    if (waitlistClientIds.has(client.id)) {
      ranked.push({
        client,
        priority: 1,
        reason: 'У листі очікування на цю дату',
      });
      continue;
    }

    if (!client.hotSlotsOptIn || client.preferredBranchId !== offer.branchId) {
      continue;
    }

    const daysLeft = calculateDaysUntilNextCut(client.lastVisitAt, client.avgVisitCycleDays, now);
    const isDueSoon = daysLeft === null || daysLeft <= Math.ceil(client.avgVisitCycleDays * 0.25);

    if (client.isNearbyBranch && isDueSoon) {
      ranked.push({
        client,
        priority: 2,
        reason: 'Поруч із філією та час оновити стрижку',
      });
      continue;
    }

    ranked.push({
      client,
      priority: 3,
      reason: client.isNearbyBranch ? 'Поруч із філією' : 'Підписаний на гарячі вікна філії',
    });
  }

  const tierWeight: Record<LoyaltyTier, number> = { vip: 0, regular: 1, newcomer: 2 };

  return ranked.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return tierWeight[a.client.loyaltyTier] - tierWeight[b.client.loyaltyTier];
  });
}

export function classifySmartReview(rating: 1 | 2 | 3 | 4 | 5): SmartReviewRouting {
  if (rating >= 4) {
    return {
      publishPublicly: true,
      promptGoogleMapsBonus: true,
      triggerPrivateAdminAlert: false,
      bonusPointsAwarded: SALON_CONFIG.loyaltyRules.googleReviewBonusPoints,
    };
  }
  return {
    publishPublicly: false,
    promptGoogleMapsBonus: false,
    triggerPrivateAdminAlert: true,
    bonusPointsAwarded: 0,
  };
}
