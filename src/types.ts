export type MaterialCategory = 'Plywood' | 'Muraba' | 'GI Fencing' | 'Hardware';

export type PlywoodGroup = 'green-pvc' | 'black-pvc' | 'brown-pvc' | 'other-plywood';

export type DispatchStatus = 'Booked' | 'Pending' | 'Loaded' | 'Delivered' | 'Invoiced';

export type PaymentMethod = 'Cash' | 'Bank / Hawala' | 'Cheque';

export type AppTab = 'today' | 'orders' | 'accounts' | 'stock' | 'backup';

export interface PartyRecord {
  id: string;
  name: string;
  phone: string;
  location: string;
  openingBalanceAED: number;
  notes: string;
  createdAt: string;
}

export interface MaterialItem {
  id: string;
  name: string;
  category: MaterialCategory;
  plywoodGroup?: PlywoodGroup;
  spec: string;
  defaultPcsPerBundle: number;
  defaultRateAED: number;
  stockBundles: number;
  stockLoosePcs: number;
  lowStockThresholdPcs: number;
}

export interface DispatchLine {
  id: string;
  materialId?: string;
  label: string;
  category: MaterialCategory;
  plywoodGroup?: PlywoodGroup;
  bundles: number;
  pcsPerBundle: number;
  totalPcs: number;
  rateAED: number;
  lineTotalAED: number;
}

export interface DispatchRecord {
  id: string;
  receiptNo: string;
  date: string;
  partyId: string;
  driverName: string;
  vehicleType: 'Pickup' | 'Truck' | 'Self-Collect';
  status: DispatchStatus;
  items: DispatchLine[];
  totalBundles: number;
  totalPcs: number;
  totalAmountAED: number;
  deductedFromStock: boolean;
  notes: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  voucherNo: string;
  date: string;
  partyId: string;
  amountAED: number;
  method: PaymentMethod;
  receivedBy: string;
  forwardedTo: string;
  referenceNo: string;
  notes: string;
  createdAt: string;
}

export interface StockAdjustment {
  id: string;
  date: string;
  materialId: string;
  materialName: string;
  type: 'Stock In' | 'Adjustment';
  bundlesDelta: number;
  pcsDelta: number;
  note: string;
  createdAt: string;
}

export interface BusinessProfile {
  companyName: string;
  subtitle: string;
  address: string;
  phone: string;
  currency: string;
}

export interface AppPreferences {
  theme: 'light' | 'dark';
  autoDeductStock: boolean;
  showPrices: boolean;
}

export interface LedgerState {
  version: number;
  businessProfile: BusinessProfile;
  preferences: AppPreferences;
  parties: PartyRecord[];
  materials: MaterialItem[];
  dispatches: DispatchRecord[];
  payments: PaymentRecord[];
  stockAdjustments: StockAdjustment[];
  knownDrivers: string[];
  knownHandlers: string[];
}
