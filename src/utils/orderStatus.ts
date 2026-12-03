import { DispatchStatus } from '../types';

export type OrderStage = 'booked' | 'pending' | 'delivered';

export function getOrderStage(status: DispatchStatus): OrderStage {
  if (status === 'Booked') return 'booked';
  if (status === 'Pending' || status === 'Loaded') return 'pending';
  return 'delivered';
}

export function getOrderStageLabel(status: DispatchStatus): string {
  if (status === 'Booked') return 'Booked';
  if (status === 'Pending' || status === 'Loaded') return 'Pending';
  if (status === 'Invoiced') return 'Delivered · Bill Done';
  return 'Delivered';
}

export function getOrderStageTextClass(status: DispatchStatus): string {
  const stage = getOrderStage(status);
  if (stage === 'booked') return 'text-amber-700 dark:text-amber-400';
  if (stage === 'pending') return 'text-sky-700 dark:text-sky-400';
  return 'text-emerald-700 dark:text-emerald-400';
}
