'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { SALON_CONFIG } from '@/config/salon.config';
import {
  applyDiscount,
  calculateLoyaltyTier,
  classifySmartReview,
  getLoyaltyDiscountPercent,
  rankClientsForHotSlot,
} from '@/lib/domain/booking';
import type {
  Appointment,
  CareRecipe,
  ClientProfile,
  ComfortMode,
  GiftCertificateItem,
  HaircutPassport,
  HotSlotOffer,
  MasterNote,
  PaymentProviderId,
  PromotionItem,
  ReviewItem,
  SalonState,
  SocialPostItem,
  WaitlistEntry,
} from '@/types/domain';

const STORAGE_KEY = 'tarven-salon-state-v1';

function todayOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function createInitialState(): SalonState {
  const today = todayOffset(0);
  const tomorrow = todayOffset(1);
  const lastMonth = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString();

  return {
    autoConfirmRegulars: true,
    activeClientId: 'cli-andriy',
    clients: [
      {
        id: 'cli-andriy',
        role: 'client',
        fullName: 'Андрій Мельник',
        phone: '',
        email: 'andriy.m@tarven.example',
        telegramConnected: true,
        preferredBranchId: 'branch-podil',
        preferredMasterId: 'mst-ostap',
        districtLabel: 'Поділ',
        isNearbyBranch: true,
        hotSlotsOptIn: true,
        loyaltyTier: 'regular',
        visitsCount: 5,
        bonusPoints: 250,
        avgVisitCycleDays: 28,
        lastVisitAt: lastMonth,
        birthday: '1994-12-08',
        referralCode: 'TARVEN-ANDRIY',
        autoConfirmEligible: true,
      },
      {
        id: 'cli-olena',
        role: 'client',
        fullName: 'Олена Кравчук',
        phone: '',
        email: 'olena.k@tarven.example',
        telegramConnected: false,
        preferredBranchId: 'branch-podil',
        preferredMasterId: 'mst-iryna',
        districtLabel: 'Поділ',
        isNearbyBranch: true,
        hotSlotsOptIn: true,
        loyaltyTier: 'vip',
        visitsCount: 9,
        bonusPoints: 620,
        avgVisitCycleDays: 35,
        lastVisitAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString(),
        birthday: '1991-05-14',
        referralCode: 'TARVEN-OLENA',
        autoConfirmEligible: true,
      },
      {
        id: 'cli-maksym',
        role: 'client',
        fullName: 'Максим Дорошенко',
        phone: '',
        email: 'maksym.d@tarven.example',
        telegramConnected: true,
        preferredBranchId: 'branch-pechersk',
        preferredMasterId: 'mst-dmytro',
        districtLabel: 'Печерськ',
        isNearbyBranch: true,
        hotSlotsOptIn: true,
        loyaltyTier: 'newcomer',
        visitsCount: 1,
        bonusPoints: 50,
        avgVisitCycleDays: 21,
        lastVisitAt: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString(),
        referralCode: 'TARVEN-MAKSYM',
        autoConfirmEligible: false,
      },
    ],
    passports: {
      'cli-andriy': {
        clientId: 'cli-andriy',
        styleChips: [
          'Скроні плавно (фейд)',
          'Без філірування',
          'Природний контур шиї',
          'Мінімум укладки щодня',
        ],
        comfortMode: 'quiet',
        favoriteDrink: 'Фільтр-кава',
        clientNotes: 'Зліва на потилиці є вихор — не знімати там надто коротко, щоб не стирчало.',
        referencePhotoUrl: '/assets/img/photo-f118141964.webp',
        updatedAt: lastMonth,
      },
      'cli-olena': {
        clientId: 'cli-olena',
        styleChips: ['Ножицями без машинки', 'Делікатне фарбування без аміаку'],
        comfortMode: 'chat',
        favoriteDrink: 'Зелений чай',
        clientNotes: 'Холодний натуральний підтон, без теплої рижини біля коріння.',
        referencePhotoUrl: '/assets/img/photo-f145783454.webp',
        updatedAt: lastMonth,
      },
    },
    masterNotes: [
      {
        id: 'mn-1',
        clientId: 'cli-andriy',
        masterId: 'mst-ostap',
        guardSizes: 'Скроні 1.5–3 мм плавно, верх ножицями 4.5 см, без філірувальних ножиць',
        dyeFormula: '',
        hairGrowthNotes: 'Вихор на лівій потилиці — залишати запас 1.5 см у зоні переходу.',
        resultPhotoUrl: '/assets/img/photo-f102145781.webp',
        isVisibleToClient: true,
        createdAt: lastMonth,
      },
      {
        id: 'mn-2',
        clientId: 'cli-olena',
        masterId: 'mst-iryna',
        guardSizes: 'Рівний зріз 2 см, легке обрамлення біля обличчя',
        dyeFormula: 'Безаміачний тон 7.1 + 7.0 (1:1), оксид 1.9%, витримка 20 хв',
        hairGrowthNotes: 'Тонка структура, уникати перегріву феном.',
        isVisibleToClient: true,
        createdAt: lastMonth,
      },
    ],
    appointments: [
      {
        id: 'appt-1',
        branchId: 'branch-podil',
        masterId: 'mst-ostap',
        clientId: 'cli-andriy',
        clientName: 'Андрій Мельник',
        clientContact: 'andriy.m@tarven.example',
        serviceId: 'srv-mens-cut',
        date: today,
        startTime: '14:00',
        durationMin: 60,
        status: 'confirmed',
        priceUah: 703,
        discountPercent: 5,
        clientComment: 'Повторити попередню форму, трохи коротше скроні.',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'appt-2',
        branchId: 'branch-podil',
        masterId: 'mst-iryna',
        clientId: 'cli-olena',
        clientName: 'Олена Кравчук',
        clientContact: 'olena.k@tarven.example',
        serviceId: 'srv-color-care',
        date: today,
        startTime: '16:00',
        durationMin: 60,
        status: 'pending',
        priceUah: 864,
        discountPercent: 10,
        clientComment: 'Тонування за минулою формулою.',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: 'appt-3',
        branchId: 'branch-pechersk',
        masterId: 'mst-dmytro',
        clientId: 'cli-maksym',
        clientName: 'Максим Дорошенко',
        clientContact: 'maksym.d@tarven.example',
        serviceId: 'srv-combo',
        date: tomorrow,
        startTime: '12:00',
        durationMin: 90,
        status: 'pending',
        priceUah: 1090,
        discountPercent: 0,
        clientComment: 'Перший візит, хочу підібрати форму бороди.',
        createdAt: new Date(Date.now() - 1800000).toISOString(),
      },
    ],
    hotSlots: [
      {
        id: 'hot-1',
        branchId: 'branch-podil',
        masterId: 'mst-ostap',
        serviceId: 'srv-mens-cut',
        date: today,
        startTime: '17:00',
        discountPercent: 15,
        status: 'open',
        notifiedCount: 2,
        expiresAt: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      },
    ],
    waitlist: [
      {
        id: 'wl-1',
        clientId: 'cli-olena',
        clientName: 'Олена Кравчук',
        clientContact: 'olena.k@tarven.example',
        branchId: 'branch-podil',
        masterId: 'mst-ostap',
        desiredDate: today,
        timeWindow: 'evening',
        status: 'waiting',
        createdAt: new Date(Date.now() - 7200000).toISOString(),
      },
    ],
    reviews: [
      {
        id: 'rev-1',
        clientId: 'cli-andriy',
        clientName: 'Андрій Мельник',
        masterId: 'mst-ostap',
        rating: 5,
        comment: 'Вперше не довелося пояснювати про вихор на потилиці — майстер відкрив картку і все зробив точно.',
        isPublic: true,
        adminAlertResolved: true,
        googleMapsBonusClaimed: true,
        createdAt: lastMonth,
      },
    ],
    careRecipes: [
      {
        id: 'cr-1',
        clientId: 'cli-andriy',
        masterId: 'mst-ostap',
        productName: 'Матова глина легкої фіксації (75 мл)',
        usageInstructions: 'Розігріти кількість розміром із горошину в долонях і нанести на сухе волосся від потилиці до чола.',
        priceUah: 540,
        reservedAtReception: false,
        createdAt: lastMonth,
      },
    ],
    promotions: [
      {
        id: 'promo-1',
        title: 'Знижка -15% на гарячі вікна того ж дня',
        description: 'Коли у вашій філії звільняється слот через скасування, підписники кабінету отримують миттєву пропозицію.',
        promoCode: 'HOT15',
        discountLabel: '-15%',
        validUntil: todayOffset(30),
        isActive: true,
      },
      {
        id: 'promo-2',
        title: 'Шостий візит за пів ціни для постійних гостей',
        description: 'Кожна 6-та стрижка в кабінеті автоматично отримує знижку 50% без паперових карток.',
        promoCode: 'REGULAR50',
        discountLabel: '-50% на 6-й візит',
        validUntil: todayOffset(90),
        isActive: true,
      },
    ],
    socialPosts: [
      {
        id: 'soc-1',
        platform: 'instagram',
        title: 'Як працює паспорт зачіски: показуємо нотатки майстра до та після візиту',
        url: 'https://instagram.com',
        coverUrl: '/assets/img/photo-f152759009-960.webp',
        publishedAt: todayOffset(-2),
      },
      {
        id: 'soc-2',
        platform: 'tiktok',
        title: '3 помилки при домашньому тонуванні — розбір від Ірини Коваль',
        url: 'https://tiktok.com',
        coverUrl: '/assets/img/photo-f145783454-960.webp',
        publishedAt: todayOffset(-4),
      },
      {
        id: 'soc-3',
        platform: 'youtube',
        title: 'Стрижка ножицями для хвилястого волосся: форма, що тримається 4 тижні',
        url: 'https://youtube.com',
        coverUrl: '/assets/img/photo-f102145781-960.webp',
        publishedAt: todayOffset(-7),
      },
      {
        id: 'soc-4',
        platform: 'instagram',
        title: 'Закулісся філії на Подолі: як готуємо гарячий рушник і стайлінг',
        url: 'https://instagram.com',
        coverUrl: '/assets/img/photo-f85184047-960.webp',
        publishedAt: todayOffset(-9),
      },
    ],
    masterclasses: [
      {
        id: 'mc-1',
        masterId: 'mst-iryna',
        branchId: 'branch-podil',
        title: 'Домашній догляд і вибір фарби без шкоди для шкіри голови',
        description: 'Жива зустріч у філії на Подолі: розберемо склади шампунів, безпечне тонування та відповімо на ваші запитання.',
        date: todayOffset(6),
        time: '18:30',
        capacity: 12,
        bookedCount: 8,
        priceUah: 350,
        registeredClientIds: [],
      },
      {
        id: 'mc-2',
        masterId: 'mst-dmytro',
        branchId: 'branch-pechersk',
        title: 'Укладка чоловічої стрижки та догляд за бородою за 5 хвилин',
        description: 'Практикум із феном, глиною та оліями: кожен учасник підбере власну схему укладки під свій тип волосся.',
        date: todayOffset(11),
        time: '19:00',
        capacity: 10,
        bookedCount: 5,
        priceUah: 300,
        registeredClientIds: [],
      },
    ],
    certificates: [],
    notifications: [
      {
        id: 'notif-1',
        recipientId: 'cli-andriy',
        channel: 'telegram',
        title: 'Нагадування за 24 год',
        body: `Чекаємо сьогодні о 14:00 у Тарвен на Подолі (майстер Остап Савченко).`,
        createdAt: new Date(Date.now() - 12 * 3600000).toISOString(),
        read: false,
      },
    ],
  };
}

interface SalonContextValue {
  state: SalonState;
  activeClient: ClientProfile;
  signInQuick: (fullName: string, contact: string, preferredBranchId: string) => ClientProfile;
  switchDemoClient: (clientId: string) => void;
  updateClientPrefs: (patch: Partial<ClientProfile>) => void;
  savePassport: (passport: Omit<HaircutPassport, 'updatedAt'>) => void;
  createBooking: (input: {
    branchId: string;
    masterId: string;
    serviceId: string;
    date: string;
    startTime: string;
    clientName: string;
    clientContact: string;
    clientComment: string;
    referenceWorkId?: string;
  }) => Appointment;
  repeatLastBooking: (date: string, startTime: string) => Appointment | null;
  updateAppointmentStatus: (
    appointmentId: string,
    status: Appointment['status'],
    actor: 'admin' | 'client' | 'master'
  ) => void;
  launchHotSlotFromCancelled: (appointmentId: string, discountPercent: number) => HotSlotOffer | null;
  launchManualHotSlot: (input: {
    branchId: string;
    masterId: string;
    serviceId: string;
    date: string;
    startTime: string;
    discountPercent: number;
  }) => HotSlotOffer;
  claimHotSlot: (offerId: string) => { ok: boolean; message: string; appointment?: Appointment };
  joinWaitlist: (input: {
    branchId: string;
    masterId: string | null;
    desiredDate: string;
    timeWindow: WaitlistEntry['timeWindow'];
  }) => void;
  addMasterNote: (note: Omit<MasterNote, 'id' | 'createdAt'>) => void;
  addCareRecipe: (recipe: Omit<CareRecipe, 'id' | 'createdAt' | 'reservedAtReception'>) => void;
  reserveCareRecipe: (recipeId: string) => void;
  submitSmartReview: (input: {
    masterId: string;
    appointmentId?: string;
    rating: 1 | 2 | 3 | 4 | 5;
    comment: string;
  }) => { review: ReviewItem; routing: ReturnType<typeof classifySmartReview> };
  resolveReviewAlert: (reviewId: string) => void;
  addPromotion: (promo: Omit<PromotionItem, 'id' | 'isActive'>) => void;
  togglePromotion: (promoId: string) => void;
  addSocialPost: (post: Omit<SocialPostItem, 'id' | 'publishedAt'>) => void;
  removeSocialPost: (postId: string) => void;
  registerForMasterclass: (masterclassId: string) => { ok: boolean; message: string };
  createGiftCertificate: (input: {
    purchaserName: string;
    recipientName: string;
    amountUah: number;
    paymentProvider: PaymentProviderId;
  }) => GiftCertificateItem;
  toggleAutoConfirmRegulars: () => void;
  resetDemoState: () => void;
}

const SalonContext = createContext<SalonContextValue | null>(null);

export function SalonProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SalonState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SalonState;
        if (parsed && Array.isArray(parsed.clients) && parsed.clients.length > 0) {
          setState(parsed);
        }
      }
    } catch {
      // Ignore malformed storage and keep fresh seed
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const activeClient = useMemo(() => {
    return state.clients.find((c) => c.id === state.activeClientId) ?? state.clients[0];
  }, [state.clients, state.activeClientId]);

  const value = useMemo<SalonContextValue>(() => {
    const signInQuick = (fullName: string, contact: string, preferredBranchId: string) => {
      const trimmedContact = contact.trim();
      const isEmail = trimmedContact.includes('@');
      const existing = state.clients.find(
        (c) =>
          (isEmail && c.email.toLowerCase() === trimmedContact.toLowerCase()) ||
          (!isEmail && c.phone && c.phone === trimmedContact)
      );
      if (existing) {
        setState((prev) => ({ ...prev, activeClientId: existing.id }));
        return existing;
      }

      const id = `cli-${Date.now()}`;
      const slugPart = fullName
        .trim()
        .toUpperCase()
        .replace(/[^A-ZА-ЯІЇЄ0-9]/g, '')
        .slice(0, 6) || 'GUEST';
      const newClient: ClientProfile = {
        id,
        role: 'client',
        fullName: fullName.trim(),
        phone: isEmail ? '' : trimmedContact,
        email: isEmail ? trimmedContact : '',
        telegramConnected: false,
        preferredBranchId,
        preferredMasterId: SALON_CONFIG.masters[0].id,
        districtLabel: SALON_CONFIG.branches.find((b) => b.id === preferredBranchId)?.district ?? 'Київ',
        isNearbyBranch: true,
        hotSlotsOptIn: true,
        loyaltyTier: 'newcomer',
        visitsCount: 0,
        bonusPoints: 50,
        avgVisitCycleDays: 28,
        lastVisitAt: null,
        referralCode: `TARVEN-${slugPart}-${String(Date.now()).slice(-3)}`,
        autoConfirmEligible: false,
      };

      setState((prev) => ({
        ...prev,
        activeClientId: id,
        clients: [newClient, ...prev.clients],
        passports: {
          ...prev.passports,
          [id]: {
            clientId: id,
            styleChips: [],
            comfortMode: 'depends' as ComfortMode,
            favoriteDrink: 'Вода без газу',
            clientNotes: '',
            referencePhotoUrl: '',
            updatedAt: new Date().toISOString(),
          },
        },
        notifications: [
          {
            id: `notif-${Date.now()}`,
            recipientId: id,
            channel: isEmail ? 'email' : 'sms',
            title: 'Кабінет у Тарвен створено',
            body: 'Заповніть Паспорт зачіски — майстер побачить усі нюанси перед вашим візитом.',
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      return newClient;
    };

    const switchDemoClient = (clientId: string) => {
      setState((prev) => ({ ...prev, activeClientId: clientId }));
    };

    const updateClientPrefs = (patch: Partial<ClientProfile>) => {
      setState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) =>
          c.id === prev.activeClientId ? { ...c, ...patch } : c
        ),
      }));
    };

    const savePassport = (passport: Omit<HaircutPassport, 'updatedAt'>) => {
      setState((prev) => ({
        ...prev,
        passports: {
          ...prev.passports,
          [passport.clientId]: {
            ...passport,
            updatedAt: new Date().toISOString(),
          },
        },
      }));
    };

    const createBooking: SalonContextValue['createBooking'] = (input) => {
      const service = SALON_CONFIG.services.find((s) => s.id === input.serviceId) ?? SALON_CONFIG.services[0];
      const client = state.clients.find((c) => c.id === state.activeClientId);
      const isSixthVisit = client ? (client.visitsCount + 1) % SALON_CONFIG.loyaltyRules.freeOrHalfOffEveryNthVisit === 0 : false;
      const baseDiscount = client ? getLoyaltyDiscountPercent(client.loyaltyTier) : 0;
      const discountPercent = isSixthVisit ? 50 : baseDiscount;
      const shouldAutoConfirm = Boolean(state.autoConfirmRegulars && client?.autoConfirmEligible);

      const newAppointment: Appointment = {
        id: `appt-${Date.now()}`,
        branchId: input.branchId,
        masterId: input.masterId,
        clientId: client?.id ?? 'guest',
        clientName: input.clientName,
        clientContact: input.clientContact,
        serviceId: service.id,
        date: input.date,
        startTime: input.startTime,
        durationMin: service.durationMin,
        status: shouldAutoConfirm ? 'confirmed' : 'pending',
        priceUah: applyDiscount(service.priceUah, discountPercent),
        discountPercent,
        referenceWorkId: input.referenceWorkId,
        clientComment: input.clientComment,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        appointments: [newAppointment, ...prev.appointments],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            recipientId: newAppointment.clientId,
            channel: client?.telegramConnected ? 'telegram' : 'email',
            title: shouldAutoConfirm ? 'Запис автоматично підтверджено' : 'Заявку на запис отримано',
            body: shouldAutoConfirm
              ? `Чекаємо ${input.date} о ${input.startTime}. Як постійному клієнту, слот підтверджено одразу.`
              : `Заявка на ${input.date} о ${input.startTime} передана адміністратору. Щойно підтвердимо — прийде сповіщення.`,
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      return newAppointment;
    };

    const repeatLastBooking = (date: string, startTime: string): Appointment | null => {
      const last = state.appointments.find((a) => a.clientId === activeClient.id);
      const serviceId = last?.serviceId ?? SALON_CONFIG.services[0].id;
      const masterId = last?.masterId ?? activeClient.preferredMasterId;
      const branchId = last?.branchId ?? activeClient.preferredBranchId;
      return createBooking({
        branchId,
        masterId,
        serviceId,
        date,
        startTime,
        clientName: activeClient.fullName,
        clientContact: activeClient.email || activeClient.phone,
        clientComment: 'Повтор останнього запису за Паспортом зачіски',
      });
    };

    const updateAppointmentStatus: SalonContextValue['updateAppointmentStatus'] = (
      appointmentId,
      status,
      actor
    ) => {
      setState((prev) => {
        const target = prev.appointments.find((a) => a.id === appointmentId);
        if (!target) return prev;

        const nextAppointments = prev.appointments.map((a) =>
          a.id === appointmentId ? { ...a, status } : a
        );

        let nextClients = prev.clients;
        if (status === 'completed' && target.status !== 'completed') {
          nextClients = prev.clients.map((c) => {
            if (c.id !== target.clientId) return c;
            const visitsCount = c.visitsCount + 1;
            const loyaltyTier = calculateLoyaltyTier(visitsCount);
            return {
              ...c,
              visitsCount,
              loyaltyTier,
              bonusPoints: c.bonusPoints + 40,
              lastVisitAt: new Date().toISOString(),
              autoConfirmEligible: visitsCount >= 2,
            };
          });
        }

        const statusTitleMap: Record<Appointment['status'], string> = {
          confirmed: 'Запис підтверджено адміністратором',
          cancelled: actor === 'client' ? 'Ви скасували запис' : 'Запис скасовано адміністратором',
          completed: 'Візит завершено — оцініть стрижку за 10 секунд',
          pending: 'Запис очікує підтвердження',
          no_show: 'Позначено неявку',
        };

        return {
          ...prev,
          appointments: nextAppointments,
          clients: nextClients,
          notifications: [
            {
              id: `notif-${Date.now()}`,
              recipientId: target.clientId,
              channel: 'telegram',
              title: statusTitleMap[status],
              body: `Візит на ${target.date} о ${target.startTime}.`,
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
    };

    const launchManualHotSlot: SalonContextValue['launchManualHotSlot'] = (input) => {
      const ranked = rankClientsForHotSlot(state.clients, state.waitlist, {
        branchId: input.branchId,
        masterId: input.masterId,
        date: input.date,
      });

      const offer: HotSlotOffer = {
        id: `hot-${Date.now()}`,
        branchId: input.branchId,
        masterId: input.masterId,
        serviceId: input.serviceId,
        date: input.date,
        startTime: input.startTime,
        discountPercent: input.discountPercent,
        status: 'open',
        notifiedCount: ranked.length,
        expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      };

      const masterName =
        SALON_CONFIG.masters.find((m) => m.id === input.masterId)?.displayName ?? 'майстра';

      setState((prev) => ({
        ...prev,
        hotSlots: [offer, ...prev.hotSlots],
        notifications: [
          ...ranked.map((r, idx) => ({
            id: `notif-${Date.now()}-${idx}`,
            recipientId: r.client.id,
            channel: r.client.telegramConnected ? ('telegram' as const) : ('email' as const),
            title: `Гаряче вікно -${input.discountPercent}% сьогодні о ${input.startTime}`,
            body: `Звільнився слот у ${masterName} (${r.reason}). Хто перший натисне «Забрати вікно» — бронює миттєво.`,
            createdAt: new Date().toISOString(),
            read: false,
          })),
          ...prev.notifications,
        ],
      }));

      return offer;
    };

    const launchHotSlotFromCancelled = (appointmentId: string, discountPercent: number) => {
      const appt = state.appointments.find((a) => a.id === appointmentId);
      if (!appt) return null;
      return launchManualHotSlot({
        branchId: appt.branchId,
        masterId: appt.masterId,
        serviceId: appt.serviceId,
        date: appt.date,
        startTime: appt.startTime,
        discountPercent,
      });
    };

    const claimHotSlot: SalonContextValue['claimHotSlot'] = (offerId) => {
      const offer = state.hotSlots.find((h) => h.id === offerId);
      if (!offer || offer.status !== 'open') {
        return { ok: false, message: 'Це гаряче вікно вже встиг забрати інший клієнт.' };
      }
      const service =
        SALON_CONFIG.services.find((s) => s.id === offer.serviceId) ?? SALON_CONFIG.services[0];
      const finalPrice = applyDiscount(service.priceUah, offer.discountPercent);
      const appt: Appointment = {
        id: `appt-${Date.now()}`,
        branchId: offer.branchId,
        masterId: offer.masterId,
        clientId: activeClient.id,
        clientName: activeClient.fullName,
        clientContact: activeClient.email || activeClient.phone,
        serviceId: service.id,
        date: offer.date,
        startTime: offer.startTime,
        durationMin: service.durationMin,
        status: 'confirmed',
        priceUah: finalPrice,
        discountPercent: offer.discountPercent,
        clientComment: `Заброньовано через Гаряче вікно (-${offer.discountPercent}%)`,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        hotSlots: prev.hotSlots.map((h) =>
          h.id === offerId
            ? {
                ...h,
                status: 'claimed',
                claimedByClientId: activeClient.id,
                claimedByName: activeClient.fullName,
              }
            : h
        ),
        appointments: [appt, ...prev.appointments],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            recipientId: activeClient.id,
            channel: activeClient.telegramConnected ? 'telegram' : 'email',
            title: `Гаряче вікно -${offer.discountPercent}% за вами`,
            body: `Слот ${offer.date} о ${offer.startTime} підтверджено миттєво. Ціна зі знижкою: ${finalPrice} грн.`,
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      return { ok: true, message: 'Слот миттєво закріплено за вами зі знижкою!', appointment: appt };
    };

    const joinWaitlist: SalonContextValue['joinWaitlist'] = (input) => {
      const entry: WaitlistEntry = {
        id: `wl-${Date.now()}`,
        clientId: activeClient.id,
        clientName: activeClient.fullName,
        clientContact: activeClient.email || activeClient.phone,
        branchId: input.branchId,
        masterId: input.masterId,
        desiredDate: input.desiredDate,
        timeWindow: input.timeWindow,
        status: 'waiting',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        waitlist: [entry, ...prev.waitlist],
      }));
    };

    const addMasterNote: SalonContextValue['addMasterNote'] = (note) => {
      const item: MasterNote = {
        ...note,
        id: `mn-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        masterNotes: [item, ...prev.masterNotes],
      }));
    };

    const addCareRecipe: SalonContextValue['addCareRecipe'] = (recipe) => {
      const item: CareRecipe = {
        ...recipe,
        id: `cr-${Date.now()}`,
        reservedAtReception: false,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        careRecipes: [item, ...prev.careRecipes],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            recipientId: recipe.clientId,
            channel: 'email',
            title: 'Майстер додав персональний рецепт догляду',
            body: `Рекомендація: ${recipe.productName}. Перегляньте в кабінеті.`,
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    };

    const reserveCareRecipe = (recipeId: string) => {
      setState((prev) => ({
        ...prev,
        careRecipes: prev.careRecipes.map((r) =>
          r.id === recipeId ? { ...r, reservedAtReception: true } : r
        ),
      }));
    };

    const submitSmartReview: SalonContextValue['submitSmartReview'] = (input) => {
      const routing = classifySmartReview(input.rating);
      const review: ReviewItem = {
        id: `rev-${Date.now()}`,
        appointmentId: input.appointmentId,
        clientId: activeClient.id,
        clientName: activeClient.fullName,
        masterId: input.masterId,
        rating: input.rating,
        comment: input.comment.trim(),
        isPublic: routing.publishPublicly,
        adminAlertResolved: !routing.triggerPrivateAdminAlert,
        googleMapsBonusClaimed: false,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
        clients: prev.clients.map((c) =>
          c.id === activeClient.id
            ? { ...c, bonusPoints: c.bonusPoints + routing.bonusPointsAwarded }
            : c
        ),
      }));

      return { review, routing };
    };

    const resolveReviewAlert = (reviewId: string) => {
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, adminAlertResolved: true } : r
        ),
      }));
    };

    const addPromotion: SalonContextValue['addPromotion'] = (promo) => {
      setState((prev) => ({
        ...prev,
        promotions: [
          { ...promo, id: `promo-${Date.now()}`, isActive: true },
          ...prev.promotions,
        ],
      }));
    };

    const togglePromotion = (promoId: string) => {
      setState((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p) =>
          p.id === promoId ? { ...p, isActive: !p.isActive } : p
        ),
      }));
    };

    const addSocialPost: SalonContextValue['addSocialPost'] = (post) => {
      setState((prev) => ({
        ...prev,
        socialPosts: [
          {
            ...post,
            id: `soc-${Date.now()}`,
            publishedAt: todayOffset(0),
          },
          ...prev.socialPosts,
        ],
      }));
    };

    const removeSocialPost = (postId: string) => {
      setState((prev) => ({
        ...prev,
        socialPosts: prev.socialPosts.filter((p) => p.id !== postId),
      }));
    };

    const registerForMasterclass = (masterclassId: string) => {
      const mc = state.masterclasses.find((m) => m.id === masterclassId);
      if (!mc) return { ok: false, message: 'Подію не знайдено.' };
      if (mc.registeredClientIds.includes(activeClient.id)) {
        return { ok: false, message: 'Ви вже записані на цей майстер-клас.' };
      }
      if (mc.bookedCount >= mc.capacity) {
        return { ok: false, message: 'Усі місця вже зайняті.' };
      }
      setState((prev) => ({
        ...prev,
        masterclasses: prev.masterclasses.map((m) =>
          m.id === masterclassId
            ? {
                ...m,
                bookedCount: m.bookedCount + 1,
                registeredClientIds: [...m.registeredClientIds, activeClient.id],
              }
            : m
        ),
      }));
      return { ok: true, message: 'Місце на майстер-класі заброньовано!' };
    };

    const createGiftCertificate: SalonContextValue['createGiftCertificate'] = (input) => {
      const cert: GiftCertificateItem = {
        id: `cert-${Date.now()}`,
        code: `TRV-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${String(Date.now()).slice(-4)}`,
        purchaserName: input.purchaserName,
        recipientName: input.recipientName,
        amountUah: input.amountUah,
        paymentProvider: input.paymentProvider,
        status: input.paymentProvider === 'pay_at_salon' ? 'pending_payment' : 'active',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        certificates: [cert, ...prev.certificates],
      }));
      return cert;
    };

    const toggleAutoConfirmRegulars = () => {
      setState((prev) => ({ ...prev, autoConfirmRegulars: !prev.autoConfirmRegulars }));
    };

    const resetDemoState = () => {
      const fresh = createInitialState();
      setState(fresh);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // ignore
      }
    };

    return {
      state,
      activeClient,
      signInQuick,
      switchDemoClient,
      updateClientPrefs,
      savePassport,
      createBooking,
      repeatLastBooking,
      updateAppointmentStatus,
      launchHotSlotFromCancelled,
      launchManualHotSlot,
      claimHotSlot,
      joinWaitlist,
      addMasterNote,
      addCareRecipe,
      reserveCareRecipe,
      submitSmartReview,
      resolveReviewAlert,
      addPromotion,
      togglePromotion,
      addSocialPost,
      removeSocialPost,
      registerForMasterclass,
      createGiftCertificate,
      toggleAutoConfirmRegulars,
      resetDemoState,
    };
  }, [state, activeClient]);

  return <SalonContext.Provider value={value}>{children}</SalonContext.Provider>;
}

export function useSalon(): SalonContextValue {
  const ctx = useContext(SalonContext);
  if (!ctx) {
    throw new Error('useSalon must be used within SalonProvider');
  }
  return ctx;
}
