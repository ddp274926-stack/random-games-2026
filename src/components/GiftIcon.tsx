import type {GiftIconKey} from '../types/app';
import nftCrystalFlower from '../assets/images/nft_crystal_flower_1798378735747.jpg';
import nftPepeFrog from '../assets/images/nft_pepe_frog_1798378736006.jpg';
import nftSwissWatch from '../assets/images/nft_swiss_watch_1798378735195.jpg';
import nftDurovCap from '../assets/images/nft_durov_cap_1798378736469.jpg';
import nftEternalRose from '../assets/images/nft_eternal_rose_1798378737364.jpg';
import nftNeonSkull from '../assets/images/nft_neon_skull_1798378737795.jpg';
import nftOscarTrophy from '../assets/images/nft_oscar_trophy_1798378786203.jpg';
import nftDragonScroll from '../assets/images/nft_dragon_scroll_1798378786555.jpg';
import nftAngelWing from '../assets/images/nft_angel_wing_1798378786873.jpg';
import nftLuxuryPerfume from '../assets/images/nft_luxury_perfume_1798378787222.jpg';
import nftCrystalSwan from '../assets/images/nft_crystal_swan_1798378787327.jpg';
import nftCyberNoodle from '../assets/images/nft_cyber_noodle_1798378790807.jpg';
import nftInstantRamen from '../assets/images/nft_instant_ramen_1798380771729.jpg';
import nftSnakeBox from '../assets/images/nft_snake_box_1798380772057.jpg';
import nftDeskCalendar from '../assets/images/nft_desk_calendar_1798380772563.jpg';
import nftRetroWatch from '../assets/images/nft_retro_watch_1798380772664.jpg';

const NFT_ARTWORK: Partial<Record<GiftIconKey, string>> = {
  crystalFlower: nftCrystalFlower,
  frog: nftPepeFrog,
  watch: nftSwissWatch,
  retroWatch: nftRetroWatch,
  cap: nftDurovCap,
  roseDome: nftEternalRose,
  skull: nftNeonSkull,
  oscar: nftOscarTrophy,
  dragon: nftDragonScroll,
  angelBar: nftAngelWing,
  haloWing: nftAngelWing,
  perfume: nftLuxuryPerfume,
  swan: nftCrystalSwan,
  noodleNft: nftCyberNoodle,
  instantRamen: nftInstantRamen,
  snakeBox: nftSnakeBox,
  deskCalendar: nftDeskCalendar,
};

export function StarGlyph({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.4l2.74 5.95 6.51.77-4.82 4.46 1.28 6.44L12 16.82l-5.71 3.2 1.28-6.44-4.82-4.46 6.51-.77L12 2.4z" />
    </svg>
  );
}

export function TonGlyph({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.5L3.2 7.4l8.8 14.1L20.8 7.4 12 2.5zm0 2.7l5.4 3L12 17.1 6.6 8.2 12 5.2z" />
    </svg>
  );
}

export function VortexLogoMark({className = 'w-8 h-8'}: {className?: string}) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vsGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#19f0a4" />
          <stop offset="55%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="18" fill="rgba(25,240,164,0.12)" stroke="url(#vsGrad)" strokeWidth="2.5" />
      <path
        d="M17 20l15 27 15-27h-8.5L32 33.5 25.5 20H17z"
        fill="url(#vsGrad)"
      />
      <path
        d="M32 10l2.2 4.8 5.3.6-3.9 3.6 1 5.2-4.6-2.6-4.6 2.6 1-5.2-3.9-3.6 5.3-.6L32 10z"
        fill="#f5c542"
      />
    </svg>
  );
}

export function GiftIcon({name, className = 'w-14 h-14'}: {name: GiftIconKey; className?: string}) {
  const artwork = NFT_ARTWORK[name];
  if (artwork) {
    return (
      <img
        src={artwork}
        alt={name}
        loading="lazy"
        draggable={false}
        className={`${className} rounded-2xl object-cover border border-white/10 shadow-[0_6px_18px_rgba(0,0,0,0.45)] shrink-0`}
      />
    );
  }
  switch (name) {
    case 'snowGlobe':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="sgGlass" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#d8f8ff" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#4cc9f0" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#165a72" stopOpacity="0.85" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="52" rx="18" ry="6" fill="#65e83a" />
          <path d="M16 46h32v6c0 3-7 5-16 5s-16-2-16-5v-6z" fill="#46c92c" />
          <circle cx="32" cy="29" r="20" fill="url(#sgGlass)" stroke="#c7f5ff" strokeWidth="1.5" />
          <path d="M15 39c6-4 28-4 34 0a19 19 0 0 1-34 0z" fill="#e8fbff" />
          <rect x="26" y="30" width="12" height="9" rx="1" fill="#f7f9fb" />
          <path d="M24 31l8-7 8 7z" fill="#2563eb" />
          <rect x="30" y="33" width="4" height="5" fill="#facc15" />
          <path d="M21 38l3-10 3 10zM40 38l3-11 3 11z" fill="#15803d" />
          <circle cx="24" cy="20" r="1.6" fill="#fff" />
          <circle cx="38" cy="18" r="1.4" fill="#fff" />
          <circle cx="31" cy="14" r="1.2" fill="#fff" />
        </svg>
      );
    case 'candle':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="53" rx="19" ry="5" fill="#64748b" />
          <rect x="25" y="21" width="14" height="32" rx="3" fill="#262a33" stroke="#475569" strokeWidth="1" />
          <path d="M25 22c0-2 14-2 14 0v9c-2 2-3-2-5 1s-3 5-5 0c-1-3-4-2-4-4v-6z" fill="#ef233c" />
          <path d="M35 28v10c0 2 3 2 3 0v-9z" fill="#d90429" />
          <path d="M32 6c5 6 7 11 0 16-7-5-5-10 0-16z" fill="#fb923c" />
          <path d="M32 10c2.5 3.5 3.5 6.5 0 9.5-3.5-3-2.5-6 0-9.5z" fill="#fef08a" />
        </svg>
      );
    case 'angelBar':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 29c-4-7 1-14 8-10l6 6-8 10zM52 29c4-7-1-14-8-10l-6 6 8 10z" fill="#f1f5f9" />
          <path d="M16 33l16-10 16 10v13L32 54 16 46z" fill="#e2e8f0" />
          <path d="M16 33l16 8 16-8-16-10z" fill="#fff" />
          <path d="M26 31c1-4 4-6 7-5 2 1 3 3 2 6" fill="none" stroke="#eab308" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="32" cy="17" rx="9" ry="3.5" fill="none" stroke="#facc15" strokeWidth="2.5" />
        </svg>
      );
    case 'cocoaCup':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M44 33h5a5 5 0 0 1 0 10h-6" fill="none" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 30h28l-3 22H21z" fill="#2563eb" />
          <ellipse cx="32" cy="30" rx="14" ry="4" fill="#38bdf8" />
          <path d="M19 30c3 5 6 1 9 5s6-2 10 3 6-2 7-8z" fill="#ec4899" />
          <path d="M20 26c0-7 8-12 12-16 4 4 12 9 12 16z" fill="#65e83a" />
          <rect x="22" y="13" width="4" height="16" rx="2" fill="#f43f5e" transform="rotate(-22 24 21)" />
          <rect x="37" y="12" width="4" height="17" rx="2" fill="#92400e" transform="rotate(18 39 21)" />
        </svg>
      );
    case 'gingerbread':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="19" r="10" fill="#d99b4e" />
          <path d="M14 31c4-4 32-4 36 0 2 2 1 6-3 7l-6 1-1 14c0 3-5 4-6 1l-2-7-2 7c-1 3-6 2-6-1l-1-14-6-1c-4-1-5-5-3-7z" fill="#d99b4e" />
          <circle cx="28" cy="17" r="2" fill="#291a0d" />
          <circle cx="36" cy="17" r="2" fill="#291a0d" />
          <path d="M28 22c2 2.5 6 2.5 8 0" fill="none" stroke="#291a0d" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 34c-4-3-6 1-4 4l4 4 4-4c2-3 0-7-4-4z" fill="#4ade80" />
        </svg>
      );
    case 'dragon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="50" rx="20" ry="7" fill="#166534" />
          <ellipse cx="22" cy="46" rx="6" ry="8" fill="#a855f7" />
          <ellipse cx="42" cy="46" rx="6" ry="8" fill="#ec4899" />
          <ellipse cx="32" cy="49" rx="6" ry="7" fill="#facc15" />
          <path d="M25 22c0-7 14-7 14 0v14c0 5-14 5-14 0z" fill="#4ade80" />
          <path d="M20 26c-5-2-8 2-5 7l10-1zM44 26c5-2 8 2 5 7l-10-1z" fill="#f97316" />
          <circle cx="29" cy="21" r="2" fill="#14532d" />
          <circle cx="35" cy="21" r="2" fill="#14532d" />
          <path d="M27 16l2-5 3 4 3-4 2 5" fill="#f59e0b" />
        </svg>
      );
    case 'crystalFlower':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 34l-14 20" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="21" r="9" fill="#f472b6" opacity="0.88" />
          <circle cx="42" cy="29" r="9" fill="#c084fc" opacity="0.88" />
          <circle cx="37" cy="40" r="9" fill="#60a5fa" opacity="0.88" />
          <circle cx="25" cy="40" r="9" fill="#38bdf8" opacity="0.88" />
          <circle cx="22" cy="29" r="9" fill="#f9a8d4" opacity="0.88" />
          <circle cx="32" cy="31" r="6" fill="#fef9c3" />
        </svg>
      );
    case 'haloWing':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 44c0-16 14-28 28-24 2 10-4 26-22 30z" fill="#fef3c7" />
          <path d="M20 42c6-8 14-14 22-16" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="32" cy="19" rx="13" ry="4.5" fill="none" stroke="#facc15" strokeWidth="3.5" />
          <circle cx="27" cy="36" r="8" fill="#fff" opacity="0.85" />
        </svg>
      );
    case 'herbarium':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 24l20-10 20 12v18L32 54 12 42z" fill="#15803d" />
          <path d="M12 24l20 12 20-10" fill="none" stroke="#4ade80" strokeWidth="2" />
          <path d="M32 36v18" stroke="#052e16" strokeWidth="2" />
          <path d="M24 22l4 8M38 22l-4 8" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="31" cy="22" r="5" fill="#fff" />
          <circle cx="31" cy="22" r="2" fill="#facc15" />
        </svg>
      );
    case 'cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="50" rx="20" ry="6" fill="#cbd5e1" />
          <rect x="16" y="34" width="32" height="15" rx="3" fill="#a855f7" />
          <path d="M16 34c0-4 32-4 32 0v4c-4 4-6-1-9 3s-6-2-9 2-6-2-9 1-5-4-5-6z" fill="#f472b6" />
          <rect x="20" y="25" width="24" height="10" rx="2" fill="#fef08a" />
          <rect x="24" y="16" width="3" height="10" fill="#38bdf8" />
          <rect x="31" y="14" width="3" height="12" fill="#f43f5e" />
          <rect x="38" y="16" width="3" height="10" fill="#4ade80" />
          <circle cx="25.5" cy="13" r="2.2" fill="#fbbf24" />
          <circle cx="32.5" cy="11" r="2.2" fill="#fbbf24" />
          <circle cx="39.5" cy="13" r="2.2" fill="#fbbf24" />
        </svg>
      );
    case 'alienBook':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="16" y="12" width="30" height="40" rx="4" fill="#84cc16" transform="rotate(-6 31 32)" />
          <rect x="20" y="12" width="28" height="40" rx="4" fill="#a3e635" />
          <ellipse cx="34" cy="30" rx="9" ry="11" fill="#ecfccb" />
          <ellipse cx="30" cy="29" rx="3.2" ry="5" fill="#1a2e05" transform="rotate(-18 30 29)" />
          <ellipse cx="38" cy="29" rx="3.2" ry="5" fill="#1a2e05" transform="rotate(18 38 29)" />
        </svg>
      );
    case 'swan':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 40c0-10 8-14 14-12 2-12-4-16-9-12-4 3-2 7-7 6 0-7 7-13 15-11 9 2 10 13 6 22 10 0 18 5 18 11 0 7-8 10-20 10-11 0-17-6-17-14z" fill="#f8fafc" />
          <circle cx="14" cy="21" r="3" fill="#ef4444" />
          <circle cx="23" cy="18" r="1.6" fill="#0f172a" />
          <path d="M22 44c8 2 16 1 22-4" stroke="#f5d0fe" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'noodleNft':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 36h40c-2 12-9 18-20 18s-18-6-20-18z" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          <ellipse cx="32" cy="36" rx="20" ry="6" fill="#1e293b" />
          <path d="M18 34c4-8 8 4 12-6s8 6 12-4 4 8 4 10" fill="none" stroke="#84cc16" strokeWidth="4" strokeLinecap="round" />
          <path d="M26 24c2-8 10-14 18-16" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <circle cx="25" cy="33" r="4" fill="#fef08a" />
          <circle cx="25" cy="33" r="1.6" fill="#0f172a" />
          <circle cx="38" cy="32" r="3.6" fill="#fef08a" />
          <circle cx="38" cy="32" r="1.4" fill="#0f172a" />
          <path d="M18 33c-3-6-1-10 2-8M44 31c3-5 1-9-2-7" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'skull':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 28c0-10 6-16 14-16s14 6 14 16c0 7-3 11-6 13v8H24v-8c-3-2-6-6-6-13z" fill="#f1f5f9" />
          <ellipse cx="26" cy="29" rx="4.5" ry="5" fill="#1e1b4b" />
          <ellipse cx="38" cy="29" rx="4.5" ry="5" fill="#1e1b4b" />
          <path d="M32 34l-2 4h4z" fill="#334155" />
          <path d="M28 44v5M32 44v5M36 44v5" stroke="#94a3b8" strokeWidth="2" />
        </svg>
      );
    case 'roseDome':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="51" rx="18" ry="5" fill="#7c2d12" />
          <path d="M18 50V30a14 14 0 0 1 28 0v20z" fill="#fecdd3" fillOpacity="0.2" stroke="#fda4af" strokeWidth="1.5" />
          <path d="M32 48V28" stroke="#16a34a" strokeWidth="2.5" />
          <path d="M32 38l-6-3M32 35l6-3" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="24" r="7" fill="#e11d48" />
          <circle cx="30" cy="22" r="3" fill="#fb7185" />
        </svg>
      );
    case 'oscar':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="53" rx="12" ry="4" fill="#92400e" />
          <rect x="24" y="45" width="16" height="8" rx="2" fill="#d97706" />
          <circle cx="32" cy="14" r="5" fill="#fde047" />
          <path d="M26 22c0-2 12-2 12 0l-2 14-2 9h-4l-2-9z" fill="#facc15" />
        </svg>
      );
    case 'perfume':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="26" y="12" width="12" height="9" rx="2" fill="#eab308" />
          <rect x="18" y="21" width="28" height="30" rx="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
          <rect x="24" y="29" width="16" height="14" rx="2" fill="#fff" />
          <text x="32" y="39" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1e293b">№5</text>
        </svg>
      );
    case 'cap':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M14 34c2-12 10-18 20-18 9 0 16 6 18 17l-38 1z" fill="#334155" />
          <path d="M12 34c10-4 28-4 42 1 3 2 2 6-2 7-11 2-26 1-38-2-3-1-4-4-2-6z" fill="#1e293b" />
          <path d="M31 24l4 3-3 4" stroke="#38bdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'frog':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="36" rx="16" ry="13" fill="#94a3b8" />
          <circle cx="24" cy="24" r="6" fill="#e2e8f0" />
          <circle cx="40" cy="24" r="6" fill="#e2e8f0" />
          <circle cx="24" cy="24" r="2.6" fill="#0f172a" />
          <circle cx="40" cy="24" r="2.6" fill="#0f172a" />
          <path d="M32 39c-5-4-9 1-6 6l6 5 6-5c3-5-1-10-6-6z" fill="#22c55e" />
        </svg>
      );
    case 'watch':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="26" y="8" width="12" height="12" rx="2" fill="#eab308" />
          <rect x="26" y="44" width="12" height="12" rx="2" fill="#eab308" />
          <circle cx="32" cy="32" r="16" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <circle cx="32" cy="32" r="12" fill="#065f46" />
          <path d="M32 24v8l5 4" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M21 22h22l-3 30H24z" fill="#f59e0b" />
          <path d="M20 30h24l-1.5 14h-21z" fill="#fef3c7" />
          <rect x="18" y="17" width="28" height="6" rx="3" fill="#fffbeb" />
          <circle cx="32" cy="37" r="4" fill="#b45309" />
        </svg>
      );
    case 'pickaxe':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 48L44 22" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
          <path d="M22 14c12-2 24 6 28 22l-6 4c-3-12-12-18-24-18z" fill="#38bdf8" />
          <path d="M22 14c12-2 24 6 28 22" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'balloon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="24" cy="22" r="7" fill="#ef4444" />
          <ellipse cx="32" cy="32" rx="12" ry="6" fill="#f87171" />
          <rect x="22" y="34" width="6" height="14" rx="3" fill="#dc2626" />
          <rect x="36" y="34" width="6" height="14" rx="3" fill="#dc2626" />
          <circle cx="26" cy="20" r="2" fill="#fca5a5" />
        </svg>
      );
    case 'lollipop':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="30" y="32" width="4" height="22" rx="2" fill="#f8fafc" />
          <circle cx="32" cy="24" r="14" fill="#ec4899" />
          <path d="M32 24m-9 0a9 9 0 1 0 18 0a6 6 0 1 0 -12 0a3 3 0 1 0 6 0" fill="none" stroke="#fdf2f8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}
