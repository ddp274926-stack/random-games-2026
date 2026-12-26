import {useState} from 'react';
import {Copy, Users} from 'lucide-react';
import {formatStars} from '../store/useGameStore';
import type {RefCode} from '../types/app';
import {StarGlyph} from './GiftIcon';

interface ReferralsViewProps {
  refCodes: RefCode[];
  totalReferrals: number;
  totalRefEarned: number;
  onCreateCode: (code: string, label: string) => boolean;
  onSimulateInvite: (refId: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

export function ReferralsView({
  refCodes,
  totalReferrals,
  totalRefEarned,
  onCreateCode,
  onSimulateInvite,
  showToast,
}: ReferralsViewProps) {
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast('Ссылка скопирована', 'emerald');
  };

  const links = [
    {label: 'Основная ссылка', url: 'https://t.me/VortexStarsBot/App?startapp=ref_9149725733'},
    {label: 'Ссылка на бота (/start)', url: 'https://t.me/VortexStarsBot?start=ref_9149725733'},
    {label: 'Ссылка на MineSlot', url: 'https://t.me/VortexStarsBot/MineSlot?startapp=ref_9149725733'},
  ];

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* Hero Banner matching Screenshot 1 */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0d2e23] via-[#121c1a] to-[#0e1416] border border-[#19f0a4]/20 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-[#19f0a4]" />
              Реферальная программа
            </h1>
            <p className="text-sm text-[#b5c2c5] mt-1">Приглашайте друзей и получайте бонусы!</p>
          </div>
          <span className="font-display text-3xl font-extrabold text-[#19f0a4]">%</span>
        </div>

        <ul className="space-y-1.5 text-sm text-[#cbd5e1]">
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#19f0a4]" />
            <span>
              <strong className="text-white">5 Stars</strong> за каждый созданный рефералом розыгрыш
            </span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#19f0a4]" />
            <span>
              <strong className="text-white">15%</strong> от заработка приложения
            </span>
          </li>
        </ul>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-black/30 p-3.5">
            <p className="text-2xl font-extrabold text-white tabular-nums">{totalReferrals}</p>
            <p className="text-xs text-[#8b9a9e]">Рефералов</p>
          </div>
          <div className="rounded-2xl bg-black/30 p-3.5">
            <p className="text-2xl font-extrabold text-white tabular-nums flex items-center gap-1">
              {formatStars(totalRefEarned)}
              <StarGlyph className="w-4 h-4 text-slate-300" />
            </p>
            <p className="text-xs text-[#8b9a9e]">Заработано</p>
          </div>
        </div>
      </div>

      {/* Create Ref Code */}
      <div className="rounded-3xl bg-[#121719] border border-white/[0.07] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">Мои реф-коды</h2>
          <span className="text-xs text-[#8b9a9e] tabular-nums">{refCodes.length} / 10</span>
        </div>
        <p className="text-xs text-[#8b9a9e]">
          Создайте свой код — по нему будет отдельная статистика переходов и начислений.
        </p>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Ваш код (например, STREAM2027)"
          className="w-full h-11 rounded-2xl bg-[#181f22] border border-white/[0.07] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
        />
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Название (необязательно)"
          className="w-full h-11 rounded-2xl bg-[#181f22] border border-white/[0.07] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
        />
        <button
          type="button"
          onClick={() => {
            if (onCreateCode(code, label)) {
              setCode('');
              setLabel('');
            }
          }}
          className="w-full h-12 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer"
        >
          Создать код
        </button>

        {refCodes.length > 0 && (
          <div className="space-y-2 pt-2">
            {refCodes.map((r) => (
              <div key={r.id} className="rounded-2xl bg-[#181f22] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white font-mono-num">{r.code}</p>
                  <p className="text-xs text-[#8b9a9e] truncate">
                    {r.label} · {r.referrals} реф. · +{formatStars(r.earned)} Stars
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSimulateInvite(r.id)}
                  className="h-9 px-3 rounded-xl bg-[#19f0a4]/15 hover:bg-[#19f0a4]/25 text-[#19f0a4] text-xs font-bold shrink-0 cursor-pointer"
                >
                  +Тест реферала
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Standard Links */}
      <div className="rounded-3xl bg-[#121719] border border-white/[0.07] p-5 space-y-3">
        <h2 className="text-base font-extrabold text-white">Стандартные ссылки</h2>
        {links.map((l) => (
          <div key={l.label} className="space-y-1">
            <p className="text-xs text-[#8b9a9e]">{l.label}</p>
            <div className="h-11 rounded-2xl bg-[#181f22] border border-white/[0.06] px-3.5 flex items-center justify-between gap-2">
              <span className="text-xs font-mono-num text-[#cbd5e1] truncate">{l.url}</span>
              <button
                type="button"
                onClick={() => copyText(l.url)}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#8b9a9e] hover:text-white shrink-0 cursor-pointer"
                aria-label="Скопировать ссылку"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
