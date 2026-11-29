import { SALON_CONFIG } from '@/config/salon.config';
import { applyDiscount } from '@/lib/domain/booking';
import type { Appointment, SalonState } from '@/types/domain';

export type AnalyticsPeriod = 'all' | '7d' | '30d';

export interface BranchMetric {
  branchId: string;
  branchName: string;
  bookingsCount: number;
  revenueUah: number;
  sharePercent: number;
}

export interface MasterMetric {
  masterId: string;
  displayName: string;
  roleTitle: string;
  bookingsCount: number;
  revenueUah: number;
  avgRating: number | null;
  reviewsCount: number;
  privateAlertsCount: number;
  masterclassFillPercent: number | null;
}

export interface ServiceMetric {
  serviceId: string;
  serviceName: string;
  bookingsCount: number;
  revenueUah: number;
  sharePercent: number;
}

export interface SalonAnalyticsReport {
  period: AnalyticsPeriod;
  totalAppointments: number;
  confirmedCount: number;
  pendingCount: number;
  completedCount: number;
  cancelledCount: number;
  cancellationRatePercent: number;
  revenueTotalUah: number;
  averageCheckUah: number;
  hotSlots: {
    total: number;
    open: number;
    claimed: number;
    conversionPercent: number;
    savedRevenueUah: number;
  };
  loyalty: {
    totalClients: number;
    regularsCount: number;
    vipCount: number;
    retentionRatePercent: number;
    passportAdoptionPercent: number;
    avgCycleDays: number;
  };
  branches: BranchMetric[];
  masters: MasterMetric[];
  services: ServiceMetric[];
  serviceQuality: {
    publicReviewsCount: number;
    privateAlertsTotal: number;
    privateAlertsUnresolved: number;
    avgPublicRating: number | null;
    careRecipesTotal: number;
    careRecipesReserved: number;
    waitlistWaitingCount: number;
    certificatesCount: number;
    certificatesRevenueUah: number;
  };
}

function isWithinPeriod(isoDate: string, period: AnalyticsPeriod, now: Date): boolean {
  if (period === 'all') return true;
  const days = period === '7d' ? 7 : 30;
  const cutoffMs = now.getTime() - days * 24 * 60 * 60 * 1000;
  const parsed = new Date(isoDate).getTime();
  if (Number.isNaN(parsed)) return true;
  return parsed >= cutoffMs;
}

function isRevenueAppointment(a: Appointment): boolean {
  return a.status === 'confirmed' || a.status === 'completed';
}

export function computeSalonAnalytics(
  state: SalonState,
  period: AnalyticsPeriod = 'all',
  now: Date = new Date()
): SalonAnalyticsReport {
  const appointments = state.appointments.filter((a) => isWithinPeriod(a.createdAt, period, now));
  const hotSlots = state.hotSlots.filter((h) => isWithinPeriod(h.createdAt, period, now));
  const reviews = state.reviews.filter((r) => isWithinPeriod(r.createdAt, period, now));
  const careRecipes = state.careRecipes.filter((r) => isWithinPeriod(r.createdAt, period, now));
  const certificates = state.certificates.filter((c) => isWithinPeriod(c.createdAt, period, now));

  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;
  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

  const revenueAppointments = appointments.filter(isRevenueAppointment);
  const revenueTotalUah = revenueAppointments.reduce((sum, a) => sum + a.priceUah, 0);
  const averageCheckUah =
    revenueAppointments.length > 0 ? Math.round(revenueTotalUah / revenueAppointments.length) : 0;

  const cancellationRatePercent =
    appointments.length > 0 ? Math.round((cancelledCount / appointments.length) * 100) : 0;

  // Hot slots conversion & rescued revenue
  const claimedHotSlots = hotSlots.filter((h) => h.status === 'claimed');
  const openHotSlots = hotSlots.filter((h) => h.status === 'open');
  const savedRevenueUah = claimedHotSlots.reduce((sum, offer) => {
    const srv = SALON_CONFIG.services.find((s) => s.id === offer.serviceId);
    if (!srv) return sum;
    return sum + applyDiscount(srv.priceUah, offer.discountPercent);
  }, 0);

  // Loyalty & Haircut Passport adoption
  const clients = state.clients.filter((c) => c.role === 'client');
  const regularsCount = clients.filter((c) => c.loyaltyTier === 'regular').length;
  const vipCount = clients.filter((c) => c.loyaltyTier === 'vip').length;
  const retentionRatePercent =
    clients.length > 0 ? Math.round(((regularsCount + vipCount) / clients.length) * 100) : 0;

  const filledPassportsCount = clients.filter((c) => {
    const p = state.passports[c.id];
    return Boolean(p && (p.styleChips.length > 0 || p.clientNotes.trim().length > 0));
  }).length;
  const passportAdoptionPercent =
    clients.length > 0 ? Math.round((filledPassportsCount / clients.length) * 100) : 0;

  const avgCycleDays =
    clients.length > 0
      ? Math.round(clients.reduce((sum, c) => sum + c.avgVisitCycleDays, 0) / clients.length)
      : 28;

  // Branches breakdown
  const branches: BranchMetric[] = SALON_CONFIG.branches.map((branch) => {
    const branchRevAppts = revenueAppointments.filter((a) => a.branchId === branch.id);
    const branchRevenue = branchRevAppts.reduce((sum, a) => sum + a.priceUah, 0);
    return {
      branchId: branch.id,
      branchName: branch.name,
      bookingsCount: appointments.filter((a) => a.branchId === branch.id && a.status !== 'cancelled').length,
      revenueUah: branchRevenue,
      sharePercent: revenueTotalUah > 0 ? Math.round((branchRevenue / revenueTotalUah) * 100) : 0,
    };
  });

  // Masters breakdown
  const masters: MasterMetric[] = SALON_CONFIG.masters.map((master) => {
    const masterRevAppts = revenueAppointments.filter((a) => a.masterId === master.id);
    const masterReviews = reviews.filter((r) => r.masterId === master.id);
    const avgRating =
      masterReviews.length > 0
        ? Number(
            (
              masterReviews.reduce((sum, r) => sum + r.rating, 0) / masterReviews.length
            ).toFixed(1)
          )
        : null;
    const masterClasses = state.masterclasses.filter((mc) => mc.masterId === master.id);
    const totalCap = masterClasses.reduce((s, mc) => s + mc.capacity, 0);
    const totalBooked = masterClasses.reduce((s, mc) => s + mc.bookedCount, 0);
    return {
      masterId: master.id,
      displayName: master.displayName,
      roleTitle: master.roleTitle,
      bookingsCount: appointments.filter((a) => a.masterId === master.id && a.status !== 'cancelled').length,
      revenueUah: masterRevAppts.reduce((sum, a) => sum + a.priceUah, 0),
      avgRating,
      reviewsCount: masterReviews.length,
      privateAlertsCount: masterReviews.filter((r) => !r.isPublic).length,
      masterclassFillPercent: totalCap > 0 ? Math.round((totalBooked / totalCap) * 100) : null,
    };
  });

  // Top services breakdown
  const services: ServiceMetric[] = SALON_CONFIG.services
    .map((service) => {
      const srvAppts = appointments.filter(
        (a) => a.serviceId === service.id && a.status !== 'cancelled'
      );
      const srvRevenue = revenueAppointments
        .filter((a) => a.serviceId === service.id)
        .reduce((sum, a) => sum + a.priceUah, 0);
      return {
        serviceId: service.id,
        serviceName: service.name,
        bookingsCount: srvAppts.length,
        revenueUah: srvRevenue,
        sharePercent: revenueTotalUah > 0 ? Math.round((srvRevenue / revenueTotalUah) * 100) : 0,
      };
    })
    .sort((a, b) => b.revenueUah - a.revenueUah || b.bookingsCount - a.bookingsCount);

  // Service quality & growth funnel
  const publicReviews = reviews.filter((r) => r.isPublic);
  const privateAlerts = reviews.filter((r) => !r.isPublic);
  const avgPublicRating =
    publicReviews.length > 0
      ? Number(
          (publicReviews.reduce((sum, r) => sum + r.rating, 0) / publicReviews.length).toFixed(1)
        )
      : null;

  return {
    period,
    totalAppointments: appointments.length,
    confirmedCount,
    pendingCount,
    completedCount,
    cancelledCount,
    cancellationRatePercent,
    revenueTotalUah,
    averageCheckUah,
    hotSlots: {
      total: hotSlots.length,
      open: openHotSlots.length,
      claimed: claimedHotSlots.length,
      conversionPercent:
        hotSlots.length > 0 ? Math.round((claimedHotSlots.length / hotSlots.length) * 100) : 0,
      savedRevenueUah,
    },
    loyalty: {
      totalClients: clients.length,
      regularsCount,
      vipCount,
      retentionRatePercent,
      passportAdoptionPercent,
      avgCycleDays,
    },
    branches,
    masters,
    services,
    serviceQuality: {
      publicReviewsCount: publicReviews.length,
      privateAlertsTotal: privateAlerts.length,
      privateAlertsUnresolved: privateAlerts.filter((r) => !r.adminAlertResolved).length,
      avgPublicRating,
      careRecipesTotal: careRecipes.length,
      careRecipesReserved: careRecipes.filter((r) => r.reservedAtReception).length,
      waitlistWaitingCount: state.waitlist.filter((w) => w.status === 'waiting').length,
      certificatesCount: certificates.length,
      certificatesRevenueUah: certificates.reduce((sum, c) => sum + c.amountUah, 0),
    },
  };
}

export function exportAnalyticsToCsv(report: SalonAnalyticsReport): string {
  const rows: string[][] = [
    ['Показник', 'Значення'],
    ['Період', report.period],
    ['Загальна виручка (грн)', String(report.revenueTotalUah)],
    ['Середній чек (грн)', String(report.averageCheckUah)],
    ['Усього записів', String(report.totalAppointments)],
    ['Підтверджено', String(report.confirmedCount)],
    ['Завершено', String(report.completedCount)],
    ['Скасовано (%)', `${report.cancellationRatePercent}%`],
    ['Гарячі вікна (забрано / всього)', `${report.hotSlots.claimed} / ${report.hotSlots.total}`],
    ['Врятована виручка гарячими вікнами (грн)', String(report.hotSlots.savedRevenueUah)],
    ['Частка постійних і VIP клієнтів (%)', `${report.loyalty.retentionRatePercent}%`],
    ['Заповнені Паспорти зачіски (%)', `${report.loyalty.passportAdoptionPercent}%`],
    ['Публічні відгуки (4-5★)', String(report.serviceQuality.publicReviewsCount)],
    ['Приватні алерти (1-3★)', String(report.serviceQuality.privateAlertsTotal)],
  ];

  const escapeCell = (cell: string) =>
    /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;

  return rows.map((r) => r.map(escapeCell).join(',')).join('\n');
}
