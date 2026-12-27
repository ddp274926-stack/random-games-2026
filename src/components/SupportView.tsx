import {AnimatePresence, motion} from 'framer-motion';
import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  ChevronDown,
  LifeBuoy,
  MessageSquarePlus,
  Search,
  Send,
} from 'lucide-react';
import {SUPPORT_CATEGORIES, SUPPORT_FAQ} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {
  SupportCategory,
  SupportStatus,
  SupportTicket,
  Transaction,
} from '../types/app';
import {StarGlyph} from './GiftIcon';

interface SupportViewProps {
  tickets: SupportTicket[];
  userHandle: string;
  transactions: Transaction[];
  prelinkedTxId: string | null;
  onClearPrelinkedTx: () => void;
  onCreateTicket: (payload: {
    subject: string;
    category: SupportCategory;
    message: string;
    linkedTxId?: string;
  }) => string;
  onSendMessage: (ticketId: string, text: string, asAgent: boolean) => void;
  onMarkRead: (ticketId: string, asAgent: boolean) => void;
  onRefresh?: () => void;
}

const STATUS_META: Record<SupportStatus, {label: string; cls: string}> = {
  open: {label: 'Открыт', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/30'},
  in_progress: {label: 'В работе', cls: 'bg-sky-500/15 text-sky-300 border-sky-400/30'},
  resolved: {label: 'Решён', cls: 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/30'},
};

const CAT_LABEL: Record<SupportCategory, string> = Object.fromEntries(
  SUPPORT_CATEGORIES.map((c) => [c.id, c.label])
) as Record<SupportCategory, string>;

export function SupportView({
  tickets,
  userHandle,
  transactions,
  prelinkedTxId,
  onClearPrelinkedTx,
  onCreateTicket,
  onSendMessage,
  onMarkRead,
  onRefresh,
}: SupportViewProps) {
  const myTickets = useMemo(
    () => tickets.filter((t) => t.userHandle === userHandle),
    [tickets, userHandle]
  );

  const [subTab, setSubTab] = useState<'tickets' | 'faq'>('tickets');
  const [selectedId, setSelectedId] = useState<string | null>(myTickets[0]?.id ?? null);
  const [creating, setCreating] = useState(Boolean(prelinkedTxId));
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [draft, setDraft] = useState('');

  const [subject, setSubject] = useState(prelinkedTxId ? `Вопрос по операции ${prelinkedTxId}` : '');
  const [category, setCategory] = useState<SupportCategory>(prelinkedTxId ? 'balance' : 'games');
  const [linkedTxId, setLinkedTxId] = useState(prelinkedTxId || '');
  const [body, setBody] = useState('');

  useEffect(() => {
    if (prelinkedTxId) {
      setSubTab('tickets');
      setCreating(true);
      setLinkedTxId(prelinkedTxId);
      setSubject(`Вопрос по операции ${prelinkedTxId}`);
      setCategory('balance');
    }
  }, [prelinkedTxId]);

  const activeTicket = useMemo(
    () => myTickets.find((t) => t.id === selectedId) || null,
    [myTickets, selectedId]
  );

  useEffect(() => {
    if (activeTicket) {
      onMarkRead(activeTicket.id, false);
    }
  }, [activeTicket?.id, onMarkRead]);

  useEffect(() => {
    if (!onRefresh) return;
    onRefresh();
    const timer = window.setInterval(() => onRefresh(), 4000);
    return () => window.clearInterval(timer);
  }, [onRefresh]);

  const filteredFaq = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return SUPPORT_FAQ;
    return SUPPORT_FAQ.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  const submitNewTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    const id = onCreateTicket({
      subject,
      category,
      message: body,
      linkedTxId: linkedTxId || undefined,
    });
    setSubject('');
    setBody('');
    setLinkedTxId('');
    onClearPrelinkedTx();
    setCreating(false);
    setSelectedId(id);
  };

  const handleSend = () => {
    if (!activeTicket || !draft.trim()) return;
    onSendMessage(activeTicket.id, draft, false);
    setDraft('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-[#19f0a4]" />
            Служба поддержки
          </h1>
          <p className="text-xs text-[#8b9a9e] mt-0.5">
            Обработка обращений ведётся командой в админ-панели · средний ответ 2–5 мин
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-2xl bg-[#101618] border border-white/[0.08] self-start">
          {(
            [
              {id: 'tickets', label: 'Мои обращения'},
              {id: 'faq', label: 'FAQ'},
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`relative h-9 px-4 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                  active ? 'text-white' : 'text-[#8b9a9e] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="supportSubPill"
                    transition={{type: 'spring', stiffness: 420, damping: 32}}
                    className="absolute inset-0 rounded-xl bg-white/12"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'faq' ? (
        <div className="space-y-3 max-w-3xl">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8b9a9e] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Поиск: оборот, Stars, Орбита, кейсы..."
              className="w-full h-11 rounded-2xl bg-[#101618] border border-white/[0.08] pl-10 pr-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
            />
          </div>

          <div className="rounded-3xl bg-[#101618] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
            {filteredFaq.map((item, idx) => {
              const expanded = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(expanded ? null : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] cursor-pointer"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-[#19f0a4]">{item.category}</p>
                      <p className="text-sm font-bold text-white mt-0.5">{item.q}</p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#8b9a9e] shrink-0 transition-transform duration-200 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        initial={{opacity: 0, height: 0}}
                        animate={{opacity: 1, height: 'auto'}}
                        exit={{opacity: 0, height: 0}}
                        transition={{duration: 0.22}}
                        className="overflow-hidden"
                      >
                        <p className="px-4 pb-4 text-sm text-[#b5c2c5] leading-relaxed">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className={`lg:col-span-5 rounded-3xl bg-[#101618] border border-white/[0.07] p-3.5 space-y-3 ${activeTicket || creating ? 'hidden lg:block' : 'block'}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#8b9a9e]">История тикетов ({myTickets.length})</span>
              <motion.button
                type="button"
                whileTap={{scale: 0.94}}
                onClick={() => {
                  setCreating(true);
                  setSelectedId(null);
                }}
                className="btn-shimmer h-8 px-3 rounded-xl emerald-cta text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Новый</span>
              </motion.button>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-0.5">
              {myTickets.map((t) => {
                const selected = t.id === selectedId && !creating;
                const st = STATUS_META[t.status];
                const last = t.messages[t.messages.length - 1];
                return (
                  <motion.button
                    key={t.id}
                    type="button"
                    whileTap={{scale: 0.985}}
                    onClick={() => {
                      setCreating(false);
                      setSelectedId(t.id);
                    }}
                    className={`w-full rounded-2xl p-3 text-left border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#19f0a4]/10 border-[#19f0a4]/35'
                        : 'bg-[#161e21] hover:bg-[#1e282d] border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-num text-[#8b9a9e]">{t.id}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white mt-1 truncate">{t.subject}</p>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className="text-xs text-[#8b9a9e] truncate">{last?.text || 'Нет сообщений'}</p>
                      {t.unreadByUser > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#19f0a4] text-[#041911] text-[10px] font-extrabold flex items-center justify-center shrink-0">
                          {t.unreadByUser}
                        </span>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className={`lg:col-span-7 rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 flex flex-col min-h-[440px] ${!activeTicket && !creating ? 'hidden lg:flex' : 'flex'}`}>
            {creating ? (
              <form onSubmit={submitNewTicket} className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCreating(false);
                        setSelectedId(myTickets[0]?.id ?? null);
                      }}
                      className="lg:hidden w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center text-white cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <h2 className="text-base font-extrabold text-white">Новое обращение</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCreating(false);
                      onClearPrelinkedTx();
                    }}
                    className="text-xs text-[#8b9a9e] hover:text-white cursor-pointer"
                  >
                    Отмена
                  </button>
                </div>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportCategory)}
                  className="w-full h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                >
                  {SUPPORT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#101618]">
                      {c.label}
                    </option>
                  ))}
                </select>

                <input
                  required
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Тема обращения"
                  className="w-full h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                />

                <select
                  value={linkedTxId}
                  onChange={(e) => setLinkedTxId(e.target.value)}
                  className="w-full h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                >
                  <option value="" className="bg-[#101618]">Без привязки к операции</option>
                  {transactions.slice(0, 12).map((tx) => (
                    <option key={tx.id} value={tx.id} className="bg-[#101618]">
                      {tx.id} · {tx.title} ({tx.amount > 0 ? '+' : ''}{formatStars(tx.amount)} Stars)
                    </option>
                  ))}
                </select>

                <textarea
                  required
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Опишите ваш вопрос подробно..."
                  className="w-full rounded-2xl bg-[#161e21] border border-white/[0.08] p-3.5 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50 resize-none"
                />

                <button type="submit" className="btn-shimmer w-full h-12 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer">
                  Отправить обращение
                </button>
              </form>
            ) : activeTicket ? (
              <>
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/[0.07]">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="lg:hidden w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center text-white shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs text-[#8b9a9e]">
                        {activeTicket.id} · {CAT_LABEL[activeTicket.category]}
                        {activeTicket.linkedTxId ? ` · ${activeTicket.linkedTxId}` : ''}
                      </p>
                      <h2 className="text-base font-extrabold text-white truncate">{activeTicket.subject}</h2>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full border text-[11px] font-bold shrink-0 ${STATUS_META[activeTicket.status].cls}`}>
                    {STATUS_META[activeTicket.status].label}
                  </span>
                </div>

                <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[340px] pr-1">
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
                    const mine = msg.sender === 'user';
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{opacity: 0, y: 8, scale: 0.98}}
                        animate={{opacity: 1, y: 0, scale: 1}}
                        className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[10px] text-[#8b9a9e] mb-1 px-1">
                          {msg.authorName} ·{' '}
                          {new Date(msg.createdAt).toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            msg.bonusAmount
                              ? 'bg-amber-500/20 border border-amber-400/35 text-amber-100'
                              : mine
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
                      </motion.div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-white/[0.07] flex items-center gap-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSend();
                    }}
                    placeholder="Написать сообщение..."
                    className="flex-1 h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
                  />
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.92}}
                    onClick={handleSend}
                    className="w-11 h-11 rounded-2xl emerald-cta flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Отправить сообщение"
                  >
                    <Send className="w-4 h-4" />
                  </motion.button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
                <LifeBuoy className="w-10 h-10 text-[#19f0a4]/60 mb-3" />
                <p className="text-base font-bold text-white">Создайте обращение</p>
                <p className="text-xs text-[#8b9a9e] mt-1 max-w-xs">
                  Все новые обращения попадают напрямую в раздел «Поддержка» внутри админ-панели.
                </p>
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="mt-4 h-11 px-5 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer"
                >
                  Создать тикет
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
