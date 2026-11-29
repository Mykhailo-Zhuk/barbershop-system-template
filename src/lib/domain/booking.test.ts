import { describe, expect, it } from 'vitest';
import {
  applyDiscount,
  calculateDaysUntilNextCut,
  calculateLoyaltyTier,
  classifySmartReview,
  getAvailableSlots,
  rankClientsForHotSlot,
} from './booking';
import type { Appointment, ClientProfile, WaitlistEntry } from '@/types/domain';

describe('booking domain logic', () => {
  it('excludes overlapping pending and confirmed appointments but keeps cancelled ones free', () => {
    const master = { id: 'm1', workStartHour: 10, workEndHour: 13 };
    const appointments: Appointment[] = [
      {
        id: 'a1',
        branchId: 'b1',
        masterId: 'm1',
        clientId: 'c1',
        clientName: 'Іван',
        clientContact: 'ivan@tarven.example',
        serviceId: 's1',
        date: '2026-12-01',
        startTime: '10:30',
        durationMin: 60,
        status: 'confirmed',
        priceUah: 700,
        discountPercent: 0,
        clientComment: '',
        createdAt: '2026-11-29T10:00:00Z',
      },
      {
        id: 'a2',
        branchId: 'b1',
        masterId: 'm1',
        clientId: 'c2',
        clientName: 'Петро',
        clientContact: 'petro@tarven.example',
        serviceId: 's1',
        date: '2026-12-01',
        startTime: '12:00',
        durationMin: 60,
        status: 'cancelled',
        priceUah: 700,
        discountPercent: 0,
        clientComment: '',
        createdAt: '2026-11-29T10:00:00Z',
      },
    ];

    const slots = getAvailableSlots(master, appointments, '2026-12-01', 60, 30);
    expect(slots).toEqual([
      { startTime: '10:00', available: false },
      { startTime: '10:30', available: false },
      { startTime: '11:00', available: false },
      { startTime: '11:30', available: true },
      { startTime: '12:00', available: true },
    ]);
  });

  it('ranks hot-slot recipients by Waitlist -> Nearby & Due -> Other branch opt-ins', () => {
    const now = new Date('2026-12-01T10:00:00Z');
    const clients: ClientProfile[] = [
      {
        id: 'c-other',
        role: 'client',
        fullName: 'Олег',
        phone: '',
        email: 'oleg@tarven.example',
        telegramConnected: false,
        preferredBranchId: 'b1',
        preferredMasterId: 'm1',
        districtLabel: 'Оболонь',
        isNearbyBranch: false,
        hotSlotsOptIn: true,
        loyaltyTier: 'vip',
        visitsCount: 10,
        bonusPoints: 400,
        avgVisitCycleDays: 28,
        lastVisitAt: '2026-11-28T10:00:00Z',
        referralCode: 'R1',
        autoConfirmEligible: true,
      },
      {
        id: 'c-nearby-due',
        role: 'client',
        fullName: 'Андрій',
        phone: '',
        email: 'andriy@tarven.example',
        telegramConnected: true,
        preferredBranchId: 'b1',
        preferredMasterId: 'm1',
        districtLabel: 'Поділ',
        isNearbyBranch: true,
        hotSlotsOptIn: true,
        loyaltyTier: 'regular',
        visitsCount: 4,
        bonusPoints: 100,
        avgVisitCycleDays: 28,
        lastVisitAt: '2026-11-05T10:00:00Z',
        referralCode: 'R2',
        autoConfirmEligible: true,
      },
      {
        id: 'c-waitlist',
        role: 'client',
        fullName: 'Олена',
        phone: '',
        email: 'olena@tarven.example',
        telegramConnected: true,
        preferredBranchId: 'b1',
        preferredMasterId: 'm1',
        districtLabel: 'Поділ',
        isNearbyBranch: false,
        hotSlotsOptIn: false,
        loyaltyTier: 'newcomer',
        visitsCount: 1,
        bonusPoints: 0,
        avgVisitCycleDays: 30,
        lastVisitAt: '2026-11-25T10:00:00Z',
        referralCode: 'R3',
        autoConfirmEligible: false,
      },
      {
        id: 'c-wrong-branch',
        role: 'client',
        fullName: 'Інна',
        phone: '',
        email: 'inna@tarven.example',
        telegramConnected: true,
        preferredBranchId: 'b2',
        preferredMasterId: 'm2',
        districtLabel: 'Печерськ',
        isNearbyBranch: true,
        hotSlotsOptIn: true,
        loyaltyTier: 'vip',
        visitsCount: 9,
        bonusPoints: 500,
        avgVisitCycleDays: 28,
        lastVisitAt: '2026-10-01T10:00:00Z',
        referralCode: 'R4',
        autoConfirmEligible: true,
      },
    ];

    const waitlist: WaitlistEntry[] = [
      {
        id: 'w1',
        clientId: 'c-waitlist',
        clientName: 'Олена',
        clientContact: 'olena@tarven.example',
        branchId: 'b1',
        masterId: 'm1',
        desiredDate: '2026-12-01',
        timeWindow: 'afternoon',
        status: 'waiting',
        createdAt: '2026-12-01T08:00:00Z',
      },
    ];

    const ranked = rankClientsForHotSlot(
      clients,
      waitlist,
      { branchId: 'b1', masterId: 'm1', date: '2026-12-01' },
      now
    );

    expect(ranked.map((r) => [r.client.id, r.priority])).toEqual([
      ['c-waitlist', 1],
      ['c-nearby-due', 2],
      ['c-other', 3],
    ]);
  });

  it('computes loyalty tier, visit cycle countdown, and discount math', () => {
    expect(calculateLoyaltyTier(0)).toBe('newcomer');
    expect(calculateLoyaltyTier(3)).toBe('regular');
    expect(calculateLoyaltyTier(8)).toBe('vip');
    expect(applyDiscount(800, 15)).toBe(680);
    expect(
      calculateDaysUntilNextCut('2026-11-01T10:00:00Z', 28, new Date('2026-11-26T10:00:00Z'))
    ).toBe(3);
  });

  it('routes 4-5 star reviews publicly with Google Maps bonus and 1-3 star reviews privately to admin', () => {
    expect(classifySmartReview(5)).toEqual({
      publishPublicly: true,
      promptGoogleMapsBonus: true,
      triggerPrivateAdminAlert: false,
      bonusPointsAwarded: 100,
    });
    expect(classifySmartReview(3)).toEqual({
      publishPublicly: false,
      promptGoogleMapsBonus: false,
      triggerPrivateAdminAlert: true,
      bonusPointsAwarded: 0,
    });
  });
});
