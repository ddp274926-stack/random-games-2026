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
    defaultPerms: ['ban_players', 'handle_tickets'],
  },
  support: {
    label: 'Саппорт',
    desc: 'Работа с обращениями игроков, ответы и компенсации Stars',
    badgeCls: 'bg-purple-500/15 text-purple-300 border-purple-400/35',
    defaultPerms: ['handle_tickets'],
  },
  player: {
    label: 'Игрок',
    desc: 'Обычный пользователь без доступа к админ-панели',
    badgeCls: 'bg-white/10 text-slate-300 border-white/15',
    defaultPerms: [],
  },
};

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  analytics: 'Графики',
  manage_balance: 'Балансы',
  ban_players: 'Бан / заморозка',
  handle_tickets: 'Тикеты',
  manage_withdrawals: 'Выводы',
  manage_banners: 'Баннеры',
  manage_vouchers: 'Ваучеры',
  manage_games: 'Игры и кейсы',
  view_data: 'DATA / ИИ',
  assign_roles: 'Должности',
};

export const BANNER_THEMES: Record<
  BannerTheme,
  {label: string; bg: string; border: string; accent: string}
> = {
  emerald: {
    label: 'Изумруд',
    bg: 'from-[#0d2d26] via-[#0e2634] to-[#0a1b22]',
    border: 'border-teal-400/25',
    accent: 'text-[#19f0a4]',
  },
  ocean: {
    label: 'Океан',
    bg: 'from-[#0d2340] via-[#0c2d48] to-[#071829]',
    border: 'border-sky-400/30',
    accent: 'text-sky-300',
  },
  crimson: {
    label: 'Рубин',
    bg: 'from-[#3a1222] via-[#2b101b] to-[#17090e]',
    border: 'border-rose-400/30',
    accent: 'text-rose-300',
  },
  amber: {
    label: 'Золото',
    bg: 'from-[#36270c] via-[#291d0b] to-[#171108]',
    border: 'border-amber-400/30',
    accent: 'text-[#f7d87c]',
  },
  violet: {
    label: 'Индиго',
    bg: 'from-[#281645] via-[#1c1338] to-[#0e0a20]',
    border: 'border-purple-400/30',
    accent: 'text-purple-300',
  },
};

export const DEFAULT_BANNERS: PromoBanner[] = [
  {
    id: 'bn-season',
    title: 'Сезонный турнир Vortex Bet',
    subtitle: 'Открывайте кейсы и забирайте топ-призы по обороту',
    ctaLabel: 'Кейс сезона →',
    target: 'cases:newyear',
    theme: 'emerald',
    active: true,
    createdAt: Date.now() - 1000 * 60 * 60,
  },
];

/* 12-Tier Rank Progression: Bronze 1 → Diamond 3 */
export const RANK_LADDER: RankLevel[] = [
  {
    id: 'bronze-1',
    tier: 'bronze',
    division: 1,
    label: 'Бронза 1',
    minXp: 0,
    rakebackPct: 2,
    hourlyBonusMin: 50,
    hourlyBonusMax: 100,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-700/70 ring-2 ring-amber-800/35',
    badgeCls: 'bg-amber-900/30 text-amber-300 border-amber-700/50',
    accentHex: '#d97706',
    perks: ['Рейкбек 2% со всех ставок', 'Доступ к ваучерам', 'Участие в розыгрышах'],
  },
  {
    id: 'bronze-2',
    tier: 'bronze',
    division: 2,
    label: 'Бронза 2',
    minXp: 250,
    rakebackPct: 2.5,
    hourlyBonusMin: 55,
    hourlyBonusMax: 110,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-600/80 ring-2 ring-amber-700/40',
    badgeCls: 'bg-amber-900/35 text-amber-200 border-amber-600/50',
    accentHex: '#d97706',
    perks: ['Рейкбек 2.5% со ставок', 'Доступ к ваучерам', 'Реферальные 15%'],
  },
  {
    id: 'bronze-3',
    tier: 'bronze',
    division: 3,
    label: 'Бронза 3',
    minXp: 700,
    rakebackPct: 3,
    hourlyBonusMin: 60,
    hourlyBonusMax: 120,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-500/80 ring-2 ring-amber-600/45',
    badgeCls: 'bg-amber-800/35 text-amber-200 border-amber-500/55',
    accentHex: '#e59a32',
    perks: ['Рейкбек 3% со ставок', 'Повышенные ваучеры', 'Бронзовый бейдж'],
  },
  {
    id: 'silver-1',
    tier: 'silver',
    division: 1,
    label: 'Серебро 1',
    minXp: 1500,
    rakebackPct: 3.5,
    hourlyBonusMin: 70,
    hourlyBonusMax: 140,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-slate-400/80 ring-2 ring-slate-400/30',
    badgeCls: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
    accentHex: '#cbd5e1',
    perks: ['Рейкбек 3.5% со ставок', 'Серебряная рамка профиля', 'Доступ ко всем кейсам'],
  },
  {
    id: 'silver-2',
    tier: 'silver',
    division: 2,
    label: 'Серебро 2',
    minXp: 3000,
    rakebackPct: 4,
    hourlyBonusMin: 80,
    hourlyBonusMax: 160,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-slate-300/85 ring-2 ring-slate-300/35',
    badgeCls: 'bg-slate-400/20 text-slate-100 border-slate-300/45',
    accentHex: '#e2e8f0',
    perks: ['Рейкбек 4% со ставок', 'Серебряный статус', 'Розыгрыши без ограничений'],
  },
  {
    id: 'silver-3',
    tier: 'silver',
    division: 3,
    label: 'Серебро 3',
    minXp: 5500,
    rakebackPct: 4.5,
    hourlyBonusMin: 95,
    hourlyBonusMax: 185,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-slate-200/90 ring-2 ring-slate-200/40',
    badgeCls: 'bg-slate-300/20 text-white border-slate-200/50',
    accentHex: '#f1f5f9',
    perks: ['Рейкбек 4.5% со ставок', 'Ускоренные выводы', 'Статус в рейтинге'],
  },
  {
    id: 'gold-1',
    tier: 'gold',
    division: 1,
    label: 'Золото 1',
    minXp: 9000,
    rakebackPct: 5,
    hourlyBonusMin: 110,
    hourlyBonusMax: 220,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-[#f5b935] ring-2 ring-[#f5b935]/40',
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
    hourlyBonusMin: 130,
    hourlyBonusMax: 260,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-amber-300 ring-2 ring-amber-400/45',
    badgeCls: 'bg-amber-400/20 text-[#fde68a] border-amber-300/50',
    accentHex: '#fbbf24',
    perks: ['Рейкбек 5.5% со ставок', 'Золотой бейдж лидера', 'Ускоренная проверка заявок'],
  },
  {
    id: 'gold-3',
    tier: 'gold',
    division: 3,
    label: 'Золото 3',
    minXp: 21000,
    rakebackPct: 6,
    hourlyBonusMin: 150,
    hourlyBonusMax: 300,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-yellow-300 ring-2 ring-yellow-300/50',
    badgeCls: 'bg-yellow-500/20 text-yellow-200 border-yellow-300/55',
    accentHex: '#facc15',
    perks: ['Рейкбек 6% со ставок', 'Приоритетная очередь', 'Расширенные лимиты'],
  },
  {
    id: 'diamond-1',
    tier: 'diamond',
    division: 1,
    label: 'Алмаз 1',
    minXp: 30000,
    rakebackPct: 7,
    hourlyBonusMin: 180,
    hourlyBonusMax: 360,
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
    hourlyBonusMin: 220,
    hourlyBonusMax: 440,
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
    hourlyBonusMin: 300,
    hourlyBonusMax: 600,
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
  }
  return current;
}

export function getNextRank(xp: number): RankLevel | null {
  return RANK_LADDER.find((r) => r.minXp > xp) ?? null;
}

export const DEFAULT_VOUCHERS: Voucher[] = [
  {
    id: 'vc-bronze',
    code: 'BRONZE100',
    rewardStars: 100,
    maxUses: 500,
    usedCount: 12,
    usedBySelf: false,
    active: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
  },
  {
    id: 'vc-launch',
    code: 'VORTEX250',
    rewardStars: 250,
    maxUses: 100,
    usedCount: 31,
    usedBySelf: false,
    active: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 4,
  },
];

export const INITIAL_LIVE_DROPS: LiveDropItem[] = [
  {
    id: 'ld-1',
    playerName: '@dmitry_t',
    itemName: 'Зимний шар',
    valueLabel: '759 ★',
    rarity: 'mythic',
    icon: 'snowGlobe',
    source: 'case',
    createdAt: Date.now() - 1000 * 25,
  },
  {
    id: 'ld-2',
    playerName: '@nika_v',
    itemName: 'Орбита ×8.42',
    valueLabel: '+421 ★',
    rarity: 'legendary',
    source: 'game',
    createdAt: Date.now() - 1000 * 50,
  },
  {
    id: 'ld-3',
    playerName: '@artem_x',
    itemName: 'Роза под куполом',
    valueLabel: '680 ★',
    rarity: 'mythic',
    icon: 'roseDome',
    source: 'case',
    createdAt: Date.now() - 1000 * 90,
  },
  {
    id: 'ld-4',
    playerName: '@maks_star',
    itemName: 'Сердечная лягушка',
    valueLabel: '340 ★',
    rarity: 'rare',
    icon: 'frog',
    source: 'case',
    createdAt: Date.now() - 1000 * 140,
  },
  {
    id: 'ld-5',
    playerName: '@katya_m',
    itemName: 'Орбита ×14.10',
    valueLabel: '+705 ★',
    rarity: 'mythic',
    source: 'game',
    createdAt: Date.now() - 1000 * 180,
  },
  {
    id: 'ld-6',
    playerName: '@oleg_g',
    itemName: 'НФТ-лапша #402',
    valueLabel: '420 ★',
    rarity: 'epic',
    icon: 'noodleNft',
    source: 'case',
    createdAt: Date.now() - 1000 * 220,
  },
];

export const GIFTS: GiftDefinition[] = [
  {id: 'snow_globe', name: 'Зимний шар', price: 759, rarity: 'mythic', icon: 'snowGlobe', isNft: true},
  {id: 'candle', name: 'Рубиновая свеча', price: 624, rarity: 'legendary', icon: 'candle', isNft: true},
  {id: 'angel_bar', name: 'Слиток ангела', price: 589, rarity: 'epic', icon: 'angelBar', isNft: true},
  {id: 'cocoa_cup', name: 'Праздничное какао', price: 557, rarity: 'rare', icon: 'cocoaCup'},
  {id: 'gingerbread', name: 'Пряничный друг', price: 543, rarity: 'rare', icon: 'gingerbread'},
  {id: 'dragon', name: 'Дракоша', price: 531, rarity: 'rare', icon: 'dragon', isNft: true},
  {id: 'crystal_flower', name: 'Ледяной цветок', price: 490, rarity: 'rare', icon: 'crystalFlower'},
  {id: 'halo_wing', name: 'Крыло удачи', price: 479, rarity: 'rare', icon: 'haloWing'},
  {id: 'herbarium', name: 'Гербарий', price: 476, rarity: 'rare', icon: 'herbarium'},
  {id: 'cake', name: 'Праздничный торт', price: 461, rarity: 'rare', icon: 'cake'},
  {id: 'alien_book', name: 'Дневник X', price: 457, rarity: 'rare', icon: 'alienBook'},
  {id: 'swan', name: 'Белый лебедь', price: 455, rarity: 'rare', icon: 'swan'},
  {id: 'noodle_nft', name: 'НФТ-лапша #402', price: 420, rarity: 'epic', icon: 'noodleNft', isNft: true},
  {id: 'skull', name: 'Белый череп', price: 390, rarity: 'epic', icon: 'skull'},
  {id: 'rose_dome', name: 'Роза под куполом', price: 680, rarity: 'mythic', icon: 'roseDome', isNft: true},
  {id: 'oscar', name: 'Золотой Оскар', price: 1150, rarity: 'mythic', icon: 'oscar', isNft: true},
  {id: 'perfume', name: 'Парфюм №5', price: 640, rarity: 'legendary', icon: 'perfume'},
  {id: 'cap', name: 'Чёрная кепка', price: 180, rarity: 'common', icon: 'cap'},
  {id: 'frog', name: 'Сердечная лягушка', price: 340, rarity: 'rare', icon: 'frog', isNft: true},
  {id: 'watch', name: 'Хронограф Gold', price: 2450, rarity: 'mythic', icon: 'watch', isNft: true},
  {id: 'coffee', name: 'Стаканчик кофе', price: 85, rarity: 'common', icon: 'coffee'},
  {id: 'pickaxe', name: 'Алмазная кирка', price: 260, rarity: 'rare', icon: 'pickaxe'},
  {id: 'balloon', name: 'Пёсик из шара', price: 145, rarity: 'common', icon: 'balloon'},
  {id: 'lollipop', name: 'Леденец', price: 65, rarity: 'common', icon: 'lollipop'},
];

export const GIFT_BY_ID: Record<string, GiftDefinition> = Object.fromEntries(
  GIFTS.map((g) => [g.id, g])
);

export const CASES: CaseDefinition[] = [
  {
    id: 'nft',
    name: 'NFT-кейс',
    subtitle: 'Внутри только NFT',
    price: 0,
    freeLabel: 'Бесплатно',
    image: '/src/assets/images/case_nft_1798294807679.jpg',
    accent: '#19f0a4',
    badge: 'Ежедневный',
    dropPool: [
      {giftId: 'noodle_nft', weight: 28},
      {giftId: 'frog', weight: 30},
      {giftId: 'dragon', weight: 16},
      {giftId: 'angel_bar', weight: 10},
      {giftId: 'candle', weight: 8},
      {giftId: 'snow_globe', weight: 4},
      {giftId: 'rose_dome', weight: 3},
      {giftId: 'watch', weight: 1},
    ],
  },
  {
    id: 'free',
    name: 'Бонус-кейс',
    subtitle: 'За активность',
    price: 0,
    image: '/src/assets/images/case_free_1798294810840.jpg',
    accent: '#84cc16',
    dropPool: [
      {giftId: 'lollipop', weight: 38},
      {giftId: 'coffee', weight: 28},
      {giftId: 'balloon', weight: 18},
      {giftId: 'cap', weight: 9},
      {giftId: 'pickaxe', weight: 5},
      {giftId: 'swan', weight: 2},
    ],
  },
  {
    id: 'newyear',
    name: 'Новогодний кейс',
    subtitle: 'Серия 2027',
    price: 349,
    image: '/src/assets/images/case_newyear_1798294809611.jpg',
    imageZoom: true,
    accent: '#ef4444',
    dropPool: [
      {giftId: 'snow_globe', weight: 12},
      {giftId: 'candle', weight: 14},
      {giftId: 'angel_bar', weight: 14},
      {giftId: 'cocoa_cup', weight: 18},
      {giftId: 'gingerbread', weight: 20},
      {giftId: 'dragon', weight: 14},
      {giftId: 'crystal_flower', weight: 16},
      {giftId: 'halo_wing', weight: 16},
      {giftId: 'herbarium', weight: 15},
      {giftId: 'cake', weight: 18},
      {giftId: 'alien_book', weight: 18},
      {giftId: 'swan', weight: 20},
    ],
  },
  {
    id: 'snowball',
    name: 'Снежок',
    subtitle: 'Зимний дроп',
    price: 99,
    image: '/src/assets/images/case_snowball_1798294811202.jpg',
    accent: '#38bdf8',
    dropPool: [
      {giftId: 'lollipop', weight: 26},
      {giftId: 'coffee', weight: 22},
      {giftId: 'balloon', weight: 18},
      {giftId: 'cap', weight: 14},
      {giftId: 'crystal_flower', weight: 9},
      {giftId: 'halo_wing', weight: 6},
      {giftId: 'snow_globe', weight: 4},
      {giftId: 'watch', weight: 1},
    ],
  },
  {
    id: 'rose',
    name: 'Тёмная роза',
    subtitle: 'Редкие коллекции',
    price: 249,
    image: '/src/assets/images/case_rose_1798294809903.jpg',
    accent: '#f43f5e',
    dropPool: [
      {giftId: 'cap', weight: 20},
      {giftId: 'pickaxe', weight: 18},
      {giftId: 'skull', weight: 20},
      {giftId: 'alien_book', weight: 14},
      {giftId: 'candle', weight: 14},
      {giftId: 'rose_dome', weight: 10},
      {giftId: 'angel_bar', weight: 4},
    ],
  },
  {
    id: 'oscar',
    name: 'Золотой Оскар',
    subtitle: 'Премиум-подарки',
    price: 499,
    image: '/src/assets/images/case_oscar_1798294812103.jpg',
    accent: '#f5b935',
    dropPool: [
      {giftId: 'cake', weight: 20},
      {giftId: 'herbarium', weight: 18},
      {giftId: 'frog', weight: 16},
      {giftId: 'perfume', weight: 16},
      {giftId: 'snow_globe', weight: 14},
      {giftId: 'oscar', weight: 11},
      {giftId: 'watch', weight: 5},
    ],
  },
];

export const CRASH_BOT_PLAYERS = [
  {name: 'Пилот #1', color: 'from-amber-600 to-red-800', initials: 'П1'},
  {name: 'Орбита VIP', color: 'from-rose-400 to-purple-700', initials: 'ОВ'},
  {name: 'NordStar', color: 'from-slate-500 to-zinc-800', initials: 'NS'},
  {name: 'VortexFan', color: 'from-emerald-500 to-teal-800', initials: 'VF'},
];

export const SUPPORT_CATEGORIES: Array<{id: SupportCategory; label: string; desc: string}> = [
  {id: 'balance', label: 'Баланс и выводы', desc: 'Пополнение, возврат Stars, статус вывода'},
  {id: 'games', label: 'Игры и баги', desc: 'Орбита (Crash), MineSlot, Апгрейдер'},
  {id: 'cases', label: 'Кейсы и подарки', desc: 'Выпадение NFT, продажа и оценка подарков'},
  {id: 'referrals', label: 'Рефералы и бонусы', desc: 'Промокоды, рейкбек, начисления 15%'},
  {id: 'other', label: 'Другой вопрос', desc: 'Идеи, сотрудничество, жалоба'},
];

export const SUPPORT_FAQ: Array<{q: string; a: string; category: string}> = [
  {
    category: 'Рейтинг',
    q: 'Как считается рейтинг лидеров?',
    a: 'В таблице лидеров Vortex Bet учитывается только реальный оборот ставок игроков (общий и в PVP). Никаких накрученных или случайных профилей — каждая ваша ставка сразу поднимает ваш результат.',
  },
  {
    category: 'Баланс',
    q: 'Как работает баланс Stars?',
    a: 'Пополняйте баланс через Telegram Stars, TON или оператора в поддержке и получайте рейкбек от 2% с каждой ставки.',
  },
  {
    category: 'Игры',
    q: 'Как работает автовывод в режиме Орбита?',
    a: 'Включите переключатель «Автовывод», укажите коэффициент (например, 2.00x) и сделайте ставку. Если ракета достигнет цели до краша, выигрыш зачислится автоматически.',
  },
  {
    category: 'Кейсы',
    q: 'Где хранятся выигранные подарки?',
    a: 'Все подарки попадают в «Профиль → Мои подарки». Там их можно заблокировать, продать за Stars или использовать для апгрейда.',
  },
  {
    category: 'Поддержка',
    q: 'Кто отвечает на мои тикеты?',
    a: 'Обращения обрабатывают сотрудники со статусом Саппорт, Модератор, Администратор или Владелец прямо в защищённой админ-панели.',
  },
];

export const OPERATOR_MACROS: Array<{label: string; text: string}> = [
  {
    label: 'Приветствие',
    text: 'Здравствуйте! Команда Vortex Bet приняла ваше обращение и уже проверяет детали.',
  },
  {
    label: 'Оборот проверен',
    text: 'Проверили историю ставок и оборот по вашему аккаунту: расчёт коэффициента и начисление выполнены корректно.',
  },
  {
    label: 'Компенсация',
    text: 'Мы начислили бонусные Stars на ваш баланс в знак лояльности. Приятной игры!',
  },
  {
    label: 'Закрытие',
    text: 'Рады были помочь! Если появятся новые вопросы, создайте новое обращение в разделе Поддержка.',
  },
];

export const WITHDRAWAL_REJECT_TEMPLATES: string[] = [
  'Некорректный TON-адрес или @username',
  'Не пройдена проверка антифрода / мультиаккаунт',
  'Недостаточный игровой оборот для вывода',
  'Нарушение условий реферальной программы',
  'Техническая ошибка — оформите заявку заново',
];

export const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'VS-1001',
    subject: 'Проверка начисления рейкбека',
    category: 'referrals',
    status: 'resolved',
    userHandle: '@crowikc',
    createdAt: Date.now() - 1000 * 60 * 60 * 5,
    updatedAt: Date.now() - 1000 * 60 * 60 * 4,
    unreadByUser: 0,
    unreadByAgent: 0,
    messages: [
      {
        id: 'm-1',
        sender: 'user',
        authorName: '@crowikc',
        text: 'Подскажите, когда обновляется сумма рейкбека в профиле?',
        createdAt: Date.now() - 1000 * 60 * 60 * 5,
      },
      {
        id: 'm-2',
        sender: 'agent',
        authorName: 'Поддержка VS',
        text: 'Здравствуйте! 2% от оборота каждой ставки начисляется мгновенно в фонд рейкбека. Забрать его можно кнопкой «Забрать» в профиле.',
        createdAt: Date.now() - 1000 * 60 * 60 * 4.5,
      },
    ],
  },
];
