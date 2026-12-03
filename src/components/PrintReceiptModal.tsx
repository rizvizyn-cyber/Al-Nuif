import React, { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLedgerStore } from '../store/useLedgerStore';
import { DispatchRecord, PaymentRecord } from '../types';
import {
  formatAED,
  formatDispatchWhatsApp,
  formatNumber,
  formatPaymentWhatsApp,
  formatShortDate,
} from '../utils/formatters';
import { SPRING_SHEET, SPRING_TAP } from '../utils/motion';

interface PrintReceiptModalProps {
  dispatch?: DispatchRecord | null;
  payment?: PaymentRecord | null;
  onClose: () => void;
}

export const PrintReceiptModal: React.FC<PrintReceiptModalProps> = ({
  dispatch,
  payment,
  onClose,
}) => {
  const { state } = useLedgerStore();
  const [copied, setCopied] = useState(false);

  const isOpen = Boolean(dispatch || payment);
  const partyId = dispatch ? dispatch.partyId : payment?.partyId || '';
  const party = state.parties.find((p) => p.id === partyId);
  const partyName = party?.name || 'Walk-in Party';

  const handleCopyWhatsApp = async () => {
    if (!dispatch && !payment) return;
    const text = dispatch
      ? formatDispatchWhatsApp(dispatch, partyName)
      : formatPaymentWhatsApp(payment!, partyName);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handlePrint = () => {
    window.print();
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto print-container"
        >
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={SPRING_SHEET}
            className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 shadow-2xl overflow-hidden print-container my-auto"
          >
            <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {dispatch
                    ? `Load Slip · ${dispatch.receiptNo}`
                    : `Cash Receipt · ${payment!.voucherNo}`}
                </h2>
                <p className="text-xs text-slate-500">Print / Save PDF or copy for WhatsApp</p>
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={SPRING_TAP}
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors min-h-[40px] whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy WhatsApp'}</span>
                </motion.button>
                <motion.button
                  whileTap={SPRING_TAP}
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-medium text-white hover:bg-[#173a5c] transition-colors min-h-[40px] whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </motion.button>
                <motion.button
                  whileTap={SPRING_TAP}
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 transition-colors"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>
            </div>

            <div className="p-6 sm:p-8 bg-white text-slate-900">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-slate-900 pb-5">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-[#0F2942]">
                    {state.businessProfile.companyName}
                  </h1>
                  <p className="mt-1 text-xs text-slate-600">{state.businessProfile.subtitle}</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {state.businessProfile.address} · Tel: {state.businessProfile.phone}
                  </p>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    {dispatch
                      ? dispatch.status === 'Booked'
                        ? 'Material Booking Slip'
                        : 'Load Delivery Slip'
                      : 'Cash Receipt Slip'}
                  </div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-slate-900">
                    {dispatch ? dispatch.receiptNo : payment!.voucherNo}
                  </div>
                  <div className="text-xs text-slate-600 font-mono-num">
                    Date: {formatShortDate(dispatch ? dispatch.date : payment!.date)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-b border-slate-200 text-sm">
                <div>
                  <div className="text-xs font-medium text-slate-500">Party Name</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{partyName}</div>
                  {party?.location && (
                    <div className="text-xs text-slate-600">{party.location}</div>
                  )}
                  {party?.phone && (
                    <div className="text-xs text-slate-600 font-mono-num">{party.phone}</div>
                  )}
                </div>

                {dispatch ? (
                  <div className="sm:text-right">
                    <div className="text-xs font-medium text-slate-500">Driver Details</div>
                    <div className="mt-0.5 font-semibold text-slate-900">
                      Driver: {dispatch.driverName}
                    </div>
                    <div className="text-xs text-slate-600">
                      Vehicle: {dispatch.vehicleType} · Status:{' '}
                      {dispatch.status === 'Invoiced' ? 'Bill Done' : dispatch.status}
                    </div>
                  </div>
                ) : (
                  <div className="sm:text-right">
                    <div className="text-xs font-medium text-slate-500">Cash Details</div>
                    <div className="mt-0.5 font-semibold text-slate-900">
                      Got By: {payment!.receivedBy}
                    </div>
                    {payment!.forwardedTo && (
                      <div className="text-xs text-slate-700">
                        Given To: <span className="font-semibold">{payment!.forwardedTo}</span>
                      </div>
                    )}
                    <div className="text-xs text-slate-600">
                      Type: {payment!.method}
                      {payment!.referenceNo ? ` · Ref: ${payment!.referenceNo}` : ''}
                    </div>
                  </div>
                )}
              </div>

              {dispatch ? (
                <div className="py-5">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-300 text-xs font-semibold text-slate-600">
                        <th className="py-2 pr-2">#</th>
                        <th className="py-2 pr-3">Item Name</th>
                        <th className="py-2 px-2 text-right">Bundles</th>
                        <th className="py-2 px-2 text-right">Pcs/Bdl</th>
                        <th className="py-2 px-2 text-right">Total Pcs</th>
                        <th className="py-2 px-2 text-right">Price (AED)</th>
                        <th className="py-2 pl-2 text-right">Total (AED)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {dispatch.items.map((line, index) => (
                        <tr key={line.id}>
                          <td className="py-2.5 pr-2 text-xs text-slate-500 font-mono-num">
                            {index + 1}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-slate-900">{line.label}</div>
                            <div className="text-xs text-slate-500">{line.category}</div>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num">
                            {line.bundles > 0 ? formatNumber(line.bundles) : '—'}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num">
                            {line.bundles > 0 ? formatNumber(line.pcsPerBundle) : '—'}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num font-semibold text-slate-900">
                            {formatNumber(line.totalPcs)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono-num">
                            {line.rateAED > 0 ? formatAED(line.rateAED) : '—'}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono-num font-semibold text-slate-900">
                            {line.lineTotalAED > 0 ? formatAED(line.lineTotalAED) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-slate-900 font-semibold text-slate-900">
                        <td
                          colSpan={2}
                          className="py-3 text-xs uppercase tracking-wider text-slate-600"
                        >
                          Load Total
                        </td>
                        <td className="py-3 px-2 text-right font-mono-num">
                          {dispatch.totalBundles > 0 ? formatNumber(dispatch.totalBundles) : '—'}
                        </td>
                        <td className="py-3 px-2" />
                        <td className="py-3 px-2 text-right font-mono-num">
                          {formatNumber(dispatch.totalPcs)} pcs
                        </td>
                        <td className="py-3 px-2" />
                        <td className="py-3 pl-2 text-right font-mono-num text-base">
                          {dispatch.totalAmountAED > 0
                            ? `AED ${formatAED(dispatch.totalAmountAED)}`
                            : 'Price pending'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                  {dispatch.notes && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="font-semibold">Note:</span> {dispatch.notes}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-6">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-slate-500">Cash Received</div>
                      <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900">
                        AED {formatAED(payment!.amountAED)}
                      </div>
                    </div>
                    <div className="text-sm text-slate-700 space-y-1 sm:text-right">
                      <div>
                        <span className="text-slate-500">Type:</span>{' '}
                        <span className="font-medium">{payment!.method}</span>
                      </div>
                      {payment!.referenceNo && (
                        <div className="font-mono-num text-xs">Ref: {payment!.referenceNo}</div>
                      )}
                    </div>
                  </div>
                  {payment!.notes && (
                    <div className="mt-4 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="font-semibold">Note:</span> {payment!.notes}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-3 gap-6 text-center text-xs text-slate-500">
                <div>
                  <div className="h-10 border-b border-slate-300" />
                  <div className="mt-1.5 font-medium">Yard Manager</div>
                </div>
                <div>
                  <div className="h-10 border-b border-slate-300" />
                  <div className="mt-1.5 font-medium">
                    {dispatch
                      ? `Driver (${dispatch.driverName})`
                      : `Got By (${payment!.receivedBy})`}
                  </div>
                </div>
                <div>
                  <div className="h-10 border-b border-slate-300" />
                  <div className="mt-1.5 font-medium">Receiver Sign</div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
