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
      <div className="rounded-2xl bg-[#13171d] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-[#16d88e]" />
              Реферальная программа
            </h1>
            <p className="text-sm text-[#8b95a5] mt-1">Приглашайте друзей и получайте бонусы</p>
          </div>
          <span className="font-display text-2xl font-extrabold text-[#16d88e]">15%</span>
        </div>

        <ul className="space-y-1.5 text-sm text-[#c3cbd7]">
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16d88e]" />
            <span>
              <strong className="text-white">5 Stars</strong> за каждый созданный рефералом розыгрыш
            </span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16d88e]" />
            <span>
              <strong className="text-white">15%</strong> от оборота приглашённых игроков
            </span>
          </li>
        </ul>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#191f28] border border-white/[0.06] p-3.5">
            <p className="text-2xl font-extrabold text-white tabular-nums">{totalReferrals}</p>
            <p className="text-xs text-[#8b95a5]">Рефералов</p>
          </div>
          <div className="rounded-xl bg-[#191f28] border border-white/[0.06] p-3.5">
            <p className="text-2xl font-extrabold text-white tabular-nums flex items-center gap-1">
              {formatStars(totalRefEarned)}
              <StarGlyph className="w-4 h-4 text-[#f5b935]" />
            </p>
            <p className="text-xs text-[#8b95a5]">Заработано</p>
          </div>
        </div>
      </div>

      {/* Create Ref Code */}
      <div className="rounded-2xl bg-[#13171d] border border-white/[0.08] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Мои реф-коды</h2>
          <span className="text-xs text-[#8b95a5] tabular-nums">{refCodes.length} / 10</span>
        </div>
        <p className="text-xs text-[#8b95a5]">
          Создайте свой код — по нему будет отдельная статистика переходов и начислений.
        </p>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Ваш код (например, STREAM2027)"
          className="w-full h-11 rounded-xl bg-[#191f28] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#16d88e]/50"
        />
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Название (необязательно)"
          className="w-full h-11 rounded-xl bg-[#191f28] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#16d88e]/50"
        />
        <button
          type="button"
          onClick={() => {
            if (onCreateCode(code, label)) {
              setCode('');
              setLabel('');
            }
          }}
          className="w-full h-11 rounded-xl emerald-cta font-extrabold text-sm cursor-pointer"
        >
          Создать код
        </button>

        {refCodes.length > 0 && (
          <div className="space-y-2 pt-2">
            {refCodes.map((r) => (
              <div key={r.id} className="rounded-xl bg-[#191f28] border border-white/[0.06] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white font-mono-num">{r.code}</p>
                  <p className="text-xs text-[#8b95a5] truncate">
                    {r.label} · {r.referrals} реф. · +{formatStars(r.earned)} Stars
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSimulateInvite(r.id)}
                  className="h-9 px-3 rounded-lg bg-[#16d88e]/12 hover:bg-[#16d88e]/20 text-[#16d88e] text-xs font-bold shrink-0 cursor-pointer"
                >
                  +Тест реферала
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Standard Links */}
      <div className="rounded-2xl bg-[#13171d] border border-white/[0.08] p-5 space-y-3">
        <h2 className="text-base font-bold text-white">Стандартные ссылки</h2>
        {links.map((l) => (
          <div key={l.label} className="space-y-1">
            <p className="text-xs text-[#8b95a5]">{l.label}</p>
            <div className="h-11 rounded-xl bg-[#191f28] border border-white/[0.07] px-3.5 flex items-center justify-between gap-2">
              <span className="text-xs font-mono-num text-[#c3cbd7] truncate">{l.url}</span>
              <button
                type="button"
                onClick={() => copyText(l.url)}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#8b95a5] hover:text-white shrink-0 cursor-pointer"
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
