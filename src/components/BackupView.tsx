import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  HardDrive,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLedgerStore } from '../store/useLedgerStore';
import { getTodayISO } from '../utils/formatters';
import { CARD_SURFACE, SPRING_CARD, SPRING_TAP } from '../utils/motion';

export const BackupView: React.FC = () => {
  const {
    state,
    setAutoDeductStock,
    exportBackupJSON,
    importBackupJSON,
    resetToDemoData,
    clearAllRecords,
  } = useLedgerStore();

  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayISO = getTodayISO();

  const storageCounts = useMemo(() => {
    const todayLoads = state.dispatches.filter((d) => d.date === todayISO).length;
    const prevLoads = state.dispatches.length - todayLoads;
    const uniqueDays = new Set([
      ...state.dispatches.map((d) => d.date),
      ...state.payments.map((p) => p.date),
    ]).size;

    return {
      todayLoads,
      prevLoads,
      uniqueDays,
    };
  }, [state.dispatches, state.payments, todayISO]);

  const handleDownloadBackup = () => {
    const json = exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al-nouf-backup-${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ ok: true, text: 'Backup file downloaded to your device.' });
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importBackupJSON(String(reader.result || ''));
      if (result.ok) {
        setBackupMessage({ ok: true, text: 'Backup loaded and saved to Local Storage.' });
      } else {
        setBackupMessage({ ok: false, text: result.error || 'Could not load backup file.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Local Storage Overview */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_CARD}
        className={`${CARD_SURFACE} p-5 sm:p-6 space-y-4`}
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Offline Local Storage Status
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Your daily new entries and all previous days are saved automatically inside this device. No internet is needed.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Loads</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              {storageCounts.todayLoads}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Previous Loads</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              {storageCounts.prevLoads}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Cash Entries</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              {state.payments.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Days Saved</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              {storageCounts.uniqueDays}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Backup & Restore Actions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_CARD, delay: 0.05 }}
        className={`${CARD_SURFACE} p-5 sm:p-6 space-y-5`}
      >
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Save & Restore Backup File
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Download a backup file to send on WhatsApp or move your records to another phone.
          </p>
        </div>

        <AnimatePresence>
          {backupMessage && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={SPRING_CARD}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center justify-between ${
                backupMessage.ok
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
              }`}
            >
              <span className="flex items-center gap-2">
                {backupMessage.ok && <Check className="w-4 h-4" />}
                {backupMessage.text}
              </span>
              <button
                type="button"
                onClick={() => setBackupMessage(null)}
                className="text-current opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-95"
          >
            <Download className="w-4 h-4" />
            <span>Download Backup</span>
          </motion.button>

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Backup File</span>
          </motion.button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleUploadBackup}
            className="hidden"
          />

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => setConfirmAction('reset')}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Sample Data</span>
          </motion.button>

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={() => setConfirmAction('clear')}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Loads & Cash</span>
          </motion.button>
        </div>

        <AnimatePresence>
          {confirmAction && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={SPRING_CARD}
              className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="text-xs font-medium text-amber-950 dark:text-amber-200">
                {confirmAction === 'reset'
                  ? 'Bring back the sample Al Nouf loads, cash, and stock?'
                  : 'Delete all saved loads and cash entries? (Your item list and party names will stay.)'}
              </span>
              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={SPRING_TAP}
                  type="button"
                  onClick={() => {
                    if (confirmAction === 'reset') {
                      resetToDemoData();
                      setBackupMessage({ ok: true, text: 'Sample data restored.' });
                    } else {
                      clearAllRecords();
                      setBackupMessage({ ok: true, text: 'All loads and cash cleared.' });
                    }
                    setConfirmAction(null);
                  }}
                  className="min-h-[36px] rounded-lg bg-slate-900 dark:bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                >
                  Yes, Continue
                </motion.button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={state.preferences.autoDeductStock}
              onChange={(e) => setAutoDeductStock(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#0F2942] focus:ring-amber-500"
            />
            <span>Automatically minus pieces from Yard Stock when a new Load is saved</span>
          </label>
        </div>
      </motion.div>
    </div>
  );
};
