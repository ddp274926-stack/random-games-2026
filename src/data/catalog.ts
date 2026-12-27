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
  RtpConfig,
  StaffRole,
  SupportCategory,
  SupportTicket,
  Voucher,
} from '../types/app';

import caseNftImg from '../assets/images/case_nft_1798294807679.jpg';
import caseNewyearImg from '../assets/images/case_newyear_1798294809611.jpg';
import caseFreeImg from '../assets/images/case_free_1798294810840.jpg';
import caseRoseImg from '../assets/images/case_rose_1798294809903.jpg';
import caseSnowballImg from '../assets/images/case_snowball_1798294811202.jpg';
import caseOscarImg from '../assets/images/case_oscar_1798294812103.jpg';

export const TON_MERCHANT_WALLET = 'UQBYVSiSshxqUjBZw9Eme0gpGyy4L06rYi11H4oDYbS5st1v';

export const GAMES_META: Array<{id: GameId; label: string; subtitle: string}> = [
  {id: 'upgrader', label: 'Апгрейдер', subtitle: 'Апгрейд подарков'},
  {id: 'ufc', label: 'UFC', subtitle: 'Дуэль бойцов'},
  {id: 'pvp', label: 'PVP', subtitle: 'Колесо VT'},
  {id: 'crash', label: 'Ракетка', subtitle: 'Орбита Crash'},
  {id: 'mineslot', label: 'MineSlot', subtitle: 'Слот / мины'},
  {id: 'pickaxe', label: 'Кирка', subtitle: 'Шахта 5×6'},
  {id: 'chance', label: 'Дорога подарков', subtitle: 'Слайдер x2.5'},
  {id: 'slots', label: 'Мины', subtitle: 'Поле 5×5'},
];

export const GIFTS: GiftDefinition[] = [
  {id: 'instantRamen', name: 'Instant Ramen', price: 420, rarity: 'rare', icon: 'instantRamen', isNft: true, nftSerial: '#18,620', nftBackdrop: 'from-[#9d5e58] via-[#8b504a] to-[#6f3e39]'},
  {id: 'snakeBox', name: 'Snake Box', price: 600, rarity: 'rare', icon: 'snakeBox', isNft: true, nftSerial: '#2,607', nftBackdrop: 'from-[#7e964b] via-[#6e853f] to-[#566a30]'},
  {id: 'snowGlobe', name: 'Snow Globe', price: 650, rarity: 'rare', icon: 'snowGlobe', isNft: true, nftSerial: '#31,044', nftBackdrop: 'from-[#2e6171] via-[#244f5d] to-[#193a45]'},
  {id: 'herbarium', name: 'Ancient Herbarium', price: 850, rarity: 'rare', icon: 'herbarium', isNft: true, nftSerial: '#19,410', nftBackdrop: 'from-[#386649] via-[#2d523b] to-[#203d2b]'},
  {id: 'deskCalendar', name: 'Desk Calendar', price: 950, rarity: 'epic', icon: 'deskCalendar', isNft: true, nftSerial: '#67,884', nftBackdrop: 'from-[#8f4c69] via-[#7c3f59] to-[#612f45]'},
  {id: 'crystalFlower', name: 'Crystal Flower', price: 1000, rarity: 'epic', icon: 'crystalFlower', isNft: true, nftSerial: '#9,112', nftBackdrop: 'from-[#4d3c73] via-[#3e305e] to-[#2b2044]'},
  {id: 'crystal', name: 'Кристаллический Цветок', price: 1000, rarity: 'epic', icon: 'crystalFlower', isNft: true, nftSerial: '#9,112', nftBackdrop: 'from-[#4d3c73] via-[#3e305e] to-[#2b2044]'},
  {id: 'roseDome', name: 'Eternal Rose', price: 1200, rarity: 'epic', icon: 'roseDome', isNft: true, nftSerial: '#14,750', nftBackdrop: 'from-[#7a3142] via-[#642635] to-[#4a1a26]'},
  {id: 'cap', name: 'Durov’s Cap', price: 1400, rarity: 'epic', icon: 'cap', isNft: true, nftSerial: '#41,208', nftBackdrop: 'from-[#314c63] via-[#263c50] to-[#1a2b3b]'},
  {id: 'perfume', name: 'Perfume Bottle', price: 1500, rarity: 'rare', icon: 'perfume', isNft: true, nftSerial: '#22,301', nftBackdrop: 'from-[#705d38] via-[#5c4c2d] to-[#443720]'},
  {id: 'skull', name: 'Neon Skull', price: 1800, rarity: 'epic', icon: 'skull', isNft: true, nftSerial: '#6,419', nftBackdrop: 'from-[#56336e] via-[#452759] to-[#301b3f]'},
  {id: 'alienBook', name: 'Hex Pot Folio', price: 2200, rarity: 'epic', icon: 'alienBook', isNft: true, nftSerial: '#11,834', nftBackdrop: 'from-[#476832] via-[#385426] to-[#273c1a]'},
  {id: 'pickaxe', name: 'Diamond Pickaxe', price: 2800, rarity: 'epic', icon: 'pickaxe', isNft: true, nftSerial: '#8,502', nftBackdrop: 'from-[#285a73] via-[#20495e] to-[#163444]'},
  {id: 'haloWing', name: 'Wings of Light', price: 3500, rarity: 'legendary', icon: 'haloWing', isNft: true, nftSerial: '#4,290', nftBackdrop: 'from-[#6b532e] via-[#574324] to-[#3e2f18]'},
  {id: 'swan', name: 'Crystal Swan', price: 4000, rarity: 'legendary', icon: 'swan', isNft: true, nftSerial: '#3,108', nftBackdrop: 'from-[#35536b] via-[#294256] to-[#1c2f3e]'},
  {id: 'dragon', name: 'Dragon Scroll', price: 5000, rarity: 'legendary', icon: 'dragon', isNft: true, nftSerial: '#1,924', nftBackdrop: 'from-[#78422c] via-[#613422] to-[#462417]'},
  {id: 'noodleNft', name: 'Cyber Noodles', price: 7500, rarity: 'legendary', icon: 'noodleNft', isNft: true, nftSerial: '#2,045', nftBackdrop: 'from-[#265466] via-[#1c4252] to-[#132e39]'},
  {id: 'frog', name: 'Plush Pepe', price: 8500, rarity: 'legendary', icon: 'frog', isNft: true, nftSerial: '#1,488', nftBackdrop: 'from-[#3e6b44] via-[#315636] to-[#223e26]'},
  {id: 'retroWatch', name: 'Swiss Watch', price: 9800, rarity: 'legendary', icon: 'retroWatch', isNft: true, nftSerial: '#12,490', nftBackdrop: 'from-[#2f7c58] via-[#26694a] to-[#1b4e36]'},
  {id: 'angelBar', name: 'Angel Wing', price: 10000, rarity: 'mythic', icon: 'angelBar', isNft: true, nftSerial: '#777', nftBackdrop: 'from-[#5f507a] via-[#4b3e62] to-[#352b46]'},
  {id: 'watch', name: 'Swiss Watch Gold', price: 25000, rarity: 'mythic', icon: 'watch', isNft: true, nftSerial: '#319', nftBackdrop: 'from-[#6b5a28] via-[#54461d] to-[#3b3113]'},
  {id: 'oscar', name: 'Oscar Trophy', price: 50000, rarity: 'mythic', icon: 'oscar', isNft: true, nftSerial: '#104', nftBackdrop: 'from-[#755a1c] via-[#5e4714] to-[#42310d]'},
  {id: 'candle', name: 'Праздничная Свеча', price: 250, rarity: 'rare', icon: 'candle'},
  {id: 'cocoaCup', name: 'Горячее Какао', price: 50, rarity: 'common', icon: 'cocoaCup'},
  {id: 'cocoa', name: 'Горячее Какао', price: 50, rarity: 'common', icon: 'cocoaCup'},
  {id: 'gingerbread', name: 'Пряничный Человечек', price: 100, rarity: 'common', icon: 'gingerbread'},
  {id: 'cake', name: 'Праздничный Торт', price: 300, rarity: 'common', icon: 'cake'},
  {id: 'coffee', name: 'Фирменный Кофе', price: 75, rarity: 'common', icon: 'coffee'},
  {id: 'balloon', name: 'Воздушный Шар', price: 200, rarity: 'common', icon: 'balloon'},
  {id: 'lollipop', name: 'Леденец Спираль', price: 40, rarity: 'common', icon: 'lollipop'},
];

export const GIFT_BY_ID: Record<string, GiftDefinition> = Object.fromEntries(GIFTS.map((g) => [g.id, g]));

export const CASES: CaseDefinition[] = [
  {
    id: 'nft',
    name: 'NFT-Кейс',
    subtitle: 'Бесплатный раз в 12 часов',
    price: 0,
    freeLabel: 'Раз в 12 часов',
    image: caseNftImg,
    badge: 'FREE NFT',
    accent: 'from-emerald-500/20 to-teal-800/10',
    dropPool: [
      {giftId: 'watch', weight: 1},
      {giftId: 'angelBar', weight: 3},
      {giftId: 'frog', weight: 5},
      {giftId: 'dragon', weight: 8},
      {giftId: 'swan', weight: 12},
      {giftId: 'haloWing', weight: 16},
      {giftId: 'crystalFlower', weight: 25},
      {giftId: 'cocoaCup', weight: 30},
    ],
  },
  {
    id: 'newyear',
    name: 'Новогодний кейс',
    subtitle: 'Праздничный ивент 2027',
    price: 250,
    image: caseNewyearImg,
    badge: 'EVENT',
    accent: 'from-amber-500/20 to-amber-700/10',
    dropPool: [
      {giftId: 'dragon', weight: 2},
      {giftId: 'snowGlobe', weight: 15},
      {giftId: 'candle', weight: 25},
      {giftId: 'gingerbread', weight: 25},
      {giftId: 'cake', weight: 20},
      {giftId: 'cocoaCup', weight: 13},
    ],
  },
  {
    id: 'free',
    name: 'Бесплатный кейс',
    subtitle: 'Каждые 24 часа',
    price: 0,
    freeLabel: 'Каждые 24 часа',
    image: caseFreeImg,
    badge: 'DAILY',
    accent: 'from-sky-500/20 to-blue-800/10',
    dropPool: [
      {giftId: 'crystalFlower', weight: 5},
      {giftId: 'herbarium', weight: 10},
      {giftId: 'balloon', weight: 20},
      {giftId: 'cap', weight: 20},
      {giftId: 'gingerbread', weight: 20},
      {giftId: 'coffee', weight: 15},
      {giftId: 'lollipop', weight: 10},
    ],
  },
  {
    id: 'rose',
    name: 'Кейс «Роза»',
    subtitle: 'Редкие и легендарные подарки',
    price: 500,
    image: caseRoseImg,
    badge: 'HOT',
    accent: 'from-rose-500/20 to-red-800/10',
    dropPool: [
      {giftId: 'angelBar', weight: 2},
      {giftId: 'swan', weight: 10},
      {giftId: 'haloWing', weight: 15},
      {giftId: 'roseDome', weight: 25},
      {giftId: 'perfume', weight: 25},
      {giftId: 'crystalFlower', weight: 23},
    ],
  },
  {
    id: 'snowball',
    name: 'Зимний шар',
    subtitle: 'Мифические NFT-сувениры',
    price: 1500,
    image: caseSnowballImg,
    badge: 'MYTHIC',
    accent: 'from-cyan-500/20 to-blue-900/10',
    dropPool: [
      {giftId: 'watch', weight: 5},
      {giftId: 'angelBar', weight: 10},
      {giftId: 'noodleNft', weight: 15},
      {giftId: 'alienBook', weight: 20},
      {giftId: 'pickaxe', weight: 25},
      {giftId: 'skull', weight: 25},
    ],
  },
  {
    id: 'oscar',
    name: 'VIP «Оскар»',
    subtitle: 'Эксклюзивные призы',
    price: 5000,
    image: caseOscarImg,
    badge: 'VIP',
    accent: 'from-amber-400/25 to-yellow-600/15',
    dropPool: [
      {giftId: 'oscar', weight: 5},
      {giftId: 'watch', weight: 15},
      {giftId: 'angelBar', weight: 20},
      {giftId: 'frog', weight: 25},
      {giftId: 'noodleNft', weight: 35},
    ],
  },
];

export const SUPPORT_FAQ = [
  {q: 'Как пополнить баланс?', a: 'Вы можете пополнить баланс через Telegram Stars или TON кошелек в разделе Кошелек.', category: 'Пополнение'},
  {q: 'Как забрать рейкбек?', a: 'Рейкбек начисляется и доступен для получения каждую субботу.', category: 'Рейкбек'},
  {q: 'Как работают выводы?', a: 'Вывод средств и NFT-подарков обрабатывается администрацией в течение 24 часов.', category: 'Выводы'},
];

export const DEFAULT_RTP_CONFIG: RtpConfig = {
  upgrader: 90,
  crash: 94,
  mineslot: 94,
  pickaxe: 93,
  chance: 96,
  ufc: 95,
};

export const RTP_GAME_META: Array<{key: keyof RtpConfig; label: string; hint: string}> = [
  {key: 'upgrader', label: 'Апгрейдер (Upgrader)', hint: 'Влияет на % шанса выигрыша NFT'},
  {key: 'crash', label: 'Ракетка (Crash)', hint: 'Базовая отдача множителя краша'},
  {key: 'mineslot', label: 'MineSlot / Мины', hint: 'Отдача коэффициентов на поле 5×5'},
  {key: 'pickaxe', label: 'Кирка', hint: 'Отдача наград в шахте 5×6'},
  {key: 'chance', label: 'Дорога подарков (Шанс)', hint: 'Формула множителя = RTP / шанс'},
  {key: 'ufc', label: 'UFC дуэль', hint: 'Базовая отдача коэффициента боя'},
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
  engineer: {
    label: 'Engineer',
    desc: 'Техническая роль для кодеров и разработчиков: DATA, игры/RTP, аналитика, тесты баланса и тикеты',
    badgeCls: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
    defaultPerms: [
      'analytics',
      'manage_games',
      'view_data',
      'manage_balance',
      'manage_vouchers',
      'handle_tickets',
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
    active: false,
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
    rakebackPct: 0.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-700/70 ring-2 ring-amber-800/35',
    badgeCls: 'bg-amber-900/30 text-amber-300 border-amber-700/50',
    accentHex: '#d97706',
    perks: ['Рейкбек 0.5% каждую субботу', 'Доступ к ваучерам', 'Участие в рейтингах'],
  },
  {
    id: 'bronze-2',
    tier: 'bronze',
    division: 2,
    label: 'Бронза 2',
    minXp: 250,
    rakebackPct: 1,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-600/80 ring-2 ring-amber-700/40',
    badgeCls: 'bg-amber-900/35 text-amber-200 border-amber-600/50',
    accentHex: '#d97706',
    perks: ['Рейкбек 1% каждую субботу', 'Доступ к ваучерам', 'Участие в рейтингах'],
  },
  {
    id: 'bronze-3',
    tier: 'bronze',
    division: 3,
    label: 'Бронза 3',
    minXp: 700,
    rakebackPct: 1.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-amber-500/80 ring-2 ring-amber-600/45',
    badgeCls: 'bg-amber-800/35 text-amber-200 border-amber-500/55',
    accentHex: '#e59a32',
    perks: ['Рейкбек 1.5% каждую субботу', 'Повышенные ваучеры', 'Участие в рейтингах'],
  },
  {
    id: 'silver-1',
    tier: 'silver',
    division: 1,
    label: 'Серебро 1',
    minXp: 1500,
    rakebackPct: 2,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-slate-400/80 ring-2 ring-slate-400/30',
    badgeCls: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
    accentHex: '#cbd5e1',
    perks: ['Рейкбек 2% каждую субботу', 'Серебряная рамка профиля', 'Доступ к турнирам'],
  },
  {
    id: 'silver-2',
    tier: 'silver',
    division: 2,
    label: 'Серебро 2',
    minXp: 3000,
    rakebackPct: 2.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: false,
    frameCls: 'border-slate-300/85 ring-2 ring-slate-300/35',
    badgeCls: 'bg-slate-400/20 text-slate-100 border-slate-300/45',
    accentHex: '#e2e8f0',
    perks: ['Рейкбек 2.5% каждую субботу', 'Серебряный статус', 'Доступ к турнирам'],
  },
  {
    id: 'silver-3',
    tier: 'silver',
    division: 3,
    label: 'Серебро 3',
    minXp: 5500,
    rakebackPct: 3,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-slate-200/90 ring-2 ring-slate-200/40',
    badgeCls: 'bg-slate-300/20 text-white border-slate-200/50',
    accentHex: '#f1f5f9',
    perks: ['Рейкбек 3% каждую субботу', 'Ускоренные выводы', 'Доступ к турнирам'],
  },
  {
    id: 'gold-1',
    tier: 'gold',
    division: 1,
    label: 'Золото 1',
    minXp: 9000,
    rakebackPct: 3.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-[#f5b935] ring-2 ring-[#f5b935]/40 shadow-[0_0_24px_rgba(245,185,53,0.22)]',
    badgeCls: 'bg-amber-500/20 text-[#f7d87c] border-amber-400/45',
    accentHex: '#f5b935',
    perks: ['Рейкбек 3.5% каждую субботу', 'Золотая рамка аватара', 'Приоритетные выводы'],
  },
  {
    id: 'gold-2',
    tier: 'gold',
    division: 2,
    label: 'Золото 2',
    minXp: 14000,
    rakebackPct: 4,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-amber-300 ring-2 ring-amber-400/45 shadow-[0_0_28px_rgba(245,185,53,0.28)]',
    badgeCls: 'bg-amber-400/20 text-[#fde68a] border-amber-300/50',
    accentHex: '#fbbf24',
    perks: ['Рейкбек 4% каждую субботу', 'Золотой бейдж лидера', 'Приоритетные выводы'],
  },
  {
    id: 'gold-3',
    tier: 'gold',
    division: 3,
    label: 'Золото 3',
    minXp: 21000,
    rakebackPct: 4.5,
    vouchersUnlocked: true,
    vipSupport: false,
    priorityWithdraw: true,
    frameCls: 'border-yellow-300 ring-2 ring-yellow-300/50 shadow-[0_0_32px_rgba(250,204,21,0.34)]',
    badgeCls: 'bg-yellow-500/20 text-yellow-200 border-yellow-300/55',
    accentHex: '#facc15',
    perks: ['Рейкбек 4.5% каждую субботу', 'Приоритетная очередь', 'Золотой статус'],
  },
  {
    id: 'diamond-1',
    tier: 'diamond',
    division: 1,
    label: 'Алмаз 1',
    minXp: 30000,
    rakebackPct: 5,
    vouchersUnlocked: true,
    vipSupport: true,
    priorityWithdraw: true,
    frameCls: 'border-sky-300 ring-2 ring-cyan-300/55 shadow-[0_0_30px_rgba(56,189,248,0.4)]',
    badgeCls: 'bg-sky-500/20 text-cyan-200 border-sky-300/55',
    accentHex: '#38bdf8',
    perks: ['VIP-поддержка 24/7', 'VIP-статус и метка на тикетах', 'Рейкбек 5% каждую субботу'],
  },
  {
    id: 'diamond-2',
    tier: 'diamond',
    division: 2,
    label: 'Алмаз 2',
    minXp: 42000,
    rakebackPct: 5.5,
    vouchersUnlocked: true,
    vipSupport: true,
    priorityWithdraw: true,
    frameCls: 'border-cyan-200 ring-2 ring-[#19f0a4]/55 shadow-[0_0_34px_rgba(25,240,164,0.38)]',
    badgeCls: 'bg-cyan-500/20 text-cyan-100 border-cyan-300/60',
    accentHex: '#22d3ee',
    perks: ['VIP-поддержка без очереди', 'Алмазная рамка с подсветкой', 'Рейкбек 5.5% каждую субботу'],
  },
  {
    id: 'diamond-3',
    tier: 'diamond',
    division: 3,
    label: 'Алмаз 3',
    minXp: 60000,
    rakebackPct: 6,
    vouchersUnlocked: true,
    vipSupport: true,
    priorityWithdraw: true,
    frameCls: 'border-[#19f0a4] ring-2 ring-cyan-200/70 shadow-[0_0_38px_rgba(25,240,164,0.5)]',
    badgeCls: 'bg-gradient-to-r from-cyan-500/25 to-[#19f0a4]/25 text-white border-[#19f0a4]/60',
    accentHex: '#19f0a4',
    perks: ['Макс. рейкбек 6% каждую субботу', 'Личный VIP-менеджер 24/7', 'Максимальный статус Vortex'],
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
