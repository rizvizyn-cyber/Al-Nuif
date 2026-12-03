import React, { useEffect, useState } from 'react';
import {
  Boxes,
  CalendarDays,
  HardDrive,
  Maximize2,
  Minimize2,
  Moon,
  Plus,
  Sun,
  Truck,
  Wallet,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AccountsView } from './components/AccountsView';
import { BackupView } from './components/BackupView';
import { DispatchModal } from './components/DispatchModal';
import { InventoryView } from './components/InventoryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrdersView } from './components/OrdersView';
import { OverviewView } from './components/OverviewView';
import { PaymentModal } from './components/PaymentModal';
import { PrintReceiptModal } from './components/PrintReceiptModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { LedgerProvider, useLedgerStore } from './store/useLedgerStore';
import { AppTab, DispatchRecord, DispatchStatus, PaymentRecord } from './types';
import { SPRING_CARD, SPRING_PILL, SPRING_TAP } from './utils/motion';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'today', label: 'Today & History', shortLabel: 'Today', icon: CalendarDays },
  { id: 'orders', label: 'Orders', shortLabel: 'Orders', icon: Truck },
  { id: 'accounts', label: 'Accounts & Cash', shortLabel: 'Accounts', icon: Wallet },
  { id: 'stock', label: 'Yard Stock', shortLabel: 'Stock', icon: Boxes },
  { id: 'backup', label: 'Save & Backup', shortLabel: 'Backup', icon: HardDrive },
];

const LedgerShell: React.FC = () => {
  const { state, toggleTheme } = useLedgerStore();
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [dispatchPreset, setDispatchPreset] = useState<{
    status?: DispatchStatus;
    partyId?: string;
  }>({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentPartyId, setPaymentPartyId] = useState<string | undefined>(undefined);
  const [previewDispatch, setPreviewDispatch] = useState<DispatchRecord | null>(null);
  const [previewPayment, setPreviewPayment] = useState<PaymentRecord | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const openDispatch = (preset?: { status?: DispatchStatus; partyId?: string }) => {
    setDispatchPreset(preset || {});
    setShowDispatchModal(true);
  };

  const openPayment = (partyId?: string) => {
    setPaymentPartyId(partyId);
    setShowPaymentModal(true);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullScreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullScreen = async () => {
    const next = !isFullScreen;
    setIsFullScreen(next);
    try {
      if (next && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Browser or iframe blocked native fullscreen; expanded full-bleed layout stays active
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-dvh w-full bg-[#F4F6F9] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Left Sidebar (hidden in Full Screen expanded mode) */}
      {!isFullScreen && (
        <aside className="no-print hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-64 md:flex-col border-r border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#131C2E] shadow-[4px_0_24px_-8px_rgba(15,41,66,0.06)]">
          <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200/80 dark:border-slate-800">
            <img
              src="/icon.svg"
              alt="Al Nouf Record Book"
              className="w-8 h-8 rounded-xl shadow-xs shrink-0"
            />
            <span className="font-display text-base font-bold tracking-tight text-[#0F2942] dark:text-white whitespace-nowrap truncate">
              Al Nouf Record Book
            </span>
          </div>

          <nav className="flex-1 p-3 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'text-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="sidebar-active-pill"
                      transition={SPRING_PILL}
                      className="absolute inset-0 rounded-xl bg-[#0F2942] dark:bg-amber-500 shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Al Sajaa Yard · Sharjah
            </div>
            <div className="text-[11px] text-slate-400 dark:text-slate-500">
              Saved offline on this device
            </div>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className={`${isFullScreen ? 'pl-0' : 'md:pl-64'} flex flex-col min-h-dvh w-full transition-[padding] duration-200`}>
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 h-14 md:h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#131C2E]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="Al Nouf"
              className={`w-7 h-7 rounded-lg shrink-0 ${isFullScreen ? '' : 'md:hidden'}`}
            />
            <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
              {activeNav.label}
            </h2>
          </div>

          {/* Compact Desktop Tab Bar when in Full Screen mode */}
          {isFullScreen && (
            <nav
              aria-label="Full screen tabs"
              className="hidden lg:flex items-center gap-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 p-1"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'text-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="fullscreen-active-pill"
                        transition={SPRING_PILL}
                        className="absolute inset-0 rounded-lg bg-[#0F2942] dark:bg-amber-500 shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                    <span className="relative z-10">{item.shortLabel}</span>
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />

            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={toggleFullScreen}
              aria-label={isFullScreen ? 'Exit full screen' : 'Enter full screen'}
              title={isFullScreen ? 'Exit full screen' : 'Full screen'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-colors"
            >
              {isFullScreen ? (
                <Minimize2 className="w-4 h-4 text-[#0F2942] dark:text-amber-400" />
              ) : (
                <Maximize2 className="w-4 h-4 text-slate-700 dark:text-slate-200" />
              )}
            </motion.button>

            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-colors"
            >
              {state.preferences.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </motion.button>

            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={() => openDispatch({ status: 'Delivered' })}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add New Load</span>
              <span className="sm:hidden">New Load</span>
            </motion.button>
          </div>
        </header>

        {/* Animated Tab Viewport — Full Screen Width */}
        <main className={`no-print flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 ${isFullScreen ? 'pb-24 lg:pb-8' : 'pb-24 md:pb-8'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={SPRING_CARD}
            >
              {activeTab === 'today' && (
                <OverviewView
                  onOpenDispatchModal={() => openDispatch({ status: 'Delivered' })}
                  onOpenPaymentModal={() => openPayment()}
                  onNavigate={setActiveTab}
                  onPreviewDispatch={(d) => setPreviewDispatch(d)}
                  onPreviewPayment={(p) => setPreviewPayment(p)}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  onOpenBookOrder={(partyId) => openDispatch({ status: 'Booked', partyId })}
                  onOpenNewLoad={(partyId) => openDispatch({ status: 'Delivered', partyId })}
                  onOpenPaymentForParty={(partyId) => openPayment(partyId)}
                  onPreviewDispatch={(d) => setPreviewDispatch(d)}
                />
              )}

              {activeTab === 'accounts' && (
                <AccountsView
                  onOpenPaymentModal={(partyId) => openPayment(partyId)}
                  onOpenBookOrder={(partyId) => openDispatch({ status: 'Booked', partyId })}
                  onPreviewPayment={(p) => setPreviewPayment(p)}
                />
              )}

              {activeTab === 'stock' && <InventoryView />}

              {activeTab === 'backup' && <BackupView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile tabs"
        className={`no-print ${isFullScreen ? 'lg:hidden' : 'md:hidden'} fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_-4px_rgba(15,41,66,0.08)] pb-safe`}
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors ${
                  active
                    ? 'text-[#0F2942] dark:text-amber-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobile-tab-indicator"
                    transition={SPRING_PILL}
                    className="absolute inset-x-1.5 inset-y-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4" />
                <span className="relative z-10 text-[10px] mt-1 tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Animated Slide-Up Sheets & Receipt Modal */}
      <DispatchModal
        isOpen={showDispatchModal}
        initialStatus={dispatchPreset.status}
        initialPartyId={dispatchPreset.partyId}
        onClose={() => {
          setShowDispatchModal(false);
          setDispatchPreset({});
        }}
      />
      <PaymentModal
        isOpen={showPaymentModal}
        initialPartyId={paymentPartyId}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentPartyId(undefined);
        }}
      />
      <PrintReceiptModal
        dispatch={previewDispatch}
        payment={previewPayment}
        onClose={() => {
          setPreviewDispatch(null);
          setPreviewPayment(null);
        }}
      />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LedgerProvider>
        <LedgerShell />
      </LedgerProvider>
    </MotionConfig>
  );
}
