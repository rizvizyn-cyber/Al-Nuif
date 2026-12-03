import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLedgerStore } from '../store/useLedgerStore';
import { PaymentMethod } from '../types';
import { formatAED, getTodayISO } from '../utils/formatters';
import { SPRING_CARD, SPRING_SHEET, SPRING_TAP } from '../utils/motion';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPartyId?: string;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  initialPartyId,
}) => {
  const { state, partySummaries, addPayment } = useLedgerStore();

  const [date, setDate] = useState(getTodayISO());
  const [partyId, setPartyId] = useState(state.parties[0]?.id || '');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (initialPartyId) {
      setPartyId(initialPartyId);
    }
  }, [isOpen, initialPartyId]);

  const selectedPartySummary = partySummaries.find((s) => s.party.id === partyId);
  const [amountAED, setAmountAED] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [receivedBy, setReceivedBy] = useState(state.knownHandlers[0] || 'Amir Shahzad');
  const [showCustomReceiver, setShowCustomReceiver] = useState(false);

  const [forwardedTo, setForwardedTo] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const addPresetAmount = (delta: number) => {
    const current = Number(amountAED) || 0;
    setAmountAED(String(current + delta));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedAmount = Number(amountAED);
    if (!partyId) {
      setErrorMsg('Please tap a party.');
      return;
    }
    if (!receivedBy.trim()) {
      setErrorMsg('Please tap who got the cash.');
      return;
    }
    if (!parsedAmount || parsedAmount <= 0) {
      setErrorMsg('Please enter or tap an amount in AED.');
      return;
    }

    addPayment({
      date,
      partyId,
      amountAED: parsedAmount,
      method,
      receivedBy: receivedBy.trim(),
      forwardedTo: forwardedTo.trim(),
      referenceNo: referenceNo.trim(),
      notes,
    });

    setAmountAED('');
    setForwardedTo('');
    setReferenceNo('');
    setNotes('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.97 }}
            transition={SPRING_SHEET}
            className="w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2E] shadow-2xl"
          >
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />

            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Quick Add Cash
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tap Party, Who Got Cash & Amount
                </p>
              </div>
              <motion.button
                whileTap={SPRING_TAP}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {errorMsg && (
                <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
                  {errorMsg}
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  1. Cash From Which Party?
                </div>
                <div className="flex flex-wrap gap-2">
                  {state.parties.map((p) => {
                    const active = partyId === p.id;
                    return (
                      <motion.button
                        whileTap={SPRING_TAP}
                        key={p.id}
                        type="button"
                        onClick={() => setPartyId(p.id)}
                        className={`min-h-[44px] px-4 rounded-xl text-sm font-medium border transition-colors ${
                          active
                            ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs'
                        }`}
                      >
                        {p.name}
                      </motion.button>
                    );
                  })}
                </div>
                {selectedPartySummary && (
                  <div className="mt-2 text-xs text-slate-600 dark:text-slate-300 font-mono-num">
                    {selectedPartySummary.netBalanceAED > 0 ? (
                      <span className="text-rose-700 dark:text-rose-400 font-semibold">
                        Balance Due: AED {formatAED(selectedPartySummary.netBalanceAED)}
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Paid / Clear (AED {formatAED(Math.abs(selectedPartySummary.netBalanceAED))})
                      </span>
                    )}
                    {selectedPartySummary.bookedAED > 0 && (
                      <span> · Booked: AED {formatAED(selectedPartySummary.bookedAED)}</span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  2. Who Got the Cash?
                </div>
                <div className="flex flex-wrap gap-2">
                  {state.knownHandlers.map((h) => {
                    const active = !showCustomReceiver && receivedBy === h;
                    return (
                      <motion.button
                        whileTap={SPRING_TAP}
                        key={h}
                        type="button"
                        onClick={() => {
                          setShowCustomReceiver(false);
                          setReceivedBy(h);
                        }}
                        className={`min-h-[44px] px-4 rounded-xl text-sm font-medium border transition-colors ${
                          active
                            ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs'
                        }`}
                      >
                        {h}
                      </motion.button>
                    );
                  })}
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="button"
                    onClick={() => {
                      setShowCustomReceiver(true);
                      setReceivedBy('');
                    }}
                    className={`min-h-[44px] px-3.5 rounded-xl text-sm font-medium border transition-colors ${
                      showCustomReceiver
                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-400'
                        : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-dashed border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    + Other Person
                  </motion.button>
                </div>
                {showCustomReceiver && (
                  <input
                    type="text"
                    value={receivedBy}
                    onChange={(e) => setReceivedBy(e.target.value)}
                    placeholder="Write person name..."
                    className="mt-2.5 w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    3. Amount (AED)
                  </span>
                  {amountAED && (
                    <button
                      type="button"
                      onClick={() => setAmountAED('')}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={amountAED}
                  onChange={(e) => setAmountAED(e.target.value)}
                  placeholder="e.g. 85000"
                  className="w-full min-h-[52px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-xl font-mono-num font-bold text-slate-900 dark:text-white"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[5000, 10000, 25000, 50000, 100000].map((val) => (
                    <motion.button
                      whileTap={SPRING_TAP}
                      key={val}
                      type="button"
                      onClick={() => addPresetAmount(val)}
                      className="min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-2xs"
                    >
                      +{val.toLocaleString()}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowMoreOptions((v) => !v)}
                  className="w-full min-h-[42px] flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-4 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <span>Optional: Given To (e.g. Sharoo), Bank / Hawala, Date</span>
                  {showMoreOptions ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                <AnimatePresence>
                  {showMoreOptions && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={SPRING_CARD}
                      className="mt-3 space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4"
                    >
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5">
                          Given To (if handed over)
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {state.knownHandlers
                            .filter((h) => h !== receivedBy)
                            .map((h) => (
                              <motion.button
                                whileTap={SPRING_TAP}
                                key={h}
                                type="button"
                                onClick={() => setForwardedTo(forwardedTo === h ? '' : h)}
                                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border ${
                                  forwardedTo === h
                                    ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {h}
                              </motion.button>
                            ))}
                        </div>
                        <input
                          type="text"
                          value={forwardedTo}
                          onChange={(e) => setForwardedTo(e.target.value)}
                          placeholder="Or write name..."
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                            Payment Type
                          </label>
                          <select
                            value={method}
                            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm"
                          >
                            <option value="Cash">Cash</option>
                            <option value="Bank / Hawala">Bank / Hawala</option>
                            <option value="Cheque">Cheque</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                            Date
                          </label>
                          <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={referenceNo}
                          onChange={(e) => setReferenceNo(e.target.value)}
                          placeholder="Hawala / slip no. (optional)"
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-num"
                        />
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Note (optional)"
                          className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </form>

            <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-3.5 flex items-center justify-end gap-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl">
              <motion.button
                whileTap={SPRING_TAP}
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </motion.button>
              <motion.button
                whileTap={SPRING_TAP}
                type="button"
                onClick={handleSubmit}
                className="min-h-[44px] px-6 rounded-xl bg-[#0F2942] dark:bg-amber-500 text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-95"
              >
                Save Cash
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
