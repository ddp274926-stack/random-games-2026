import {useCallback, useEffect, useRef, useState} from 'react';
import {
  DEFAULT_BANNERS,
  DEFAULT_RTP_CONFIG,
  DEFAULT_VOUCHERS,
  getRankForXp,
  GIFT_BY_ID,
  INITIAL_LIVE_DROPS,
  INITIAL_TICKETS,
  ROLE_META,
} from '../data/catalog';
import {getOrCreateClientId} from '../utils/clientId';
import type {
  AuditLogEntry,
  BannerTheme,
  GameId,
  GameStatBucket,
  GiftDefinition,
  GiftRarity,
  Giveaway,
  LiveDropItem,
  ManagedPlayer,
  NftRefVerification,
  OwnedGift,
  PaymentMethod,
  PermissionKey,
  PromoBanner,
  RefCode,
  RtpConfig,
  StaffRole,
  SupportCategory,
  SupportStatus,
  SupportTicket,
  Transaction,
  TransactionType,
  Voucher,
  WithdrawalRequest,
} from '../types/app';

const STORAGE_KEY = 'vortex_stars_state_v5';

interface TelegramUserData {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  is_premium?: boolean;
}

interface TelegramWebApp {
  initData?: string;
  initDataUnsafe?: {user?: TelegramUserData};
  version?: string;
  isVersionAtLeast?: (version: string) => boolean;
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  openInvoice?: (
    url: string,
    callback?: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void
  ) => void;
}

function getTelegramWebApp(): TelegramWebApp | null {
  try {
    return (window as unknown as {Telegram?: {WebApp?: TelegramWebApp}}).Telegram?.WebApp ?? null;
  } catch {
    return null;
  }
}

function supportsTelegramMethod(tg: TelegramWebApp | null, minVersion: string): boolean {
  if (!tg) return false;
  if (typeof tg.isVersionAtLeast === 'function') {
    return tg.isVersionAtLeast(minVersion);
  }
  const parsed = parseFloat(tg.version || '0');
  return Number.isFinite(parsed) && parsed >= parseFloat(minVersion);
}

function getTelegramUser(): TelegramUserData | null {
  try {
    const tg = getTelegramWebApp();
    if (!tg) return null;
    tg.ready?.();
    tg.expand?.();
    if (supportsTelegramMethod(tg, '6.1')) {
      tg.setHeaderColor?.('#070b0d');
      tg.setBackgroundColor?.('#06090a');
    }
    return tg.initDataUnsafe?.user ?? null;
  } catch {
    return null;
  }
}

export interface PersistedState {
  balance: number;
  xp: number;
  streakDays: number;
  lastStreakClaimDate: string;
  rakeback: number;
  bestWin: number;
  winsCount: number;
  totalActions: number;
  depositsCount: number;
  spentCount: number;
  withdrawalsCount: number;
  totalTurnover: number;
  pvpTurnover: number;
  walletConnected: boolean;
  walletAddress: string;
  isTelegramApp: boolean;
  tgUserId: number | null;
  tgPhotoUrl: string;
  userName: string;
  userHandle: string;
  daysWithUs: number;
  lastDailyCaseAt: number;
  claimedCalendarDays: number[];
  soundEnabled: boolean;
  garlandEnabled: boolean;
  inventory: OwnedGift[];
  transactions: Transaction[];
  withdrawals: WithdrawalRequest[];
  banners: PromoBanner[];
  liveDrops: LiveDropItem[];
  vouchers: Voucher[];
  nftRefCheck: NftRefVerification;
  refCodes: RefCode[];
  giveaways: Giveaway[];
  tickets: SupportTicket[];
  totalRefEarned: number;
  totalReferrals: number;
  activeRoleOverride: StaffRole;
  rolePermissions: Record<'engineer' | 'admin' | 'moderator' | 'support', PermissionKey[]>;
  disabledGames: GameId[];
  disabledCases: string[];
  joinedGiveawayIds: string[];
  totalDepositedStars: number;
  refCodeUsed: string;
  players: ManagedPlayer[];
  gameStats: GameStatBucket[];
  auditLogs: AuditLogEntry[];
}

const DEFAULT_GAME_STATS: GameStatBucket[] = [
  {game: 'Орбита (Crash)', bets: 0, turnover: 0, payouts: 0},
  {game: 'MineSlot', bets: 0, turnover: 0, payouts: 0},
  {game: 'Кирка', bets: 0, turnover: 0, payouts: 0},
  {game: 'Апгрейдер', bets: 0, turnover: 0, payouts: 0},
  {game: 'UFC Дуэль', bets: 0, turnover: 0, payouts: 0},
  {game: 'PVP', bets: 0, turnover: 0, payouts: 0},
  {game: 'Кейсы', bets: 0, turnover: 0, payouts: 0},
];

function makeInitialState(): PersistedState {
  const now = Date.now();
  return {
    balance: 0,
    xp: 0,
    streakDays: 0,
    lastStreakClaimDate: '',
    rakeback: 0,
    bestWin: 0,
    winsCount: 0,
    totalActions: 0,
    depositsCount: 0,
    spentCount: 0,
    withdrawalsCount: 0,
    totalTurnover: 0,
    pvpTurnover: 0,
    walletConnected: false,
    walletAddress: '',
    isTelegramApp: false,
    tgUserId: null,
    tgPhotoUrl: '',
    userName: 'Игрок',
    userHandle: '@player',
    daysWithUs: 1,
    lastDailyCaseAt: 0,
    claimedCalendarDays: [],
    soundEnabled: true,
    garlandEnabled: true,
    inventory: [],
    transactions: [],
    withdrawals: [],
    banners: DEFAULT_BANNERS,
    liveDrops: INITIAL_LIVE_DROPS,
    vouchers: DEFAULT_VOUCHERS,
    nftRefCheck: {
      premiumFriendInvited: false,
      friendHasNftInProfile: false,
      invitedPremiumHandle: '',
    },
    refCodes: [],
    giveaways: [
      {
        id: 'GW-201',
        title: 'Старт сезона Vortex',
        prizeStars: 250,
        participants: 1,
        endsAt: now + 1000 * 60 * 60 * 18,
        status: 'active',
      },
    ],
    tickets: INITIAL_TICKETS,
    totalRefEarned: 0,
    totalReferrals: 0,
    activeRoleOverride: 'player',
    rolePermissions: {
      engineer: [...ROLE_META.engineer.defaultPerms],
      admin: [...ROLE_META.admin.defaultPerms],
      moderator: [...ROLE_META.moderator.defaultPerms],
      support: [...ROLE_META.support.defaultPerms],
    },
    disabledGames: [],
    disabledCases: [],
    joinedGiveawayIds: [],
    totalDepositedStars: 0,
    refCodeUsed: '',
    players: [
      {
        id: 'player-self',
        name: 'Игрок',
        handle: '@player',
        avatarColor: 'from-[#19f0a4] to-teal-800',
        balance: 0,
        totalTurnover: 0,
        pvpTurnover: 0,
        winsCount: 0,
        bestWin: 0,
        role: 'player',
        banned: false,
        withdrawFrozen: false,
        tgPremiumRefVerified: false,
        nftProfileFriendVerified: false,
        note: 'Основной аккаунт',
        joinedAt: now,
        lastActiveAt: now,
        isCurrentUser: true,
      },
    ],
    gameStats: DEFAULT_GAME_STATS,
    auditLogs: [],
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return makeInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const base = makeInitialState();
    const seenTxIds = new Set<string>();
    const rawTransactions = Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions;
    const dedupedTransactions = rawTransactions.map((tx, idx) => {
      if (!seenTxIds.has(tx.id)) {
        seenTxIds.add(tx.id);
        return tx;
      }
      const uniqueId = `${tx.id}-${idx}`;
      seenTxIds.add(uniqueId);
      return {...tx, id: uniqueId};
    });
    return {
      ...base,
      ...parsed,
      transactions: dedupedTransactions,
      xp: typeof parsed.xp === 'number' ? parsed.xp : Math.round(parsed.totalTurnover || base.xp),
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : base.streakDays,
      lastStreakClaimDate: typeof parsed.lastStreakClaimDate === 'string' ? parsed.lastStreakClaimDate : '',
      players: parsed.players?.length ? parsed.players : base.players,
      gameStats: parsed.gameStats?.length ? parsed.gameStats : base.gameStats,
      auditLogs: parsed.auditLogs?.length ? parsed.auditLogs : base.auditLogs,
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
      banners: Array.isArray(parsed.banners) ? parsed.banners : base.banners,
      liveDrops: Array.isArray(parsed.liveDrops) && parsed.liveDrops.length ? parsed.liveDrops : base.liveDrops,
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : base.vouchers,
      nftRefCheck: parsed.nftRefCheck || base.nftRefCheck,
      rolePermissions: parsed.rolePermissions
        ? {
            engineer: Array.isArray(parsed.rolePermissions.engineer)
              ? parsed.rolePermissions.engineer
              : base.rolePermissions.engineer,
            admin: Array.isArray(parsed.rolePermissions.admin)
              ? parsed.rolePermissions.admin
              : base.rolePermissions.admin,
            moderator: Array.isArray(parsed.rolePermissions.moderator)
              ? parsed.rolePermissions.moderator
              : base.rolePermissions.moderator,
            support: Array.isArray(parsed.rolePermissions.support)
              ? parsed.rolePermissions.support
              : base.rolePermissions.support,
          }
        : base.rolePermissions,
      disabledGames: Array.isArray(parsed.disabledGames) ? parsed.disabledGames : [],
      disabledCases: Array.isArray(parsed.disabledCases) ? parsed.disabledCases : [],
      joinedGiveawayIds: Array.isArray(parsed.joinedGiveawayIds) ? parsed.joinedGiveawayIds : [],
      totalDepositedStars: typeof parsed.totalDepositedStars === 'number' ? parsed.totalDepositedStars : 0,
      refCodeUsed: typeof parsed.refCodeUsed === 'string' ? parsed.refCodeUsed : '',
    };
  } catch {
    return makeInitialState();
  }
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatStars(n: number): string {
  const fixed = Math.abs(n % 1) < 0.005 ? Math.round(n).toString() : n.toFixed(2).replace('.', ',');
  return fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function resolveGameBucket(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('crash') || lower.includes('орбит') || lower.includes('ракет')) return 'Орбита (Crash)';
  if (lower.includes('mineslot')) return 'MineSlot';
  if (lower.includes('кирк')) return 'Кирка';
  if (lower.includes('апгрейд')) return 'Апгрейдер';
  if (lower.includes('ufc')) return 'UFC Дуэль';
  if (lower.includes('pvp')) return 'PVP';
  if (lower.includes('кейс')) return 'Кейсы';
  return 'Орбита (Crash)';
}

export function useGameStore() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const stateRef = useRef(state);
  stateRef.current = state;
  const lastCheckinKeyRef = useRef('');
  const [toast, setToast] = useState<{id: number; text: string; tone?: 'emerald' | 'gold' | 'red'} | null>(null);
  const [rtpConfig, setRtpConfig] = useState<RtpConfig>(() => ({...DEFAULT_RTP_CONFIG}));
  const [giftPrices, setGiftPrices] = useState<Record<string, number>>({});

  // Sync real Telegram Mini App user profile when launched inside Telegram
  useEffect(() => {
    const tgUser = getTelegramUser();
    if (!tgUser) return;
    const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim() || `User ${tgUser.id}`;
    const handle = tgUser.username ? `@${tgUser.username}` : `id${tgUser.id}`;
    setState((prev) => ({
      ...prev,
      isTelegramApp: true,
      tgUserId: tgUser.id,
      tgPhotoUrl: tgUser.photo_url || '',
      userName: fullName,
      userHandle: handle,
      players: prev.players.map((p) =>
        p.isCurrentUser
          ? {
              ...p,
              tgId: tgUser.id,
              photoUrl: tgUser.photo_url || p.photoUrl,
              name: fullName,
              handle,
              lastActiveAt: Date.now(),
            }
          : p
      ),
    }));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Sync real user profile with shared server database (cross-device PC <-> Phone)
  useEffect(() => {
    const clientId = getOrCreateClientId(state.tgUserId);
    let cancelled = false;
    const syncProfile = async () => {
      try {
        const resp = await fetch('/api/sync/profile', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            clientId,
            tgId: stateRef.current.tgUserId,
            name: stateRef.current.userName,
            handle: stateRef.current.userHandle,
            photoUrl: stateRef.current.tgPhotoUrl || undefined,
            balance: stateRef.current.balance,
            totalTurnover: stateRef.current.totalTurnover,
            pvpTurnover: stateRef.current.pvpTurnover,
            winsCount: stateRef.current.winsCount,
            bestWin: stateRef.current.bestWin,
          }),
        });
        if (!resp.ok || cancelled) return;
        const data = (await resp.json().catch(() => ({}))) as {
          balanceDelta?: number;
          banned?: boolean;
          withdrawFrozen?: boolean;
          tgPremiumRefVerified?: boolean;
          nftProfileFriendVerified?: boolean;
        };
        const delta = Number(data.balanceDelta) || 0;
        if (
          delta !== 0 ||
          typeof data.banned === 'boolean' ||
          typeof data.withdrawFrozen === 'boolean'
        ) {
          setState((prev) => {
            const nextBal = delta !== 0 ? Math.max(0, round2(prev.balance + delta)) : prev.balance;
            return {
              ...prev,
              balance: nextBal,
              nftRefCheck: {
                ...prev.nftRefCheck,
                premiumFriendInvited: Boolean(data.tgPremiumRefVerified ?? prev.nftRefCheck.premiumFriendInvited),
                friendHasNftInProfile: Boolean(data.nftProfileFriendVerified ?? prev.nftRefCheck.friendHasNftInProfile),
              },
              transactions:
                delta !== 0
                  ? addTx(
                      prev,
                      delta > 0 ? 'bonus' : 'admin',
                      delta > 0 ? 'Начисление от администрации' : 'Корректировка баланса',
                      'Синхронизация с сервером',
                      delta
                    )
                  : prev.transactions,
              players: prev.players.map((p) =>
                p.isCurrentUser
                  ? {
                      ...p,
                      balance: nextBal,
                      banned: data.banned ?? p.banned,
                      withdrawFrozen: data.withdrawFrozen ?? p.withdrawFrozen,
                      tgPremiumRefVerified: data.tgPremiumRefVerified ?? p.tgPremiumRefVerified,
                      nftProfileFriendVerified: data.nftProfileFriendVerified ?? p.nftProfileFriendVerified,
                    }
                  : p
              ),
            };
          });
        }
      } catch {
        // ignore transient network failure
      }
    };

    const timer = window.setTimeout(() => {
      void syncProfile();
    }, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    state.userHandle,
    state.userName,
    state.tgUserId,
    state.balance,
    state.totalTurnover,
    state.winsCount,
    state.bestWin,
  ]);

  // Load shared giveaways from server on mount
  const refreshGiveaways = useCallback(async () => {
    try {
      const resp = await fetch('/api/giveaways');
      if (!resp.ok) return;
      const data = (await resp.json().catch(() => ({}))) as {giveaways?: Giveaway[]};
      if (Array.isArray(data.giveaways)) {
        const clientId = getOrCreateClientId(stateRef.current.tgUserId);
        const joined = data.giveaways
          .filter((gw) => Array.isArray(gw.participantIds) && gw.participantIds.includes(clientId))
          .map((gw) => gw.id);
        setState((prev) => ({
          ...prev,
          giveaways: data.giveaways!,
          joinedGiveawayIds: Array.from(new Set([...prev.joinedGiveawayIds, ...joined])),
        }));
      }
    } catch {
      // ignore
    }
  }, []);

  // Load user's own support tickets from server so PC <-> Phone stay synced
  const refreshUserTickets = useCallback(async () => {
    try {
      const clientId = getOrCreateClientId(stateRef.current.tgUserId);
      const resp = await fetch(`/api/support/tickets?clientId=${encodeURIComponent(clientId)}`);
      if (!resp.ok) return;
      const data = (await resp.json().catch(() => ({}))) as {tickets?: SupportTicket[]};
      if (Array.isArray(data.tickets)) {
        setState((prev) => {
          const serverIds = new Set(data.tickets!.map((t) => t.id));
          const others = prev.tickets.filter((t) => !serverIds.has(t.id) && t.userHandle !== prev.userHandle);
          return {
            ...prev,
            tickets: [...data.tickets!, ...others],
          };
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshRtpConfig = useCallback(async () => {
    try {
      const resp = await fetch('/api/config/rtp');
      if (!resp.ok) return;
      const data = (await resp.json().catch(() => ({}))) as {rtpConfig?: Partial<RtpConfig>};
      if (data.rtpConfig && typeof data.rtpConfig === 'object') {
        setRtpConfig((prev) => ({
          upgrader: Number(data.rtpConfig?.upgrader) || prev.upgrader,
          crash: Number(data.rtpConfig?.crash) || prev.crash,
          mineslot: Number(data.rtpConfig?.mineslot) || prev.mineslot,
          pickaxe: Number(data.rtpConfig?.pickaxe) || prev.pickaxe,
          chance: Number(data.rtpConfig?.chance) || prev.chance,
          ufc: Number(data.rtpConfig?.ufc) || prev.ufc,
        }));
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshGiftPrices = useCallback(async () => {
    try {
      const resp = await fetch('/api/config/gifts');
      if (!resp.ok) return;
      const data = (await resp.json().catch(() => ({}))) as {giftPrices?: Record<string, number>};
      if (data.giftPrices && typeof data.giftPrices === 'object') {
        setGiftPrices(data.giftPrices);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshGiveaways();
    void refreshUserTickets();
    void refreshRtpConfig();
    void refreshGiftPrices();
  }, [refreshGiveaways, refreshUserTickets, refreshRtpConfig, refreshGiftPrices]);

  // Report basic session telemetry to Express server for Owner DATA & anti-fraud view
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('startapp') || params.get('ref') || state.refCodeUsed || '';
    if (refParam && !state.refCodeUsed) {
      setState((prev) => ({...prev, refCodeUsed: refParam.slice(0, 40)}));
      return;
    }
    const key = `${state.userHandle}|${state.userName}|${state.tgUserId ?? ''}|${state.isTelegramApp}|${state.totalDepositedStars}|${refParam}`;
    const timer = window.setTimeout(() => {
      if (lastCheckinKeyRef.current === key) return;
      lastCheckinKeyRef.current = key;
      fetch('/api/telemetry/checkin', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          handle: state.userHandle,
          name: state.userName,
          tgId: state.tgUserId,
          isTelegramApp: state.isTelegramApp,
          totalDeposited: state.totalDepositedStars,
          refCodeUsed: refParam,
        }),
      }).catch(() => {});
    }, 800);
    return () => window.clearTimeout(timer);
  }, [state.userHandle, state.userName, state.tgUserId, state.isTelegramApp, state.totalDepositedStars, state.refCodeUsed]);

  const showToast = useCallback((text: string, tone: 'emerald' | 'gold' | 'red' = 'emerald') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToast({id, text, tone});
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  const addTx = (
    prev: PersistedState,
    type: TransactionType,
    title: string,
    subtitle: string,
    amount: number,
    details?: string,
    gameTag?: string
  ): Transaction[] => {
    const existingIds = new Set(prev.transactions.map((t) => t.id));
    let candidate = `TX-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
    while (existingIds.has(candidate)) {
      candidate = `TX-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.floor(100 + Math.random() * 899)}`;
    }
    const tx: Transaction = {
      id: candidate,
      type,
      title,
      subtitle,
      amount: round2(amount),
      createdAt: Date.now(),
      gameTag,
      details,
    };
    return [tx, ...prev.transactions].slice(0, 120);
  };

  const pushAudit = (prev: PersistedState, action: string, target: string): AuditLogEntry[] => {
    const entry: AuditLogEntry = {
      id: `AUD-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      actor: prev.userHandle,
      action,
      target,
      createdAt: Date.now(),
    };
    return [entry, ...prev.auditLogs].slice(0, 60);
  };

  const syncSelfPlayer = (prev: PersistedState, patch: Partial<ManagedPlayer>): ManagedPlayer[] =>
    prev.players.map((p) => (p.isCurrentUser ? {...p, ...patch, lastActiveAt: Date.now()} : p));

  const hasPermission = useCallback(
    (perm: PermissionKey) => {
      const role = state.activeRoleOverride;
      if (role === 'owner') return true;
      if (role === 'player') return false;
      return (state.rolePermissions[role] || ROLE_META[role].defaultPerms).includes(perm);
    },
    [state.activeRoleOverride, state.rolePermissions]
  );

  const canAccessAdmin = state.activeRoleOverride !== 'player';

  const pushLiveDrop = (prev: PersistedState, item: Omit<LiveDropItem, 'id' | 'createdAt'>): LiveDropItem[] => [
    {
      ...item,
      id: `ld-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      createdAt: Date.now(),
    },
    ...prev.liveDrops,
  ].slice(0, 18);

  const spendStars = useCallback(
    (amount: number, title: string, subtitle: string): boolean => {
      const me = stateRef.current.players.find((p) => p.isCurrentUser);
      if (me?.banned) {
        showToast('Ваш аккаунт временно заблокирован администратором', 'red');
        return false;
      }
      const clean = round2(Math.max(0, amount));
      if (clean <= 0 || stateRef.current.balance < clean) return false;

      const gameTag = resolveGameBucket(title);
      const isPvp = gameTag === 'PVP';

      setState((prev) => {
        if (prev.balance < clean) return prev;
        const rank = getRankForXp(prev.xp);
        const streakMult = 1 + Math.min(prev.streakDays, 5) * 0.05;
        const gainedXp = Math.max(1, Math.round(clean * streakMult));
        const nextXp = prev.xp + gainedXp;
        const nextBalance = round2(prev.balance - clean);
        const nextTurnover = round2(prev.totalTurnover + clean);
        const nextPvpTurnover = round2(prev.pvpTurnover + (isPvp ? clean : 0));
        const rbGain = clean * (rank.rakebackPct / 100);

        const nextStats = prev.gameStats.map((g) =>
          g.game === gameTag ? {...g, bets: g.bets + 1, turnover: round2(g.turnover + clean)} : g
        );

        return {
          ...prev,
          balance: nextBalance,
          xp: nextXp,
          totalTurnover: nextTurnover,
          pvpTurnover: nextPvpTurnover,
          rakeback: round2(prev.rakeback + rbGain),
          totalActions: prev.totalActions + 1,
          spentCount: prev.spentCount + 1,
          gameStats: nextStats,
          players: syncSelfPlayer(prev, {
            balance: nextBalance,
            totalTurnover: nextTurnover,
            pvpTurnover: nextPvpTurnover,
          }),
          transactions: addTx(
            prev,
            'bet',
            title,
            subtitle,
            -clean,
            `Учтено в обороте: +${clean} Stars · XP +${gainedXp} · Рейкбек ${rank.rakebackPct}%.`,
            gameTag
          ),
        };
      });
      return true;
    },
    [showToast]
  );

  const creditWin = useCallback((amount: number, title: string, subtitle: string, type: TransactionType = 'win') => {
    const clean = round2(Math.max(0, amount));
    if (clean <= 0) return;
    const gameTag = type === 'win' ? resolveGameBucket(title) : undefined;
    setState((prev) => {
      const nextBalance = round2(prev.balance + clean);
      const nextBestWin = type === 'win' ? Math.max(prev.bestWin, clean) : prev.bestWin;
      const nextWins = type === 'win' ? prev.winsCount + 1 : prev.winsCount;
      const nextStats = gameTag
        ? prev.gameStats.map((g) => (g.game === gameTag ? {...g, payouts: round2(g.payouts + clean)} : g))
        : prev.gameStats;

      const rarity: GiftRarity =
        clean >= 500 ? 'mythic' : clean >= 250 ? 'legendary' : clean >= 100 ? 'epic' : 'rare';

      const nextDrops =
        type === 'win' && clean >= 25
          ? pushLiveDrop(prev, {
              playerName: prev.userHandle,
              itemName: subtitle ? `${gameTag || title} ${subtitle}` : title,
              valueLabel: `+${formatStars(clean)} ★`,
              rarity,
              source: 'game',
              isSelf: true,
            })
          : prev.liveDrops;

      return {
        ...prev,
        balance: nextBalance,
        bestWin: nextBestWin,
        winsCount: nextWins,
        totalActions: prev.totalActions + 1,
        depositsCount: prev.depositsCount + 1,
        liveDrops: nextDrops,
        gameStats: nextStats,
        players: syncSelfPlayer(prev, {
          balance: nextBalance,
          winsCount: nextWins,
          bestWin: nextBestWin,
        }),
        transactions: addTx(prev, type, title, subtitle, clean, undefined, gameTag),
      };
    });
  }, []);

  const addGiftToInventory = useCallback((gift: GiftDefinition, sourceCaseId?: string) => {
    const owned: OwnedGift = {
      instanceId: `g-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      giftId: gift.id,
      name: gift.name,
      price: gift.price,
      rarity: gift.rarity,
      icon: gift.icon,
      isNft: gift.isNft,
      sourceCaseId,
      requiresNftPremiumRef: sourceCaseId === 'nft',
      locked: false,
      obtainedAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      inventory: [owned, ...prev.inventory],
      liveDrops: pushLiveDrop(prev, {
        playerName: prev.userHandle,
        itemName: gift.name,
        valueLabel: `${formatStars(gift.price)} ★`,
        rarity: gift.rarity,
        icon: gift.icon,
        source: 'case',
        isSelf: true,
      }),
    }));
    return owned;
  }, []);

  const sellGift = useCallback(
    (instanceId: string) => {
      setState((prev) => {
        const target = prev.inventory.find((g) => g.instanceId === instanceId);
        if (!target || target.locked) return prev;
        const nextBalance = round2(prev.balance + target.price);
        return {
          ...prev,
          balance: nextBalance,
          inventory: prev.inventory.filter((g) => g.instanceId !== instanceId),
          totalActions: prev.totalActions + 1,
          depositsCount: prev.depositsCount + 1,
          players: syncSelfPlayer(prev, {balance: nextBalance}),
          transactions: addTx(prev, 'sell', 'Продажа подарка', target.name, target.price, `Подарок ${target.name} продан.`),
        };
      });
      showToast('Подарок продан за Stars', 'emerald');
    },
    [showToast]
  );

  const consumeGiftForUpgrade = useCallback((instanceId: string, targetName: string): number => {
    const found = stateRef.current.inventory.find((g) => g.instanceId === instanceId);
    if (!found || found.locked) return 0;
    const stakeVal = Math.max(10, Math.round(found.price));
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((g) => g.instanceId !== instanceId),
      totalTurnover: round2(prev.totalTurnover + stakeVal),
      totalActions: prev.totalActions + 1,
      xp: Math.round(prev.xp + stakeVal),
      transactions: addTx(
        prev,
        'bet',
        'Апгрейдер: подарок',
        `${found.name} → ${targetName}`,
        -stakeVal,
        `Ставка подарком ${found.name}`
      ),
    }));
    return stakeVal;
  }, []);

  const toggleGiftLock = useCallback((instanceId: string) => {
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((g) => (g.instanceId === instanceId ? {...g, locked: !g.locked} : g)),
    }));
  }, []);

  const claimRakeback = useCallback(() => {
    if (new Date().getDay() !== 6) {
      showToast('Рейкбек можно забрать каждую субботу', 'gold');
      return;
    }
    setState((prev) => {
      if (prev.rakeback < 0.1) return prev;
      const rank = getRankForXp(prev.xp);
      const amt = round2(prev.rakeback);
      const nextBalance = round2(prev.balance + amt);
      return {
        ...prev,
        balance: nextBalance,
        rakeback: 0,
        totalActions: prev.totalActions + 1,
        depositsCount: prev.depositsCount + 1,
        players: syncSelfPlayer(prev, {balance: nextBalance}),
        transactions: addTx(prev, 'rakeback', 'Начислен рейкбек', `${rank.rakebackPct}% (${rank.label})`, amt),
      };
    });
    showToast('Рейкбек зачислен на баланс', 'emerald');
  }, [showToast]);

  /* Daily Streak Bonus */
  const claimStreakBonus = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (stateRef.current.lastStreakClaimDate === today) {
      showToast('Стрик-бонус за сегодня уже получен', 'gold');
      return false;
    }
    const nextStreak = stateRef.current.streakDays + 1;
    const rewardStars = Math.min(250, 25 + nextStreak * 15);
    const bonusXp = 40 + nextStreak * 10;
    setState((prev) => {
      const nextBalance = round2(prev.balance + rewardStars);
      return {
        ...prev,
        balance: nextBalance,
        xp: prev.xp + bonusXp,
        streakDays: nextStreak,
        lastStreakClaimDate: today,
        totalActions: prev.totalActions + 1,
        depositsCount: prev.depositsCount + 1,
        players: syncSelfPlayer(prev, {balance: nextBalance}),
        transactions: addTx(prev, 'bonus', `Серия входов · День ${nextStreak}`, `+${bonusXp} XP к рангу`, rewardStars),
      };
    });
    showToast(`День ${nextStreak}: +${rewardStars} Stars и +${bonusXp} XP!`, 'emerald');
    return true;
  }, [showToast]);

  /* Vouchers (Server-verified across PC & Phone, available from Bronze 1+) */
  const redeemVoucher = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        showToast('Введите код ваучера', 'red');
        return false;
      }
      const rank = getRankForXp(stateRef.current.xp);
      if (!rank.vouchersUnlocked) {
        showToast('Ваучеры доступны с ранга Бронза 1', 'red');
        return false;
      }
      const clientId = getOrCreateClientId(stateRef.current.tgUserId);
      try {
        const resp = await fetch('/api/vouchers/redeem', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            code,
            clientId,
            tgId: stateRef.current.tgUserId,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          code?: string;
          rewardStars?: number;
          voucher?: Voucher;
          error?: string;
        };
        if (!resp.ok || !data.ok || !data.rewardStars) {
          showToast(data.error || 'Ваучер не найден или деактивирован', 'red');
          return false;
        }
        const reward = Number(data.rewardStars);
        const redeemedCode = data.code || code;
        setState((prev) => {
          const nextBalance = round2(prev.balance + reward);
          const exists = data.voucher && prev.vouchers.some((v) => v.id === data.voucher!.id);
          return {
            ...prev,
            balance: nextBalance,
            totalActions: prev.totalActions + 1,
            depositsCount: prev.depositsCount + 1,
            vouchers: data.voucher
              ? exists
                ? prev.vouchers.map((v) => (v.id === data.voucher!.id ? data.voucher! : v))
                : [data.voucher, ...prev.vouchers]
              : prev.vouchers,
            players: syncSelfPlayer(prev, {balance: nextBalance}),
            transactions: addTx(prev, 'bonus', `Ваучер ${redeemedCode}`, 'Активация промо-ваучера', reward),
          };
        });
        showToast(`Ваучер ${redeemedCode}: +${formatStars(reward)} Stars!`, 'emerald');
        return true;
      } catch {
        showToast('Ошибка связи с сервером при активации ваучера', 'red');
        return false;
      }
    },
    [showToast]
  );

  const createVoucher = useCallback(
    (payload: {code: string; rewardStars: number; maxUses: number}) => {
      const clean = payload.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (clean.length < 3) {
        showToast('Код должен быть не короче 3 символов', 'red');
        return false;
      }
      if (stateRef.current.vouchers.some((v) => v.code === clean)) {
        showToast('Такой ваучер уже существует', 'red');
        return false;
      }
      const reward = Math.max(10, Math.round(payload.rewardStars || 100));
      const maxUses = Math.max(1, Math.round(payload.maxUses || 50));
      const next: Voucher = {
        id: `vc-${Date.now()}`,
        code: clean,
        rewardStars: reward,
        maxUses,
        usedCount: 0,
        usedBySelf: false,
        active: true,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        vouchers: [next, ...prev.vouchers],
        auditLogs: pushAudit(prev, `Создан ваучер ${clean} (+${reward} ★, лимит ${maxUses})`, clean),
      }));
      showToast(`Ваучер ${clean} создан`, 'emerald');
      return true;
    },
    [showToast]
  );

  const toggleVoucher = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      vouchers: prev.vouchers.map((v) => (v.id === id ? {...v, active: !v.active} : v)),
    }));
  }, []);

  const deleteVoucher = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        vouchers: prev.vouchers.filter((v) => v.id !== id),
      }));
      showToast('Ваучер удалён', 'gold');
    },
    [showToast]
  );

  /* NFT Case Gift Withdrawal Check (requires Telegram Premium friend with NFT in profile) */
  const requestNftGiftWithdraw = useCallback(
    (instanceId: string): {ok: boolean; reason?: 'requires_ref' | 'frozen' | 'not_found'} => {
      const me = stateRef.current.players.find((p) => p.isCurrentUser);
      if (me?.withdrawFrozen || me?.banned) {
        showToast('Выводы временно заморожены администратором', 'red');
        return {ok: false, reason: 'frozen'};
      }
      const gift = stateRef.current.inventory.find((g) => g.instanceId === instanceId);
      if (!gift) return {ok: false, reason: 'not_found'};

      if (gift.requiresNftPremiumRef) {
        const refOk =
          (stateRef.current.nftRefCheck.premiumFriendInvited || Boolean(me?.tgPremiumRefVerified)) &&
          (stateRef.current.nftRefCheck.friendHasNftInProfile || Boolean(me?.nftProfileFriendVerified));
        if (!refOk) {
          return {ok: false, reason: 'requires_ref'};
        }
      }

      const reqId = `NFT-${Math.floor(1000 + Math.random() * 8900)}`;
      const clientId = getOrCreateClientId(stateRef.current.tgUserId);
      setState((prev) => {
        const req: WithdrawalRequest = {
          id: reqId,
          playerId: 'player-self',
          playerName: prev.userName,
          playerHandle: prev.userHandle,
          amount: gift.price,
          method: 'STARS',
          destination: `NFT: ${gift.name} → ${prev.userHandle}`,
          status: 'pending',
          createdAt: Date.now(),
        };
        return {
          ...prev,
          inventory: prev.inventory.filter((g) => g.instanceId !== instanceId),
          withdrawals: [req, ...prev.withdrawals],
          withdrawalsCount: prev.withdrawalsCount + 1,
          transactions: addTx(prev, 'withdraw', `Заявка на вывод NFT ${reqId}`, gift.name, -gift.price, 'Ожидает отправки подарка администратором.'),
        };
      });
      fetch('/api/withdrawals', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          id: reqId,
          clientId,
          playerId: 'player-self',
          playerName: stateRef.current.userName,
          playerHandle: stateRef.current.userHandle,
          amount: gift.price,
          method: 'STARS',
          destination: `NFT: ${gift.name} → ${stateRef.current.userHandle}`,
        }),
      }).catch(() => {});
      showToast(`Заявка ${reqId} на вывод NFT отправлена!`, 'emerald');
      return {ok: true};
    },
    [showToast]
  );

  const setPlayerNftVerification = useCallback(
    (playerId: string, patch: {tgPremiumRefVerified?: boolean; nftProfileFriendVerified?: boolean}) => {
      setState((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target) return prev;
        const isSelf = Boolean(target.isCurrentUser);
        const nextPrem = patch.tgPremiumRefVerified ?? target.tgPremiumRefVerified ?? false;
        const nextNft = patch.nftProfileFriendVerified ?? target.nftProfileFriendVerified ?? false;
        return {
          ...prev,
          nftRefCheck: isSelf
            ? {
                ...prev.nftRefCheck,
                premiumFriendInvited: nextPrem,
                friendHasNftInProfile: nextNft,
              }
            : prev.nftRefCheck,
          players: prev.players.map((p) =>
            p.id === playerId
              ? {...p, tgPremiumRefVerified: nextPrem, nftProfileFriendVerified: nextNft}
              : p
          ),
          auditLogs: pushAudit(
            prev,
            `Проверка NFT-условий (Premium: ${nextPrem ? '✓' : '—'}, NFT в профиле: ${nextNft ? '✓' : '—'})`,
            target.handle
          ),
        };
      });
      showToast('Статус проверки NFT обновлён', 'emerald');
    },
    [showToast]
  );

  /* Telegram Stars Invoice hook (works inside TG Mini App via openInvoice and outside via t.me/$ invoice link) */
  const createTelegramStarsInvoice = useCallback(
    async (
      amount: number
    ): Promise<{status: 'paid' | 'external' | 'cancelled' | 'failed'; invoiceUrl?: string; error?: string}> => {
      const clean = Math.round(amount);
      if (clean <= 0) return {status: 'failed', error: 'Введите сумму больше 0.'};
      const tg = getTelegramWebApp();
      try {
        const resp = await fetch('/api/telegram/create-invoice', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            amount: clean,
            tgUserId: stateRef.current.tgUserId,
            handle: stateRef.current.userHandle,
          }),
          signal: AbortSignal.timeout(4000),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          invoiceUrl?: string;
          testMode?: boolean;
          error?: string;
        };
        if (!resp.ok || !data.invoiceUrl) {
          return {
            status: 'failed',
            error: data.error || 'Не удалось создать счёт Telegram Stars.',
          };
        }

        if (data.testMode) {
          setState((prev) => {
            const nextBalance = round2(prev.balance + clean);
            return {
              ...prev,
              balance: nextBalance,
              totalDepositedStars: round2(prev.totalDepositedStars + clean),
              totalActions: prev.totalActions + 1,
              depositsCount: prev.depositsCount + 1,
              players: syncSelfPlayer(prev, {balance: nextBalance}),
              transactions: addTx(prev, 'deposit', 'Пополнение Telegram Stars', 'Зачисление Stars', clean),
            };
          });
          showToast(`Пополнение баланса: +${formatStars(clean)} ★`, 'gold');
          return {status: 'paid'};
        }

        const isRealTelegram = Boolean(tg?.initData || tg?.initDataUnsafe?.user);
        const canNativeInvoice =
          isRealTelegram && typeof tg?.openInvoice === 'function' && supportsTelegramMethod(tg, '6.1');

        if (canNativeInvoice && tg?.openInvoice) {
          return await new Promise<{status: 'paid' | 'cancelled' | 'failed'; invoiceUrl?: string; error?: string}>(
            (resolve) => {
              tg.openInvoice?.(data.invoiceUrl!, (status) => {
                if (status === 'paid') {
                  setState((prev) => {
                    const nextBalance = round2(prev.balance + clean);
                    return {
                      ...prev,
                      balance: nextBalance,
                      totalDepositedStars: round2(prev.totalDepositedStars + clean),
                      totalActions: prev.totalActions + 1,
                      depositsCount: prev.depositsCount + 1,
                      players: syncSelfPlayer(prev, {balance: nextBalance}),
                      transactions: addTx(prev, 'deposit', 'Пополнение Telegram Stars', 'Оплата через Invoice', clean),
                    };
                  });
                  showToast(`Оплачен счёт Telegram Stars: +${formatStars(clean)} ★`, 'gold');
                  resolve({status: 'paid'});
                } else if (status === 'cancelled') {
                  showToast('Оплата счёта отменена', 'gold');
                  resolve({status: 'cancelled'});
                } else {
                  showToast('Не удалось провести оплату счёта', 'red');
                  resolve({status: 'failed', error: 'Оплата не завершена.'});
                }
              });
            }
          );
        }

        if (isRealTelegram && typeof tg?.openTelegramLink === 'function') {
          tg.openTelegramLink(data.invoiceUrl);
          return {status: 'external', invoiceUrl: data.invoiceUrl};
        }

        const anchor = document.createElement('a');
        anchor.href = data.invoiceUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        return {status: 'external', invoiceUrl: data.invoiceUrl};
      } catch {
        return {status: 'failed', error: 'Ошибка соединения с сервером Telegram Stars.'};
      }
    },
    [showToast]
  );

  /* Real on-chain TON verification against merchant wallet via /api/ton/verify-deposit */
  const verifyTonDeposit = useCallback(
    async (
      amountStars: number,
      memo: string,
      minNanoTon: number
    ): Promise<{ok: boolean; paid: boolean; txHash?: string; error?: string}> => {
      const clean = Math.round(amountStars);
      if (clean <= 0 || !memo.trim() || minNanoTon <= 0) {
        return {ok: false, paid: false, error: 'Некорректные параметры перевода TON.'};
      }
      try {
        const resp = await fetch('/api/ton/verify-deposit', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            amountStars: clean,
            memo: memo.trim(),
            minNanoTon,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          paid?: boolean;
          txHash?: string;
          error?: string;
        };
        if (!resp.ok) {
          return {ok: false, paid: false, error: data.error || 'Не удалось проверить транзакцию в сети TON.'};
        }
        if (data.paid) {
          setState((prev) => {
            const nextBalance = round2(prev.balance + clean);
            return {
              ...prev,
              balance: nextBalance,
              totalDepositedStars: round2(prev.totalDepositedStars + clean),
              totalActions: prev.totalActions + 1,
              depositsCount: prev.depositsCount + 1,
              players: syncSelfPlayer(prev, {balance: nextBalance}),
              transactions: addTx(
                prev,
                'deposit',
                'Пополнение TON',
                'Подтверждено в блокчейне TON',
                clean,
                `TX: ${data.txHash || memo}`
              ),
            };
          });
          showToast(`TON депозит подтверждён: +${formatStars(clean)} ★`, 'gold');
          return {ok: true, paid: true, txHash: data.txHash};
        }
        return {ok: true, paid: false};
      } catch {
        return {ok: false, paid: false, error: 'Ошибка соединения при проверке сети TON.'};
      }
    },
    [showToast]
  );

  const requestWithdraw = useCallback(
    (amount: number, target: string, method: PaymentMethod = 'STARS') => {
      const me = stateRef.current.players.find((p) => p.isCurrentUser);
      if (me?.withdrawFrozen || me?.banned) {
        showToast('Выводы временно заморожены администратором', 'red');
        return false;
      }
      const clean = round2(amount);
      if (clean < 50) {
        showToast('Минимальный вывод — 50 Stars', 'red');
        return false;
      }
      if (!target.trim()) {
        showToast('Укажите @username или адрес TON', 'red');
        return false;
      }
      if (stateRef.current.balance < clean) {
        showToast('Недостаточно Stars', 'red');
        return false;
      }
      const reqId = `WD-${Math.floor(1000 + Math.random() * 8900)}`;
      setState((prev) => {
        if (prev.balance < clean) return prev;
        const nextBalance = round2(prev.balance - clean);
        const req: WithdrawalRequest = {
          id: reqId,
          playerId: 'player-self',
          playerName: prev.userName,
          playerHandle: prev.userHandle,
          amount: clean,
          method,
          destination: target.trim(),
          status: 'pending',
          createdAt: Date.now(),
        };
        return {
          ...prev,
          balance: nextBalance,
          withdrawals: [req, ...prev.withdrawals],
          totalActions: prev.totalActions + 1,
          withdrawalsCount: prev.withdrawalsCount + 1,
          players: syncSelfPlayer(prev, {balance: nextBalance}),
          transactions: addTx(prev, 'withdraw', `Заявка на вывод ${reqId}`, `${method} · ${target.trim()}`, -clean, 'Ожидает проверки администратора.'),
        };
      });
      fetch('/api/withdrawals', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          id: reqId,
          clientId: getOrCreateClientId(stateRef.current.tgUserId),
          playerId: 'player-self',
          playerName: stateRef.current.userName,
          playerHandle: stateRef.current.userHandle,
          amount: clean,
          method,
          destination: target.trim(),
        }),
      }).catch(() => {});
      showToast(`Заявка ${reqId} на ${formatStars(clean)} Stars создана`, 'emerald');
      return true;
    },
    [showToast]
  );

  const approveWithdrawal = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.withdrawals.find((w) => w.id === id);
        if (!target || target.status !== 'pending') return prev;
        return {
          ...prev,
          withdrawals: prev.withdrawals.map((w) =>
            w.id === id ? {...w, status: 'approved', processedAt: Date.now(), processedBy: prev.userHandle} : w
          ),
          auditLogs: pushAudit(prev, `Одобрен вывод ${id} (${formatStars(target.amount)} Stars)`, target.playerHandle),
        };
      });
      showToast(`Вывод ${id} одобрен`, 'emerald');
    },
    [showToast]
  );

  const rejectWithdrawal = useCallback(
    (id: string, reason?: string) => {
      const cleanReason = reason?.trim() || 'Отклонён администратором';
      setState((prev) => {
        const target = prev.withdrawals.find((w) => w.id === id);
        if (!target || target.status !== 'pending') return prev;
        const isSelf = target.playerId === 'player-self';
        const nextBalance = isSelf ? round2(prev.balance + target.amount) : prev.balance;
        return {
          ...prev,
          balance: nextBalance,
          withdrawals: prev.withdrawals.map((w) =>
            w.id === id
              ? {
                  ...w,
                  status: 'rejected',
                  processedAt: Date.now(),
                  processedBy: prev.userHandle,
                  rejectReason: cleanReason,
                }
              : w
          ),
          players: isSelf ? syncSelfPlayer(prev, {balance: nextBalance}) : prev.players,
          transactions: isSelf
            ? addTx(prev, 'bonus', `Возврат вывода ${id}`, cleanReason, target.amount)
            : prev.transactions,
          auditLogs: pushAudit(
            prev,
            `Отклонён вывод ${id} (${cleanReason} · возврат ${formatStars(target.amount)} Stars)`,
            target.playerHandle
          ),
        };
      });
      showToast(`Вывод ${id} отклонён`, 'gold');
    },
    [showToast]
  );

  /* Banner Management (Owner) */
  const createBanner = useCallback(
    (payload: {
      title: string;
      subtitle: string;
      ctaLabel: string;
      target: PromoBanner['target'];
      theme: BannerTheme;
      imageUrl?: string;
    }) => {
      const id = `bn-${Date.now()}`;
      const banner: PromoBanner = {
        id,
        title: payload.title.trim(),
        subtitle: payload.subtitle.trim(),
        ctaLabel: payload.ctaLabel.trim() || 'Открыть →',
        target: payload.target,
        theme: payload.theme,
        imageUrl: payload.imageUrl?.trim() || undefined,
        active: true,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        banners: [banner, ...prev.banners],
        auditLogs: pushAudit(prev, 'Создан новый баннер', banner.title),
      }));
      showToast('Баннер опубликован на главной', 'emerald');
      return true;
    },
    [showToast]
  );

  const toggleBanner = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      banners: prev.banners.map((b) => (b.id === id ? {...b, active: !b.active} : b)),
    }));
  }, []);

  const deleteBanner = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.banners.find((b) => b.id === id);
        return {
          ...prev,
          banners: prev.banners.filter((b) => b.id !== id),
          auditLogs: target ? pushAudit(prev, 'Удалён баннер', target.title) : prev.auditLogs,
        };
      });
      showToast('Баннер удалён', 'gold');
    },
    [showToast]
  );

  const claimCalendarDay = useCallback(
    (day: number, reward: number) => {
      setState((prev) => {
        if (prev.claimedCalendarDays.includes(day)) return prev;
        const nextBalance = round2(prev.balance + reward);
        return {
          ...prev,
          balance: nextBalance,
          claimedCalendarDays: [...prev.claimedCalendarDays, day],
          totalActions: prev.totalActions + 1,
          depositsCount: prev.depositsCount + 1,
          players: syncSelfPlayer(prev, {balance: nextBalance}),
          transactions: addTx(prev, 'bonus', 'Календарь сезона', `День ${day}`, reward),
        };
      });
      showToast(`День ${day}: +${reward} Stars`, 'gold');
    },
    [showToast]
  );

  const markDailyCaseOpened = useCallback(() => {
    setState((prev) => ({...prev, lastDailyCaseAt: Date.now()}));
  }, []);

  const connectWallet = useCallback(
    (addr: string) => {
      setState((prev) => ({...prev, walletConnected: true, walletAddress: addr}));
      showToast('Кошелёк подключён', 'emerald');
    },
    [showToast]
  );

  const disconnectWallet = useCallback(() => {
    setState((prev) => ({...prev, walletConnected: false, walletAddress: ''}));
    showToast('Кошелёк отключён', 'gold');
  }, [showToast]);

  const createRefCode = useCallback(
    (rawCode: string, label: string) => {
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (code.length < 3) {
        showToast('Минимум 3 символа (латиница/цифры)', 'red');
        return false;
      }
      if (stateRef.current.refCodes.length >= 10) {
        showToast('Максимум 10 реферальных кодов', 'red');
        return false;
      }
      if (stateRef.current.refCodes.some((c) => c.code === code)) {
        showToast('Такой код уже существует', 'red');
        return false;
      }
      const next: RefCode = {
        id: `ref-${Date.now()}`,
        code,
        label: label.trim() || 'Основной канал',
        clicks: 0,
        referrals: 0,
        earned: 0,
        createdAt: Date.now(),
      };
      setState((prev) => ({...prev, refCodes: [next, ...prev.refCodes]}));
      showToast(`Код ${code} создан`, 'emerald');
      return true;
    },
    [showToast]
  );

  const simulateReferralInvite = useCallback(
    (refId: string) => {
      const earned = 15 + Math.floor(Math.random() * 25);
      setState((prev) => {
        const nextBalance = round2(prev.balance + earned);
        return {
          ...prev,
          balance: nextBalance,
          totalReferrals: prev.totalReferrals + 1,
          totalRefEarned: round2(prev.totalRefEarned + earned),
          refCodes: prev.refCodes.map((r) =>
            r.id === refId ? {...r, clicks: r.clicks + 3, referrals: r.referrals + 1, earned: round2(r.earned + earned)} : r
          ),
          players: syncSelfPlayer(prev, {balance: nextBalance}),
          transactions: addTx(prev, 'bonus', 'Реферальный бонус', '15% с активности приглашённого', earned),
        };
      });
      showToast(`Новый реферал: +${earned} Stars`, 'emerald');
    },
    [showToast]
  );

  const createGiveaway = useCallback(
    (title: string, prizeStars: number) => {
      if (prizeStars < 50) {
        showToast('Минимум 50 Stars для розыгрыша', 'red');
        return false;
      }
      if (stateRef.current.balance < prizeStars) {
        showToast('Недостаточно Stars', 'red');
        return false;
      }
      const gw: Giveaway = {
        id: `GW-${Math.floor(300 + Math.random() * 699)}`,
        title: title.trim() || 'Быстрый розыгрыш',
        prizeStars,
        participants: 1,
        endsAt: Date.now() + 1000 * 60 * 60 * 12,
        status: 'active',
        requiredChannels: [],
      };
      setState((prev) => {
        if (prev.balance < prizeStars) return prev;
        const nextBalance = round2(prev.balance - prizeStars);
        return {
          ...prev,
          balance: nextBalance,
          giveaways: [gw, ...prev.giveaways],
          totalActions: prev.totalActions + 1,
          spentCount: prev.spentCount + 1,
          players: syncSelfPlayer(prev, {balance: nextBalance}),
          transactions: addTx(prev, 'bet', 'Создание розыгрыша', gw.title, -prizeStars),
        };
      });
      fetch('/api/giveaways', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: gw.title,
          prizeStars: gw.prizeStars,
          durationHours: 12,
          clientId: getOrCreateClientId(stateRef.current.tgUserId),
          createdBy: stateRef.current.userHandle,
        }),
      })
        .then((r) => r.json())
        .then((d: {giveaway?: Giveaway}) => {
          if (d?.giveaway) {
            void refreshGiveaways();
          }
        })
        .catch(() => {});
      showToast('Розыгрыш успешно создан', 'emerald');
      return true;
    },
    [showToast, refreshGiveaways]
  );

  /* Support (Synced with server across PC & Phone) */
  const createSupportTicket = useCallback(
    (payload: {subject: string; category: SupportCategory; message: string; linkedTxId?: string}) => {
      const tempId = `VS-${Math.floor(1100 + Math.random() * 8800)}`;
      const now = Date.now();
      const rank = getRankForXp(stateRef.current.xp);
      const clientId = getOrCreateClientId(stateRef.current.tgUserId);
      const ticket: SupportTicket = {
        id: tempId,
        subject: payload.subject.trim(),
        category: payload.category,
        status: 'open',
        linkedTxId: payload.linkedTxId || undefined,
        userHandle: stateRef.current.userHandle,
        isVip: rank.vipSupport,
        createdAt: now,
        updatedAt: now,
        unreadByUser: 0,
        unreadByAgent: 1,
        messages: [
          {
            id: `msg-${now}-u`,
            sender: 'user',
            authorName: stateRef.current.userHandle,
            text: payload.message.trim(),
            createdAt: now,
          },
          {
            id: `msg-${now}-sys`,
            sender: 'system',
            authorName: 'Система',
            text: rank.vipSupport
              ? 'VIP-обращение (Алмаз): приоритетно передано старшему оператору поддержки.'
              : 'Обращение передано в админ-панель поддержки. Оператор ответит в ближайшее время.',
            createdAt: now + 50,
          },
        ],
      };
      setState((prev) => ({...prev, tickets: [ticket, ...prev.tickets]}));
      fetch('/api/support/tickets', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          clientId,
          subject: payload.subject.trim(),
          category: payload.category,
          message: payload.message.trim(),
          linkedTxId: payload.linkedTxId || undefined,
          userHandle: stateRef.current.userHandle,
          isVip: rank.vipSupport,
        }),
      })
        .then((r) => r.json())
        .then((d: {ticket?: SupportTicket}) => {
          if (d?.ticket) {
            setState((prev) => ({
              ...prev,
              tickets: [d.ticket!, ...prev.tickets.filter((t) => t.id !== tempId && t.id !== d.ticket!.id)],
            }));
          }
        })
        .catch(() => {});
      showToast(rank.vipSupport ? `VIP-тикет создан с приоритетом` : `Тикет отправлен в поддержку`, 'emerald');
      return tempId;
    },
    [showToast]
  );

  const sendTicketMessage = useCallback((ticketId: string, text: string, asAgent: boolean) => {
    const clean = text.trim();
    if (!clean) return;
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        return {
          ...t,
          status: asAgent && t.status === 'open' ? 'in_progress' : t.status,
          updatedAt: now,
          unreadByUser: asAgent ? t.unreadByUser + 1 : 0,
          unreadByAgent: asAgent ? 0 : t.unreadByAgent + 1,
          messages: [
            ...t.messages,
            {
              id: `msg-${now}-${Math.floor(Math.random() * 999)}`,
              sender: asAgent ? 'agent' : 'user',
              authorName: asAgent ? `Поддержка (${ROLE_META[prev.activeRoleOverride].label})` : prev.userHandle,
              text: clean,
              createdAt: now,
            },
          ],
        };
      }),
      auditLogs: asAgent ? pushAudit(prev, `Ответ в тикете ${ticketId}`, clean.slice(0, 32)) : prev.auditLogs,
    }));
    if (!asAgent) {
      fetch(`/api/support/tickets/${encodeURIComponent(ticketId)}/messages`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          clientId: getOrCreateClientId(stateRef.current.tgUserId),
          text: clean,
        }),
      }).catch(() => {});
    }
  }, []);

  const setTicketStatus = useCallback(
    (ticketId: string, status: SupportStatus) => {
      const label = status === 'open' ? 'Открыт' : status === 'in_progress' ? 'В работе' : 'Решён';
      const now = Date.now();
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            status,
            updatedAt: now,
            messages: [
              ...t.messages,
              {
                id: `msg-st-${now}`,
                sender: 'system',
                authorName: 'Система',
                text: `Статус обращения изменён на «${label}».`,
                createdAt: now,
              },
            ],
          };
        }),
        auditLogs: pushAudit(prev, `Статус тикета → ${label}`, ticketId),
      }));
      showToast(`Статус: ${label}`, 'emerald');
    },
    [showToast]
  );

  const grantSupportBonus = useCallback(
    (ticketId: string, amount: number) => {
      const clean = Math.round(amount);
      if (clean <= 0) return;
      const now = Date.now();
      setState((prev) => {
        const nextBalance = round2(prev.balance + clean);
        return {
          ...prev,
          balance: nextBalance,
          totalActions: prev.totalActions + 1,
          depositsCount: prev.depositsCount + 1,
          players: syncSelfPlayer(prev, {balance: nextBalance}),
          transactions: addTx(prev, 'support', 'Поддержка: компенсация', `По тикету ${ticketId}`, clean),
          tickets: prev.tickets.map((t) => {
            if (t.id !== ticketId) return t;
            return {
              ...t,
              status: 'in_progress',
              updatedAt: now,
              unreadByUser: t.unreadByUser + 1,
              messages: [
                ...t.messages,
                {
                  id: `msg-bonus-${now}`,
                  sender: 'agent',
                  authorName: 'Поддержка VS',
                  text: `Вам начислена компенсация от службы поддержки: +${clean} Stars.`,
                  bonusAmount: clean,
                  createdAt: now,
                },
              ],
            };
          }),
          auditLogs: pushAudit(prev, `Компенсация +${clean} Stars`, ticketId),
        };
      });
      showToast(`Начислено +${clean} Stars по тикету ${ticketId}`, 'gold');
    },
    [showToast]
  );

  const markTicketRead = useCallback((ticketId: string, asAgent: boolean) => {
    setState((prev) => {
      const target = prev.tickets.find((t) => t.id === ticketId);
      if (!target) return prev;
      if (asAgent && target.unreadByAgent === 0) return prev;
      if (!asAgent && target.unreadByUser === 0) return prev;
      return {
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id !== ticketId ? t : asAgent ? {...t, unreadByAgent: 0} : {...t, unreadByUser: 0}
        ),
      };
    });
  }, []);

  /* Admin Players & Roles */
  const setActiveRoleOverride = useCallback(
    (role: StaffRole) => {
      setState((prev) => ({
        ...prev,
        activeRoleOverride: role,
        auditLogs: pushAudit(prev, `Переключение просмотра роли → ${ROLE_META[role].label}`, prev.userHandle),
      }));
      showToast(`Режим просмотра роли: ${ROLE_META[role].label}`, 'emerald');
    },
    [showToast]
  );

  const syncRolePermissions = useCallback(
    (perms: Record<'engineer' | 'admin' | 'moderator' | 'support', PermissionKey[]>) => {
      setState((prev) => ({
        ...prev,
        rolePermissions: {
          engineer: Array.isArray(perms.engineer) ? perms.engineer : prev.rolePermissions.engineer,
          admin: Array.isArray(perms.admin) ? perms.admin : prev.rolePermissions.admin,
          moderator: Array.isArray(perms.moderator) ? perms.moderator : prev.rolePermissions.moderator,
          support: Array.isArray(perms.support) ? perms.support : prev.rolePermissions.support,
        },
      }));
    },
    []
  );

  const adjustPlayerBalance = useCallback(
    (playerId: string, delta: number, reason: string) => {
      const clean = round2(delta);
      if (!clean) return;
      setState((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target) return prev;
        const nextBal = Math.max(0, round2(target.balance + clean));
        const isSelf = Boolean(target.isCurrentUser);
        return {
          ...prev,
          balance: isSelf ? nextBal : prev.balance,
          players: prev.players.map((p) => (p.id === playerId ? {...p, balance: nextBal} : p)),
          transactions: isSelf
            ? addTx(prev, 'admin', 'Корректировка баланса (Админ)', reason || 'Ручная операция', clean)
            : prev.transactions,
          auditLogs: pushAudit(prev, `Баланс ${clean > 0 ? '+' : ''}${clean} Stars`, target.handle),
        };
      });
      showToast('Баланс игрока обновлён', 'gold');
    },
    [showToast]
  );

  const togglePlayerBan = useCallback(
    (playerId: string) => {
      setState((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target) return prev;
        const nextBanned = !target.banned;
        return {
          ...prev,
          players: prev.players.map((p) => (p.id === playerId ? {...p, banned: nextBanned} : p)),
          auditLogs: pushAudit(prev, nextBanned ? 'Бан аккаунта' : 'Разбан аккаунта', target.handle),
        };
      });
      showToast('Статус блокировки обновлён', 'emerald');
    },
    [showToast]
  );

  const toggleWithdrawFreeze = useCallback(
    (playerId: string) => {
      setState((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target) return prev;
        const nextFrozen = !target.withdrawFrozen;
        return {
          ...prev,
          players: prev.players.map((p) => (p.id === playerId ? {...p, withdrawFrozen: nextFrozen} : p)),
          auditLogs: pushAudit(prev, nextFrozen ? 'Заморозка выводов' : 'Снятие заморозки выводов', target.handle),
        };
      });
      showToast('Статус вывода обновлён', 'emerald');
    },
    [showToast]
  );

  const assignPlayerRole = useCallback(
    (playerId: string, role: StaffRole) => {
      setState((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target) return prev;
        return {
          ...prev,
          players: prev.players.map((p) => (p.id === playerId ? {...p, role} : p)),
          auditLogs: pushAudit(prev, `Назначена должность: ${ROLE_META[role].label}`, target.handle),
        };
      });
      showToast(`Должность изменена на «${ROLE_META[role].label}»`, 'emerald');
    },
    [showToast]
  );

  const updatePlayerNote = useCallback(
    (playerId: string, note: string) => {
      setState((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === playerId ? {...p, note} : p)),
      }));
      showToast('Заметка сохранена', 'emerald');
    },
    [showToast]
  );

  const resetPlayerTurnover = useCallback(
    (playerId: string) => {
      setState((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target) return prev;
        const isSelf = Boolean(target.isCurrentUser);
        return {
          ...prev,
          totalTurnover: isSelf ? 0 : prev.totalTurnover,
          pvpTurnover: isSelf ? 0 : prev.pvpTurnover,
          players: prev.players.map((p) => (p.id === playerId ? {...p, totalTurnover: 0, pvpTurnover: 0} : p)),
          auditLogs: pushAudit(prev, 'Сброс оборота игрока', target.handle),
        };
      });
      showToast('Оборот сброшен', 'gold');
    },
    [showToast]
  );

  const addPlayerOrStaff = useCallback(
    (payload: {name: string; handle: string; role: StaffRole; balance: number}) => {
      const stripped = payload.handle.trim().replace(/^@+/, '').replace(/\s+/g, '_');
      const cleanHandle = stripped ? `@${stripped}` : '';
      if (cleanHandle.length < 3) {
        showToast('Укажите корректный @username без пробелов', 'red');
        return false;
      }
      if (stateRef.current.players.some((p) => p.handle.toLowerCase() === cleanHandle.toLowerCase())) {
        showToast('Пользователь с таким @username уже существует', 'red');
        return false;
      }
      const colors = [
        'from-sky-500 to-indigo-800',
        'from-purple-500 to-fuchsia-800',
        'from-amber-500 to-orange-800',
        'from-rose-500 to-red-800',
        'from-emerald-500 to-teal-800',
      ];
      const next: ManagedPlayer = {
        id: `p-${Date.now()}`,
        name: payload.name.trim() || cleanHandle.slice(1),
        handle: cleanHandle,
        avatarColor: colors[Math.floor(Math.random() * colors.length)],
        balance: Math.max(0, Math.round(payload.balance || 0)),
        totalTurnover: 0,
        pvpTurnover: 0,
        winsCount: 0,
        bestWin: 0,
        role: payload.role,
        banned: false,
        withdrawFrozen: false,
        note: '',
        joinedAt: Date.now(),
        lastActiveAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        players: [...prev.players, next],
        auditLogs: pushAudit(prev, `Добавлен пользователь (${ROLE_META[payload.role].label})`, cleanHandle),
      }));
      showToast(`${cleanHandle} добавлен как ${ROLE_META[payload.role].label}`, 'emerald');
      return true;
    },
    [showToast]
  );

  const removePlayer = useCallback(
    (playerId: string) => {
      setState((prev) => {
        const target = prev.players.find((p) => p.id === playerId);
        if (!target || target.isCurrentUser) return prev;
        return {
          ...prev,
          players: prev.players.filter((p) => p.id !== playerId),
          auditLogs: pushAudit(prev, 'Удалён профиль из списка', target.handle),
        };
      });
      showToast('Профиль удалён из списка', 'gold');
    },
    [showToast]
  );

  const toggleSound = useCallback(() => {
    setState((prev) => ({...prev, soundEnabled: !prev.soundEnabled}));
  }, []);

  const toggleGarland = useCallback(() => {
    setState((prev) => ({...prev, garlandEnabled: !prev.garlandEnabled}));
  }, []);

  const rollGiftFromCase = useCallback((dropPool: Array<{giftId: string; weight: number}>): GiftDefinition => {
    const total = dropPool.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * total;
    for (const item of dropPool) {
      r -= item.weight;
      if (r <= 0 && GIFT_BY_ID[item.giftId]) return GIFT_BY_ID[item.giftId];
    }
    return GIFT_BY_ID[dropPool[0].giftId];
  }, []);

  const toggleGameEnabled = useCallback(
    (gameId: GameId) => {
      setState((prev) => {
        const isOff = prev.disabledGames.includes(gameId);
        const nextDisabled = isOff
          ? prev.disabledGames.filter((g) => g !== gameId)
          : [...prev.disabledGames, gameId];
        return {
          ...prev,
          disabledGames: nextDisabled,
          auditLogs: pushAudit(prev, `${isOff ? 'Включена' : 'Выключена'} игра`, gameId),
        };
      });
      showToast('Статус игры обновлён', 'emerald');
    },
    [showToast]
  );

  const toggleCaseEnabled = useCallback(
    (caseId: string) => {
      setState((prev) => {
        const isOff = prev.disabledCases.includes(caseId);
        const nextDisabled = isOff
          ? prev.disabledCases.filter((c) => c !== caseId)
          : [...prev.disabledCases, caseId];
        return {
          ...prev,
          disabledCases: nextDisabled,
          auditLogs: pushAudit(prev, `${isOff ? 'Включён' : 'Выключен'} кейс`, caseId),
        };
      });
      showToast('Статус кейса обновлён', 'emerald');
    },
    [showToast]
  );

  const toggleRolePermission = useCallback(
    (role: 'engineer' | 'admin' | 'moderator' | 'support', perm: PermissionKey) => {
      setState((prev) => {
        const current = prev.rolePermissions[role] || [];
        const has = current.includes(perm);
        const nextList = has ? current.filter((p) => p !== perm) : [...current, perm];
        return {
          ...prev,
          rolePermissions: {...prev.rolePermissions, [role]: nextList},
          auditLogs: pushAudit(
            prev,
            `Право «${perm}» ${has ? 'снято' : 'выдано'} для роли ${ROLE_META[role].label}`,
            ROLE_META[role].label
          ),
        };
      });
      showToast('Права должности обновлены', 'emerald');
    },
    [showToast]
  );

  const joinGiveaway = useCallback(
    async (giveawayId: string, confirmedChannelIds: string[] = []): Promise<{ok: boolean; error?: string}> => {
      if (stateRef.current.joinedGiveawayIds.includes(giveawayId)) {
        showToast('Вы уже участвуете в этом розыгрыше', 'gold');
        return {ok: true};
      }
      const clientId = getOrCreateClientId(stateRef.current.tgUserId);
      try {
        const resp = await fetch(`/api/giveaways/${encodeURIComponent(giveawayId)}/join`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            clientId,
            tgId: stateRef.current.tgUserId,
            confirmedChannelIds,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          giveaway?: Giveaway;
          error?: string;
        };
        if (!resp.ok || !data.ok) {
          showToast(data.error || 'Подпишитесь на обязательные каналы', 'red');
          return {ok: false, error: data.error};
        }
        setState((prev) => ({
          ...prev,
          joinedGiveawayIds: Array.from(new Set([...prev.joinedGiveawayIds, giveawayId])),
          giveaways: data.giveaway
            ? prev.giveaways.map((gw) => (gw.id === giveawayId ? data.giveaway! : gw))
            : prev.giveaways.map((gw) =>
                gw.id === giveawayId ? {...gw, participants: gw.participants + 1} : gw
              ),
        }));
        showToast('Вы успешно участвуете в розыгрыше!', 'emerald');
        return {ok: true};
      } catch {
        showToast('Ошибка связи с сервером', 'red');
        return {ok: false};
      }
    },
    [showToast]
  );

  const syncServerPlayers = useCallback((serverPlayers: ManagedPlayer[]) => {
    setState((prev) => {
      const self = prev.players.find((p) => p.isCurrentUser);
      const merged = serverPlayers.map((sp) => {
        const isMe =
          (prev.tgUserId && sp.tgId === prev.tgUserId) ||
          sp.handle.toLowerCase() === prev.userHandle.toLowerCase();
        return isMe && self ? {...sp, isCurrentUser: true, balance: prev.balance} : sp;
      });
      if (self && !merged.some((p) => p.isCurrentUser)) {
        merged.unshift(self);
      }
      return {...prev, players: merged};
    });
  }, []);

  const syncServerTickets = useCallback((serverTickets: SupportTicket[]) => {
    setState((prev) => ({...prev, tickets: serverTickets}));
  }, []);

  const syncServerVouchers = useCallback((serverVouchers: Voucher[]) => {
    setState((prev) => ({...prev, vouchers: serverVouchers}));
  }, []);

  const syncServerWithdrawals = useCallback((serverWithdrawals: WithdrawalRequest[]) => {
    setState((prev) => ({...prev, withdrawals: serverWithdrawals}));
  }, []);

  const syncServerGiveaways = useCallback((serverGiveaways: Giveaway[]) => {
    setState((prev) => ({...prev, giveaways: serverGiveaways}));
  }, []);

  const syncServerRtpConfig = useCallback((serverRtp: RtpConfig) => {
    setRtpConfig({...serverRtp});
  }, []);

  const syncServerGiftPrices = useCallback((serverPrices: Record<string, number>) => {
    setGiftPrices({...serverPrices});
  }, []);

  return {
    state,
    rtpConfig,
    giftPrices,
    toast,
    hasPermission,
    canAccessAdmin,
    showToast,
    refreshGiveaways,
    refreshUserTickets,
    refreshRtpConfig,
    refreshGiftPrices,
    syncServerPlayers,
    syncServerTickets,
    syncServerVouchers,
    syncServerWithdrawals,
    syncServerGiveaways,
    syncServerRtpConfig,
    syncServerGiftPrices,
    spendStars,
    creditWin,
    addGiftToInventory,
    sellGift,
    consumeGiftForUpgrade,
    toggleGiftLock,
    claimRakeback,
    claimStreakBonus,
    redeemVoucher,
    createVoucher,
    toggleVoucher,
    deleteVoucher,
    createTelegramStarsInvoice,
    verifyTonDeposit,
    requestWithdraw,
    requestNftGiftWithdraw,
    setPlayerNftVerification,
    approveWithdrawal,
    rejectWithdrawal,
    createBanner,
    toggleBanner,
    deleteBanner,
    claimCalendarDay,
    markDailyCaseOpened,
    connectWallet,
    disconnectWallet,
    createRefCode,
    simulateReferralInvite,
    createGiveaway,
    joinGiveaway,
    createSupportTicket,
    sendTicketMessage,
    setTicketStatus,
    grantSupportBonus,
    markTicketRead,
    setActiveRoleOverride,
    syncRolePermissions,
    toggleGameEnabled,
    toggleCaseEnabled,
    toggleRolePermission,
    adjustPlayerBalance,
    togglePlayerBan,
    toggleWithdrawFreeze,
    assignPlayerRole,
    updatePlayerNote,
    resetPlayerTurnover,
    addPlayerOrStaff,
    removePlayer,
    toggleSound,
    toggleGarland,
    rollGiftFromCase,
  };
}
