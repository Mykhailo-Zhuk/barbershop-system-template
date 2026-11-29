export type UserRole = 'client' | 'master' | 'admin';

export type LoyaltyTier = 'newcomer' | 'regular' | 'vip';

export type ComfortMode = 'chat' | 'quiet' | 'depends';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type HotSlotStatus = 'open' | 'claimed' | 'expired';

export type PaymentProviderId = 'pay_at_salon' | 'monobank' | 'liqpay' | 'wayforpay';

export type NotificationChannel = 'email' | 'telegram' | 'sms' | 'viber';

export interface Branch {
  id: string;
  slug: string;
  name: string;
  street: string;
  district: string;
  city: string;
  timezone: string;
  hours: Array<{ daysAttr: string; label: string; time: string }>;
  googleMapsReviewUrl: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  category: 'haircuts' | 'beard_shave' | 'coloring_care';
  categoryLabel: string;
  name: string;
  description: string;
  durationMin: number;
  priceUah: number;
}

export interface MasterProfile {
  id: string;
  slug: string;
  branchId: string;
  displayName: string;
  roleTitle: string;
  specialization: string;
  experienceYears: number;
  bio: string;
  photoUrl: string;
  workStartHour: number;
  workEndHour: number;
  isAcceptingBookings: boolean;
}

export interface HaircutPassport {
  clientId: string;
  styleChips: string[];
  comfortMode: ComfortMode;
  favoriteDrink: string;
  clientNotes: string;
  referencePhotoUrl: string;
  updatedAt: string;
}

export interface MasterNote {
  id: string;
  clientId: string;
  masterId: string;
  appointmentId?: string;
  guardSizes: string;
  dyeFormula: string;
  hairGrowthNotes: string;
  resultPhotoUrl?: string;
  isVisibleToClient: boolean;
  createdAt: string;
}

export interface ClientProfile {
  id: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string;
  telegramConnected: boolean;
  preferredBranchId: string;
  preferredMasterId: string;
  districtLabel: string;
  isNearbyBranch: boolean;
  hotSlotsOptIn: boolean;
  loyaltyTier: LoyaltyTier;
  visitsCount: number;
  bonusPoints: number;
  avgVisitCycleDays: number;
  lastVisitAt: string | null;
  birthday?: string;
  referralCode: string;
  autoConfirmEligible: boolean;
}

export interface Appointment {
  id: string;
  branchId: string;
  masterId: string;
  clientId: string;
  clientName: string;
  clientContact: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMin: number;
  status: AppointmentStatus;
  priceUah: number;
  discountPercent: number;
  referenceWorkId?: string;
  clientComment: string;
  createdAt: string;
}

export interface HotSlotOffer {
  id: string;
  sourceAppointmentId?: string;
  branchId: string;
  masterId: string;
  serviceId: string;
  date: string;
  startTime: string;
  discountPercent: number;
  status: HotSlotStatus;
  claimedByClientId?: string;
  claimedByName?: string;
  notifiedCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  clientId: string;
  clientName: string;
  clientContact: string;
  branchId: string;
  masterId: string | null;
  desiredDate: string;
  timeWindow: 'morning' | 'afternoon' | 'evening' | 'any';
  status: 'waiting' | 'notified' | 'booked';
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  appointmentId?: string;
  clientId: string;
  clientName: string;
  masterId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  isPublic: boolean;
  adminAlertResolved: boolean;
  googleMapsBonusClaimed: boolean;
  createdAt: string;
}

export interface CareRecipe {
  id: string;
  clientId: string;
  masterId: string;
  productName: string;
  usageInstructions: string;
  priceUah: number;
  reservedAtReception: boolean;
  createdAt: string;
}

export interface PromotionItem {
  id: string;
  title: string;
  description: string;
  promoCode: string;
  discountLabel: string;
  validUntil: string;
  isActive: boolean;
}

export interface SocialPostItem {
  id: string;
  platform: 'instagram' | 'tiktok' | 'youtube' | 'facebook';
  title: string;
  url: string;
  coverUrl?: string;
  publishedAt: string;
}

export interface ExpertPostItem {
  id: string;
  masterId: string;
  title: string;
  topic: string;
  format: 'video' | 'guide';
  videoUrl?: string;
  summary: string;
  body: string;
  recommendedServiceId: string;
  photoUrl: string;
}

export interface MasterclassItem {
  id: string;
  masterId: string;
  branchId: string;
  title: string;
  description: string;
  date: string;
  time: string;
  capacity: number;
  bookedCount: number;
  priceUah: number;
  registeredClientIds: string[];
}

export interface GalleryWorkItem {
  id: string;
  masterId: string;
  serviceId: string;
  title: string;
  hairType: 'Тонке' | 'Густе' | 'Хвилясте' | 'Борода';
  styleTag: string;
  photoUrl: string;
  formulaSummary: string;
}

export interface GiftCertificateItem {
  id: string;
  code: string;
  purchaserName: string;
  recipientName: string;
  amountUah: number;
  paymentProvider: PaymentProviderId;
  status: 'pending_payment' | 'active' | 'redeemed';
  createdAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  visitsIncluded: number;
  priceUah: number;
  validityDays: number;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  channel: NotificationChannel;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface SalonState {
  autoConfirmRegulars: boolean;
  activeClientId: string;
  clients: ClientProfile[];
  passports: Record<string, HaircutPassport>;
  masterNotes: MasterNote[];
  appointments: Appointment[];
  hotSlots: HotSlotOffer[];
  waitlist: WaitlistEntry[];
  reviews: ReviewItem[];
  careRecipes: CareRecipe[];
  promotions: PromotionItem[];
  socialPosts: SocialPostItem[];
  masterclasses: MasterclassItem[];
  certificates: GiftCertificateItem[];
  notifications: NotificationItem[];
}
