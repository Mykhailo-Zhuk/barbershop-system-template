import { describe, expect, it } from 'vitest';
import { computeSalonAnalytics, exportAnalyticsToCsv } from './analytics';
import type { SalonState } from '@/types/domain';

function buildFixtureState(): SalonState {
  const now = '2026-11-29T12:00:00.000Z';
  const old = '2026-09-01T12:00:00.000Z';

  return {
    autoConfirmRegulars: true,
    activeClientId: 'c1',
    clients: [
      {
        id: 'c1',
        role: 'client',
        fullName: 'Андрій',
        phone: '',
        email: 'a@tarven.example',
        telegramConnected: true,
        preferredBranchId: 'branch-podil',
        preferredMasterId: 'mst-ostap',
        districtLabel: 'Поділ',
        isNearbyBranch: true,
        hotSlotsOptIn: true,
        loyaltyTier: 'vip',
        visitsCount: 10,
        bonusPoints: 400,
        avgVisitCycleDays: 28,
        lastVisitAt: now,
        referralCode: 'R1',
        autoConfirmEligible: true,
      },
      {
        id: 'c2',
        role: 'client',
        fullName: 'Ігор',
        phone: '',
        email: 'i@tarven.example',
        telegramConnected: false,
        preferredBranchId: 'branch-pechersk',
        preferredMasterId: 'mst-dmytro',
        districtLabel: 'Печерськ',
        isNearbyBranch: false,
        hotSlotsOptIn: true,
        loyaltyTier: 'newcomer',
        visitsCount: 1,
        bonusPoints: 50,
        avgVisitCycleDays: 24,
        lastVisitAt: now,
        referralCode: 'R2',
        autoConfirmEligible: false,
      },
    ],
    passports: {
      c1: {
        clientId: 'c1',
        styleChips: ['Без філірування'],
        comfortMode: 'quiet',
        favoriteDrink: 'Фільтр-кава',
        clientNotes: 'Вихор зліва',
        referencePhotoUrl: '',
        updatedAt: now,
      },
    },
    masterNotes: [],
    appointments: [
      {
        id: 'a1',
        branchId: 'branch-podil',
        masterId: 'mst-ostap',
        clientId: 'c1',
        clientName: 'Андрій',
        clientContact: 'a@tarven.example',
        serviceId: 'srv-mens-cut',
        date: '2026-11-29',
        startTime: '14:00',
        durationMin: 60,
        status: 'completed',
        priceUah: 740,
        discountPercent: 0,
        clientComment: '',
        createdAt: now,
      },
      {
        id: 'a2',
        branchId: 'branch-pechersk',
        masterId: 'mst-dmytro',
        clientId: 'c2',
        clientName: 'Ігор',
        clientContact: 'i@tarven.example',
        serviceId: 'srv-beard',
        date: '2026-11-29',
        startTime: '16:00',
        durationMin: 45,
        status: 'cancelled',
        priceUah: 480,
        discountPercent: 0,
        clientComment: '',
        createdAt: now,
      },
      {
        id: 'a3',
        branchId: 'branch-podil',
        masterId: 'mst-ostap',
        clientId: 'c1',
        clientName: 'Андрій',
        clientContact: 'a@tarven.example',
        serviceId: 'srv-mens-cut',
        date: '2026-09-01',
        startTime: '11:00',
        durationMin: 60,
        status: 'confirmed',
        priceUah: 740,
        discountPercent: 0,
        clientComment: '',
        createdAt: old,
      },
    ],
    hotSlots: [
      {
        id: 'h1',
        branchId: 'branch-podil',
        masterId: 'mst-ostap',
        serviceId: 'srv-mens-cut',
        date: '2026-11-29',
        startTime: '17:00',
        discountPercent: 15,
        status: 'claimed',
        claimedByClientId: 'c1',
        notifiedCount: 2,
        expiresAt: now,
        createdAt: now,
      },
      {
        id: 'h2',
        branchId: 'branch-podil',
        masterId: 'mst-ostap',
        serviceId: 'srv-mens-cut',
        date: '2026-11-29',
        startTime: '18:00',
        discountPercent: 15,
        status: 'open',
        notifiedCount: 2,
        expiresAt: now,
        createdAt: now,
      },
    ],
    waitlist: [],
    reviews: [
      {
        id: 'r1',
        clientId: 'c1',
        clientName: 'Андрій',
        masterId: 'mst-ostap',
        rating: 5,
        comment: 'Чудово',
        isPublic: true,
        adminAlertResolved: true,
        googleMapsBonusClaimed: false,
        createdAt: now,
      },
      {
        id: 'r2',
        clientId: 'c2',
        clientName: 'Ігор',
        masterId: 'mst-dmytro',
        rating: 2,
        comment: 'Затримали на 15 хв',
        isPublic: false,
        adminAlertResolved: false,
        googleMapsBonusClaimed: false,
        createdAt: now,
      },
    ],
    careRecipes: [],
    promotions: [],
    socialPosts: [],
    masterclasses: [],
    certificates: [
      {
        id: 'cert-1',
        code: 'TRV-1',
        purchaserName: 'Андрій',
        recipientName: 'Олег',
        amountUah: 1000,
        paymentProvider: 'monobank',
        status: 'active',
        createdAt: now,
      },
    ],
    notifications: [],
  };
}

describe('salon admin analytics engine', () => {
  it('computes revenue, hot-slot conversion, loyalty, and review metrics accurately', () => {
    const state = buildFixtureState();
    const report = computeSalonAnalytics(state, 'all', new Date('2026-11-29T18:00:00.000Z'));

    expect(report.revenueTotalUah).toBe(1480);
    expect(report.averageCheckUah).toBe(740);
    expect(report.cancelledCount).toBe(1);
    expect(report.hotSlots.claimed).toBe(1);
    expect(report.hotSlots.conversionPercent).toBe(50);
    expect(report.hotSlots.savedRevenueUah).toBe(629);
    expect(report.loyalty.retentionRatePercent).toBe(50);
    expect(report.loyalty.passportAdoptionPercent).toBe(50);
    expect(report.serviceQuality.publicReviewsCount).toBe(1);
    expect(report.serviceQuality.privateAlertsUnresolved).toBe(1);
    expect(report.serviceQuality.certificatesRevenueUah).toBe(1000);
  });

  it('filters metrics by 7d period and exports valid CSV', () => {
    const state = buildFixtureState();
    const report7d = computeSalonAnalytics(state, '7d', new Date('2026-11-29T18:00:00.000Z'));

    expect(report7d.totalAppointments).toBe(2);
    expect(report7d.revenueTotalUah).toBe(740);

    const csv = exportAnalyticsToCsv(report7d);
    expect(csv).toContain('Загальна виручка (грн),740');
    expect(csv).toContain('Приватні алерти (1-3★),1');
  });
});
