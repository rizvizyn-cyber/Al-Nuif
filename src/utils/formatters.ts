import { DispatchRecord, PaymentRecord } from '../types';

export function formatAED(amount: number): string {
  return new Intl.NumberFormat('en-AE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('en-US').format(val);
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  return `${Number(d)}/${Number(m)}/${y.slice(-2)}`;
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return dt.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDispatchWhatsApp(dispatch: DispatchRecord, partyName: string): string {
  const stageHeader =
    dispatch.status === 'Booked'
      ? 'BOOKING CONFIRMATION'
      : dispatch.status === 'Pending' || dispatch.status === 'Loaded'
        ? 'PENDING LOAD'
        : 'DELIVERY SLIP';

  const lines = dispatch.items.map((item) => {
    const bundlePart = item.bundles > 0 ? `${item.bundles} bdl ` : '';
    const pcsPart = `${formatNumber(item.totalPcs)} pcs`;
    const ratePart = item.rateAED > 0 ? ` @ ${formatAED(item.rateAED)} AED` : '';
    return `- ${bundlePart}${item.label}: ${pcsPart}${ratePart}`;
  });

  const totalLine =
    dispatch.totalAmountAED > 0
      ? `\nTotal Value: AED ${formatAED(dispatch.totalAmountAED)}`
      : '';

  return [
    `*Al Nouf Building Materials Tr.*`,
    `*${stageHeader} · ${dispatch.receiptNo}* (${formatShortDate(dispatch.date)})`,
    `Party: ${partyName}`,
    dispatch.driverName && dispatch.driverName !== 'To Be Assigned'
      ? `Driver: ${dispatch.driverName} (${dispatch.vehicleType})`
      : '',
    ...lines,
    `Total Pcs: ${formatNumber(dispatch.totalPcs)}${totalLine}`,
    dispatch.notes ? `Note: ${dispatch.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatPartyHisabWhatsApp(input: {
  partyName: string;
  openingBalanceAED: number;
  dispatchedAED: number;
  paidAED: number;
  netBalanceAED: number;
  bookedBundles: number;
  bookedPcs: number;
  bookedAED: number;
  bookedItems: { label: string; bundles: number; totalPcs: number }[];
  lastPaymentDate?: string;
  lastPaymentAmountAED?: number;
}): string {
  const totalBill = input.openingBalanceAED + input.dispatchedAED;
  const balanceLine =
    input.netBalanceAED > 0
      ? `Balance Due (Remaining): *AED ${formatAED(input.netBalanceAED)}*`
      : input.netBalanceAED < 0
        ? `Advance Credit: *AED ${formatAED(Math.abs(input.netBalanceAED))}*`
        : `Account Status: *Paid / Clear (AED 0)*`;

  const bookedLines =
    input.bookedPcs > 0
      ? [
          '',
          `Booked Material: ${
            input.bookedBundles > 0 ? `${formatNumber(input.bookedBundles)} bdl · ` : ''
          }${formatNumber(input.bookedPcs)} pcs${
            input.bookedAED > 0 ? ` (AED ${formatAED(input.bookedAED)})` : ''
          }`,
          ...input.bookedItems.map((i) =>
            i.bundles > 0
              ? `- ${i.bundles} bdl ${i.label} (${formatNumber(i.totalPcs)} pcs)`
              : `- ${formatNumber(i.totalPcs)} pcs ${i.label}`
          ),
        ]
      : [];

  return [
    `*Al Nouf Building Materials Tr.*`,
    `Party Hisab: *${input.partyName}*`,
    `Total Billed: AED ${formatAED(totalBill)}`,
    `Cash Paid: AED ${formatAED(input.paidAED)}`,
    balanceLine,
    input.lastPaymentDate && input.lastPaymentAmountAED
      ? `Last Payment: AED ${formatAED(input.lastPaymentAmountAED)} on ${formatShortDate(
          input.lastPaymentDate
        )}`
      : '',
    ...bookedLines,
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatPaymentWhatsApp(payment: PaymentRecord, partyName: string): string {
  const handoff = payment.forwardedTo ? ` -> Given to ${payment.forwardedTo}` : '';
  const ref = payment.referenceNo ? ` (Ref: ${payment.referenceNo})` : '';
  return [
    `*Al Nouf Building Materials Tr.*`,
    `*CASH RECEIPT · ${payment.voucherNo}* (${formatShortDate(payment.date)})`,
    `Party: ${partyName}`,
    `Amount: AED ${formatAED(payment.amountAED)} [${payment.method}]${ref}`,
    `Received by: ${payment.receivedBy}${handoff}`,
    payment.notes ? `Note: ${payment.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
