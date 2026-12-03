import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  Clock,
  Eye,
  EyeOff,
  MessageCircle,
  PackageCheck,
  Plus,
  Printer,
  Search,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLedgerStore } from '../store/useLedgerStore';
import { DispatchRecord, DispatchStatus } from '../types';
import {
  formatAED,
  formatDispatchWhatsApp,
  formatNumber,
  formatShortDate,
  getTodayISO,
} from '../utils/formatters';
import {
  CARD_INTERACTIVE,
  CARD_SURFACE,
  SPRING_CARD,
  SPRING_PILL,
  SPRING_TAP,
} from '../utils/motion';
import {
  getOrderStage,
  getOrderStageLabel,
  getOrderStageTextClass,
} from '../utils/orderStatus';

interface OrdersViewProps {
  onOpenBookOrder: (partyId?: string) => void;
  onOpenNewLoad: (partyId?: string) => void;
  onOpenPaymentForParty: (partyId?: string) => void;
  onPreviewDispatch: (d: DispatchRecord) => void;
}

type StageFilter = 'booked' | 'pending' | 'delivered' | 'all';

export const OrdersView: React.FC<OrdersViewProps> = ({
  onOpenBookOrder,
  onOpenNewLoad,
  onOpenPaymentForParty,
  onPreviewDispatch,
}) => {
  const { state, partySummaries, updateDispatchStatus, deleteDispatch, toggleShowPrices } =
    useLedgerStore();

  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [dayMode, setDayMode] = useState<'all' | 'today' | 'previous'>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayISO = getTodayISO();
  const showPrices = state.preferences.showPrices;

  const getPartyName = (id: string) =>
    state.parties.find((p) => p.id === id)?.name || 'Walk-in';

  const counts = useMemo(() => {
    const booked = state.dispatches.filter((d) => getOrderStage(d.status) === 'booked');
    const pending = state.dispatches.filter((d) => getOrderStage(d.status) === 'pending');
    const delivered = state.dispatches.filter((d) => getOrderStage(d.status) === 'delivered');

    return {
      bookedCount: booked.length,
      bookedPcs: booked.reduce((s, d) => s + d.totalPcs, 0),
      bookedBundles: booked.reduce((s, d) => s + d.totalBundles, 0),
      pendingCount: pending.length,
      pendingPcs: pending.reduce((s, d) => s + d.totalPcs, 0),
      deliveredCount: delivered.length,
      deliveredPcs: delivered.reduce((s, d) => s + d.totalPcs, 0),
      allCount: state.dispatches.length,
    };
  }, [state.dispatches]);

  const partiesWithBooked = useMemo(
    () => partySummaries.filter((p) => p.bookedCount > 0),
    [partySummaries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.dispatches.filter((d) => {
      if (stageFilter !== 'all' && getOrderStage(d.status) !== stageFilter) return false;
      if (dayMode === 'today' && d.date !== todayISO) return false;
      if (dayMode === 'previous' && d.date === todayISO) return false;
      if (!q) return true;
      const partyName = getPartyName(d.partyId).toLowerCase();
      const itemText = d.items.map((i) => i.label.toLowerCase()).join(' ');
      return (
        d.receiptNo.toLowerCase().includes(q) ||
        d.driverName.toLowerCase().includes(q) ||
        partyName.includes(q) ||
        itemText.includes(q)
      );
    });
  }, [state.dispatches, state.parties, stageFilter, dayMode, todayISO, search]);

  const handleCopy = async (d: DispatchRecord) => {
    try {
      await navigator.clipboard.writeText(formatDispatchWhatsApp(d, getPartyName(d.partyId)));
      setCopiedId(d.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Top 3 Stage Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <motion.button
          whileTap={SPRING_TAP}
          type="button"
          onClick={() => setStageFilter(stageFilter === 'booked' ? 'all' : 'booked')}
          className={`${CARD_INTERACTIVE} p-4 text-left ${
            stageFilter === 'booked' ? 'ring-2 ring-[#0F2942] dark:ring-amber-500' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-amber-700 dark:text-amber-400">
            <span>Booked Material</span>
            <BookmarkCheck className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
            {counts.bookedCount} {counts.bookedCount === 1 ? 'order' : 'orders'} ·{' '}
            {formatNumber(counts.bookedPcs)} pcs
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {partiesWithBooked.length} {partiesWithBooked.length === 1 ? 'party' : 'parties'} ·{' '}
            {formatNumber(counts.bookedBundles)} bdl reserved
          </div>
        </motion.button>

        <motion.button
          whileTap={SPRING_TAP}
          type="button"
          onClick={() => setStageFilter(stageFilter === 'pending' ? 'all' : 'pending')}
          className={`${CARD_INTERACTIVE} p-4 text-left ${
            stageFilter === 'pending' ? 'ring-2 ring-[#0F2942] dark:ring-amber-500' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-sky-700 dark:text-sky-400">
            <span>Pending Delivery</span>
            <Clock className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
            {counts.pendingCount} {counts.pendingCount === 1 ? 'load' : 'loads'} ·{' '}
            {formatNumber(counts.pendingPcs)} pcs
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Loading or on the truck
          </div>
        </motion.button>

        <motion.button
          whileTap={SPRING_TAP}
          type="button"
          onClick={() => setStageFilter(stageFilter === 'delivered' ? 'all' : 'delivered')}
          className={`${CARD_INTERACTIVE} p-4 text-left ${
            stageFilter === 'delivered' ? 'ring-2 ring-[#0F2942] dark:ring-amber-500' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <span>Delivered</span>
            <Truck className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
            {counts.deliveredCount} {counts.deliveredCount === 1 ? 'load' : 'loads'} ·{' '}
            {formatNumber(counts.deliveredPcs)} pcs
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Completed site deliveries
          </div>
        </motion.button>
      </div>

      {/* Unified Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 p-1 overflow-x-auto">
            {(
              [
                { id: 'all', label: `All (${counts.allCount})` },
                { id: 'booked', label: `Booked (${counts.bookedCount})` },
                { id: 'pending', label: `Pending (${counts.pendingCount})` },
                { id: 'delivered', label: `Delivered (${counts.deliveredCount})` },
              ] as { id: StageFilter; label: string }[]
            ).map((tab) => {
              const active = stageFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStageFilter(tab.id)}
                  className={`relative min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="orders-stage-pill"
                      transition={SPRING_PILL}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 p-1">
            {(
              [
                { id: 'all', label: 'All Days' },
                { id: 'today', label: 'Today' },
                { id: 'previous', label: 'Previous' },
              ] as const
            ).map((d) => {
              const active = dayMode === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDayMode(d.id)}
                  className={`relative min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={toggleShowPrices}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-2xs whitespace-nowrap"
          >
            {showPrices ? (
              <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{showPrices ? 'Prices On' : 'Prices Off'}</span>
          </motion.button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search party, item, driver..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => onOpenBookOrder()}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <BookmarkCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Book Maal</span>
          </motion.button>

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => onOpenNewLoad()}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Load</span>
          </motion.button>
        </div>
      </div>

      {/* Party Booked Summary Strip when Booked tab active */}
      {stageFilter === 'booked' && partiesWithBooked.length > 0 && (
        <div className={`${CARD_SURFACE} p-4 sm:p-5 space-y-2.5`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Booked Material by Party
            </h3>
            <span className="font-mono-num text-xs text-amber-700 dark:text-amber-400 font-semibold">
              {partiesWithBooked.length}{' '}
              {partiesWithBooked.length === 1 ? 'party' : 'parties'}
            </span>
          </div>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {partiesWithBooked.map((p) => (
              <div
                key={p.party.id}
                className="py-2.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {p.party.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {p.bookedItems
                      .map((i) =>
                        i.bundles > 0
                          ? `${i.bundles} bdl ${i.label} (${formatNumber(i.totalPcs)} pcs)`
                          : `${formatNumber(i.totalPcs)} pcs ${i.label}`
                      )
                      .join(' · ')}
                  </div>
                </div>
                <div className="font-mono-num text-xs font-bold text-slate-900 dark:text-white shrink-0">
                  {formatNumber(p.bookedPcs)} pcs
                  {showPrices && p.bookedAED > 0 ? ` · AED ${formatAED(p.bookedAED)}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className={`${CARD_SURFACE} p-10 text-center`}>
          <PackageCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            No orders found
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={() => onOpenBookOrder()}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <BookmarkCheck className="w-4 h-4 text-amber-600" />
              <span>Book Material</span>
            </motion.button>
            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={() => onOpenNewLoad()}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Load</span>
            </motion.button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((d, idx) => {
            const partyName = getPartyName(d.partyId);
            const stage = getOrderStage(d.status);
            const isConfirming = confirmDeleteId === d.id;
            const isToday = d.date === todayISO;

            return (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING_CARD, delay: Math.min(idx, 5) * 0.03 }}
                className={`${CARD_INTERACTIVE} p-4 sm:p-5 space-y-3`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                      <span>{partyName}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span className={`text-xs font-semibold ${getOrderStageTextClass(d.status)}`}>
                        {getOrderStageLabel(d.status)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span className="font-mono-num text-xs font-normal text-slate-500 dark:text-slate-400">
                        {d.receiptNo} · {isToday ? `Today (${formatShortDate(d.date)})` : formatShortDate(d.date)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Driver: {d.driverName} · {d.vehicleType}
                      {d.notes ? ` · ${d.notes}` : ''}
                    </div>

                    <div className="pt-1 space-y-0.5">
                      {d.items.map((item) => (
                        <div key={item.id} className="text-sm text-slate-700 dark:text-slate-300">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {item.label}
                          </span>{' '}
                          <span className="font-mono-num text-slate-600 dark:text-slate-400">
                            —{' '}
                            {item.bundles > 0
                              ? `${item.bundles} bdl (${formatNumber(item.totalPcs)} pcs)`
                              : `${formatNumber(item.totalPcs)} pcs`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-left sm:text-right font-mono-num shrink-0">
                    <div className="text-base font-bold text-slate-900 dark:text-white">
                      {formatNumber(d.totalPcs)} pcs
                    </div>
                    {showPrices && (
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {d.totalAmountAED > 0 ? `AED ${formatAED(d.totalAmountAED)}` : 'No price set'}
                      </div>
                    )}
                  </div>
                </div>

                {/* 1-Tap Progression & WhatsApp Share */}
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {stage === 'booked' && (
                      <>
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => updateDispatchStatus(d.id, 'Pending')}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white shadow-xs hover:bg-sky-700 whitespace-nowrap"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>Move to Pending</span>
                        </motion.button>
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => updateDispatchStatus(d.id, 'Delivered')}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Delivered</span>
                        </motion.button>
                      </>
                    )}

                    {stage === 'pending' && (
                      <>
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => updateDispatchStatus(d.id, 'Delivered')}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Delivered</span>
                        </motion.button>
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => updateDispatchStatus(d.id, 'Booked')}
                          className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          Back to Booked
                        </motion.button>
                      </>
                    )}

                    {stage === 'delivered' && (
                      <>
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => onOpenPaymentForParty(d.partyId)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-3 text-xs font-semibold text-white dark:text-slate-950 shadow-xs whitespace-nowrap"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>Take Cash</span>
                        </motion.button>
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() =>
                            updateDispatchStatus(
                              d.id,
                              (d.status === 'Invoiced' ? 'Delivered' : 'Invoiced') as DispatchStatus
                            )
                          }
                          className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          {d.status === 'Invoiced' ? 'Bill Done ✓' : 'Mark Bill Done'}
                        </motion.button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <motion.button
                      whileTap={SPRING_TAP}
                      type="button"
                      onClick={() => handleCopy(d)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 whitespace-nowrap"
                    >
                      {copiedId === d.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <MessageCircle className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === d.id ? 'Copied!' : 'WhatsApp'}</span>
                    </motion.button>

                    <motion.button
                      whileTap={SPRING_TAP}
                      type="button"
                      onClick={() => onPreviewDispatch(d)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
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
                            deleteDispatch(d.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                        >
                          Delete
                        </motion.button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <motion.button
                        whileTap={SPRING_TAP}
                        type="button"
                        onClick={() => setConfirmDeleteId(d.id)}
                        aria-label="Delete order"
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
  );
};
