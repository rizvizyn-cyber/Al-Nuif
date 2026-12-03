import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Copy,
  Package,
  Printer,
  Truck,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLedgerStore } from '../store/useLedgerStore';
import { AppTab, DispatchRecord, PaymentRecord } from '../types';
import {
  formatAED,
  formatDispatchWhatsApp,
  formatNumber,
  formatPaymentWhatsApp,
  formatReadableDate,
  formatShortDate,
  getTodayISO,
} from '../utils/formatters';
import {
  CARD_INTERACTIVE,
  CARD_SURFACE,
  SPRING_CARD,
  SPRING_TAP,
} from '../utils/motion';

interface OverviewViewProps {
  onOpenDispatchModal: () => void;
  onOpenPaymentModal: () => void;
  onNavigate: (tab: AppTab) => void;
  onPreviewDispatch: (d: DispatchRecord) => void;
  onPreviewPayment: (p: PaymentRecord) => void;
}

type DayEntry =
  | { kind: 'dispatch'; sortKey: string; record: DispatchRecord }
  | { kind: 'payment'; sortKey: string; record: PaymentRecord };

export const OverviewView: React.FC<OverviewViewProps> = ({
  onOpenDispatchModal,
  onOpenPaymentModal,
  onNavigate,
  onPreviewDispatch,
  onPreviewPayment,
}) => {
  const { state, partySummaries } = useLedgerStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const todayISO = getTodayISO();
  const showPrices = state.preferences.showPrices;

  const metrics = useMemo(() => {
    const todayDispatches = state.dispatches.filter((d) => d.date === todayISO);
    const todayPayments = state.payments.filter((p) => p.date === todayISO);
    const todayPcs = todayDispatches.reduce((s, d) => s + d.totalPcs, 0);
    const todayCash = todayPayments.reduce((s, p) => s + p.amountAED, 0);

    const allPcs = state.dispatches.reduce((s, d) => s + d.totalPcs, 0);
    const allCash = state.payments.reduce((s, p) => s + p.amountAED, 0);
    const totalBalanceLeft = partySummaries.reduce((s, p) => s + p.netBalanceAED, 0);

    return {
      todayPcs,
      todayLoads: todayDispatches.length,
      todayCash,
      allPcs,
      allCash,
      totalBalanceLeft,
    };
  }, [state.dispatches, state.payments, partySummaries, todayISO]);

  const { todayEntries, previousDays } = useMemo(() => {
    const allEntries: (DayEntry & { date: string })[] = [
      ...state.dispatches.map((d) => ({
        kind: 'dispatch' as const,
        date: d.date,
        sortKey: `${d.date}T${d.createdAt.slice(11)}`,
        record: d,
      })),
      ...state.payments.map((p) => ({
        kind: 'payment' as const,
        date: p.date,
        sortKey: `${p.date}T${p.createdAt.slice(11)}`,
        record: p,
      })),
    ];

    allEntries.sort((a, b) => b.sortKey.localeCompare(a.sortKey));

    const todayList: DayEntry[] = [];
    const groupedMap = new Map<string, DayEntry[]>();

    for (const item of allEntries) {
      if (item.date === todayISO) {
        todayList.push(item);
      } else {
        const list = groupedMap.get(item.date) || [];
        list.push(item);
        groupedMap.set(item.date, list);
      }
    }

    const prevGroups = Array.from(groupedMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, entries]) => ({ date, entries }));

    return { todayEntries: todayList, previousDays: prevGroups };
  }, [state.dispatches, state.payments, todayISO]);

  const getPartyName = (partyId: string) =>
    state.parties.find((p) => p.id === partyId)?.name || 'Walk-in';

  const handleCopyItem = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const renderEntryRow = (entry: DayEntry) => {
    if (entry.kind === 'dispatch') {
      const d = entry.record;
      const partyName = getPartyName(d.partyId);
      const summaryText = d.items
        .map((i) =>
          i.bundles > 0
            ? `${i.bundles} bdl ${i.label} (${formatNumber(i.totalPcs)} pcs)`
            : `${formatNumber(i.totalPcs)} pcs ${i.label}`
        )
        .join(' · ');

      return (
        <div
          key={d.id}
          className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/25 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="mt-0.5 h-10 w-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                <span>{partyName}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="font-normal text-slate-600 dark:text-slate-300">
                  {d.driverName}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">{summaryText}</p>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                <span>{d.receiptNo}</span>
                <span aria-hidden="true">·</span>
                <span>{formatShortDate(d.date)}</span>
                {showPrices && d.totalAmountAED > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      AED {formatAED(d.totalAmountAED)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={() => handleCopyItem(d.id, formatDispatchWhatsApp(d, partyName))}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {copiedId === d.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === d.id ? 'Copied' : 'Copy'}</span>
            </motion.button>
            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={() => onPreviewDispatch(d)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Slip</span>
            </motion.button>
          </div>
        </div>
      );
    }

    const p = entry.record;
    const partyName = getPartyName(p.partyId);
    return (
      <div
        key={p.id}
        className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/25 transition-colors"
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 h-10 w-10 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              <span className="font-mono-num text-emerald-700 dark:text-emerald-400">
                AED {formatAED(p.amountAED)}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>{partyName}</span>
            </div>
            <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
              Got by <strong>{p.receivedBy}</strong>
              {p.forwardedTo ? ` → Given to ${p.forwardedTo}` : ''}
            </p>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
              <span>{p.voucherNo}</span>
              <span aria-hidden="true">·</span>
              <span>{formatShortDate(p.date)}</span>
              <span aria-hidden="true">·</span>
              <span>{p.method}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => handleCopyItem(p.id, formatPaymentWhatsApp(p, partyName))}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {copiedId === p.id ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedId === p.id ? 'Copied' : 'Copy'}</span>
          </motion.button>
          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => onPreviewPayment(p)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Slip</span>
          </motion.button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Big Elevated Quick Action Box */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_CARD}
        className={`${CARD_SURFACE} p-5 sm:p-6 space-y-4`}
      >
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
            <Calendar className="w-3.5 h-3.5" />
            <span>Today: {formatReadableDate(todayISO)}</span>
          </div>
          <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Al Nouf Record Book
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={onOpenDispatchModal}
            className="min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-5 py-3 text-sm sm:text-base font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-95 transition-opacity"
          >
            <Truck className="w-5 h-5" />
            <span>+ Add New Load</span>
          </motion.button>
          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={onOpenPaymentModal}
            className="min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm sm:text-base font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-colors"
          >
            <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>+ Add Cash Received</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Elevated 2-Box Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_CARD, delay: 0.04 }}
          className={`${CARD_INTERACTIVE} p-5 flex items-center justify-between gap-4`}
        >
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Today&apos;s Material Sent
            </div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
              {formatNumber(metrics.todayPcs)} pcs
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
              {metrics.todayLoads} loads today · {formatNumber(metrics.allPcs)} pcs all days
            </div>
          </div>
          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => onNavigate('orders')}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
          >
            All Orders
          </motion.button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_CARD, delay: 0.08 }}
          className={`${CARD_INTERACTIVE} p-5 flex items-center justify-between gap-4`}
        >
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Cash Received
            </div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              AED {formatAED(metrics.allCash)}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
              {showPrices
                ? `Party balance left: AED ${formatAED(metrics.totalBalanceLeft)}`
                : `Today's cash: AED ${formatAED(metrics.todayCash)}`}
            </div>
          </div>
          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => onNavigate('accounts')}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
          >
            Accounts
          </motion.button>
        </motion.div>
      </div>

      {/* SECTION 1: TODAY'S SAVED DATA */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_CARD, delay: 0.12 }}
        className={`${CARD_SURFACE} overflow-hidden`}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 px-5 py-4 bg-slate-50/70 dark:bg-slate-900/40">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Today&apos;s Saved Data ({formatShortDate(todayISO)})
          </h2>
          <span className="font-mono-num text-xs font-medium text-slate-500 dark:text-slate-400">
            {todayEntries.length} {todayEntries.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {todayEntries.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              No entries added today yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tap &quot;+ Add New Load&quot; or &quot;+ Add Cash Received&quot; above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {todayEntries.map((entry) => renderEntryRow(entry))}
          </div>
        )}
      </motion.div>

      {/* SECTION 2: PREVIOUS DAYS SAVED DATA */}
      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Previous Days Saved Data
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Saved automatically on this phone in Local Storage
          </p>
        </div>

        {previousDays.length === 0 ? (
          <div className={`${CARD_SURFACE} p-6 text-center text-xs text-slate-500 dark:text-slate-400`}>
            No previous days saved yet.
          </div>
        ) : (
          previousDays.map((group, idx) => {
            const dayPcs = group.entries.reduce(
              (s, e) => (e.kind === 'dispatch' ? s + e.record.totalPcs : s),
              0
            );
            const dayCash = group.entries.reduce(
              (s, e) => (e.kind === 'payment' ? s + e.record.amountAED : s),
              0
            );

            return (
              <motion.div
                key={group.date}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING_CARD, delay: Math.min(idx, 4) * 0.04 }}
                className={`${CARD_SURFACE} overflow-hidden`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 px-5 py-3 bg-slate-50/70 dark:bg-slate-900/40">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {formatReadableDate(group.date)}
                  </div>
                  <div className="text-xs font-mono-num text-slate-600 dark:text-slate-400">
                    {dayPcs > 0 && <span>{formatNumber(dayPcs)} pcs</span>}
                    {dayPcs > 0 && dayCash > 0 && <span> · </span>}
                    {dayCash > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        AED {formatAED(dayCash)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {group.entries.map((entry) => renderEntryRow(entry))}
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};
