import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PartyBalanceSummary, useLedgerStore } from '../store/useLedgerStore';
import { PaymentRecord } from '../types';
import {
  formatAED,
  formatNumber,
  formatPartyHisabWhatsApp,
  formatPaymentWhatsApp,
  formatShortDate,
  getTodayISO,
} from '../utils/formatters';
import {
  CARD_INTERACTIVE,
  CARD_SURFACE,
  SPRING_CARD,
  SPRING_PILL,
  SPRING_SHEET,
  SPRING_TAP,
} from '../utils/motion';
import { getOrderStageLabel, getOrderStageTextClass } from '../utils/orderStatus';

interface AccountsViewProps {
  onOpenPaymentModal: (partyId?: string) => void;
  onOpenBookOrder: (partyId?: string) => void;
  onPreviewPayment: (p: PaymentRecord) => void;
}

type AccountsMode = 'balances' | 'cash';
type BalanceFilter = 'all' | 'due' | 'paid' | 'booked';

export const AccountsView: React.FC<AccountsViewProps> = ({
  onOpenPaymentModal,
  onOpenBookOrder,
  onPreviewPayment,
}) => {
  const { state, partySummaries, handlerSummaries, addParty, deletePayment } = useLedgerStore();

  const [mode, setMode] = useState<AccountsMode>('balances');
  const [balanceFilter, setBalanceFilter] = useState<BalanceFilter>('all');
  const [dayMode, setDayMode] = useState<'all' | 'today' | 'previous'>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedPartyId, setExpandedPartyId] = useState<string | null>(null);
  const [confirmDeletePayId, setConfirmDeletePayId] = useState<string | null>(null);

  // Add Party sheet state
  const [showAddParty, setShowAddParty] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [notes, setNotes] = useState('');

  const todayISO = getTodayISO();
  const getPartyName = (id: string) =>
    state.parties.find((p) => p.id === id)?.name || 'Walk-in';

  const summary = useMemo(() => {
    const dueParties = partySummaries.filter((p) => p.netBalanceAED > 0);
    const settledParties = partySummaries.filter((p) => p.netBalanceAED <= 0);
    const bookedParties = partySummaries.filter((p) => p.bookedCount > 0);
    return {
      totalDueAED: dueParties.reduce((s, p) => s + p.netBalanceAED, 0),
      totalPaidAED: partySummaries.reduce((s, p) => s + p.paidAED, 0),
      dueCount: dueParties.length,
      paidCount: settledParties.length,
      bookedCount: bookedParties.length,
    };
  }, [partySummaries]);

  const filteredBalances = useMemo<PartyBalanceSummary[]>(() => {
    const q = search.trim().toLowerCase();
    return partySummaries
      .filter((s) => {
        if (balanceFilter === 'due' && s.netBalanceAED <= 0) return false;
        if (balanceFilter === 'paid' && s.netBalanceAED > 0) return false;
        if (balanceFilter === 'booked' && s.bookedCount === 0) return false;
        if (!q) return true;
        return (
          s.party.name.toLowerCase().includes(q) ||
          s.party.location.toLowerCase().includes(q) ||
          s.party.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.netBalanceAED - a.netBalanceAED || b.bookedPcs - a.bookedPcs);
  }, [partySummaries, balanceFilter, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.payments.filter((p) => {
      if (dayMode === 'today' && p.date !== todayISO) return false;
      if (dayMode === 'previous' && p.date === todayISO) return false;
      if (!q) return true;
      return (
        p.voucherNo.toLowerCase().includes(q) ||
        p.receivedBy.toLowerCase().includes(q) ||
        p.forwardedTo.toLowerCase().includes(q) ||
        getPartyName(p.partyId).toLowerCase().includes(q)
      );
    });
  }, [state.payments, state.parties, dayMode, todayISO, search]);

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleAddParty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addParty({
      name: name.trim(),
      phone: phone.trim(),
      location: location.trim(),
      openingBalanceAED: Number(openingBalance) || 0,
      notes: notes.trim(),
    });
    setName('');
    setPhone('');
    setLocation('');
    setOpeningBalance('0');
    setNotes('');
    setShowAddParty(false);
  };

  return (
    <div className="space-y-5">
      {/* Top 2 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <motion.button
          whileTap={SPRING_TAP}
          type="button"
          onClick={() => {
            setMode('balances');
            setBalanceFilter('due');
          }}
          className={`${CARD_INTERACTIVE} p-4 sm:p-5 text-left`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-rose-700 dark:text-rose-400">
            <span>Balance Remaining (Due)</span>
            <Clock className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-rose-700 dark:text-rose-400">
            AED {formatAED(summary.totalDueAED)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {summary.dueCount} {summary.dueCount === 1 ? 'party owes' : 'parties owe'} ·{' '}
            {summary.bookedCount} with booked material
          </div>
        </motion.button>

        <motion.button
          whileTap={SPRING_TAP}
          type="button"
          onClick={() => {
            setMode('balances');
            setBalanceFilter('paid');
          }}
          className={`${CARD_INTERACTIVE} p-4 sm:p-5 text-left`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <span>Total Cash Received</span>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            AED {formatAED(summary.totalPaidAED)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {summary.paidCount} {summary.paidCount === 1 ? 'party settled' : 'parties settled'} ·{' '}
            {state.payments.length} cash entries
          </div>
        </motion.button>
      </div>

      {/* Mode Switcher + Search + Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 p-1 self-start">
          {(
            [
              { id: 'balances', label: `Party Balances (${partySummaries.length})` },
              { id: 'cash', label: `Cash Received (${state.payments.length})` },
            ] as { id: AccountsMode; label: string }[]
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`relative min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="accounts-mode-pill"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                mode === 'balances' ? 'Search party name...' : 'Search Waqas, Amir, party...'
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {mode === 'balances' && (
            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={() => setShowAddParty(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Party</span>
            </motion.button>
          )}

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => onOpenPaymentModal()}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Wallet className="w-4 h-4" />
            <span>Add Cash</span>
          </motion.button>
        </div>
      </div>

      {mode === 'balances' ? (
        <div className="space-y-4">
          {/* Quick Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${partySummaries.length})` },
                { id: 'due', label: `Payment Due (${summary.dueCount})` },
                { id: 'paid', label: `Paid / Clear (${summary.paidCount})` },
                { id: 'booked', label: `Has Booked Maal (${summary.bookedCount})` },
              ] as { id: BalanceFilter; label: string }[]
            ).map((chip) => {
              const active = balanceFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setBalanceFilter(chip.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {filteredBalances.length === 0 ? (
            <div className={`${CARD_SURFACE} p-10 text-center`}>
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                No matching parties
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredBalances.map((s, idx) => {
                const isDue = s.netBalanceAED > 0;
                const isAdvance = s.netBalanceAED < 0;
                const isExpanded = expandedPartyId === s.party.id;
                const partyLoads = state.dispatches.filter((d) => d.partyId === s.party.id);
                const partyCash = state.payments.filter((p) => p.partyId === s.party.id);
                const hisabCopyId = `hisab-${s.party.id}`;

                return (
                  <motion.div
                    key={s.party.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_CARD, delay: Math.min(idx, 5) * 0.03 }}
                    className={`${CARD_INTERACTIVE} p-4 sm:p-5 space-y-4`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {s.party.name}
                          </h3>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              isDue
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {isDue ? (
                              <Clock className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isDue
                                ? 'Payment Due'
                                : isAdvance
                                  ? 'Advance Paid'
                                  : 'Paid / Clear'}
                            </span>
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {[s.party.location, s.party.phone].filter(Boolean).join(' · ') ||
                            'Active party'}
                          {s.lastPaymentDate && (
                            <>
                              {' · '}
                              Last paid AED {formatAED(s.lastPaymentAmountAED)} (
                              {formatShortDate(s.lastPaymentDate)} · {s.lastPaymentReceiver})
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              hisabCopyId,
                              formatPartyHisabWhatsApp({
                                partyName: s.party.name,
                                openingBalanceAED: s.party.openingBalanceAED,
                                dispatchedAED: s.dispatchedAED,
                                paidAED: s.paidAED,
                                netBalanceAED: s.netBalanceAED,
                                bookedBundles: s.bookedBundles,
                                bookedPcs: s.bookedPcs,
                                bookedAED: s.bookedAED,
                                bookedItems: s.bookedItems,
                                lastPaymentDate: s.lastPaymentDate,
                                lastPaymentAmountAED: s.lastPaymentAmountAED,
                              })
                            )
                          }
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 whitespace-nowrap"
                        >
                          {copiedId === hisabCopyId ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <MessageCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === hisabCopyId ? 'Copied!' : 'WhatsApp Hisab'}</span>
                        </motion.button>

                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => onOpenBookOrder(s.party.id)}
                          className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Book Maal</span>
                        </motion.button>

                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => onOpenPaymentModal(s.party.id)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-3 text-xs font-semibold text-white dark:text-slate-950 shadow-xs whitespace-nowrap"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>Take Cash</span>
                        </motion.button>

                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() =>
                            setExpandedPartyId(isExpanded ? null : s.party.id)
                          }
                          className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          {isExpanded ? 'Hide' : 'Ledger'}
                        </motion.button>
                      </div>
                    </div>

                    {/* 4-Column Account Breakdown */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                      <div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Booked Material
                        </div>
                        {s.bookedCount > 0 ? (
                          <>
                            <div className="mt-0.5 font-mono-num text-sm font-bold text-amber-700 dark:text-amber-400">
                              {s.bookedBundles > 0 ? `${formatNumber(s.bookedBundles)} bdl · ` : ''}
                              {formatNumber(s.bookedPcs)} pcs
                            </div>
                            <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                              {s.bookedItems
                                .map((i) => `${i.label} (${formatNumber(i.totalPcs)})`)
                                .join(', ')}
                            </div>
                          </>
                        ) : (
                          <div className="mt-0.5 text-sm font-medium text-slate-400 dark:text-slate-500">
                            None
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Total Billed
                        </div>
                        <div className="mt-0.5 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                          AED {formatAED(s.party.openingBalanceAED + s.dispatchedAED)}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                          {s.totalLoads} loads · {formatNumber(s.totalPcs)} pcs
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Cash Paid
                        </div>
                        <div className="mt-0.5 font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          AED {formatAED(s.paidAED)}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                          {partyCash.length} {partyCash.length === 1 ? 'receipt' : 'receipts'}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isAdvance ? 'Advance' : 'Remaining'}
                        </div>
                        <div
                          className={`mt-0.5 font-mono-num text-base font-bold ${
                            isDue
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          AED {formatAED(Math.abs(s.netBalanceAED))}
                        </div>
                        {s.bookedAED > 0 && (
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                            + AED {formatAED(s.bookedAED)} booked
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Expandable Ledger History */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={SPRING_CARD}
                          className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-700 dark:text-slate-300 mb-2">
                              Orders & Loads ({partyLoads.length})
                            </div>
                            {partyLoads.length === 0 ? (
                              <p className="text-slate-500">No loads yet.</p>
                            ) : (
                              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                                {partyLoads.map((d) => (
                                  <div
                                    key={d.id}
                                    className="p-2.5 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-medium text-slate-900 dark:text-white truncate">
                                        {d.receiptNo} ·{' '}
                                        <span className={getOrderStageTextClass(d.status)}>
                                          {getOrderStageLabel(d.status)}
                                        </span>
                                      </div>
                                      <div className="text-slate-500 font-mono-num">
                                        {formatShortDate(d.date)} · {formatNumber(d.totalPcs)} pcs
                                      </div>
                                    </div>
                                    <div className="font-mono-num font-semibold text-slate-900 dark:text-white shrink-0">
                                      {d.totalAmountAED > 0
                                        ? `AED ${formatAED(d.totalAmountAED)}`
                                        : '—'}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="font-semibold text-slate-700 dark:text-slate-300 mb-2">
                              Cash Received ({partyCash.length})
                            </div>
                            {partyCash.length === 0 ? (
                              <p className="text-slate-500">No cash received yet.</p>
                            ) : (
                              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                                {partyCash.map((p) => (
                                  <div
                                    key={p.id}
                                    className="p-2.5 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-medium text-slate-900 dark:text-white truncate">
                                        {p.voucherNo} · {p.receivedBy}
                                        {p.forwardedTo ? ` → ${p.forwardedTo}` : ''}
                                      </div>
                                      <div className="text-slate-500 font-mono-num">
                                        {formatShortDate(p.date)} · {p.method}
                                      </div>
                                    </div>
                                    <div className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                                      AED {formatAED(p.amountAED)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* CASH RECEIVED & HANDLER CUSTODY MODE */
        <div className="space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
              Who Has Cash Now
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {handlerSummaries.map((h, idx) => (
                <motion.div
                  key={h.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING_CARD, delay: Math.min(idx, 3) * 0.04 }}
                  className={`${CARD_INTERACTIVE} p-4`}
                >
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {h.name}
                  </div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                    AED {formatAED(h.netHeldAED)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                    Got {formatAED(h.receivedAED + h.receivedViaHandoffAED)} · Gave out{' '}
                    {formatAED(h.forwardedOutAED)}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 p-1">
            {(
              [
                { id: 'all', label: 'All Saved' },
                { id: 'today', label: 'Today' },
                { id: 'previous', label: 'Previous Days' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDayMode(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  dayMode === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredPayments.length === 0 ? (
            <div className={`${CARD_SURFACE} p-10 text-center`}>
              <Wallet className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                No cash entries found
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPayments.map((p, idx) => {
                const partyName = getPartyName(p.partyId);
                const isConfirming = confirmDeletePayId === p.id;
                const isToday = p.date === todayISO;

                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING_CARD, delay: Math.min(idx, 5) * 0.03 }}
                    className={`${CARD_INTERACTIVE} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                        <span>{partyName}</span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="font-normal text-slate-600 dark:text-slate-300">
                          {p.method}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="font-mono-num text-xs font-normal text-slate-500 dark:text-slate-400">
                          {p.voucherNo} · {isToday ? `Today (${formatShortDate(p.date)})` : formatShortDate(p.date)}
                        </span>
                      </div>
                      <div className="text-sm text-slate-700 dark:text-slate-300">
                        Got by <strong>{p.receivedBy}</strong>
                        {p.forwardedTo ? (
                          <span>
                            {' '}
                            → Given to <strong>{p.forwardedTo}</strong>
                          </span>
                        ) : null}
                        {p.notes ? ` · ${p.notes}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <div className="font-mono-num text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        AED {formatAED(p.amountAED)}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() =>
                            handleCopyText(p.id, formatPaymentWhatsApp(p, partyName))
                          }
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap"
                        >
                          {copiedId === p.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <MessageCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === p.id ? 'Copied!' : 'WhatsApp'}</span>
                        </motion.button>

                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => onPreviewPayment(p)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </motion.button>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <motion.button
                              whileTap={SPRING_TAP}
                              type="button"
                              onClick={() => {
                                deletePayment(p.id);
                                setConfirmDeletePayId(null);
                              }}
                              className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                            >
                              Delete
                            </motion.button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePayId(null)}
                              className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <motion.button
                            whileTap={SPRING_TAP}
                            type="button"
                            onClick={() => setConfirmDeletePayId(p.id)}
                            aria-label="Delete cash entry"
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Party Slide-Up Sheet */}
      <AnimatePresence>
        {showAddParty && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAddParty(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.97 }}
              transition={SPRING_SHEET}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2E] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Add New Party
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddParty(false)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleAddParty} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Party Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Al Noor Contracting"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="05x xxx xxxx"
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Old Balance (AED)
                    </label>
                    <input
                      type="number"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-num"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Site / City
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Sharjah / Dubai / Ajman"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="button"
                    onClick={() => setShowAddParty(false)}
                    className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#0F2942] dark:bg-amber-500 text-sm font-semibold text-white dark:text-slate-950"
                  >
                    Save Party
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
