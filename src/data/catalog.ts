import type {
  BannerTheme,
  CaseDefinition,
  GameId,
  GiftDefinition,
  GiftRarity,
  LiveDropItem,
  PermissionKey,
  PromoBanner,
  RankLevel,
  StaffRole,
  SupportCategory,
  SupportTicket,
  Voucher,
} from '../types/app';

export const TON_MERCHANT_WALLET = 'UQBYVSiSshxqUjBZw9Eme0gpGyy4L06rYi11H4oDYbS5st1v';

export const GAMES_META: Array<{id: GameId; label: string; subtitle: string}> = [
  {id: 'upgrader', label: 'Апгрейдер', subtitle: 'Апгрейд подарков'},
  {id: 'ufc', label: 'UFC', subtitle: 'Дуэль бойцов'},
  {id: 'pvp', label: 'PVP', subtitle: 'Колесо VT'},
  {id: 'crash', label: 'Ракетка', subtitle: '60FPS Crash'},
  {id: 'mineslot', label: 'MineSlot', subtitle: 'Слот / мины'},
  {id: 'pickaxe', label: 'Кирка', subtitle: 'Шахта 5×6'},
  {id: 'chance', label: 'Дорога подарков', subtitle: 'Слайдер x2.5'},
  {id: 'slots', label: 'Мины', subtitle: 'Поле 5×5'},
];

export const GIFTS: GiftDefinition[] = [
  {id: 'watch', name: 'Rolex Submariner', price: 25000, rarity: 'mythic', icon: 'watch', isNft: true},
  {id: 'crystal', name: 'Кристаллический Цветок', price: 1000, rarity: 'epic', icon: 'crystalFlower'},
  {id: 'candle', name: 'Праздничная Свеча', price: 250, rarity: 'rare', icon: 'candle'},
  {id: 'cocoa', name: 'Горячее Какао', price: 50, rarity: 'common', icon: 'cocoaCup'},
  {id: 'dragon', name: 'Драконий Свиток', price: 5000, rarity: 'legendary', icon: 'dragon', isNft: true},
  {id: 'angelBar', name: 'Ангельское Крыло', price: 10000, rarity: 'mythic', icon: 'angelBar', isNft: true},
];

export const GIFT_BY_ID: Record<string, GiftDefinition> = Object.fromEntries(GIFTS.map((g) => [g.id, g]));

export const CASES: CaseDefinition[] = [
  {
    id: 'newyear',
    name: 'Новогодний кейс',
    subtitle: 'Праздничные NFT и призы',
    price: 0,
    freeLabel: 'Каждые 24 часа',
    image: '/assets/cases/newyear.png',
    accent: 'from-amber-500/20 to-amber-700/10',
    badge: 'FREE',
    dropPool: [
      {giftId: 'watch', weight: 1},
      {giftId: 'dragon', weight: 5},
      {giftId: 'crystal', weight: 15},
      {giftId: 'candle', weight: 35},
      {giftId: 'cocoa', weight: 44},
    ],
  },
  {
    id: 'epic',
    name: 'Эпический кейс',
    subtitle: 'Редкие и легендарные предметы',
    price: 500,
    image: '/assets/cases/epic.png',
    accent: 'from-purple-500/20 to-purple-800/10',
    dropPool: [
      {giftId: 'watch', weight: 5},
      {giftId: 'angelBar', weight: 10},
      {giftId: 'dragon', weight: 35},
      {giftId: 'crystal', weight: 50},
    ],
  },
];

export const SUPPORT_FAQ = [
  {q: 'Как пополнить баланс?', a: 'Вы можете пополнить баланс через Telegram Stars или TON кошелек в разделе Кошелек.', category: 'Пополнение'},
  {q: 'Как забрать рейкбек?', a: 'Рейкбек начисляется и доступен для получения каждую субботу.', category: 'Рейкбек'},
  {q: 'Как работают выводы?', a: 'Вывод средств и NFT-подарков обрабатывается администрацией в течение 24 часов.', category: 'Выводы'},
];

export const CRASH_BOT_PLAYERS = [
  {name: 'Alex', handle: '@alex_win', color: 'from-[#16d88e] to-teal-700', initials: 'AL'},
  {name: 'Max', handle: '@max_stars', color: 'from-sky-500/80 to-blue-700', initials: 'MX'},
  {name: 'CryptoDan', handle: '@cryptodan', color: 'from-purple-500 to-indigo-700', initials: 'CD'},
];

export const DEFAULT_BANNERS: PromoBanner[] = [];
export const DEFAULT_VOUCHERS: Voucher[] = [];
export const INITIAL_TICKETS: SupportTicket[] = [];

export const RARITY_STYLES: Record<
  GiftRarity,
  {
    label: string;
    cardBg: string;
    border: string;
    text: string;
    glow: string;
  }
> = {
  common: {
    label: 'Обычный',
    cardBg: 'from-[#1f2933] via-[#13191e] to-[#0e1316]',
    border: 'border-slate-500/20',
    text: 'text-slate-300',
    glow: 'rgba(148,163,184,0.18)',
  },
  rare: {
    label: 'Редкий',
    cardBg: 'from-[#17304d] via-[#101e30] to-[#0c141d]',
    border: 'border-sky-400/25',
    text: 'text-sky-300',
    glow: 'rgba(56,189,248,0.22)',
  },
  epic: {
    label: 'Эпический',
    cardBg: 'from-[#351f4d] via-[#1f132e] to-[#120c1a]',
    border: 'border-purple-400/25',
    text: 'text-purple-300',
    glow: 'rgba(192,132,252,0.25)',
  },
  legendary: {
    label: 'Легендарный',
    cardBg: 'from-[#4f2618] via-[#2b140d] to-[#170c08]',
    border: 'border-rose-400/30',
    text: 'text-rose-300',
    glow: 'rgba(251,113,133,0.28)',
  },
  mythic: {
    label: 'Мифический',
    cardBg: 'from-[#4d3716] via-[#291e0c] to-[#171108]',
    border: 'border-amber-400/35',
    text: 'text-amber-300',
    glow: 'rgba(245,185,53,0.34)',
  },
};

export const ROLE_META: Record<
  StaffRole,
  {
    label: string;
    desc: string;
    badgeCls: string;
    defaultPerms: PermissionKey[];
  }
> = {
  owner: {
    label: 'Владелец',
    desc: 'Полный доступ ко всем разделам, баннерам, выводам, ролям и тикетам',
    badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    defaultPerms: [
      'analytics',
      'manage_balance',
      'ban_players',
      'handle_tickets',
      'manage_withdrawals',
      'manage_banners',
      'manage_vouchers',
      'manage_games',
      'view_data',
      'assign_roles',
    ],
  },
  admin: {
    label: 'Администратор',
    desc: 'Аналитика, управление балансами, выводы, ваучеры, игры, блокировки, тикеты',
    badgeCls: 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/35',
    defaultPerms: [
      'analytics',
      'manage_balance',
      'ban_players',
      'handle_tickets',
      'manage_withdrawals',
      'manage_vouchers',
      'manage_games',
    ],
  },
  moderator: {
    label: 'Модератор',
    desc: 'Блокировка нарушителей, контроль выводов и обработка тикетов',
    badgeCls: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
    defaultPerms: ['ban_players', 'handle_tickets', 'manage_withdrawals'],
  },
  support: {
    label: 'Саппорт',
    desc: 'Обработка тикетов поддержки пользователей',
    badgeCls: 'bg-purple-500/15 text-purple-300 border-purple-400/35',
    defaultPerms: ['handle_tickets'],
  },
  player: {
    label: 'Игрок',
    desc: 'Обычный участник платформы',
    badgeCls: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    defaultPerms: [],
  },
};

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  analytics: 'Аналитика',
  manage_balance: 'Баланс',
  ban_players: 'Баны',
  handle_tickets: 'Тикеты',
  manage_withdrawals: 'Выводы',
  manage_games: 'Игры/Кейсы',
  manage_banners: 'Баннеры',
  manage_vouchers: 'Ваучеры',
  view_data: 'DATA (IP)',
  assign_roles: 'Должности',
};

export const SUPPORT_CATEGORIES: Array<{id: SupportCategory; label: string}> = [
  {id: 'balance', label: 'Пополнение и вывод'},
  {id: 'games', label: 'Игровые вопросы (Crash, UFC и др.)'},
  {id: 'cases', label: 'Кейсы и NFT-подарки'},
  {id: 'referrals', label: 'Рефералы и ранги'},
  {id: 'other', label: 'Другой вопрос'},
];

export const WITHDRAWAL_REJECT_TEMPLATES = [
  'Неверный адрес TON-кошелька или Memo.',
  'Не выполнены условия вывода NFT (друг с Telegram Premium или NFT в профиле).',
  'Подозрение на мультиаккаунтинг / нарушение правил честной игры.',
  'Заявка отменена по запросу пользователя.',
];

export const OPERATOR_MACROS = [
  {id: 'hello', label: 'Приветствие', text: 'Здравствуйте! Служба поддержки Vortex Bet на связи. Чем могу помочь?'},
  {id: 'tx_check', label: 'Проверка транзакции', text: 'Пожалуйста, пришлите хэш транзакции или скриншот пополнения, чтобы мы могли проверить зачисление.'},
  {id: 'nft_cond', label: 'Условия NFT', text: 'Для вывода NFT-кейса необходимо выполнить условия активности (пригласить друга с Telegram Premium или иметь NFT в профиле).'},
  {id: 'resolved', label: 'Вопрос решён', text: 'Рады были помочь! Если возникнут ещё вопросы, обращайтесь. Приятной игры в Vortex Bet! 💎'},
];

export const BANNER_THEMES: Record<BannerTheme, {label: string; bg: string; border: string; accent: string}> = {
  emerald: {
    label: 'Императорский',
    bg: 'from-[#0b2920] via-[#0f221a] to-[#09110e]',
    border: 'border-[#19f0a4]/30',
    accent: 'text-[#19f0a4]',
  },
  amber: {
    label: 'Золотой',
    bg: 'from-[#322610] via-[#201809] to-[#0e0a05]',
    border: 'border-amber-400/30',
    accent: 'text-amber-300',
  },
  violet: {
    label: 'Фиолетовый',
    bg: 'from-[#291738] via-[#1b1024] to-[#0b070e]',
    border: 'border-purple-400/30',
    accent: 'text-purple-300',
  },
  ocean: {
    label: 'Небесный',
    bg: 'from-[#11293b] via-[#0b1c26] to-[#070e13]',
    border: 'border-sky-400/30',
    accent: 'text-sky-300',
  },
  crimson: {
    label: 'Красный',
    bg: 'from-[#321010] via-[#200909] to-[#0e0a05]',
    border: 'border-red-400/30',
    accent: 'text-red-300',
  },
};

export const INITIAL_BANNERS: PromoBanner[] = [
  {
    id: 'bn-newyear-2027',
    title: 'С наступающим 2027 годом!',
    subtitle: 'Праздничный ивент, новогодний кейс и ежедневные подарки каждому игроку.',
    ctaLabel: 'Открыть кейс →',
    target: 'cases:newyear',
    theme: 'emerald',
    active: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
  },
];

export const INITIAL_VOUCHERS: Voucher[] = [
  {
    id: 'vc-1',
    code: 'VORTEX2027',
    rewardStars: 250,
    maxUses: 100,
    usedCount: 14,
    active: true,
    usedBySelf: false,
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
  },
];

export const INITIAL_LIVE_DROPS: LiveDropItem[] = [
  {
    id: 'drop-1',
    playerName: 'Алексей',
    itemName: 'Rolex Submariner NFT',
    valueLabel: '25 000 ★',
    rarity: 'mythic',
    source: 'case',
    createdAt: Date.now(),
  },
];

/* 12-Tier Rank Progression: Bronze 1 → Diamond 3 (No hourly bonus) */
export const RANK_LADDER: RankLevel[] = [
  {
    id: 'bronze-1',
    tier: 'bronze',
    division: 1,
    label: 'Бронза 1',
    minXp: 0,
    rakebackPct: 2,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-700/70 ring-2 ring-amber-800/35',
    badgeCls: 'bg-amber-900/30 text-amber-300 border-amber-700/50',
    accentHex: '#d97706',
    perks: ['Рейкбек 2% со всех ставок', 'Доступ к ваучерам', 'Участие в рейтингах'],
  },
  {
    id: 'bronze-2',
    tier: 'bronze',
    division: 2,
    label: 'Бронза 2',
    minXp: 250,
    rakebackPct: 2.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-600/80 ring-2 ring-amber-700/40',
    badgeCls: 'bg-amber-900/35 text-amber-200 border-amber-600/50',
    accentHex: '#d97706',
    perks: ['Рейкбек 2.5% со ставок', 'Доступ к ваучерам', 'Участие в рейтингах'],
  },
  {
    id: 'bronze-3',
    tier: 'bronze',
    division: 3,
    label: 'Бронза 3',
    minXp: 700,
    rakebackPct: 3,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-500/80 ring-2 ring-amber-600/45',
    badgeCls: 'bg-amber-800/35 text-amber-200 border-amber-500/55',
    accentHex: '#e59a32',
    perks: ['Рейкбек 3% со ставок', 'Повышенные ваучеры', 'Участие в рейтингах'],
  },
  {
    id: 'silver-1',
    tier: 'silver',
    division: 1,
    label: 'Серебро 1',
    minXp: 1500,
    rakebackPct: 3.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-slate-400/80 ring-2 ring-slate-400/30',
    badgeCls: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
    accentHex: '#cbd5e1',
    perks: ['Рейкбек 3.5% со ставок', 'Серебряная рамка профиля', 'Доступ к турнирам'],
  },
  {
    id: 'silver-2',
    tier: 'silver',
    division: 2,
    label: 'Серебро 2',
    minXp: 3000,
    rakebackPct: 4,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-slate-300/85 ring-2 ring-slate-300/35',
    badgeCls: 'bg-slate-400/20 text-slate-100 border-slate-300/45',
    accentHex: '#e2e8f0',
    perks: ['Рейкбек 4% со ставок', 'Серебряный статус', 'Доступ к турнирам'],
  },
  {
    id: 'silver-3',
    tier: 'silver',
    division: 3,
    label: 'Серебро 3',
    minXp: 5500,
    rakebackPct: 4.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-slate-200/90 ring-2 ring-slate-200/40',
    badgeCls: 'bg-slate-300/20 text-white border-slate-200/50',
    accentHex: '#f1f5f9',
    perks: ['Рейкбек 4.5% со ставок', 'Ускоренные выводы', 'Доступ к турнирам'],
  },
  {
    id: 'gold-1',
    tier: 'gold',
    division: 1,
    label: 'Золото 1',
    minXp: 9000,
    rakebackPct: 5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-[#f5b935] ring-2 ring-[#f5b935]/40 shadow-[0_0_24px_rgba(245,185,53,0.22)]',
    badgeCls: 'bg-amber-500/20 text-[#f7d87c] border-amber-400/45',
    accentHex: '#f5b935',
    perks: ['Рейкбек 5% со ставок', 'Золотая рамка аватара', 'Приоритетные выводы'],
  },
  {
    id: 'gold-2',
    tier: 'gold',
    division: 2,
    label: 'Золото 2',
    minXp: 14000,
    rakebackPct: 5.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-amber-300 ring-2 ring-amber-400/45 shadow-[0_0_28px_rgba(245,185,53,0.28)]',
    badgeCls: 'bg-amber-400/20 text-[#fde68a] border-amber-300/50',
    accentHex: '#fbbf24',
    perks: ['Рейкбек 5.5% со ставок', 'Золотой бейдж лидера', 'Приоритетные выводы'],
  },
  {
    id: 'gold-3',
    tier: 'gold',
    division: 3,
    label: 'Золото 3',
    minXp: 21000,
    rakebackPct: 6,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-yellow-300 ring-2 ring-yellow-300/50 shadow-[0_0_32px_rgba(250,204,21,0.34)]',
    badgeCls: 'bg-yellow-500/20 text-yellow-200 border-yellow-300/55',
    accentHex: '#facc15',
    perks: ['Рейкбек 6% со ставок', 'Приоритетная очередь', 'Золотой статус'],
  },
  {
    id: 'diamond-1',
    tier: 'diamond',
    division: 1,
    label: 'Алмаз 1',
    minXp: 30000,
    rakebackPct: 7,
    vouchersUnlocked: true,
    vipSupport: true,
    priorityWithdraw: true,
    frameCls: 'border-sky-300 ring-2 ring-cyan-300/55 shadow-[0_0_30px_rgba(56,189,248,0.4)]',
    badgeCls: 'bg-sky-500/20 text-cyan-200 border-sky-300/55',
    accentHex: '#38bdf8',
    perks: ['VIP-поддержка 24/7', 'VIP-статус и метка на тикетах', 'Рейкбек 7% со ставок'],
  },
  {
    id: 'diamond-2',
    tier: 'diamond',
    division: 2,
    label: 'Алмаз 2',
    minXp: 42000,
    rakebackPct: 8.5,
    vouchersUnlocked: true,
    vipSupport: true,
    priorityWithdraw: true,
    frameCls: 'border-cyan-200 ring-2 ring-[#19f0a4]/55 shadow-[0_0_34px_rgba(25,240,164,0.38)]',
    badgeCls: 'bg-cyan-500/20 text-cyan-100 border-cyan-300/60',
    accentHex: '#22d3ee',
    perks: ['VIP-поддержка без очереди', 'Алмазная рамка с подсветкой', 'Рейкбек 8.5% со ставок'],
  },
  {
    id: 'diamond-3',
    tier: 'diamond',
    division: 3,
    label: 'Алмаз 3',
    minXp: 60000,
    rakebackPct: 10,
    vouchersUnlocked: true,
    vipSupport: true,
    priorityWithdraw: true,
    frameCls: 'border-[#19f0a4] ring-2 ring-cyan-200/70 shadow-[0_0_38px_rgba(25,240,164,0.5)]',
    badgeCls: 'bg-gradient-to-r from-cyan-500/25 to-[#19f0a4]/25 text-white border-[#19f0a4]/60',
    accentHex: '#19f0a4',
    perks: ['Макс. рейкбек 10%', 'Личный VIP-менеджер 24/7', 'Максимальный статус Vortex'],
  },
];

export function getRankForXp(xp: number): RankLevel {
  let current = RANK_LADDER[0];
  for (const r of RANK_LADDER) {
    if (xp >= r.minXp) current = r;
    else break;
  }
  return current;
}

export function getNextRank(xp: number): RankLevel | null {
  return RANK_LADDER.find((r) => r.minXp > xp) ?? null;
}
