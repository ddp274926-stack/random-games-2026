export type MainTab = 'home' | 'cases' | 'leaders' | 'support' | 'profile' | 'admin';

export type GameId =
  | 'crash'
  | 'mineslot'
  | 'pickaxe'
  | 'upgrader'
  | 'ufc'
  | 'pvp'
  | 'cups'
  | 'chance'
  | 'slots';

export type GiftRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type GiftIconKey =
  | 'snowGlobe'
  | 'candle'
  | 'angelBar'
  | 'cocoaCup'
  | 'gingerbread'
  | 'dragon'
  | 'crystalFlower'
  | 'haloWing'
  | 'herbarium'
  | 'cake'
  | 'alienBook'
  | 'swan'
  | 'noodleNft'
  | 'skull'
  | 'roseDome'
  | 'oscar'
  | 'perfume'
  | 'cap'
  | 'frog'
  | 'watch'
  | 'coffee'
  | 'pickaxe'
  | 'balloon'
  | 'lollipop'
  | 'instantRamen'
  | 'snakeBox'
  | 'deskCalendar'
  | 'retroWatch';

export interface GiftDefinition {
  id: string;
  name: string;
  price: number;
  rarity: GiftRarity;
  icon: GiftIconKey;
  isNft?: boolean;
  nftSerial?: string;
  nftBackdrop?: string;
}

export interface RtpConfig {
  upgrader: number;
  crash: number;
  mineslot: number;
  pickaxe: number;
  chance: number;
  ufc: number;
}

export interface OwnedGift {
  instanceId: string;
  giftId: string;
  name: string;
  price: number;
  rarity: GiftRarity;
  icon: GiftIconKey;
  isNft?: boolean;
  sourceCaseId?: string;
  requiresNftPremiumRef?: boolean;
  locked?: boolean;
  obtainedAt: number;
}

export interface CaseDefinition {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  freeLabel?: string;
  image: string;
  imageZoom?: boolean;
  accent: string;
  badge?: string;
  dropPool: Array<{giftId: string; weight: number}>;
}

export type TransactionType =
  | 'bet'
  | 'win'
  | 'case'
  | 'sell'
  | 'deposit'
  | 'withdraw'
  | 'bonus'
  | 'rakeback'
  | 'support'
  | 'admin';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  subtitle: string;
  amount: number;
  createdAt: number;
  gameTag?: string;
  details?: string;
}

export interface RefCode {
  id: string;
  code: string;
  label: string;
  clicks: number;
  referrals: number;
  earned: number;
  createdAt: number;
}

export interface GiveawayChannel {
  id: string;
  chatId: string;
  title: string;
  url: string;
}

export interface Giveaway {
  id: string;
  title: string;
  prizeStars: number;
  participants: number;
  endsAt: number;
  status: 'active' | 'finished';
  requiredChannels?: GiveawayChannel[];
  participantIds?: string[];
  createdBy?: string;
}

export type SupportCategory = 'balance' | 'games' | 'cases' | 'referrals' | 'other';
export type SupportStatus = 'open' | 'in_progress' | 'resolved';

export interface SupportMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  authorName: string;
  text: string;
  createdAt: number;
  bonusAmount?: number;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: SupportCategory;
  status: SupportStatus;
  linkedTxId?: string;
  userHandle: string;
  isVip?: boolean;
  createdAt: number;
  updatedAt: number;
  unreadByUser: number;
  unreadByAgent: number;
  messages: SupportMessage[];
}

/* RBAC & Admin Management */
export type StaffRole = 'owner' | 'engineer' | 'admin' | 'moderator' | 'support' | 'player';

export type PermissionKey =
  | 'analytics'
  | 'manage_balance'
  | 'ban_players'
  | 'handle_tickets'
  | 'manage_withdrawals'
  | 'manage_banners'
  | 'manage_vouchers'
  | 'manage_games'
  | 'view_data'
  | 'assign_roles';

export interface StaffMember {
  id: string;
  name: string;
  handle: string;
  role: 'engineer' | 'admin' | 'moderator' | 'support';
  accessCode: string;
  createdAt: number;
  lastLoginAt?: number;
}

export type PaymentMethod = 'TON' | 'STARS';

export type WithdrawalStatus = 'pending' | 'approved' | 'rejected';

export interface WithdrawalRequest {
  id: string;
  playerId: string;
  playerName: string;
  playerHandle: string;
  amount: number;
  method: PaymentMethod;
  destination: string;
  status: WithdrawalStatus;
  createdAt: number;
  processedAt?: number;
  processedBy?: string;
  rejectReason?: string;
}

export type BannerTheme = 'emerald' | 'ocean' | 'crimson' | 'amber' | 'violet';

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  target: 'cases:newyear' | 'game:crash' | 'game:upgrader' | 'tab:cases' | 'tab:leaders' | 'tab:support';
  theme: BannerTheme;
  imageUrl?: string;
  active: boolean;
  createdAt: number;
}

export interface BroadcastItem {
  id: string;
  title: string;
  text: string;
  imageUrl?: string;
  buttonText?: string;
  buttonUrl?: string;
  telegramSent: number;
  telegramFailed: number;
  createdAt: number;
}

/* Ranks (Bronze 1 → Diamond 3), Live Drops, Vouchers, NFT Referral Check */
export type RankTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export interface RankLevel {
  id: string;
  tier: RankTier;
  division: 1 | 2 | 3;
  label: string;
  minXp: number;
  rakebackPct: number;
  vouchersUnlocked: boolean;
  vipSupport: boolean;
  priorityWithdraw: boolean;
  frameCls: string;
  badgeCls: string;
  accentHex: string;
  perks: string[];
}

export interface LiveDropItem {
  id: string;
  playerName: string;
  itemName: string;
  valueLabel: string;
  rarity: GiftRarity;
  icon?: GiftIconKey;
  source: 'case' | 'game';
  isSelf?: boolean;
  createdAt: number;
}

export interface Voucher {
  id: string;
  code: string;
  rewardStars: number;
  maxUses: number;
  usedCount: number;
  usedBySelf: boolean;
  active: boolean;
  createdAt: number;
}

export interface NftRefVerification {
  premiumFriendInvited: boolean;
  friendHasNftInProfile: boolean;
  invitedPremiumHandle: string;
}

export interface ManagedPlayer {
  id: string;
  tgId?: number;
  photoUrl?: string;
  name: string;
  handle: string;
  avatarColor: string;
  balance: number;
  totalTurnover: number;
  pvpTurnover: number;
  winsCount: number;
  bestWin: number;
  role: StaffRole;
  banned: boolean;
  withdrawFrozen: boolean;
  tgPremiumRefVerified?: boolean;
  nftProfileFriendVerified?: boolean;
  note: string;
  joinedAt: number;
  lastActiveAt: number;
  isCurrentUser?: boolean;
}

export interface GameStatBucket {
  game: string;
  bets: number;
  turnover: number;
  payouts: number;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: number;
}

export interface TelemetryEntry {
  id: string;
  handle: string;
  name: string;
  tgId: number | null;
  isTelegramApp: boolean;
  ip: string;
  origin: string;
  userAgent: string;
  totalDeposited: number;
  refCodeUsed: string;
  firstSeenAt: number;
  lastSeenAt: number;
  visitCount: number;
  flagged: boolean;
  flagReason: string;
}

export interface StarsPaymentLog {
  id: string;
  tgUserId: number | null;
  handle: string;
  amountStars: number;
  payload: string;
  createdAt: number;
}

export interface AdminBotFinance {
  telegramConnected: boolean;
  telegramBotStarBalance: number | null;
  telegramBotError?: string;
  telegramStarIncomeTracked: number;
  starsPaymentsCount: number;
  tonDepositsTotal: number;
  approvedWithdrawalsTotal: number;
  pendingWithdrawalsTotal: number;
  pendingWithdrawalsCount: number;
  playersHeldStars: number;
  playersCount: number;
  serverTotalTurnover: number;
  netBotCashflowStars: number;
  updatedAt: number;
}

export interface AiInsightsReport {
  summary: string;
  alerts: Array<{severity: string; title: string; detail: string}>;
  recommendations: string[];
  adminEfficiencyNote: string;
}
