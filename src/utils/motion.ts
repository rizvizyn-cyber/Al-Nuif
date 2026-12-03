export const SPRING_CARD = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 26,
  mass: 0.9,
};

export const SPRING_SHEET = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 28,
  mass: 0.95,
};

export const SPRING_PILL = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
};

export const SPRING_TAP = {
  scale: 0.96,
};

export const CARD_SURFACE =
  'rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white dark:bg-[#131C2E] shadow-[0_4px_20px_-4px_rgba(15,41,66,0.08),0_1px_3px_0_rgba(15,41,66,0.04)] dark:shadow-[0_6px_24px_-4px_rgba(0,0,0,0.45)]';

export const CARD_INTERACTIVE =
  'rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white dark:bg-[#131C2E] shadow-[0_4px_20px_-4px_rgba(15,41,66,0.08),0_1px_3px_0_rgba(15,41,66,0.04)] dark:shadow-[0_6px_24px_-4px_rgba(0,0,0,0.45)] transition-shadow duration-200 hover:shadow-[0_10px_28px_-6px_rgba(15,41,66,0.13),0_2px_6px_-1px_rgba(15,41,66,0.06)] dark:hover:shadow-[0_10px_28px_-4px_rgba(0,0,0,0.6)]';
