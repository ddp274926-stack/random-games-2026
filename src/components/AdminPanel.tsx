import {AnimatePresence, motion} from 'framer-motion';
import {useEffect, useMemo, useState} from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  ArrowUpRight,
  Ban,
  BarChart3,
  Bot,
  Check,
  Copy,
  Database,
  Eye,
  EyeOff,
  Gamepad2,
  Gift,
  ImagePlus,
  KeyRound,
  LifeBuoy,
  Lock,
  LogOut,
  Megaphone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Ticket,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  BANNER_THEMES,
  CASES,
  DEFAULT_RTP_CONFIG,
  GAMES_META,
  GIFTS,
  OPERATOR_MACROS,
  PERMISSION_LABELS,
  ROLE_META,
  RTP_GAME_META,
  SUPPORT_CATEGORIES,
  WITHDRAWAL_REJECT_TEMPLATES,
} from '../data/catalog';
import {formatStars, round2} from '../store/useGameStore';
import type {
  AdminBotFinance,
  AiInsightsReport,
  AuditLogEntry,
  BannerTheme,
  BroadcastItem,
  GameId,
  GameStatBucket,
  Giveaway,
  ManagedPlayer,
  PermissionKey,
  PromoBanner,
  RtpConfig,
  StaffMember,
  StaffRole,
  StarsPaymentLog,
  SupportCategory,
  SupportStatus,
  SupportTicket,
  TelemetryEntry,
  Transaction,
  Voucher,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types/app';
import {GiftIcon, StarGlyph} from './GiftIcon';

type AdminSection =
  | 'analytics'
  | 'players'
  | 'withdrawals'
  | 'tickets'
  | 'games'
  | 'banners'
  | 'broadcast'
  | 'giveaways'
  | 'vouchers'
  | 'ai'
  | 'data'
  | 'roles';

interface AdminPanelProps {
  adminToken: string;
  verifiedRole: StaffRole;
  staffHandle: string;
  staffName: string;
  activeRole: StaffRole;
  isTelegramApp: boolean;
  players: ManagedPlayer[];
  tickets: SupportTicket[];
  withdrawals: WithdrawalRequest[];
  banners: PromoBanner[];
  vouchers: Voucher[];
  giveaways: Giveaway[];
  transactions: Transaction[];
  gameStats: GameStatBucket[];
  auditLogs: AuditLogEntry[];
  disabledGames: GameId[];
  disabledCases: string[];
  rolePermissions: Record<'engineer' | 'admin' | 'moderator' | 'support', PermissionKey[]>;
  rtpConfig?: RtpConfig;
  giftPrices?: Record<string, number>;
  onSyncRtpConfig?: (rtp: RtpConfig) => void;
  onSyncGiftPrices?: (prices: Record<string, number>) => void;
  onSyncPlayers?: (players: ManagedPlayer[]) => void;
  onSyncTickets?: (tickets: SupportTicket[]) => void;
  onSyncVouchers?: (vouchers: Voucher[]) => void;
  onSyncWithdrawals?: (withdrawals: WithdrawalRequest[]) => void;
  onSyncGiveaways?: (giveaways: Giveaway[]) => void;
  hasPermission: (perm: PermissionKey) => boolean;
  onChangeActiveRole: (role: StaffRole) => void;
  onLockAdmin: () => void;
  onToggleGame: (gameId: GameId) => void;
  onToggleCase: (caseId: string) => void;
  onToggleRolePermission: (role: 'engineer' | 'admin' | 'moderator' | 'support', perm: PermissionKey) => void;
  onAdjustBalance: (playerId: string, delta: number, reason: string) => void;
  onToggleBan: (playerId: string) => void;
  onToggleFreeze: (playerId: string) => void;
  onAssignRole: (playerId: string, role: StaffRole) => void;
  onUpdateNote: (playerId: string, note: string) => void;
  onResetTurnover: (playerId: string) => void;
  onAddPlayer: (payload: {name: string; handle: string; role: StaffRole; balance: number}) => boolean;
  onRemovePlayer?: (playerId: string) => void;
  onSendTicketMessage: (ticketId: string, text: string, asAgent: boolean) => void;
  onSetTicketStatus: (ticketId: string, status: SupportStatus) => void;
  onGrantBonus: (ticketId: string, amount: number) => void;
  onMarkTicketRead: (ticketId: string, asAgent: boolean) => void;
  onApproveWithdrawal: (id: string) => void;
  onRejectWithdrawal: (id: string, reason?: string) => void;
  onCreateBanner: (payload: {
    title: string;
    subtitle: string;
    ctaLabel: string;
    target: PromoBanner['target'];
    theme: BannerTheme;
    imageUrl?: string;
  }) => boolean;
  onToggleBanner: (id: string) => void;
  onDeleteBanner: (id: string) => void;
  onCreateVoucher: (payload: {code: string; rewardStars: number; maxUses: number}) => boolean;
  onToggleVoucher: (id: string) => void;
  onDeleteVoucher: (id: string) => void;
  onSetPlayerNftVerification: (
    playerId: string,
    patch: {tgPremiumRefVerified?: boolean; nftProfileFriendVerified?: boolean}
  ) => void;
}

const STATUS_META: Record<SupportStatus, {label: string; cls: string}> = {
  open: {label: 'Открыт', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/30'},
  in_progress: {label: 'В работе', cls: 'bg-sky-500/15 text-sky-300 border-sky-400/30'},
  resolved: {label: 'Решён', cls: 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/30'},
};

const CAT_LABEL: Record<SupportCategory, string> = Object.fromEntries(
  SUPPORT_CATEGORIES.map((c) => [c.id, c.label])
) as Record<SupportCategory, string>;

const WD_STATUS_META: Record<WithdrawalStatus, {label: string; cls: string}> = {
  pending: {label: 'В ожидании', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/30'},
  approved: {label: 'Одобрен', cls: 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/30'},
  rejected: {label: 'Отклонён', cls: 'bg-red-500/15 text-red-300 border-red-400/30'},
};

const BANNER_TARGET_OPTIONS: Array<{value: PromoBanner['target']; label: string}> = [
  {value: 'cases:newyear', label: 'Новогодний кейс'},
  {value: 'game:crash', label: 'Игра Орбита (Crash)'},
  {value: 'game:upgrader', label: 'Апгрейдер'},
  {value: 'tab:cases', label: 'Раздел Кейсы'},
  {value: 'tab:leaders', label: 'Лидеры'},
  {value: 'tab:support', label: 'Поддержка'},
];

const ROLES_ORDER: StaffRole[] = ['owner', 'engineer', 'admin', 'moderator', 'support', 'player'];
const PERM_KEYS: PermissionKey[] = [
  'analytics',
  'manage_balance',
  'ban_players',
  'handle_tickets',
  'manage_withdrawals',
  'manage_games',
  'manage_banners',
  'manage_vouchers',
  'view_data',
  'assign_roles',
];

export function AdminPanel({
  adminToken,
  verifiedRole,
  staffHandle,
  staffName,
  activeRole,
  isTelegramApp,
  players,
  tickets,
  withdrawals,
  banners,
  vouchers,
  giveaways,
  transactions,
  gameStats,
  auditLogs,
  disabledGames,
  disabledCases,
  rolePermissions,
  rtpConfig,
  giftPrices,
  onSyncRtpConfig,
  onSyncGiftPrices,
  onSyncPlayers,
  onSyncTickets,
  onSyncVouchers,
  onSyncWithdrawals,
  onSyncGiveaways,
  hasPermission,
  onChangeActiveRole,
  onLockAdmin,
  onToggleGame,
  onToggleCase,
  onToggleRolePermission,
  onAdjustBalance,
  onToggleBan,
  onToggleFreeze,
  onAssignRole,
  onUpdateNote,
  onResetTurnover,
  onAddPlayer,
  onRemovePlayer,
  onSendTicketMessage,
  onSetTicketStatus,
  onGrantBonus,
  onMarkTicketRead,
  onApproveWithdrawal,
  onRejectWithdrawal,
  onCreateBanner,
  onToggleBanner,
  onDeleteBanner,
  onCreateVoucher,
  onToggleVoucher,
  onDeleteVoucher,
  onSetPlayerNftVerification,
}: AdminPanelProps) {
  const canAnalytics = hasPermission('analytics');
  const canManageBalance = hasPermission('manage_balance');
  const canBan = hasPermission('ban_players');
  const canTickets = hasPermission('handle_tickets');
  const canWithdrawals = hasPermission('manage_withdrawals');
  const canGames = hasPermission('manage_games');
  const canBanners = hasPermission('manage_banners');
  const canVouchers = hasPermission('manage_vouchers');
  const canViewData = hasPermission('view_data');
  const canRoles = hasPermission('assign_roles');

  const initialTab: AdminSection = canAnalytics
    ? 'analytics'
    : canManageBalance || canBan
    ? 'players'
    : canWithdrawals
    ? 'withdrawals'
    : canTickets
    ? 'tickets'
    : canGames
    ? 'games'
    : canBanners
    ? 'banners'
    : canVouchers
    ? 'vouchers'
    : canViewData
    ? 'data'
    : 'roles';

  const isRealOwner = verifiedRole === 'owner';
  const [section, setSection] = useState<AdminSection>(initialTab);
  const [search, setSearch] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(players[0]?.id || '');

  // Server-backed staff accounts & personal access codes (Owner only)
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffNotice, setStaffNotice] = useState<{tone: 'ok' | 'err'; text: string; code?: string} | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Server-backed Telegram Bot balance & revenue state
  const [botFinance, setBotFinance] = useState<AdminBotFinance | null>(null);
  const [financeBusy, setFinanceBusy] = useState(false);

  // AI Advisor state (server-side Gemini)
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiReport, setAiReport] = useState<AiInsightsReport | null>(null);

  // Owner DATA telemetry state
  const [dataBusy, setDataBusy] = useState(false);
  const [dataError, setDataError] = useState('');
  const [telemetry, setTelemetry] = useState<TelemetryEntry[]>([]);
  const [starsPayments, setStarsPayments] = useState<StarsPaymentLog[]>([]);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [deltaInput, setDeltaInput] = useState('100');
  const [deltaReason, setDeltaReason] = useState('');
  const [noteDraft, setNoteDraft] = useState('');

  // Withdrawals filter & rejection reason template picker
  const [wdFilter, setWdFilter] = useState<'all' | WithdrawalStatus>('all');
  const [rejectingWdId, setRejectingWdId] = useState<string | null>(null);
  const [rejectReasonDraft, setRejectReasonDraft] = useState(WITHDRAWAL_REJECT_TEMPLATES[0]);

  // Persistent NFT gift price editor (Admin)
  const nftCatalog = useMemo(() => {
    const seen = new Set<string>();
    return GIFTS.filter((g) => {
      if (!g.isNft || g.id === 'crystal') return false;
      if (seen.has(g.icon)) return false;
      seen.add(g.icon);
      return true;
    }).sort((a, b) => a.price - b.price);
  }, []);
  const [giftPricesDraft, setGiftPricesDraft] = useState<Record<string, number>>(() => giftPrices || {});
  const [giftPricesBusy, setGiftPricesBusy] = useState(false);
  const [giftPricesNotice, setGiftPricesNotice] = useState<{tone: 'ok' | 'err'; text: string} | null>(null);

  // Banner creator form (Owner)
  const [bnTitle, setBnTitle] = useState('');
  const [bnSubtitle, setBnSubtitle] = useState('');
  const [bnCta, setBnCta] = useState('Открыть →');
  const [bnTarget, setBnTarget] = useState<PromoBanner['target']>('game:crash');
  const [bnTheme, setBnTheme] = useState<BannerTheme>('emerald');
  const [bnImageUrl, setBnImageUrl] = useState('');
  const [bnUploading, setBnUploading] = useState(false);
  const [bnUploadError, setBnUploadError] = useState('');

  // Broadcast (Рассылка) form & history
  const [broadcasts, setBroadcasts] = useState<BroadcastItem[]>([]);
  const [tgRecipientsCount, setTgRecipientsCount] = useState(0);
  const [bcTitle, setBcTitle] = useState('');
  const [bcText, setBcText] = useState('');
  const [bcBtnText, setBcBtnText] = useState('');
  const [bcBtnUrl, setBcBtnUrl] = useState('');
  const [bcImageDataUrl, setBcImageDataUrl] = useState('');
  const [bcSendTg, setBcSendTg] = useState(true);
  const [bcBusy, setBcBusy] = useState(false);
  const [bcNotice, setBcNotice] = useState<{tone: 'ok' | 'err'; text: string} | null>(null);
  const [botWebhookBusy, setBotWebhookBusy] = useState(false);
  const [botWebhookNotice, setBotWebhookNotice] = useState<{tone: 'ok' | 'err'; text: string} | null>(null);

  // Vouchers creator form
  const [vcCode, setVcCode] = useState('');
  const [vcReward, setVcReward] = useState('100');
  const [vcMaxUses, setVcMaxUses] = useState('50');
  const [vcNotice, setVcNotice] = useState<{tone: 'ok' | 'err'; text: string} | null>(null);

  // Giveaways creator form (required Telegram channels/chats)
  const [gwTitle, setGwTitle] = useState('');
  const [gwPrize, setGwPrize] = useState('500');
  const [gwHours, setGwHours] = useState('24');
  const [gwChannels, setGwChannels] = useState<Array<{chatId: string; title: string; url: string}>>([
    {chatId: '', title: '', url: ''},
  ]);
  const [gwTgVerifyEnabled, setGwTgVerifyEnabled] = useState(false);
  const [gwBusy, setGwBusy] = useState(false);
  const [gwNotice, setGwNotice] = useState<{tone: 'ok' | 'err'; text: string} | null>(null);

  // Persistent game RTP configuration
  const [rtpDraft, setRtpDraft] = useState<RtpConfig>(() => rtpConfig || {...DEFAULT_RTP_CONFIG});
  const [rtpBusy, setRtpBusy] = useState(false);
  const [rtpNotice, setRtpNotice] = useState<{tone: 'ok' | 'err'; text: string} | null>(null);

  // Add user/staff form
  const [newName, setNewName] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('support');
  const [newBal, setNewBal] = useState('500');

  // Support operator desk inside Admin
  const [ticketFilter, setTicketFilter] = useState<'all' | SupportStatus>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(tickets[0]?.id ?? null);
  const [ticketDraft, setTicketDraft] = useState('');
  const [bonusAmt, setBonusAmt] = useState('50');

  const totalTurnover = useMemo(() => round2(players.reduce((a, p) => a + p.totalTurnover, 0)), [players]);
  const totalPayouts = useMemo(() => round2(gameStats.reduce((a, g) => a + g.payouts, 0)), [gameStats]);
  const netHouseProfit = round2(totalTurnover - totalPayouts);
  const openTicketsCount = tickets.filter((t) => t.status === 'open').length;
  const unreadAgentCount = tickets.reduce((a, t) => a + t.unreadByAgent, 0);
  const pendingWdCount = withdrawals.filter((w) => w.status === 'pending').length;
  const visibleWithdrawals = withdrawals.filter((w) => (wdFilter === 'all' ? true : w.status === wdFilter));

  // Build cumulative turnover vs payout timeline directly from real transactions
  const flowSeries = useMemo(() => {
    const chrono = [...transactions].reverse();
    let cumTurnover = 0;
    let cumPayout = 0;
    const pts = chrono
      .filter((tx) => tx.type === 'bet' || tx.type === 'win')
      .map((tx, idx) => {
        if (tx.type === 'bet') cumTurnover = round2(cumTurnover + Math.abs(tx.amount));
        if (tx.type === 'win') cumPayout = round2(cumPayout + tx.amount);
        const label = new Date(tx.createdAt).toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });
        return {step: `#${idx + 1} ${label}`, turnover: cumTurnover, payouts: cumPayout};
      });
    return pts.length > 0 ? pts : [{step: 'Старт', turnover: 0, payouts: 0}];
  }, [transactions]);

  const ticketPie = useMemo(() => {
    const o = tickets.filter((t) => t.status === 'open').length;
    const p = tickets.filter((t) => t.status === 'in_progress').length;
    const r = tickets.filter((t) => t.status === 'resolved').length;
    return [
      {name: 'Открытые', value: o, color: '#f5b935'},
      {name: 'В работе', value: p, color: '#38bdf8'},
      {name: 'Решённые', value: r, color: '#19f0a4'},
    ].filter((d) => d.value > 0);
  }, [tickets]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) => p.name.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q) || ROLE_META[p.role].label.toLowerCase().includes(q)
    );
  }, [players, search]);

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId) || players[0] || null;
  const visibleTickets = tickets.filter((t) => (ticketFilter === 'all' ? true : t.status === ticketFilter));
  const activeTicket = tickets.find((t) => t.id === selectedTicketId) || null;

  const allTabs: Array<{id: AdminSection; label: string; icon: typeof BarChart3; allowed: boolean; badge?: number}> = [
    {id: 'analytics', label: 'Аналитика', icon: BarChart3, allowed: canAnalytics},
    {id: 'players', label: 'Игроки', icon: Users, allowed: canManageBalance || canBan},
    {id: 'withdrawals', label: 'Выводы', icon: ArrowUpRight, allowed: canWithdrawals, badge: pendingWdCount},
    {id: 'tickets', label: 'Поддержка', icon: LifeBuoy, allowed: canTickets, badge: unreadAgentCount},
    {id: 'games', label: 'Игры и кейсы', icon: Gamepad2, allowed: canGames},
    {id: 'banners', label: 'Баннеры', icon: ImagePlus, allowed: canBanners},
    {id: 'broadcast', label: 'Рассылка', icon: Megaphone, allowed: canBanners || canRoles},
    {id: 'giveaways', label: 'Розыгрыши', icon: Gift, allowed: canBanners || canVouchers, badge: giveaways.filter((g) => g.status === 'active').length},
    {id: 'vouchers', label: 'Ваучеры', icon: Ticket, allowed: canVouchers},
    {id: 'ai', label: 'ИИ-советник', icon: Bot, allowed: canAnalytics},
    {id: 'data', label: 'DATA', icon: Database, allowed: canViewData, badge: telemetry.filter((t) => t.flagged).length},
    {id: 'roles', label: 'Должности', icon: ShieldCheck, allowed: isRealOwner && canRoles},
  ];
  const tabs = isRealOwner ? allTabs : allTabs.filter((t) => t.allowed);

  useEffect(() => {
    const allowedIds = new Set(allTabs.filter((t) => t.allowed).map((t) => t.id));
    if (!allowedIds.has(section)) {
      const firstAllowed = allTabs.find((t) => t.allowed)?.id;
      if (firstAllowed) setSection(firstAllowed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRole, rolePermissions, verifiedRole]);

  const loadStaffMembers = async () => {
    if (!isRealOwner) return;
    setStaffLoading(true);
    try {
      const resp = await fetch('/api/admin/staff', {
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const data = (await resp.json().catch(() => ({}))) as {staff?: StaffMember[]};
      if (resp.status === 401) {
        setStaffNotice({
          tone: 'err',
          text: 'Сессия истекла — нажмите «Выйти» вверху и войдите снова по паролю владельца.',
        });
        return;
      }
      if (resp.ok && Array.isArray(data.staff)) {
        setStaffMembers(data.staff);
      }
    } catch {
      setStaffNotice({tone: 'err', text: 'Не удалось загрузить список кодов персонала.'});
    } finally {
      setStaffLoading(false);
    }
  };

  const syncAdminDbSection = async (target?: AdminSection) => {
    const authHeaders = {Authorization: `Bearer ${adminToken}`};
    const sec = target ?? section;
    const tasks: Array<Promise<void>> = [];

    if ((sec === 'players' || sec === 'analytics' || sec === 'roles') && onSyncPlayers) {
      tasks.push(
        fetch('/api/admin/players', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {players?: ManagedPlayer[]} | null) => {
            if (d?.players) onSyncPlayers(d.players);
          })
          .catch(() => {})
      );
    }
    if ((sec === 'tickets' || sec === 'analytics') && canTickets && onSyncTickets) {
      tasks.push(
        fetch('/api/admin/tickets', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {tickets?: SupportTicket[]} | null) => {
            if (d?.tickets) onSyncTickets(d.tickets);
          })
          .catch(() => {})
      );
    }
    if ((sec === 'vouchers' || sec === 'analytics') && canVouchers && onSyncVouchers) {
      tasks.push(
        fetch('/api/admin/vouchers', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {vouchers?: Array<Voucher & {redeemedBy?: string[]}>} | null) => {
            if (d?.vouchers) {
              onSyncVouchers(d.vouchers.map((v) => ({...v, usedBySelf: false})));
            }
          })
          .catch(() => {})
      );
    }
    if ((sec === 'withdrawals' || sec === 'analytics') && canWithdrawals && onSyncWithdrawals) {
      tasks.push(
        fetch('/api/admin/withdrawals', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {withdrawals?: WithdrawalRequest[]} | null) => {
            if (d?.withdrawals) onSyncWithdrawals(d.withdrawals);
          })
          .catch(() => {})
      );
    }
    if ((sec === 'giveaways' || sec === 'analytics') && onSyncGiveaways) {
      tasks.push(
        fetch('/api/admin/giveaways', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {giveaways?: Giveaway[]; telegramVerifyEnabled?: boolean} | null) => {
            if (d?.giveaways) onSyncGiveaways(d.giveaways);
            if (typeof d?.telegramVerifyEnabled === 'boolean') {
              setGwTgVerifyEnabled(d.telegramVerifyEnabled);
            }
          })
          .catch(() => {})
      );
    }
    if ((sec === 'games' || sec === 'analytics') && canGames) {
      tasks.push(
        fetch('/api/admin/rtp', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {rtpConfig?: RtpConfig} | null) => {
            if (d?.rtpConfig) {
              setRtpDraft(d.rtpConfig);
              onSyncRtpConfig?.(d.rtpConfig);
            }
          })
          .catch(() => {})
      );
      tasks.push(
        fetch('/api/admin/gifts', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {giftPrices?: Record<string, number>} | null) => {
            if (d?.giftPrices) {
              setGiftPricesDraft(d.giftPrices);
              onSyncGiftPrices?.(d.giftPrices);
            }
          })
          .catch(() => {})
      );
    }
    if ((sec === 'analytics' || sec === 'ai') && canAnalytics) {
      tasks.push(
        fetch('/api/admin/finance', {headers: authHeaders})
          .then((r) => (r.ok ? r.json() : null))
          .then((d: {ok?: boolean; finance?: AdminBotFinance; recentPayments?: StarsPaymentLog[]} | null) => {
            if (d?.finance) setBotFinance(d.finance);
            if (Array.isArray(d?.recentPayments)) setStarsPayments(d.recentPayments);
          })
          .catch(() => {})
      );
    }
    await Promise.all(tasks);
  };

  const handleRefreshFinance = async () => {
    if (financeBusy) return;
    setFinanceBusy(true);
    try {
      const resp = await fetch('/api/admin/finance?refresh=1', {
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        finance?: AdminBotFinance;
        recentPayments?: StarsPaymentLog[];
      };
      if (resp.ok && data.finance) {
        setBotFinance(data.finance);
        if (Array.isArray(data.recentPayments)) setStarsPayments(data.recentPayments);
      }
    } catch {
      // ignore network error
    } finally {
      setFinanceBusy(false);
    }
  };

  const handleSaveRtp = async () => {
    if (rtpBusy) return;
    setRtpBusy(true);
    setRtpNotice(null);
    try {
      const resp = await fetch('/api/admin/rtp', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({rtpConfig: rtpDraft}),
      });
      const data = (await resp.json().catch(() => ({}))) as {ok?: boolean; rtpConfig?: RtpConfig; error?: string};
      if (!resp.ok || !data.ok || !data.rtpConfig) {
        setRtpNotice({tone: 'err', text: data.error || 'Не удалось сохранить RTP.'});
        return;
      }
      setRtpDraft(data.rtpConfig);
      onSyncRtpConfig?.(data.rtpConfig);
      setRtpNotice({tone: 'ok', text: 'RTP сохранён на сервере и применён к играм.'});
    } catch {
      setRtpNotice({tone: 'err', text: 'Ошибка соединения при сохранении RTP.'});
    } finally {
      setRtpBusy(false);
    }
  };

  const handleSaveGiftPrices = async (overrideMap?: Record<string, number>) => {
    if (giftPricesBusy) return;
    setGiftPricesBusy(true);
    setGiftPricesNotice(null);
    try {
      const payload = overrideMap !== undefined ? overrideMap : giftPricesDraft;
      const resp = await fetch('/api/admin/gifts', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({giftPrices: payload}),
      });
      const data = (await resp.json().catch(() => ({}))) as {ok?: boolean; giftPrices?: Record<string, number>; error?: string};
      if (!resp.ok || !data.ok || !data.giftPrices) {
        setGiftPricesNotice({tone: 'err', text: data.error || 'Не удалось сохранить цены NFT.'});
        return;
      }
      setGiftPricesDraft(data.giftPrices);
      onSyncGiftPrices?.(data.giftPrices);
      setGiftPricesNotice({tone: 'ok', text: 'Цены NFT сохранены и обновлены во всех играх.'});
    } catch {
      setGiftPricesNotice({tone: 'err', text: 'Ошибка соединения при сохранении цен NFT.'});
    } finally {
      setGiftPricesBusy(false);
    }
  };

  useEffect(() => {
    void syncAdminDbSection('analytics');
    if (isRealOwner) void loadStaffMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  useEffect(() => {
    if (isRealOwner && section === 'roles') {
      void loadStaffMembers();
    }
    void syncAdminDbSection(section);
    if (['players', 'tickets', 'vouchers', 'withdrawals', 'giveaways'].includes(section)) {
      const iv = window.setInterval(() => void syncAdminDbSection(section), 5000);
      return () => window.clearInterval(iv);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRealOwner, section, adminToken]);

  const patchServerPlayer = (playerId: string, patch: Record<string, unknown>) => {
    fetch(`/api/admin/players/${encodeURIComponent(playerId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    })
      .then(() => void syncAdminDbSection('players'))
      .catch(() => {});
  };

  const handleCreateGiveawayAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gwTitle.trim() || gwBusy) return;
    setGwBusy(true);
    setGwNotice(null);
    try {
      const requiredChannels = gwChannels
        .map((c) => ({
          chatId: c.chatId.trim(),
          title: c.title.trim(),
          url: c.url.trim(),
        }))
        .filter((c) => c.chatId || c.url);
      const resp = await fetch('/api/admin/giveaways', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: gwTitle.trim(),
          prizeStars: Math.max(10, Number(gwPrize) || 100),
          durationHours: Math.max(1, Number(gwHours) || 24),
          requiredChannels,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {ok?: boolean; error?: string};
      if (!resp.ok || !data.ok) {
        setGwNotice({tone: 'err', text: data.error || 'Не удалось создать розыгрыш.'});
        return;
      }
      setGwTitle('');
      setGwPrize('500');
      setGwHours('24');
      setGwChannels([{chatId: '', title: '', url: ''}]);
      setGwNotice({tone: 'ok', text: 'Розыгрыш опубликован и сразу виден игрокам на главной.'});
      await syncAdminDbSection('giveaways');
    } catch {
      setGwNotice({tone: 'err', text: 'Ошибка соединения при создании розыгрыша.'});
    } finally {
      setGwBusy(false);
    }
  };

  const handleToggleGiveawayStatus = async (gw: Giveaway) => {
    const nextStatus = gw.status === 'active' ? 'finished' : 'active';
    await fetch(`/api/admin/giveaways/${encodeURIComponent(gw.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({status: nextStatus}),
    }).catch(() => {});
    await syncAdminDbSection('giveaways');
  };

  const handleDeleteGiveawayAdmin = async (id: string) => {
    await fetch(`/api/admin/giveaways/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    }).catch(() => {});
    await syncAdminDbSection('giveaways');
  };

  const copyStaffCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCodeId(id);
    window.setTimeout(() => setCopiedCodeId((prev) => (prev === id ? null : prev)), 1800);
  };

  const issueOrUpdateServerStaff = async (
    name: string,
    handle: string,
    role: 'engineer' | 'admin' | 'moderator' | 'support'
  ) => {
    if (!isRealOwner) return;
    setStaffNotice(null);
    try {
      const resp = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({name, handle, role}),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        staffMember?: StaffMember;
        error?: string;
        codeRegenerated?: boolean;
      };
      if (resp.status === 401) {
        setStaffNotice({
          tone: 'err',
          text: 'Сессия истекла — нажмите «Выйти» и войдите заново по паролю владельца, чтобы выдать код.',
        });
        return;
      }
      if (!resp.ok || !data.staffMember) {
        setStaffNotice({tone: 'err', text: data.error || 'Не удалось выдать код сотруднику.'});
        return;
      }
      await loadStaffMembers();
      setStaffNotice({
        tone: 'ok',
        text: data.codeRegenerated
          ? `Роль изменена — выдан новый личный код для ${data.staffMember.handle}`
          : `Личный код доступа для ${data.staffMember.handle} (${ROLE_META[data.staffMember.role].label})`,
        code: data.staffMember.accessCode,
      });
    } catch {
      setStaffNotice({tone: 'err', text: 'Ошибка соединения при создании кода сотрудника.'});
    }
  };

  const handleRegenerateStaffCode = async (id: string, handle: string) => {
    if (!isRealOwner) return;
    try {
      const resp = await fetch(`/api/admin/staff/${encodeURIComponent(id)}/regenerate-code`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const data = (await resp.json().catch(() => ({}))) as {newCode?: string; error?: string};
      if (!resp.ok || !data.newCode) {
        setStaffNotice({tone: 'err', text: data.error || 'Не удалось обновить код.'});
        return;
      }
      await loadStaffMembers();
      setStaffNotice({
        tone: 'ok',
        text: `Код для ${handle} обновлён (старая сессия сброшена)`,
        code: data.newCode,
      });
    } catch {
      setStaffNotice({tone: 'err', text: 'Ошибка соединения при обновлении кода.'});
    }
  };

  const handleDeleteStaffMember = async (idOrHandle: string) => {
    if (!isRealOwner) return;
    try {
      const resp = await fetch(`/api/admin/staff/${encodeURIComponent(idOrHandle)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (resp.ok) {
        await loadStaffMembers();
      }
    } catch {
      // ignore
    }
  };

  const handleRoleAssignWithCode = (player: ManagedPlayer, nextRole: StaffRole) => {
    onAssignRole(player.id, nextRole);
    patchServerPlayer(player.id, {role: nextRole});
    if (!isRealOwner) return;
    if (nextRole === 'engineer' || nextRole === 'admin' || nextRole === 'moderator' || nextRole === 'support') {
      void issueOrUpdateServerStaff(player.name, player.handle, nextRole);
    } else if (nextRole === 'player') {
      void handleDeleteStaffMember(player.handle);
    }
  };

  const handleTogglePermSynced = (role: 'engineer' | 'admin' | 'moderator' | 'support', perm: PermissionKey) => {
    const current = rolePermissions[role] || [];
    const next = current.includes(perm) ? current.filter((p) => p !== perm) : [...current, perm];
    onToggleRolePermission(role, perm);
    if (!isRealOwner) return;
    fetch('/api/admin/role-permissions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({role, permissions: next}),
    }).catch(() => {});
  };

  const loadBroadcasts = async () => {
    try {
      const resp = await fetch('/api/announcements');
      if (!resp.ok) return;
      const data = (await resp.json()) as {broadcasts?: BroadcastItem[]; telegramRecipientsCount?: number};
      setBroadcasts(Array.isArray(data.broadcasts) ? data.broadcasts : []);
      setTgRecipientsCount(Number(data.telegramRecipientsCount) || 0);
    } catch {
      // ignore fetch error
    }
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.readAsDataURL(file);
    });

  const handleBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setBnUploadError('Файл слишком большой (максимум 4 МБ).');
      return;
    }
    setBnUploadError('');
    setBnUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const resp = await fetch('/api/admin/banner-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({imageDataUrl: dataUrl}),
      });
      const data = (await resp.json().catch(() => ({}))) as {imageUrl?: string; error?: string};
      if (!resp.ok || !data.imageUrl) {
        setBnUploadError(data.error || 'Не удалось загрузить фото баннера.');
        return;
      }
      setBnImageUrl(data.imageUrl);
    } catch {
      setBnUploadError('Ошибка загрузки файла на сервер.');
    } finally {
      setBnUploading(false);
    }
  };

  const handleBroadcastFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setBcNotice({tone: 'err', text: 'Фото должно быть не больше 4 МБ.'});
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setBcImageDataUrl(dataUrl);
      setBcNotice(null);
    } catch {
      setBcNotice({tone: 'err', text: 'Не удалось прочитать изображение.'});
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcText.trim() || bcBusy) return;
    setBcBusy(true);
    setBcNotice(null);
    try {
      const resp = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: bcTitle.trim(),
          text: bcText.trim(),
          buttonText: bcBtnText.trim(),
          buttonUrl: bcBtnUrl.trim(),
          imageDataUrl: bcImageDataUrl || undefined,
          sendToTelegram: bcSendTg,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        broadcast?: BroadcastItem;
        telegramSent?: number;
        telegramFailed?: number;
        telegramConfigured?: boolean;
        totalRecipients?: number;
      };
      if (!resp.ok || !data.ok) {
        setBcNotice({tone: 'err', text: data.error || 'Не удалось отправить рассылку.'});
        return;
      }
      if (data.broadcast) {
        setBroadcasts((prev) => [data.broadcast!, ...prev]);
      }
      const tgInfo = !bcSendTg
        ? 'Опубликовано внутри приложения.'
        : !data.telegramConfigured
        ? 'Опубликовано в приложении (бот не подключён — задайте TELEGRAM_BOT_TOKEN для TG-рассылки).'
        : data.totalRecipients === 0
        ? 'Опубликовано в приложении (получателей с Telegram ID пока нет).'
        : `Отправлено в Telegram: ${data.telegramSent ?? 0} из ${data.totalRecipients} (ошибок: ${data.telegramFailed ?? 0}).`;
      setBcNotice({tone: 'ok', text: `Рассылка опубликована! ${tgInfo}`});
      setBcTitle('');
      setBcText('');
      setBcBtnText('');
      setBcBtnUrl('');
      setBcImageDataUrl('');
    } catch {
      setBcNotice({tone: 'err', text: 'Ошибка соединения с сервером.'});
    } finally {
      setBcBusy(false);
    }
  };

  const handleSetupTelegramBot = async () => {
    if (botWebhookBusy) return;
    setBotWebhookBusy(true);
    setBotWebhookNotice(null);
    try {
      const resp = await fetch('/api/admin/telegram-webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({appUrl: window.location.origin}),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        mode?: 'polling' | 'webhook';
        webhookUrl?: string;
        appUrl?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        setBotWebhookNotice({
          tone: 'err',
          text: data.error || 'Не удалось активировать бота.',
        });
        return;
      }
      setBotWebhookNotice({
        tone: 'ok',
        text:
          data.mode === 'polling'
            ? `Бот подключён в режиме мгновенного опроса (${data.appUrl || window.location.origin}) — оплаты Telegram Stars и /start подтверждаются сразу.`
            : `Бот подключён к ${data.appUrl || window.location.origin}! Оплаты Stars и команда /start работают через webhook.`,
      });
    } catch {
      setBotWebhookNotice({tone: 'err', text: 'Ошибка соединения при активации бота.'});
    } finally {
      setBotWebhookBusy(false);
    }
  };

  const handleDeleteBroadcast = async (id: string) => {
    try {
      const resp = await fetch(`/api/admin/broadcast/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (resp.ok) {
        setBroadcasts((prev) => prev.filter((b) => b.id !== id));
      }
    } catch {
      // ignore error
    }
  };

  const loadTelemetry = async () => {
    setDataBusy(true);
    setDataError('');
    try {
      const resp = await fetch('/api/admin/telemetry', {
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const data = (await resp.json().catch(() => ({}))) as {
        entries?: TelemetryEntry[];
        payments?: StarsPaymentLog[];
        error?: string;
      };
      if (!resp.ok) {
        setDataError(data.error || 'Не удалось загрузить журнал входов');
        return;
      }
      setTelemetry(Array.isArray(data.entries) ? data.entries : []);
      setStarsPayments(Array.isArray(data.payments) ? data.payments : []);
    } catch {
      setDataError('Ошибка сети при загрузке DATA');
    } finally {
      setDataBusy(false);
    }
  };

  const runAiInsights = async () => {
    setAiBusy(true);
    setAiError('');
    try {
      const resp = await fetch('/api/admin/ai-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          summary: {
            totalTurnover,
            totalPayouts,
            netHouseProfit,
            playersCount: players.length,
            openTicketsCount,
            pendingWithdrawals: pendingWdCount,
          },
          gameStats,
          auditLogs: auditLogs.slice(0, 20),
          players: players.slice(0, 20).map((p) => ({
            handle: p.handle,
            role: p.role,
            balance: p.balance,
            turnover: p.totalTurnover,
            banned: p.banned,
            withdrawFrozen: p.withdrawFrozen,
          })),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as AiInsightsReport & {error?: string};
      if (!resp.ok) {
        setAiError(data.error || 'ИИ-советник недоступен. Проверьте ключ GEMINI_API_KEY.');
        return;
      }
      setAiReport(data);
    } catch {
      setAiError('Ошибка соединения с сервером анализа');
    } finally {
      setAiBusy(false);
    }
  };

  const visibleTelemetry = flaggedOnly ? telemetry.filter((e) => e.flagged) : telemetry;

  const handleSelectPlayer = (p: ManagedPlayer) => {
    setSelectedPlayerId(p.id);
    setNoteDraft(p.note);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const stripped = newHandle.trim().replace(/^@+/, '').replace(/\s+/g, '_');
    if (!stripped) return;
    const normalizedHandle = `@${stripped}`;
    const cleanName = newName.trim() || stripped || 'Сотрудник';
    const chosenRole = newRole;
    const existing = players.find(
      (p) => p.handle.toLowerCase().replace(/\s+/g, '_') === normalizedHandle.toLowerCase()
    );

    if (existing) {
      if (!existing.isCurrentUser) {
        onAssignRole(existing.id, chosenRole);
      }
      if (isRealOwner) {
        if (chosenRole === 'engineer' || chosenRole === 'admin' || chosenRole === 'moderator' || chosenRole === 'support') {
          void issueOrUpdateServerStaff(newName.trim() || existing.name, existing.handle.replace(/\s+/g, '_'), chosenRole);
        } else if (chosenRole === 'player') {
          void handleDeleteStaffMember(existing.handle);
        }
      }
      setNewName('');
      setNewHandle('');
      setNewBal('500');
      return;
    }

    if (onAddPlayer({name: cleanName, handle: normalizedHandle, role: chosenRole, balance: Number(newBal) || 0})) {
      if (isRealOwner && (chosenRole === 'engineer' || chosenRole === 'admin' || chosenRole === 'moderator' || chosenRole === 'support')) {
        void issueOrUpdateServerStaff(cleanName, normalizedHandle, chosenRole);
      }
      setNewName('');
      setNewHandle('');
      setNewBal('500');
    }
  };

  const handleCreateBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bnTitle.trim()) return;
    const id = `bn-${Date.now()}`;
    const payload = {
      title: bnTitle,
      subtitle: bnSubtitle,
      ctaLabel: bnCta,
      target: bnTarget,
      theme: bnTheme,
      imageUrl: bnImageUrl || undefined,
    };
    if (onCreateBanner(payload)) {
      fetch('/api/admin/banners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({...payload, id}),
      }).catch(() => {});
      setBnTitle('');
      setBnSubtitle('');
      setBnCta('Открыть →');
      setBnImageUrl('');
      setBnUploadError('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#241c0b] via-[#131a1c] to-[#0e1918] border border-amber-400/25 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-white">Админ-панель Vortex Stars</h1>
            <p className="text-xs text-[#b5c2c5] mt-0.5">
              Полный контроль: графики, игроки, выводы, тикеты, баннеры и должности
            </p>
            <p className={`text-[11px] font-semibold mt-1 ${isTelegramApp ? 'text-[#19f0a4]' : 'text-[#8b9a9e]'}`}>
              {isTelegramApp ? 'Telegram Mini App: подключён' : 'Браузерный режим'}
            </p>
          </div>
        </div>

        {/* Role badge / Owner-only preview switcher + Lock button */}
        <div className="flex flex-wrap items-center gap-2">
          {isRealOwner ? (
            <>
              <span className="text-xs text-[#8b9a9e]">Активная роль:</span>
              <select
                value={activeRole}
                onChange={(e) => onChangeActiveRole(e.target.value as StaffRole)}
                className="h-9 rounded-xl bg-[#0e1315] border border-amber-400/35 px-3 text-xs font-bold text-amber-300 focus:outline-none cursor-pointer"
                aria-label="Переключить роль для проверки доступа"
              >
                {ROLES_ORDER.map((r) => (
                  <option key={r} value={r} className="bg-[#101618] text-white">
                    {ROLE_META[r].label}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <span className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${ROLE_META[verifiedRole].badgeCls}`}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{ROLE_META[verifiedRole].label}</span>
              {(staffName || staffHandle) && (
                <span className="opacity-80">· {staffHandle || staffName}</span>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={onLockAdmin}
            className="h-9 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Выйти</span>
          </button>
        </div>
      </div>

      {/* Animated Section Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id);
                if (tab.id === 'data' && canViewData && telemetry.length === 0) {
                  void loadTelemetry();
                }
                if (tab.id === 'broadcast') {
                  void loadBroadcasts();
                }
              }}
              className={`relative h-10 px-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active ? 'text-[#041911]' : tab.allowed ? 'text-[#8b9a9e] hover:text-white bg-[#101618]' : 'text-[#5a666a] bg-[#0e1315]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="adminTabPill"
                  transition={{type: 'spring', stiffness: 420, damping: 32}}
                  className="absolute inset-0 rounded-2xl bg-[#19f0a4]"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {tab.allowed ? <Icon className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
                {tab.badge && tab.badge > 0 ? (
                  <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center ${active ? 'bg-[#041911] text-[#19f0a4]' : 'bg-amber-400 text-[#231400]'}`}>
                    {tab.badge}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* 1. ANALYTICS */}
        {section === 'analytics' && (
          <motion.div
            key="analytics"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!canAnalytics ? (
              <LockedCard label="Графики и аналитика недоступны для вашей текущей роли." />
            ) : (
              <>
                {/* Real Server & Telegram Bot Balance / Income Panel */}
                <div className="rounded-3xl bg-gradient-to-br from-[#0d1c19] via-[#101618] to-[#111520] border border-[#19f0a4]/25 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-[#19f0a4]/18 text-[#19f0a4] flex items-center justify-center shrink-0">
                        <Wallet className="w-4 h-4" />
                      </span>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-white">
                          Баланс бота и реальный доход
                        </h2>
                        <p className="text-[11px] text-[#8b9a9e]">
                          Фактические данные сервера и Telegram Bot API (без накрутки)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={financeBusy}
                      onClick={() => void handleRefreshFinance()}
                      className="h-9 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${financeBusy ? 'animate-spin' : ''}`} />
                      <span>Обновить</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div className="rounded-2xl bg-[#0c1214]/90 border border-white/[0.07] p-3.5">
                      <p className="text-[11px] text-[#8b9a9e]">Баланс бота в Telegram</p>
                      <p className="text-lg sm:text-xl font-black text-[#f5b935] tabular-nums mt-1">
                        {botFinance?.telegramBotStarBalance !== null && botFinance?.telegramBotStarBalance !== undefined
                          ? `${formatStars(botFinance.telegramBotStarBalance)} ★`
                          : '—'}
                      </p>
                      <p className="text-[10px] text-[#6f7e82] mt-0.5 truncate">
                        {botFinance?.telegramBotStarBalance !== null && botFinance?.telegramBotStarBalance !== undefined
                          ? 'Официальный баланс getMyStarBalance'
                          : botFinance?.telegramBotError || (botFinance ? 'Бот не вернул баланс' : 'Загрузка...')}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#0c1214]/90 border border-white/[0.07] p-3.5">
                      <p className="text-[11px] text-[#8b9a9e]">Пополнения (Stars + TON)</p>
                      <p className="text-lg sm:text-xl font-black text-[#19f0a4] tabular-nums mt-1">
                        +{formatStars((botFinance?.telegramStarIncomeTracked || 0) + (botFinance?.tonDepositsTotal || 0))} ★
                      </p>
                      <p className="text-[10px] text-[#6f7e82] mt-0.5 tabular-nums">
                        TG оплат: {botFinance?.starsPaymentsCount ?? 0} · TON: {formatStars(botFinance?.tonDepositsTotal || 0)} ★
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#0c1214]/90 border border-white/[0.07] p-3.5">
                      <p className="text-[11px] text-[#8b9a9e]">Чистый приток кассы</p>
                      <p
                        className={`text-lg sm:text-xl font-black tabular-nums mt-1 ${
                          (botFinance?.netBotCashflowStars || 0) >= 0 ? 'text-white' : 'text-red-400'
                        }`}
                      >
                        {(botFinance?.netBotCashflowStars || 0) >= 0 ? '+' : ''}
                        {formatStars(botFinance?.netBotCashflowStars || 0)} ★
                      </p>
                      <p className="text-[10px] text-[#6f7e82] mt-0.5 tabular-nums">
                        Выведено: {formatStars(botFinance?.approvedWithdrawalsTotal || 0)} ★ · Ждут: {botFinance?.pendingWithdrawalsCount ?? 0}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#0c1214]/90 border border-white/[0.07] p-3.5">
                      <p className="text-[11px] text-[#8b9a9e]">На счетах игроков</p>
                      <p className="text-lg sm:text-xl font-black text-sky-300 tabular-nums mt-1">
                        {formatStars(botFinance?.playersHeldStars ?? players.reduce((s, p) => s + p.balance, 0))} ★
                      </p>
                      <p className="text-[10px] text-[#6f7e82] mt-0.5 tabular-nums">
                        Обязательства перед {botFinance?.playersCount ?? players.length} игр.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <KpiCard
                    label="Оборот ставок"
                    value={`${formatStars(Math.max(totalTurnover, botFinance?.serverTotalTurnover || 0))} ★`}
                    accent="text-[#19f0a4]"
                  />
                  <KpiCard
                    label="Профит по ставкам"
                    value={`${netHouseProfit >= 0 ? '+' : ''}${formatStars(netHouseProfit)} ★`}
                    accent={netHouseProfit >= 0 ? 'text-[#f5b935]' : 'text-red-400'}
                  />
                  <KpiCard label="Игроков в базе" value={String(botFinance?.playersCount ?? players.length)} accent="text-white" />
                  <KpiCard label="Открытых тикетов" value={String(openTicketsCount)} accent="text-sky-300" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Area chart */}
                  <div className="lg:col-span-8 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-sm sm:text-base font-extrabold text-white">Динамика оборота и выплат</h2>
                      <span className="text-[11px] text-[#8b9a9e]">По реальным ставкам</span>
                    </div>
                    <div className="h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={flowSeries}>
                          <defs>
                            <linearGradient id="turnFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#19f0a4" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#19f0a4" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="payFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f5b935" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#f5b935" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                          <XAxis dataKey="step" stroke="#6f7e82" fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis stroke="#6f7e82" fontSize={11} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{backgroundColor: '#101618', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 12}}
                          />
                          <Area type="monotone" dataKey="turnover" name="Оборот Stars" stroke="#19f0a4" strokeWidth={2.5} fill="url(#turnFill)" />
                          <Area type="monotone" dataKey="payouts" name="Выплаты Stars" stroke="#f5b935" strokeWidth={2} fill="url(#payFill)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Pie chart: Ticket status */}
                  <div className="lg:col-span-4 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 flex flex-col">
                    <h2 className="text-sm sm:text-base font-extrabold text-white mb-2">Тикеты поддержки</h2>
                    <div className="h-[200px] w-full flex-1">
                      {ticketPie.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-[#8b9a9e]">Нет тикетов</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={ticketPie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={4}>
                              {ticketPie.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{backgroundColor: '#101618', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 12}} />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 text-xs">
                      {ticketPie.map((d) => (
                        <span key={d.name} className="flex items-center gap-1.5 text-[#cbd5e1]">
                          <span className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: d.color}} />
                          {d.name}: <strong className="tabular-nums">{d.value}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bar chart by game */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5">
                  <h2 className="text-sm sm:text-base font-extrabold text-white mb-3">Оборот по игровым режимам</h2>
                  <div className="h-[230px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={gameStats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="game" stroke="#6f7e82" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="#6f7e82" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{backgroundColor: '#101618', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 12}} />
                        <Bar dataKey="turnover" name="Оборот Stars" fill="#19f0a4" radius={[8, 8, 0, 0]} />
                        <Bar dataKey="payouts" name="Выплаты Stars" fill="#38bdf8" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Audit log */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-2.5">
                  <h2 className="text-sm sm:text-base font-extrabold text-white">Журнал действий администрации</h2>
                  <div className="divide-y divide-white/[0.06] max-h-[220px] overflow-y-auto">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-bold text-[#19f0a4]">{log.actor}</span>{' '}
                          <span className="text-white">{log.action}</span>{' '}
                          <span className="text-[#8b9a9e]">→ {log.target}</span>
                        </div>
                        <span className="text-[#6f7e82] tabular-nums shrink-0">
                          {new Date(log.createdAt).toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'})}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* 2. PLAYERS MANAGEMENT */}
        {section === 'players' && (
          <motion.div
            key="players"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
          >
            {!(canManageBalance || canBan) ? (
              <LockedCard label="Управление игроками доступно только Администратору, Модератору или Владельцу." />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-5 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8b9a9e] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Поиск по имени, @username или роли..."
                      className="w-full h-10 rounded-2xl bg-[#161e21] border border-white/[0.08] pl-9 pr-3 text-xs text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                  </div>

                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
                    {filteredPlayers.map((p) => {
                      const active = selectedPlayer?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectPlayer(p)}
                          className={`w-full rounded-2xl p-3 text-left border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#19f0a4]/10 border-[#19f0a4]/35'
                              : 'bg-[#161e21] hover:bg-[#1e282d] border-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white truncate">
                              {p.name} {p.banned ? <span className="text-red-400 text-xs">(Бан)</span> : null}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${ROLE_META[p.role].badgeCls}`}>
                              {ROLE_META[p.role].label}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-[#8b9a9e] mt-1 tabular-nums">
                            <span>{p.handle}</span>
                            <span className="text-[#f5b935] font-bold">{formatStars(p.balance)} ★</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-4">
                  {selectedPlayer ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
                        <div>
                          <h2 className="text-lg font-extrabold text-white">{selectedPlayer.name}</h2>
                          <p className="text-xs text-[#8b9a9e]">
                            {selectedPlayer.handle} · Оборот: <strong className="text-[#19f0a4] tabular-nums">{formatStars(selectedPlayer.totalTurnover)} ★</strong>
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full border text-xs font-bold ${ROLE_META[selectedPlayer.role].badgeCls}`}>
                          {ROLE_META[selectedPlayer.role].label}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 text-center">
                        <div className="rounded-2xl bg-[#161e21] p-3">
                          <p className="text-lg font-extrabold text-[#f5b935] tabular-nums">{formatStars(selectedPlayer.balance)}</p>
                          <p className="text-[11px] text-[#8b9a9e]">Баланс</p>
                        </div>
                        <div className="rounded-2xl bg-[#161e21] p-3">
                          <p className="text-lg font-extrabold text-[#19f0a4] tabular-nums">{formatStars(selectedPlayer.totalTurnover)}</p>
                          <p className="text-[11px] text-[#8b9a9e]">Оборот</p>
                        </div>
                        <div className="rounded-2xl bg-[#161e21] p-3">
                          <p className="text-lg font-extrabold text-white tabular-nums">{formatStars(selectedPlayer.pvpTurnover)}</p>
                          <p className="text-[11px] text-[#8b9a9e]">PVP оборот</p>
                        </div>
                      </div>

                      {canManageBalance && (
                        <div className="rounded-2xl bg-[#161e21] p-3.5 space-y-2.5">
                          <p className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Wallet className="w-4 h-4 text-[#19f0a4]" />
                            Управление балансом Stars
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="number"
                              value={deltaInput}
                              onChange={(e) => setDeltaInput(e.target.value)}
                              className="h-10 rounded-xl bg-[#0e1315] border border-white/[0.08] px-3 text-sm font-bold text-white tabular-nums focus:outline-none"
                              placeholder="Сумма"
                            />
                            <input
                              type="text"
                              value={deltaReason}
                              onChange={(e) => setDeltaReason(e.target.value)}
                              className="h-10 rounded-xl bg-[#0e1315] border border-white/[0.08] px-3 text-xs text-white focus:outline-none"
                              placeholder="Причина (например, бонус)"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const d = Math.abs(Number(deltaInput) || 0);
                                onAdjustBalance(selectedPlayer.id, d, deltaReason);
                                if (d > 0) patchServerPlayer(selectedPlayer.id, {balanceDelta: d});
                              }}
                              className="h-10 rounded-xl emerald-cta text-xs font-extrabold cursor-pointer"
                            >
                              + Начислить Stars
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const d = -Math.abs(Number(deltaInput) || 0);
                                onAdjustBalance(selectedPlayer.id, d, deltaReason);
                                if (d < 0) patchServerPlayer(selectedPlayer.id, {balanceDelta: d});
                              }}
                              className="h-10 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/30 text-red-200 text-xs font-bold cursor-pointer"
                            >
                              − Списать Stars
                            </button>
                          </div>
                        </div>
                      )}

                      {canBan && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onToggleBan(selectedPlayer.id);
                              patchServerPlayer(selectedPlayer.id, {banned: !selectedPlayer.banned});
                            }}
                            className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                              selectedPlayer.banned
                                ? 'bg-[#19f0a4]/20 text-[#19f0a4] border border-[#19f0a4]/30'
                                : 'bg-red-500/15 text-red-300 border border-red-400/25'
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{selectedPlayer.banned ? 'Разбанить' : 'Забанить'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              onToggleFreeze(selectedPlayer.id);
                              patchServerPlayer(selectedPlayer.id, {withdrawFrozen: !selectedPlayer.withdrawFrozen});
                            }}
                            className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                              selectedPlayer.withdrawFrozen
                                ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                                : 'bg-[#161e21] hover:bg-[#1e282d] text-white border border-white/[0.08]'
                            }`}
                          >
                            <Snowflake className="w-3.5 h-3.5" />
                            <span>{selectedPlayer.withdrawFrozen ? 'Снять заморозку' : 'Заморозить вывод'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              onResetTurnover(selectedPlayer.id);
                              patchServerPlayer(selectedPlayer.id, {resetTurnover: true});
                            }}
                            className="h-10 px-3 rounded-xl bg-[#161e21] hover:bg-[#1e282d] border border-white/[0.08] text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Сброс оборота</span>
                          </button>
                        </div>
                      )}

                      <div className="rounded-2xl bg-[#161e21] p-3.5 space-y-2">
                        <p className="text-xs font-bold text-white">Проверка условий вывода NFT-кейса</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const nextVal = !selectedPlayer.tgPremiumRefVerified;
                              onSetPlayerNftVerification(selectedPlayer.id, {tgPremiumRefVerified: nextVal});
                              patchServerPlayer(selectedPlayer.id, {tgPremiumRefVerified: nextVal});
                            }}
                            className={`h-9 px-3 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                              selectedPlayer.tgPremiumRefVerified
                                ? 'bg-[#19f0a4]/15 border-[#19f0a4]/40 text-[#19f0a4]'
                                : 'bg-[#0e1315] border-white/[0.08] text-[#8b9a9e]'
                            }`}
                          >
                            <span>Друг с Telegram Premium</span>
                            <span>{selectedPlayer.tgPremiumRefVerified ? '✓' : '—'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextVal = !selectedPlayer.nftProfileFriendVerified;
                              onSetPlayerNftVerification(selectedPlayer.id, {nftProfileFriendVerified: nextVal});
                              patchServerPlayer(selectedPlayer.id, {nftProfileFriendVerified: nextVal});
                            }}
                            className={`h-9 px-3 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                              selectedPlayer.nftProfileFriendVerified
                                ? 'bg-[#19f0a4]/15 border-[#19f0a4]/40 text-[#19f0a4]'
                                : 'bg-[#0e1315] border-white/[0.08] text-[#8b9a9e]'
                            }`}
                          >
                            <span>NFT в профиле друга</span>
                            <span>{selectedPlayer.nftProfileFriendVerified ? '✓' : '—'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-[#8b9a9e]">Внутренняя заметка об игроке</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Заметка видна только команде..."
                            className="flex-1 h-10 rounded-xl bg-[#161e21] border border-white/[0.08] px-3 text-xs text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateNote(selectedPlayer.id, noteDraft);
                              patchServerPlayer(selectedPlayer.id, {note: noteDraft});
                            }}
                            className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                          >
                            Сохранить
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* 2.5 WITHDRAWALS QUEUE */}
        {section === 'withdrawals' && (
          <motion.div
            key="withdrawals"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!canWithdrawals ? (
              <LockedCard label="Управление заявками на вывод доступно Администратору и Владельцу." />
            ) : (
              <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <ArrowUpRight className="w-5 h-5 text-[#19f0a4]" />
                      Очередь заявок на вывод
                    </h2>
                    <p className="text-xs text-[#8b9a9e] mt-0.5">
                      Всего заявок: {withdrawals.length} · Ожидают проверки: <strong className="text-amber-300">{pendingWdCount}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {(
                      [
                        {id: 'all', label: 'Все'},
                        {id: 'pending', label: 'В ожидании'},
                        {id: 'approved', label: 'Одобренные'},
                        {id: 'rejected', label: 'Отклонённые'},
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setWdFilter(f.id)}
                        className={`h-8 px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                          wdFilter === f.id ? 'bg-white/12 text-white' : 'text-[#8b9a9e] hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {visibleWithdrawals.length === 0 ? (
                  <div className="rounded-2xl bg-[#161e21] py-10 px-4 text-center space-y-1">
                    <p className="text-sm font-bold text-white">Заявок в этом статусе нет</p>
                    <p className="text-xs text-[#8b9a9e]">Когда игроки оформят вывод из профиля, заявки появятся здесь.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {visibleWithdrawals.map((wd) => {
                      const st = WD_STATUS_META[wd.status];
                      const dt = new Date(wd.createdAt).toLocaleString('ru-RU', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      return (
                        <div
                          key={wd.id}
                          className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-3.5 sm:p-4 space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-mono-num font-bold text-white">{wd.id}</span>
                                <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/25 text-[10px] font-extrabold text-sky-300">
                                  {wd.method}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${st.cls}`}>
                                  {st.label}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-white truncate">
                                {wd.playerName} <span className="text-[#8b9a9e] font-normal">({wd.playerHandle})</span>
                              </p>
                              <p className="text-xs text-[#b5c2c5] truncate">
                                Реквизиты: <strong className="text-white">{wd.destination}</strong> · {dt}
                              </p>
                              {wd.rejectReason && (
                                <p className="text-xs text-red-300 bg-red-500/10 border border-red-400/20 rounded-xl px-2.5 py-1.5 mt-1">
                                  Причина отказа: {wd.rejectReason}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <div className="mr-1 text-left sm:text-right">
                                <p className="text-base font-extrabold text-[#f5b935] tabular-nums flex items-center gap-1">
                                  <StarGlyph className="w-4 h-4" />
                                  {formatStars(wd.amount)}
                                </p>
                                <p className="text-[10px] text-[#8b9a9e]">Stars</p>
                              </div>
                              {wd.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingWdId(null);
                                      onApproveWithdrawal(wd.id);
                                      fetch(`/api/admin/withdrawals/${encodeURIComponent(wd.id)}`, {
                                        method: 'PATCH',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          Authorization: `Bearer ${adminToken}`,
                                        },
                                        body: JSON.stringify({status: 'approved'}),
                                      })
                                        .then(() => void syncAdminDbSection('withdrawals'))
                                        .catch(() => {});
                                    }}
                                    className="h-9 px-3.5 rounded-xl bg-[#19f0a4]/20 hover:bg-[#19f0a4]/30 border border-[#19f0a4]/40 text-[#19f0a4] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Одобрить</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (rejectingWdId === wd.id) {
                                        setRejectingWdId(null);
                                      } else {
                                        setRejectingWdId(wd.id);
                                        setRejectReasonDraft(WITHDRAWAL_REJECT_TEMPLATES[0]);
                                      }
                                    }}
                                    className="h-9 px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/35 text-red-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Отклонить</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Rejection Reason + Template Picker */}
                          {wd.status === 'pending' && rejectingWdId === wd.id && (
                            <div className="rounded-2xl bg-[#101618] border border-red-400/25 p-3 space-y-2.5">
                              <p className="text-xs font-bold text-red-200">Укажите причину отказа (шаблон или свой текст):</p>
                              <div className="flex flex-wrap gap-1.5">
                                {WITHDRAWAL_REJECT_TEMPLATES.map((tpl, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setRejectReasonDraft(tpl)}
                                    className={`text-left text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                                      rejectReasonDraft === tpl
                                        ? 'bg-red-500/20 border-red-400/45 text-white'
                                        : 'bg-white/[0.04] border-white/[0.08] text-[#cbd5e1] hover:bg-white/[0.08]'
                                    }`}
                                  >
                                    {tpl}
                                  </button>
                                ))}
                              </div>
                              <input
                                type="text"
                                value={rejectReasonDraft}
                                onChange={(e) => setRejectReasonDraft(e.target.value)}
                                placeholder="Введите причину отказа..."
                                className="w-full h-9 rounded-xl bg-[#161e21] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-red-400/50"
                              />
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setRejectingWdId(null)}
                                  className="h-8 px-3 rounded-xl bg-white/[0.06] text-xs font-bold text-[#cbd5e1] cursor-pointer"
                                >
                                  Отмена
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const reason = rejectReasonDraft.trim() || WITHDRAWAL_REJECT_TEMPLATES[0];
                                    onRejectWithdrawal(wd.id, reason);
                                    setRejectingWdId(null);
                                    fetch(`/api/admin/withdrawals/${encodeURIComponent(wd.id)}`, {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        Authorization: `Bearer ${adminToken}`,
                                      },
                                      body: JSON.stringify({status: 'rejected', rejectReason: reason}),
                                    })
                                      .then(() => void syncAdminDbSection('withdrawals'))
                                      .catch(() => {});
                                  }}
                                  className="h-8 px-3.5 rounded-xl bg-red-500 hover:bg-red-400 text-white text-xs font-extrabold cursor-pointer"
                                >
                                  Подтвердить отказ (возврат Stars)
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* 3. SUPPORT DESK (Moved inside Admin Panel!) */}
        {section === 'tickets' && (
          <motion.div
            key="tickets"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
          >
            {!canTickets ? (
              <LockedCard label="Доступ к тикетам поддержки отключён для вашей роли." />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className={`lg:col-span-5 rounded-3xl bg-[#101618] border border-white/[0.07] p-3.5 space-y-3 ${activeTicket ? 'hidden lg:block' : 'block'}`}>
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {(
                      [
                        {id: 'all', label: 'Все'},
                        {id: 'open', label: 'Открытые'},
                        {id: 'in_progress', label: 'В работе'},
                        {id: 'resolved', label: 'Решённые'},
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTicketFilter(f.id)}
                        className={`h-8 px-2.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                          ticketFilter === f.id ? 'bg-white/12 text-white' : 'text-[#8b9a9e] hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 max-h-[480px] overflow-y-auto pr-0.5">
                    {visibleTickets.map((t) => {
                      const selected = t.id === selectedTicketId;
                      const st = STATUS_META[t.status];
                      const last = t.messages[t.messages.length - 1];
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setSelectedTicketId(t.id);
                            onMarkTicketRead(t.id, true);
                            fetch(`/api/admin/tickets/${encodeURIComponent(t.id)}`, {
                              method: 'PATCH',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${adminToken}`,
                              },
                              body: JSON.stringify({markRead: true}),
                            }).catch(() => {});
                          }}
                          className={`w-full rounded-2xl p-3 text-left border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#19f0a4]/10 border-[#19f0a4]/35'
                              : 'bg-[#161e21] hover:bg-[#1e282d] border-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono-num text-[#8b9a9e] flex items-center gap-1.5">
                              <span>{t.id} · {t.userHandle}</span>
                              {t.isVip && (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-300/45 text-[9px] font-extrabold text-cyan-200">
                                  VIP
                                </span>
                              )}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${st.cls}`}>
                              {st.label}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-white mt-1 truncate">{t.subject}</p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-[#8b9a9e] truncate">{last?.text || 'Нет сообщений'}</p>
                            {t.unreadByAgent > 0 && (
                              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[#231400] text-[10px] font-extrabold flex items-center justify-center shrink-0">
                                {t.unreadByAgent}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                    {visibleTickets.length === 0 && (
                      <p className="text-xs text-[#8b9a9e] text-center py-8">Тикетов в этом статусе нет.</p>
                    )}
                  </div>
                </div>

                <div className={`lg:col-span-7 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 flex flex-col min-h-[460px] ${!activeTicket ? 'hidden lg:flex' : 'flex'}`}>
                  {activeTicket ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-white/[0.07]">
                        <div className="flex items-start gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => setSelectedTicketId(null)}
                            className="lg:hidden w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center text-white shrink-0 cursor-pointer"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                          <div className="min-w-0">
                            <p className="text-xs text-[#8b9a9e]">
                              {activeTicket.id} · {CAT_LABEL[activeTicket.category]} · {activeTicket.userHandle}
                              {activeTicket.linkedTxId ? ` · ${activeTicket.linkedTxId}` : ''}
                            </p>
                            <h2 className="text-base font-extrabold text-white truncate">{activeTicket.subject}</h2>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {(['open', 'in_progress', 'resolved'] as SupportStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                onSetTicketStatus(activeTicket.id, st);
                                fetch(`/api/admin/tickets/${encodeURIComponent(activeTicket.id)}`, {
                                  method: 'PATCH',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${adminToken}`,
                                  },
                                  body: JSON.stringify({status: st}),
                                })
                                  .then(() => void syncAdminDbSection('tickets'))
                                  .catch(() => {});
                              }}
                              className={`h-7 px-2.5 rounded-full border text-[11px] font-bold cursor-pointer ${
                                activeTicket.status === st
                                  ? STATUS_META[st].cls
                                  : 'border-white/10 text-[#8b9a9e] hover:text-white'
                              }`}
                            >
                              {STATUS_META[st].label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[300px] pr-1">
                        {activeTicket.messages.map((msg) => {
                          if (msg.sender === 'system') {
                            return (
                              <div key={msg.id} className="text-center">
                                <span className="inline-block text-[11px] text-[#8b9a9e] bg-white/[0.04] px-3 py-1 rounded-full">
                                  {msg.text}
                                </span>
                              </div>
                            );
                          }
                          const isAgent = msg.sender === 'agent';
                          return (
                            <div key={msg.id} className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}>
                              <span className="text-[10px] text-[#8b9a9e] mb-1 px-1">
                                {msg.authorName} ·{' '}
                                {new Date(msg.createdAt).toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'})}
                              </span>
                              <div
                                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                                  msg.bonusAmount
                                    ? 'bg-amber-500/20 border border-amber-400/35 text-amber-100'
                                    : isAgent
                                    ? 'bg-[#19f0a4] text-[#041911] font-medium'
                                    : 'bg-[#1b2326] text-white'
                                }`}
                              >
                                {msg.bonusAmount && (
                                  <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1 mb-1">
                                    <StarGlyph className="w-3.5 h-3.5" />
                                    Компенсация +{formatStars(msg.bonusAmount)} Stars
                                  </p>
                                )}
                                {msg.text}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="border-t border-white/[0.06] pt-3 pb-2 space-y-2">
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                          {OPERATOR_MACROS.map((m) => (
                            <button
                              key={m.label}
                              type="button"
                              onClick={() => setTicketDraft(m.text)}
                              className="h-7 px-2.5 rounded-lg bg-[#161e21] hover:bg-[#232d31] text-[11px] font-semibold text-[#cbd5e1] whitespace-nowrap cursor-pointer shrink-0"
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={10}
                            value={bonusAmt}
                            onChange={(e) => setBonusAmt(e.target.value)}
                            className="w-24 h-8 rounded-xl bg-[#161e21] border border-white/[0.08] px-2.5 text-xs font-bold text-[#f5b935] tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const amt = Number(bonusAmt) || 50;
                              onGrantBonus(activeTicket.id, amt);
                              fetch(`/api/admin/tickets/${encodeURIComponent(activeTicket.id)}/bonus`, {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken}`,
                                },
                                body: JSON.stringify({amount: amt}),
                              })
                                .then(() => void syncAdminDbSection('tickets'))
                                .catch(() => {});
                            }}
                            className="h-8 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Gift className="w-3.5 h-3.5" />
                            <span>Выдать компенсацию Stars</span>
                          </button>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/[0.07] flex items-center gap-2">
                        <input
                          type="text"
                          value={ticketDraft}
                          onChange={(e) => setTicketDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && ticketDraft.trim()) {
                              const text = ticketDraft.trim();
                              onSendTicketMessage(activeTicket.id, text, true);
                              fetch(`/api/admin/tickets/${encodeURIComponent(activeTicket.id)}/messages`, {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken}`,
                                },
                                body: JSON.stringify({text}),
                              })
                                .then(() => void syncAdminDbSection('tickets'))
                                .catch(() => {});
                              setTicketDraft('');
                            }
                          }}
                          placeholder="Ответить игроку от имени поддержки..."
                          className="flex-1 h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!ticketDraft.trim()) return;
                            const text = ticketDraft.trim();
                            onSendTicketMessage(activeTicket.id, text, true);
                            fetch(`/api/admin/tickets/${encodeURIComponent(activeTicket.id)}/messages`, {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${adminToken}`,
                              },
                              body: JSON.stringify({text}),
                            })
                              .then(() => void syncAdminDbSection('tickets'))
                              .catch(() => {});
                            setTicketDraft('');
                          }}
                          className="w-11 h-11 rounded-2xl emerald-cta flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-sm text-[#8b9a9e]">
                      Выберите тикет слева для ответа
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* 3.5 PROMO BANNERS (Owner only) */}
        {section === 'banners' && (
          <motion.div
            key="banners"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!canBanners ? (
              <LockedCard label="Создание и управление баннерами на главной доступно только Владельцу." />
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <form
                    onSubmit={handleCreateBanner}
                    className="lg:col-span-7 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3"
                  >
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <ImagePlus className="w-5 h-5 text-[#19f0a4]" />
                      Создать новый промо-баннер
                    </h2>
                    <input
                      required
                      type="text"
                      value={bnTitle}
                      onChange={(e) => setBnTitle(e.target.value)}
                      placeholder="Заголовок (например, Турнир выходного дня)"
                      className="w-full h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <input
                      type="text"
                      value={bnSubtitle}
                      onChange={(e) => setBnSubtitle(e.target.value)}
                      placeholder="Короткое описание акции"
                      className="w-full h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={bnCta}
                        onChange={(e) => setBnCta(e.target.value)}
                        placeholder="Текст кнопки"
                        className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                      />
                      <select
                        value={bnTarget}
                        onChange={(e) => setBnTarget(e.target.value as PromoBanner['target'])}
                        className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3 text-sm font-semibold text-white focus:outline-none cursor-pointer"
                      >
                        {BANNER_TARGET_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value} className="bg-[#101618]">
                            Переход: {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-[#8b9a9e] block">Фото для баннера (необязательно)</span>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="h-10 px-4 rounded-xl bg-[#161e21] hover:bg-[#1f292e] border border-dashed border-[#19f0a4]/45 text-xs font-bold text-[#19f0a4] inline-flex items-center gap-2 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{bnUploading ? 'Загрузка...' : bnImageUrl ? 'Заменить фото' : 'Загрузить фото'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleBannerFileChange}
                            className="hidden"
                            disabled={bnUploading}
                          />
                        </label>
                        {bnImageUrl && (
                          <button
                            type="button"
                            onClick={() => setBnImageUrl('')}
                            className="h-10 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-xs font-bold text-red-200 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Убрать фото</span>
                          </button>
                        )}
                      </div>
                      {bnUploadError && <p className="text-[11px] text-red-300">{bnUploadError}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-[#8b9a9e]">Тема оформления</span>
                      <div className="flex flex-wrap gap-2">
                        {(Object.keys(BANNER_THEMES) as BannerTheme[]).map((themeKey) => {
                          const t = BANNER_THEMES[themeKey];
                          const selected = bnTheme === themeKey;
                          return (
                            <button
                              key={themeKey}
                              type="button"
                              onClick={() => setBnTheme(themeKey)}
                              className={`h-9 px-3 rounded-xl bg-gradient-to-r ${t.bg} border text-xs font-bold cursor-pointer transition-all ${
                                selected ? 'border-[#19f0a4] ring-1 ring-[#19f0a4]/40 text-white' : `${t.border} text-[#cbd5e1]`
                              }`}
                            >
                              {t.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={bnUploading}
                      className="btn-shimmer w-full h-11 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      Опубликовать баннер
                    </button>
                  </form>

                  {/* Live Preview */}
                  <div className="lg:col-span-5 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                    <p className="text-xs font-bold text-[#8b9a9e]">Предпросмотр на главной</p>
                    <div
                      className={`relative overflow-hidden rounded-3xl bg-gradient-to-r ${BANNER_THEMES[bnTheme].bg} border ${BANNER_THEMES[bnTheme].border} p-5 space-y-2.5`}
                    >
                      {bnImageUrl && (
                        <>
                          <img
                            src={bnImageUrl}
                            alt="Предпросмотр баннера"
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/25" />
                        </>
                      )}
                      <div className="relative z-10 space-y-2.5">
                        <h3 className="text-lg font-extrabold text-white leading-tight drop-shadow">
                          {bnTitle.trim() || 'Заголовок вашего баннера'}
                        </h3>
                        <p className="text-xs text-[#cbd5e1] drop-shadow">
                          {bnSubtitle.trim() || 'Здесь будет отображаться описание акции или турнира'}
                        </p>
                        <span className={`inline-block text-xs font-extrabold ${BANNER_THEMES[bnTheme].accent}`}>
                          {bnCta.trim() || 'Открыть →'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Existing Banners */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-white">Активные и скрытые баннеры</h2>
                    <span className="text-xs text-[#8b9a9e]">{banners.length} шт.</span>
                  </div>
                  {banners.length === 0 ? (
                    <p className="text-xs text-[#8b9a9e] py-6 text-center">Пока нет созданных баннеров.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {banners.map((b) => {
                        const t = BANNER_THEMES[b.theme];
                        const targetLabel = BANNER_TARGET_OPTIONS.find((o) => o.value === b.target)?.label || b.target;
                        return (
                          <div
                            key={b.id}
                            className={`rounded-2xl bg-gradient-to-r ${t.bg} border ${t.border} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              b.active ? 'opacity-100' : 'opacity-55'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {b.imageUrl && (
                                <img
                                  src={b.imageUrl}
                                  alt={b.title}
                                  referrerPolicy="no-referrer"
                                  className="w-16 h-12 rounded-xl object-cover border border-white/15 shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-extrabold text-white truncate">{b.title}</p>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      b.active
                                        ? 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/30'
                                        : 'bg-white/10 text-[#cbd5e1] border-white/15'
                                    }`}
                                  >
                                    {b.active ? 'Показан' : 'Скрыт'}
                                  </span>
                                </div>
                                <p className="text-xs text-[#cbd5e1] truncate mt-0.5">{b.subtitle}</p>
                                <p className="text-[11px] text-[#8b9a9e] mt-1">
                                  Кнопка: «{b.ctaLabel}» · Переход: {targetLabel}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  onToggleBanner(b.id);
                                  fetch(`/api/admin/banners/${encodeURIComponent(b.id)}`, {
                                    method: 'PATCH',
                                    headers: {
                                      'Content-Type': 'application/json',
                                      Authorization: `Bearer ${adminToken}`,
                                    },
                                    body: JSON.stringify({active: !b.active}),
                                  }).catch(() => {});
                                }}
                                className="h-9 px-3 rounded-xl bg-black/35 hover:bg-black/55 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {b.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                <span>{b.active ? 'Скрыть' : 'Показать'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteBanner(b.id);
                                  fetch(`/api/admin/banners/${encodeURIComponent(b.id)}`, {
                                    method: 'DELETE',
                                    headers: {Authorization: `Bearer ${adminToken}`},
                                  }).catch(() => {});
                                }}
                                className="w-9 h-9 rounded-xl bg-red-500/20 hover:bg-red-500/35 border border-red-400/30 text-red-200 flex items-center justify-center cursor-pointer"
                                aria-label="Удалить баннер"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* 3.7 BROADCAST (РАССЫЛКА) */}
        {section === 'broadcast' && (
          <motion.div
            key="broadcast"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!(canBanners || canRoles) ? (
              <LockedCard label="Рассылка доступна Администратору и Владельцу." />
            ) : (
              <>
                <form
                  onSubmit={handleSendBroadcast}
                  className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div>
                      <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                        <Megaphone className="w-5 h-5 text-[#19f0a4]" />
                        Рассылка игрокам
                      </h2>
                      <p className="text-xs text-[#8b9a9e] mt-0.5">
                        Отправляется на главную приложения и в Telegram-бот (база TG ID: {tgRecipientsCount})
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={botWebhookBusy}
                      onClick={() => void handleSetupTelegramBot()}
                      className="h-9 px-3.5 rounded-xl bg-sky-500/18 hover:bg-sky-500/28 border border-sky-400/35 text-xs font-extrabold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>{botWebhookBusy ? 'Подключаем...' : 'Активировать бота (/start + кнопка «Играть»)'}</span>
                    </button>
                  </div>

                  {botWebhookNotice && (
                    <div
                      className={`rounded-2xl border p-3 text-xs leading-relaxed ${
                        botWebhookNotice.tone === 'ok'
                          ? 'bg-sky-500/12 border-sky-400/35 text-sky-100'
                          : 'bg-red-500/12 border-red-400/35 text-red-200'
                      }`}
                    >
                      {botWebhookNotice.text}
                    </div>
                  )}

                  <input
                    type="text"
                    value={bcTitle}
                    onChange={(e) => setBcTitle(e.target.value)}
                    placeholder="Заголовок (необязательно)"
                    className="w-full h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                  />

                  <textarea
                    required
                    rows={4}
                    value={bcText}
                    onChange={(e) => setBcText(e.target.value)}
                    placeholder="Текст сообщения для всех игроков..."
                    className="w-full rounded-2xl bg-[#161e21] border border-white/[0.08] p-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50 resize-y"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={bcBtnText}
                      onChange={(e) => setBcBtnText(e.target.value)}
                      placeholder="Текст кнопки (необязательно)"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <input
                      type="url"
                      value={bcBtnUrl}
                      onChange={(e) => setBcBtnUrl(e.target.value)}
                      placeholder="Ссылка кнопки https://... (необязательно)"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="h-10 px-4 rounded-xl bg-[#161e21] hover:bg-[#1f292e] border border-dashed border-[#19f0a4]/45 text-xs font-bold text-[#19f0a4] inline-flex items-center gap-2 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{bcImageDataUrl ? 'Заменить фото' : 'Прикрепить фото'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleBroadcastFileChange}
                        className="hidden"
                      />
                    </label>
                    {bcImageDataUrl && (
                      <div className="flex items-center gap-2">
                        <img
                          src={bcImageDataUrl}
                          alt="Превью фото рассылки"
                          referrerPolicy="no-referrer"
                          className="w-12 h-10 rounded-lg object-cover border border-white/15"
                        />
                        <button
                          type="button"
                          onClick={() => setBcImageDataUrl('')}
                          className="h-8 px-2.5 rounded-lg bg-red-500/15 text-red-200 text-xs font-bold cursor-pointer"
                        >
                          Убрать
                        </button>
                      </div>
                    )}
                    <label className="inline-flex items-center gap-2 text-xs text-[#cbd5e1] cursor-pointer ml-auto">
                      <input
                        type="checkbox"
                        checked={bcSendTg}
                        onChange={(e) => setBcSendTg(e.target.checked)}
                        className="accent-[#19f0a4] w-4 h-4 rounded"
                      />
                      <span>Также отправить через Telegram-бот</span>
                    </label>
                  </div>

                  {bcNotice && (
                    <div
                      className={`rounded-2xl border p-3 text-xs leading-relaxed ${
                        bcNotice.tone === 'ok'
                          ? 'bg-[#19f0a4]/12 border-[#19f0a4]/35 text-[#a7f3d0]'
                          : 'bg-red-500/12 border-red-400/35 text-red-200'
                      }`}
                    >
                      {bcNotice.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={bcBusy || !bcText.trim()}
                    className="btn-shimmer w-full h-11 rounded-2xl emerald-cta text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{bcBusy ? 'Отправка...' : 'Отправить рассылку'}</span>
                  </button>
                </form>

                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-white">История рассылок</h3>
                    <span className="text-xs text-[#8b9a9e]">{broadcasts.length} шт.</span>
                  </div>
                  {broadcasts.length === 0 ? (
                    <p className="text-xs text-[#8b9a9e] py-6 text-center">Рассылок пока не было.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {broadcasts.map((bc) => (
                        <div
                          key={bc.id}
                          className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-3.5 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {bc.imageUrl && (
                              <img
                                src={bc.imageUrl}
                                alt={bc.title || 'Рассылка'}
                                referrerPolicy="no-referrer"
                                className="w-14 h-14 rounded-xl object-cover border border-white/10 shrink-0"
                              />
                            )}
                            <div className="min-w-0 space-y-1">
                              {bc.title && <p className="text-sm font-extrabold text-white truncate">{bc.title}</p>}
                              <p className="text-xs text-[#cbd5e1] whitespace-pre-wrap break-words">{bc.text}</p>
                              <p className="text-[11px] text-[#6f7e82] tabular-nums">
                                {new Date(bc.createdAt).toLocaleString('ru-RU', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'})}
                                {' · '}TG доставлено: {bc.telegramSent}
                                {bc.telegramFailed > 0 ? ` (ошибок: ${bc.telegramFailed})` : ''}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteBroadcast(bc.id)}
                            className="w-8 h-8 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-400/30 text-red-200 flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Удалить рассылку"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* 3.75 GIVEAWAYS (РОЗЫГРЫШИ + ОБЯЗАТЕЛЬНЫЕ КАНАЛЫ/ЧАТЫ) */}
        {section === 'giveaways' && (
          <motion.div
            key="giveaways"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!(canBanners || canVouchers) ? (
              <LockedCard label="Управление розыгрышами доступно Администратору и Владельцу." />
            ) : (
              <>
                <form
                  onSubmit={(e) => void handleCreateGiveawayAdmin(e)}
                  className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                        <Gift className="w-5 h-5 text-[#19f0a4]" />
                        Создать розыгрыш с подпиской
                      </h2>
                      <p className="text-xs text-[#8b9a9e] mt-0.5">
                        Укажите обязательные каналы и чаты Telegram — игроки увидят ссылки и должны подписаться перед участием.
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                        gwTgVerifyEnabled
                          ? 'bg-[#19f0a4]/15 border-[#19f0a4]/35 text-[#19f0a4]'
                          : 'bg-amber-500/15 border-amber-400/30 text-amber-200'
                      }`}
                    >
                      {gwTgVerifyEnabled
                        ? 'Автопроверка TG активна'
                        : 'Подтверждение по ссылкам (задайте TELEGRAM_BOT_TOKEN)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      required
                      type="text"
                      value={gwTitle}
                      onChange={(e) => setGwTitle(e.target.value)}
                      placeholder="Название розыгрыша"
                      className="sm:col-span-2 h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <input
                      type="number"
                      min={10}
                      value={gwPrize}
                      onChange={(e) => setGwPrize(e.target.value)}
                      placeholder="Приз Stars"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <input
                      type="number"
                      min={1}
                      max={720}
                      value={gwHours}
                      onChange={(e) => setGwHours(e.target.value)}
                      placeholder="Часов"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#19f0a4]/50"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#cbd5e1]">Обязательные каналы и чаты</span>
                      <button
                        type="button"
                        onClick={() =>
                          setGwChannels((prev) =>
                            prev.length >= 12 ? prev : [...prev, {chatId: '', title: '', url: ''}]
                          )
                        }
                        className="h-8 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-[#19f0a4] cursor-pointer"
                      >
                        + Добавить канал/чат
                      </button>
                    </div>
                    {gwChannels.map((ch, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input
                          type="text"
                          value={ch.chatId}
                          onChange={(e) =>
                            setGwChannels((prev) =>
                              prev.map((item, i) => (i === idx ? {...item, chatId: e.target.value} : item))
                            )
                          }
                          placeholder="@channel или -100..."
                          className="sm:col-span-3 h-10 rounded-xl bg-[#161e21] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-[#19f0a4]/50"
                        />
                        <input
                          type="text"
                          value={ch.title}
                          onChange={(e) =>
                            setGwChannels((prev) =>
                              prev.map((item, i) => (i === idx ? {...item, title: e.target.value} : item))
                            )
                          }
                          placeholder="Название (напр. Наш канал)"
                          className="sm:col-span-4 h-10 rounded-xl bg-[#161e21] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-[#19f0a4]/50"
                        />
                        <input
                          type="text"
                          value={ch.url}
                          onChange={(e) =>
                            setGwChannels((prev) =>
                              prev.map((item, i) => (i === idx ? {...item, url: e.target.value} : item))
                            )
                          }
                          placeholder="https://t.me/channel"
                          className="sm:col-span-4 h-10 rounded-xl bg-[#161e21] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-[#19f0a4]/50"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setGwChannels((prev) =>
                              prev.length <= 1
                                ? [{chatId: '', title: '', url: ''}]
                                : prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="sm:col-span-1 h-10 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-400/25 text-red-200 flex items-center justify-center cursor-pointer"
                          aria-label="Убрать канал"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {gwNotice && (
                    <div
                      className={`rounded-2xl border p-3 text-xs ${
                        gwNotice.tone === 'ok'
                          ? 'bg-[#19f0a4]/12 border-[#19f0a4]/35 text-[#a7f3d0]'
                          : 'bg-red-500/12 border-red-400/35 text-red-200'
                      }`}
                    >
                      {gwNotice.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={gwBusy || !gwTitle.trim()}
                    className="btn-shimmer w-full h-11 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {gwBusy ? 'Публикуем...' : 'Опубликовать розыгрыш'}
                  </button>
                </form>

                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-white">Все розыгрыши</h2>
                    <span className="text-xs text-[#8b9a9e]">{giveaways.length} шт.</span>
                  </div>
                  {giveaways.length === 0 ? (
                    <p className="text-xs text-[#8b9a9e] text-center py-6">Розыгрышей пока нет.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {giveaways.map((gw) => (
                        <div
                          key={gw.id}
                          className={`rounded-2xl bg-[#161e21] border border-white/[0.06] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            gw.status === 'active' ? '' : 'opacity-65'
                          }`}
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold text-white truncate">{gw.title}</span>
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[10px] font-bold text-[#f5b935]">
                                {formatStars(gw.prizeStars)} ★
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                                  gw.status === 'active'
                                    ? 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/30'
                                    : 'bg-white/10 text-[#8b9a9e] border-white/15'
                                }`}
                              >
                                {gw.status === 'active' ? 'Активен' : 'Завершён'}
                              </span>
                            </div>
                            <p className="text-xs text-[#8b9a9e] tabular-nums">
                              Участников: <strong className="text-white">{gw.participants}</strong> · До{' '}
                              {new Date(gw.endsAt).toLocaleString('ru-RU', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                            {gw.requiredChannels && gw.requiredChannels.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {gw.requiredChannels.map((ch) => (
                                  <a
                                    key={ch.id}
                                    href={ch.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                                  >
                                    {ch.title || ch.chatId}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleToggleGiveawayStatus(gw)}
                              className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-bold text-white cursor-pointer"
                            >
                              {gw.status === 'active' ? 'Завершить' : 'Возобновить'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteGiveawayAdmin(gw.id)}
                              className="w-9 h-9 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-400/30 text-red-200 flex items-center justify-center cursor-pointer"
                              aria-label="Удалить розыгрыш"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* 3.8 VOUCHERS */}
        {section === 'vouchers' && (
          <motion.div
            key="vouchers"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!canVouchers ? (
              <LockedCard label="Управление ваучерами доступно Администратору и Владельцу." />
            ) : (
              <>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setVcNotice(null);
                    const cleanCode = vcCode.trim().toUpperCase();
                    const rewardStars = Number(vcReward) || 100;
                    const maxUses = Number(vcMaxUses) || 50;
                    try {
                      const resp = await fetch('/api/admin/vouchers', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${adminToken}`,
                        },
                        body: JSON.stringify({code: cleanCode, rewardStars, maxUses}),
                      });
                      const data = (await resp.json().catch(() => ({}))) as {
                        ok?: boolean;
                        error?: string;
                      };
                      if (!resp.ok || !data.ok) {
                        setVcNotice({tone: 'err', text: data.error || 'Не удалось создать ваучер на сервере.'});
                        return;
                      }
                      onCreateVoucher({code: cleanCode, rewardStars, maxUses});
                      setVcCode('');
                      setVcNotice({tone: 'ok', text: `Ваучер ${cleanCode} сохранён в общей базе — работает на ПК и телефоне.`});
                      await syncAdminDbSection('vouchers');
                    } catch {
                      setVcNotice({tone: 'err', text: 'Ошибка связи при сохранении ваучера.'});
                    }
                  }}
                  className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3"
                >
                  <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                    <Ticket className="w-5 h-5 text-[#f5b935]" />
                    Создать новый ваучер (активация с Бронза 1)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      required
                      type="text"
                      value={vcCode}
                      onChange={(e) => setVcCode(e.target.value.toUpperCase())}
                      placeholder="КОД (напр. WIN500)"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm font-mono-num uppercase text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <input
                      type="number"
                      min={10}
                      value={vcReward}
                      onChange={(e) => setVcReward(e.target.value)}
                      placeholder="Награда Stars"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <input
                      type="number"
                      min={1}
                      value={vcMaxUses}
                      onChange={(e) => setVcMaxUses(e.target.value)}
                      placeholder="Лимит активаций"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <button type="submit" className="btn-shimmer h-11 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer">
                      Создать ваучер
                    </button>
                  </div>
                  {vcNotice && (
                    <div
                      className={`rounded-2xl border p-3 text-xs ${
                        vcNotice.tone === 'ok'
                          ? 'bg-[#19f0a4]/12 border-[#19f0a4]/35 text-[#a7f3d0]'
                          : 'bg-red-500/12 border-red-400/35 text-red-200'
                      }`}
                    >
                      {vcNotice.text}
                    </div>
                  )}
                </form>

                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-white">Все ваучеры</h2>
                    <span className="text-xs text-[#8b9a9e]">{vouchers.length} шт.</span>
                  </div>
                  <div className="space-y-2">
                    {vouchers.map((v) => (
                      <div
                        key={v.id}
                        className={`rounded-2xl bg-[#161e21] border border-white/[0.06] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          v.active ? '' : 'opacity-60'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-mono-num font-extrabold text-white">{v.code}</span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[10px] font-bold text-[#f5b935]">
                              +{formatStars(v.rewardStars)} ★
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                                v.active
                                  ? 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/30'
                                  : 'bg-white/10 text-[#8b9a9e] border-white/15'
                              }`}
                            >
                              {v.active ? 'Активен' : 'Выключен'}
                            </span>
                          </div>
                          <p className="text-xs text-[#8b9a9e] mt-1 tabular-nums">
                            Использовано: {v.usedCount} / {v.maxUses}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onToggleVoucher(v.id);
                              fetch(`/api/admin/vouchers/${encodeURIComponent(v.id)}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken}`,
                                },
                                body: JSON.stringify({active: !v.active}),
                              })
                                .then(() => void syncAdminDbSection('vouchers'))
                                .catch(() => {});
                            }}
                            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-bold text-white cursor-pointer"
                          >
                            {v.active ? 'Отключить' : 'Включить'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteVoucher(v.id);
                              fetch(`/api/admin/vouchers/${encodeURIComponent(v.id)}`, {
                                method: 'DELETE',
                                headers: {Authorization: `Bearer ${adminToken}`},
                              })
                                .then(() => void syncAdminDbSection('vouchers'))
                                .catch(() => {});
                            }}
                            className="w-9 h-9 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-400/30 text-red-200 flex items-center justify-center cursor-pointer"
                            aria-label="Удалить ваучер"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* 3.2 GAMES & CASES ON/OFF CONTROL */}
        {section === 'games' && (
          <motion.div
            key="games"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!canGames ? (
              <LockedCard label="Управление доступностью игр и кейсов доступно Администратору и Владельцу." />
            ) : (
              <div className="space-y-4">
                {/* Persistent Server RTP Configuration */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                        <SlidersHorizontal className="w-5 h-5 text-[#19f0a4]" />
                        RTP (отдача игр)
                      </h2>
                      <p className="text-xs text-[#8b9a9e] mt-0.5">
                        Значения от 50% до 99%. Сохраняются на сервере и сразу влияют на расчёт шансов и коэффициентов.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={rtpBusy}
                        onClick={() => {
                          setRtpDraft({...DEFAULT_RTP_CONFIG});
                          setRtpNotice(null);
                        }}
                        className="h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-bold text-[#cbd5e1] flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        По умолчанию
                      </button>
                      <button
                        type="button"
                        disabled={rtpBusy}
                        onClick={() => void handleSaveRtp()}
                        className="h-9 px-4 rounded-xl emerald-cta text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {rtpBusy ? 'Сохраняем...' : 'Сохранить RTP'}
                      </button>
                    </div>
                  </div>

                  {rtpNotice && (
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs font-bold border ${
                        rtpNotice.tone === 'ok'
                          ? 'bg-[#19f0a4]/12 border-[#19f0a4]/35 text-[#a7f3d0]'
                          : 'bg-red-500/12 border-red-400/35 text-red-200'
                      }`}
                    >
                      {rtpNotice.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {RTP_GAME_META.map((item) => {
                      const val = rtpDraft[item.key];
                      const houseEdge = Math.max(1, 100 - val);
                      return (
                        <div
                          key={item.key}
                          className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">{item.label}</p>
                              <p className="text-[11px] text-[#8b9a9e]">{item.hint}</p>
                            </div>
                            <span className="shrink-0 rounded-lg bg-amber-500/15 border border-amber-400/25 px-2 py-0.5 text-[10px] font-bold text-amber-300 tabular-nums">
                              Маржа {houseEdge}%
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min={50}
                              max={99}
                              step={1}
                              value={val}
                              onChange={(e) => {
                                const next = Math.min(99, Math.max(50, Number(e.target.value) || 50));
                                setRtpDraft((prev) => ({...prev, [item.key]: next}));
                                setRtpNotice(null);
                              }}
                              className="flex-1 accent-[#19f0a4] cursor-pointer"
                              aria-label={`RTP ${item.label}`}
                            />
                            <div className="w-20 h-9 rounded-xl bg-[#101618] border border-white/[0.08] flex items-center px-2 gap-1">
                              <input
                                type="number"
                                min={50}
                                max={99}
                                value={val}
                                onChange={(e) => {
                                  const raw = Number(e.target.value);
                                  const next = Number.isFinite(raw) ? Math.min(99, Math.max(50, Math.round(raw))) : 50;
                                  setRtpDraft((prev) => ({...prev, [item.key]: next}));
                                  setRtpNotice(null);
                                }}
                                className="w-full bg-transparent text-white text-sm font-extrabold tabular-nums text-center focus:outline-none"
                              />
                              <span className="text-xs font-bold text-[#8b9a9e]">%</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Persistent Server NFT Gift Price Configuration */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                        <Gift className="w-5 h-5 text-[#f5b935]" />
                        Цены NFT-подарков (Апгрейдер)
                      </h2>
                      <p className="text-xs text-[#8b9a9e] mt-0.5">
                        Измените цену любого NFT в Stars. Карточки автоматически сортируются от дешёвых к дорогим.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={giftPricesBusy}
                        onClick={() => void handleSaveGiftPrices({})}
                        className="h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-bold text-[#cbd5e1] flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Сбросить
                      </button>
                      <button
                        type="button"
                        disabled={giftPricesBusy}
                        onClick={() => void handleSaveGiftPrices()}
                        className="h-9 px-4 rounded-xl emerald-cta text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {giftPricesBusy ? 'Сохраняем...' : 'Сохранить цены'}
                      </button>
                    </div>
                  </div>

                  {giftPricesNotice && (
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs font-bold border ${
                        giftPricesNotice.tone === 'ok'
                          ? 'bg-[#19f0a4]/12 border-[#19f0a4]/35 text-[#a7f3d0]'
                          : 'bg-red-500/12 border-red-400/35 text-red-200'
                      }`}
                    >
                      {giftPricesNotice.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                    {nftCatalog.map((gift) => {
                      const currentPrice = giftPricesDraft[gift.id] ?? gift.price;
                      return (
                        <div
                          key={gift.id}
                          className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <GiftIcon name={gift.icon} className="w-10 h-10 rounded-xl shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">{gift.name}</p>
                              <p className="text-[10px] text-[#8b9a9e]">База: ★ {formatStars(gift.price)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 w-24 h-8 rounded-xl bg-[#101618] border border-white/[0.08] px-2 shrink-0">
                            <StarGlyph className="w-3 h-3 text-[#f5b935] shrink-0" />
                            <input
                              type="number"
                              min={10}
                              max={1000000}
                              value={currentPrice}
                              onChange={(e) => {
                                const v = Math.max(10, Math.round(Number(e.target.value) || gift.price));
                                setGiftPricesDraft((prev) => ({...prev, [gift.id]: v}));
                                setGiftPricesNotice(null);
                              }}
                              className="w-full bg-transparent text-xs font-extrabold text-white text-right tabular-nums focus:outline-none"
                              aria-label={`Цена ${gift.name}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <Gamepad2 className="w-5 h-5 text-[#19f0a4]" />
                      Игровые режимы
                    </h2>
                    <span className="text-xs text-[#8b9a9e]">
                      Включено: {GAMES_META.length - disabledGames.length} / {GAMES_META.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {GAMES_META.map((g) => {
                      const enabled = !disabledGames.includes(g.id);
                      return (
                        <div
                          key={g.id}
                          className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{g.label}</p>
                            <p className="text-[11px] text-[#8b9a9e]">{g.subtitle}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleGame(g.id)}
                            className={`h-9 px-3.5 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer shrink-0 ${
                              enabled
                                ? 'bg-[#19f0a4]/18 border-[#19f0a4]/40 text-[#19f0a4]'
                                : 'bg-red-500/15 border-red-400/35 text-red-200'
                            }`}
                          >
                            {enabled ? 'Включена' : 'Выключена'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <Gift className="w-5 h-5 text-[#f5b935]" />
                      Кейсы
                    </h2>
                    <span className="text-xs text-[#8b9a9e]">
                      Включено: {CASES.length - disabledCases.length} / {CASES.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {CASES.map((c) => {
                      const enabled = !disabledCases.includes(c.id);
                      return (
                        <div
                          key={c.id}
                          className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{c.name}</p>
                            <p className="text-[11px] text-[#8b9a9e]">
                              {c.price === 0 ? 'Бесплатный' : `${formatStars(c.price)} Stars`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleCase(c.id)}
                            className={`h-9 px-3.5 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer shrink-0 ${
                              enabled
                                ? 'bg-[#19f0a4]/18 border-[#19f0a4]/40 text-[#19f0a4]'
                                : 'bg-red-500/15 border-red-400/35 text-red-200'
                            }`}
                          >
                            {enabled ? 'Включён' : 'Выключен'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              </div>
            )}
          </motion.div>
        )}

        {/* 3.9 AI ADVISOR (Server-side Gemini) */}
        {section === 'ai' && (
          <motion.div
            key="ai"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!canAnalytics ? (
              <LockedCard label="ИИ-советник доступен Администратору и Владельцу." />
            ) : (
              <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-sky-500/18 text-sky-300 flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-white">ИИ-аудит и рекомендации</h2>
                      <p className="text-xs text-[#8b9a9e]">
                        Анализирует оборот, выплаты, работу админов и сигналы обхода рефералки
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={() => void runAiInsights()}
                    className="btn-shimmer h-10 px-4 rounded-xl emerald-cta text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${aiBusy ? 'animate-spin' : ''}`} />
                    <span>{aiBusy ? 'Анализ...' : 'Запустить анализ'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-2xl bg-[#161e21] border border-white/[0.06] px-3 py-2.5">
                    <p className="text-[10px] text-[#8b9a9e]">Баланс TG-бота</p>
                    <p className="text-sm font-extrabold text-[#f5b935] tabular-nums mt-0.5">
                      {botFinance?.telegramBotStarBalance !== null && botFinance?.telegramBotStarBalance !== undefined
                        ? `${formatStars(botFinance.telegramBotStarBalance)} ★`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#161e21] border border-white/[0.06] px-3 py-2.5">
                    <p className="text-[10px] text-[#8b9a9e]">Депозиты (Stars+TON)</p>
                    <p className="text-sm font-extrabold text-[#19f0a4] tabular-nums mt-0.5">
                      {formatStars((botFinance?.telegramStarIncomeTracked || 0) + (botFinance?.tonDepositsTotal || 0))} ★
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#161e21] border border-white/[0.06] px-3 py-2.5">
                    <p className="text-[10px] text-[#8b9a9e]">Баланс игроков</p>
                    <p className="text-sm font-extrabold text-sky-300 tabular-nums mt-0.5">
                      {formatStars(botFinance?.playersHeldStars ?? 0)} ★
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#161e21] border border-white/[0.06] px-3 py-2.5">
                    <p className="text-[10px] text-[#8b9a9e]">Игроков / Заявок</p>
                    <p className="text-sm font-extrabold text-white tabular-nums mt-0.5">
                      {botFinance?.playersCount ?? players.length} / {botFinance?.pendingWithdrawalsCount ?? pendingWdCount}
                    </p>
                  </div>
                </div>

                {aiError && (
                  <div className="rounded-2xl bg-red-500/12 border border-red-400/30 p-3.5 text-xs text-red-200 leading-relaxed">
                    {aiError}
                  </div>
                )}

                {!aiReport && !aiBusy && !aiError && (
                  <div className="rounded-2xl bg-[#161e21] p-6 text-center text-xs text-[#8b9a9e] leading-relaxed">
                    Нажмите «Запустить анализ», чтобы получить свежую сводку рисков, рекомендаций по экономике и оценку действий команды.
                  </div>
                )}

                {aiReport && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-[#161e21] border border-white/[0.08] p-4 space-y-1.5">
                      <p className="text-xs font-bold text-[#19f0a4]">Краткая сводка</p>
                      <p className="text-sm text-white leading-relaxed">{aiReport.summary}</p>
                    </div>

                    {aiReport.alerts.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4 text-amber-300" />
                          Предупреждения и риски
                        </p>
                        {aiReport.alerts.map((al, i) => {
                          const sev = String(al.severity || 'low').toLowerCase();
                          const cls =
                            sev === 'high'
                              ? 'bg-red-500/12 border-red-400/35 text-red-200'
                              : sev === 'medium'
                              ? 'bg-amber-500/12 border-amber-400/35 text-amber-200'
                              : 'bg-sky-500/10 border-sky-400/25 text-sky-200';
                          return (
                            <div key={`${al.title}-${i}`} className={`rounded-2xl border p-3.5 ${cls}`}>
                              <p className="text-xs font-extrabold">{al.title}</p>
                              <p className="text-xs opacity-90 mt-1 leading-relaxed">{al.detail}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {aiReport.recommendations.length > 0 && (
                      <div className="rounded-2xl bg-[#161e21] border border-white/[0.08] p-4 space-y-2">
                        <p className="text-xs font-bold text-white">Рекомендации</p>
                        <ul className="space-y-1.5 text-xs text-[#cbd5e1] list-disc pl-4 leading-relaxed">
                          {aiReport.recommendations.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {aiReport.adminEfficiencyNote && (
                      <div className="rounded-2xl bg-[#0e221b] border border-[#19f0a4]/25 p-4 space-y-1">
                        <p className="text-xs font-bold text-[#19f0a4]">Оценка работы администрации</p>
                        <p className="text-xs text-[#cbd5e1] leading-relaxed">{aiReport.adminEfficiencyNote}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* 3.95 OWNER DATA (Telemetry & Anti-Fraud) */}
        {section === 'data' && (
          <motion.div
            key="data"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!canViewData ? (
              <LockedCard label="Раздел DATA с IP-адресами и антифродом доступен только Владельцу." />
            ) : (
              <>
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                        <Database className="w-5 h-5 text-amber-300" />
                        DATA · Входы, IP и антифрод рефералки
                      </h2>
                      <p className="text-xs text-[#8b9a9e] mt-0.5">
                        Записей: {telemetry.length} · Подозрительных: <strong className="text-red-300">{telemetry.filter((t) => t.flagged).length}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFlaggedOnly((v) => !v)}
                        className={`h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                          flaggedOnly
                            ? 'bg-red-500/20 border-red-400/40 text-red-200'
                            : 'bg-[#161e21] border-white/[0.08] text-[#8b9a9e] hover:text-white'
                        }`}
                      >
                        Только риски
                      </button>
                      <button
                        type="button"
                        disabled={dataBusy}
                        onClick={() => void loadTelemetry()}
                        className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${dataBusy ? 'animate-spin' : ''}`} />
                        <span>Обновить</span>
                      </button>
                    </div>
                  </div>

                  {dataError && (
                    <div className="rounded-2xl bg-red-500/12 border border-red-400/30 p-3 text-xs text-red-200">
                      {dataError}
                    </div>
                  )}

                  {visibleTelemetry.length === 0 ? (
                    <p className="text-xs text-[#8b9a9e] text-center py-8">
                      {dataBusy ? 'Загрузка...' : 'Пока нет записей входов.'}
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-0.5">
                      {visibleTelemetry.map((row) => (
                        <div
                          key={row.id}
                          className={`rounded-2xl border p-3.5 space-y-1.5 ${
                            row.flagged
                              ? 'bg-red-500/10 border-red-400/35'
                              : 'bg-[#161e21] border-white/[0.06]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-white">{row.name}</span>
                              <span className="text-xs text-[#8b9a9e]">{row.handle}</span>
                              {row.isTelegramApp && (
                                <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-bold text-sky-300">
                                  Telegram
                                </span>
                              )}
                              {row.flagged && (
                                <span className="px-2 py-0.5 rounded-full bg-red-500/25 border border-red-400/45 text-[10px] font-extrabold text-red-200">
                                  Риск обхода
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-extrabold text-[#f5b935] tabular-nums">
                              Деп: {formatStars(row.totalDeposited)} ★
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#b5c2c5] font-mono-num">
                            <span>IP: {row.ip}</span>
                            <span>Источник: {row.origin}</span>
                            <span>Визитов: {row.visitCount}</span>
                            {row.refCodeUsed && <span>Реф: {row.refCodeUsed}</span>}
                            <span>
                              Вход: {new Date(row.lastSeenAt).toLocaleString('ru-RU', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'})}
                            </span>
                          </div>
                          {row.flagged && row.flagReason && (
                            <p className="text-[11px] font-semibold text-red-200 pt-1">
                              ⚠ {row.flagReason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-white">Последние платежи Telegram Stars</h3>
                  {starsPayments.length === 0 ? (
                    <p className="text-xs text-[#8b9a9e]">Платежей через webhook пока нет.</p>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {starsPayments.map((p) => (
                        <div key={p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                          <span className="text-white truncate">
                            {p.handle} · TG {p.tgUserId ?? '—'}
                          </span>
                          <span className="text-[#19f0a4] font-bold tabular-nums shrink-0">
                            +{formatStars(p.amountStars)} ★
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* 4. STAFF & ROLES ASSIGNMENT */}
        {section === 'roles' && (
          <motion.div
            key="roles"
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            transition={{duration: 0.22}}
            className="space-y-4"
          >
            {!isRealOwner || !canRoles ? (
              <LockedCard label="Назначение должностей и выдача кодов доступа доступны только Владельцу." />
            ) : (
              <>
                {/* Add new member / staff */}
                <form
                  onSubmit={handleAddMember}
                  className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3"
                >
                  <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#19f0a4]" />
                    Назначить нового сотрудника / добавить игрока
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Имя (например, Алексей)"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <input
                      required
                      type="text"
                      value={newHandle}
                      onChange={(e) => setNewHandle(e.target.value)}
                      placeholder="@username"
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                    />
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as StaffRole)}
                      className="h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3 text-sm font-semibold text-white focus:outline-none cursor-pointer"
                    >
                      {(['engineer', 'admin', 'moderator', 'support', 'player'] as StaffRole[]).map((r) => (
                        <option key={r} value={r} className="bg-[#101618]">
                          {ROLE_META[r].label}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn-shimmer h-11 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer">
                      Выдать доступ и код
                    </button>
                  </div>
                  {staffNotice && (
                    <div
                      className={`rounded-2xl p-3 border flex flex-wrap items-center justify-between gap-2 text-xs ${
                        staffNotice.tone === 'ok'
                          ? 'bg-[#19f0a4]/10 border-[#19f0a4]/35 text-[#a7f3d0]'
                          : 'bg-red-500/10 border-red-400/30 text-red-200'
                      }`}
                    >
                      <span>{staffNotice.text}</span>
                      {staffNotice.code && (
                        <div className="flex items-center gap-2">
                          <code className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 font-mono font-extrabold text-amber-300 tracking-wider">
                            {staffNotice.code}
                          </code>
                          <button
                            type="button"
                            onClick={() => copyStaffCode('notice', staffNotice.code!)}
                            className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedCodeId === 'notice' ? <Check className="w-3.5 h-3.5 text-[#19f0a4]" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedCodeId === 'notice' ? 'Скопировано' : 'Копировать'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </form>

                {/* Personal Staff Access Codes (SUP / MOD / ADM) */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <KeyRound className="w-5 h-5 text-amber-300" />
                      Личные коды входа персонала
                    </h2>
                    <button
                      type="button"
                      onClick={() => void loadStaffMembers()}
                      className="h-8 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-[#cbd5e1] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${staffLoading ? 'animate-spin' : ''}`} />
                      <span>Обновить</span>
                    </button>
                  </div>
                  <p className="text-xs text-[#8b9a9e]">
                    Каждый сотрудник входит по своему коду и видит только разделы, разрешённые его должностью в матрице прав ниже.
                  </p>
                  {staffMembers.length === 0 ? (
                    <div className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-4 text-xs text-[#8b9a9e]">
                      Персонал пока не назначен. Добавьте инженера (Engineer), администратора, модератора или саппорта выше — система автоматически создаст уникальный код (ENG-XXXXXX, ADM-XXXXXX, MOD-XXXXXX или SUP-XXXXXX).
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {staffMembers.map((sm) => (
                        <div key={sm.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-bold text-white truncate">{sm.name}</p>
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${ROLE_META[sm.role].badgeCls}`}>
                                {ROLE_META[sm.role].label}
                              </span>
                            </div>
                            <p className="text-xs text-[#8b9a9e] mt-0.5">
                              {sm.handle}
                              {sm.lastLoginAt
                                ? ` · вход ${new Date(sm.lastLoginAt).toLocaleString('ru-RU')}`
                                : ' · ещё не входил'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <code className="h-9 px-3 rounded-xl bg-[#0e1315] border border-amber-400/30 font-mono text-xs font-extrabold text-amber-300 inline-flex items-center tracking-wider">
                              {sm.accessCode}
                            </code>
                            <button
                              type="button"
                              onClick={() => copyStaffCode(sm.id, sm.accessCode)}
                              className="h-9 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedCodeId === sm.id ? <Check className="w-3.5 h-3.5 text-[#19f0a4]" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedCodeId === sm.id ? 'OK' : 'Копировать'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRegenerateStaffCode(sm.id, sm.handle)}
                              className="h-9 px-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-xs font-bold text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                              title="Сгенерировать новый код и завершить старую сессию"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteStaffMember(sm.id)}
                              className="h-9 px-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/25 text-xs font-bold text-red-200 inline-flex items-center gap-1 cursor-pointer"
                              title="Отозвать доступ и код"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assign roles to existing users */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <h2 className="text-base font-extrabold text-white">Управление должностями</h2>
                  <div className="divide-y divide-white/[0.06]">
                    {players.map((p) => (
                      <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${p.avatarColor} flex items-center justify-center text-xs font-extrabold text-white shrink-0`}>
                            {p.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {p.name} {p.isCurrentUser ? <span className="text-[#19f0a4]">(Вы)</span> : null}
                            </p>
                            <p className="text-xs text-[#8b9a9e]">
                              {p.handle} · оборот {formatStars(p.totalTurnover)} ★
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={p.role}
                            disabled={Boolean(p.isCurrentUser)}
                            onChange={(e) => handleRoleAssignWithCode(p, e.target.value as StaffRole)}
                            className={`h-9 rounded-xl border px-3 text-xs font-bold focus:outline-none cursor-pointer disabled:opacity-60 ${ROLE_META[p.role].badgeCls}`}
                          >
                            {(['engineer', 'admin', 'moderator', 'support', 'player'] as StaffRole[]).map((r) => (
                              <option key={r} value={r} className="bg-[#101618] text-white">
                                {ROLE_META[r].label}
                              </option>
                            ))}
                          </select>
                          {!p.isCurrentUser && onRemovePlayer && (
                            <button
                              type="button"
                              onClick={() => {
                                void handleDeleteStaffMember(p.handle);
                                fetch(`/api/admin/players/${encodeURIComponent(p.id)}`, {
                                  method: 'DELETE',
                                  headers: {Authorization: `Bearer ${adminToken}`},
                                }).catch(() => {});
                                onRemovePlayer(p.id);
                              }}
                              className="h-9 w-9 rounded-xl bg-red-500/12 hover:bg-red-500/25 border border-red-400/25 text-red-200 inline-flex items-center justify-center shrink-0 cursor-pointer"
                              title="Удалить профиль из списка"
                              aria-label="Удалить профиль"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactive Role Permissions Matrix */}
                <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 overflow-x-auto">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="text-base font-extrabold text-white">Матрица прав доступа</h2>
                    <span className="text-[11px] text-[#8b9a9e]">
                      Нажмите на ячейку для ролей Engineer / Администратор / Модератор / Саппорт
                    </span>
                  </div>
                  <table className="w-full text-xs text-left min-w-[820px]">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[#8b9a9e]">
                        <th className="py-2 pr-3 font-semibold">Должность</th>
                        {PERM_KEYS.map((pk) => (
                          <th key={pk} className="py-2 px-1.5 text-center font-semibold">
                            {PERMISSION_LABELS[pk]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {ROLES_ORDER.map((role) => {
                        const editable =
                          role === 'engineer' || role === 'admin' || role === 'moderator' || role === 'support';
                        return (
                          <tr key={role}>
                            <td className="py-2.5 pr-3">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${ROLE_META[role].badgeCls}`}>
                                {ROLE_META[role].label}
                              </span>
                            </td>
                            {PERM_KEYS.map((pk) => {
                              const ok = editable
                                ? rolePermissions[role].includes(pk)
                                : ROLE_META[role].defaultPerms.includes(pk);
                              return (
                                <td key={pk} className="py-2.5 px-1.5 text-center">
                                  {editable ? (
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePermSynced(role, pk)}
                                      className={`w-7 h-7 rounded-lg border text-xs font-extrabold inline-flex items-center justify-center transition-colors cursor-pointer ${
                                        ok
                                          ? 'bg-[#19f0a4]/20 border-[#19f0a4]/50 text-[#19f0a4]'
                                          : 'bg-white/[0.03] border-white/[0.1] text-white/25 hover:border-white/25'
                                      }`}
                                      aria-label={`${ROLE_META[role].label}: ${PERMISSION_LABELS[pk]}`}
                                    >
                                      {ok ? '✓' : '—'}
                                    </button>
                                  ) : (
                                    <span className={ok ? 'text-[#19f0a4] font-extrabold' : 'text-white/15'}>
                                      {ok ? '✓' : '—'}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function KpiCard({label, value, accent}: {label: string; value: string; accent: string}) {
  return (
    <div className="rounded-2xl bg-[#101618] border border-white/[0.07] p-4">
      <p className={`text-xl sm:text-2xl font-extrabold tabular-nums ${accent}`}>{value}</p>
      <p className="text-xs text-[#8b9a9e] mt-1">{label}</p>
    </div>
  );
}

function LockedCard({label}: {label: string}) {
  return (
    <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-10 text-center space-y-2">
      <Lock className="w-8 h-8 text-[#8b9a9e] mx-auto" />
      <p className="text-sm font-bold text-white">Доступ ограничен</p>
      <p className="text-xs text-[#8b9a9e]">{label}</p>
    </div>
  );
}
