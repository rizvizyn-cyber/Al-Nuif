import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_SEED_STATE } from '../data/seed';
import {
  DispatchLine,
  DispatchRecord,
  DispatchStatus,
  LedgerState,
  MaterialCategory,
  MaterialItem,
  PartyRecord,
  PaymentRecord,
  PlywoodGroup,
} from '../types';
import { getTodayISO } from '../utils/formatters';
import { inferPlywoodGroup, stripPvcWord } from '../utils/plywood';

const STORAGE_KEY = 'al_nouf_ledger_v1';

export interface HandlerCustodySummary {
  name: string;
  receivedAED: number;
  forwardedOutAED: number;
  receivedViaHandoffAED: number;
  netHeldAED: number;
}

export interface BookedItemAggregate {
  label: string;
  bundles: number;
  totalPcs: number;
}

export interface PartyBalanceSummary {
  party: PartyRecord;
  dispatchedAED: number;
  paidAED: number;
  netBalanceAED: number;
  totalLoads: number;
  totalPcs: number;
  bookedCount: number;
  bookedBundles: number;
  bookedPcs: number;
  bookedAED: number;
  bookedItems: BookedItemAggregate[];
  pendingCount: number;
  pendingPcs: number;
  deliveredCount: number;
  lastPaymentDate: string;
  lastPaymentAmountAED: number;
  lastPaymentReceiver: string;
}

interface NewDispatchInput {
  date: string;
  partyId: string;
  driverName: string;
  vehicleType: 'Pickup' | 'Truck' | 'Self-Collect';
  status: DispatchStatus;
  items: Omit<DispatchLine, 'id' | 'lineTotalAED'>[];
  deductStock: boolean;
  notes: string;
}

interface NewPaymentInput {
  date: string;
  partyId: string;
  amountAED: number;
  method: 'Cash' | 'Bank / Hawala' | 'Cheque';
  receivedBy: string;
  forwardedTo: string;
  referenceNo: string;
  notes: string;
}

interface NewMaterialInput {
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

interface NewPartyInput {
  name: string;
  phone: string;
  location: string;
  openingBalanceAED: number;
  notes: string;
}

interface LedgerContextValue {
  state: LedgerState;
  partySummaries: PartyBalanceSummary[];
  handlerSummaries: HandlerCustodySummary[];
  toggleTheme: () => void;
  toggleShowPrices: () => void;
  setAutoDeductStock: (enabled: boolean) => void;
  addDispatch: (input: NewDispatchInput) => DispatchRecord;
  updateDispatchStatus: (dispatchId: string, status: DispatchStatus) => void;
  updateDispatchRates: (dispatchId: string, lineRates: Record<string, number>) => void;
  deleteDispatch: (dispatchId: string) => void;
  addPayment: (input: NewPaymentInput) => PaymentRecord;
  deletePayment: (paymentId: string) => void;
  addMaterial: (input: NewMaterialInput) => MaterialItem;
  updateMaterialRate: (materialId: string, newRateAED: number) => void;
  restockMaterial: (materialId: string, bundlesDelta: number, loosePcsDelta: number, note: string) => void;
  setMaterialStock: (materialId: string, stockBundles: number, stockLoosePcs: number, spec?: string, note?: string) => void;
  deleteMaterial: (materialId: string) => void;
  clearAllStockCounts: () => void;
  addParty: (input: NewPartyInput) => PartyRecord;
  exportBackupJSON: () => string;
  importBackupJSON: (rawJson: string) => { ok: boolean; error?: string };
  resetToDemoData: () => void;
  clearAllRecords: () => void;
}

const LedgerContext = createContext<LedgerContextValue | null>(null);

function normalizeMaterials(rawMaterials?: MaterialItem[]): MaterialItem[] {
  const source = Array.isArray(rawMaterials) && rawMaterials.length > 0
    ? rawMaterials
    : INITIAL_SEED_STATE.materials;

  const hadAnyGroup = source.some((m) => Boolean(m.plywoodGroup));

  const migrated = source.map((m) => {
    const cleanName = m.category === 'Plywood' ? stripPvcWord(m.name) : m.name;
    const cleanSpec = m.category === 'Plywood' ? stripPvcWord(m.spec) : m.spec;
    if (m.category === 'Plywood' && !m.plywoodGroup) {
      return {
        ...m,
        name: cleanName || m.name,
        spec: cleanSpec || m.spec,
        plywoodGroup: inferPlywoodGroup(m.name, m.spec),
      };
    }
    return {
      ...m,
      name: cleanName || m.name,
      spec: cleanSpec || m.spec,
    };
  });

  if (!hadAnyGroup) {
    const existingIds = new Set(migrated.map((m) => m.id));
    for (const starterId of ['mat-black-pvc-18', 'mat-brown-pvc-18', 'mat-marine-18']) {
      if (!existingIds.has(starterId)) {
        const starter = INITIAL_SEED_STATE.materials.find((m) => m.id === starterId);
        if (starter) migrated.push(starter);
      }
    }
  }

  return migrated;
}

function loadStateFromStorage(): LedgerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SEED_STATE;
    const parsed = JSON.parse(raw) as Partial<LedgerState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.parties)) {
      return INITIAL_SEED_STATE;
    }
    return {
      ...INITIAL_SEED_STATE,
      ...parsed,
      materials: normalizeMaterials(parsed.materials),
      preferences: {
        ...INITIAL_SEED_STATE.preferences,
        ...(parsed.preferences || {}),
      },
      businessProfile: {
        ...INITIAL_SEED_STATE.businessProfile,
        ...(parsed.businessProfile || {}),
      },
    };
  } catch {
    return INITIAL_SEED_STATE;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nextSequentialCode(prefix: string, existingCodes: string[], startAt: number): string {
  let maxNum = startAt - 1;
  for (const code of existingCodes) {
    const match = code.match(/\d+/);
    if (match) {
      const n = parseInt(match[0], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export const LedgerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<LedgerState>(() => loadStateFromStorage());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota errors handled silently without crashing UI
    }
  }, [state]);

  useEffect(() => {
    const isDark = state.preferences.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [state.preferences.theme]);

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const toggleShowPrices = () => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        showPrices: !prev.preferences.showPrices,
      },
    }));
  };

  const setAutoDeductStock = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        autoDeductStock: enabled,
      },
    }));
  };

  const addDispatch = (input: NewDispatchInput): DispatchRecord => {
    const lines: DispatchLine[] = input.items.map((item) => ({
      ...item,
      id: makeId('line'),
      lineTotalAED: Math.round(item.totalPcs * item.rateAED * 100) / 100,
    }));

    const totalBundles = lines.reduce((sum, l) => sum + l.bundles, 0);
    const totalPcs = lines.reduce((sum, l) => sum + l.totalPcs, 0);
    const totalAmountAED = lines.reduce((sum, l) => sum + l.lineTotalAED, 0);

    const receiptNo = nextSequentialCode(
      'DN',
      state.dispatches.map((d) => d.receiptNo),
      101
    );

    const shouldDeductNow = input.status !== 'Booked' && input.deductStock;

    const record: DispatchRecord = {
      id: makeId('disp'),
      receiptNo,
      date: input.date,
      partyId: input.partyId,
      driverName: input.driverName.trim() || 'To Be Assigned',
      vehicleType: input.vehicleType,
      status: input.status,
      items: lines,
      totalBundles,
      totalPcs,
      totalAmountAED,
      deductedFromStock: shouldDeductNow,
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const updatedMaterials = shouldDeductNow
        ? applyStockDeltaForLines(prev.materials, lines, 'deduct')
        : prev.materials;

      const cleanDriver = record.driverName.trim();
      const driverExists =
        !cleanDriver ||
        cleanDriver.toLowerCase() === 'to be assigned' ||
        prev.knownDrivers.some((d) => d.toLowerCase() === cleanDriver.toLowerCase());

      return {
        ...prev,
        materials: updatedMaterials,
        dispatches: [record, ...prev.dispatches],
        knownDrivers: driverExists ? prev.knownDrivers : [cleanDriver, ...prev.knownDrivers],
      };
    });

    return record;
  };

  const applyStockDeltaForLines = (
    materials: MaterialItem[],
    lines: DispatchLine[],
    direction: 'deduct' | 'restore'
  ): MaterialItem[] => {
    return materials.map((mat) => {
      const matchedLines = lines.filter((l) => l.materialId === mat.id);
      if (matchedLines.length === 0) return mat;

      const pcsDelta = matchedLines.reduce((s, l) => s + l.totalPcs, 0);
      const totalAvailablePcs = mat.stockBundles * mat.defaultPcsPerBundle + mat.stockLoosePcs;
      const nextPcs =
        direction === 'deduct'
          ? Math.max(0, totalAvailablePcs - pcsDelta)
          : totalAvailablePcs + pcsDelta;

      if (mat.defaultPcsPerBundle > 1) {
        return {
          ...mat,
          stockBundles: Math.floor(nextPcs / mat.defaultPcsPerBundle),
          stockLoosePcs: nextPcs % mat.defaultPcsPerBundle,
        };
      }
      if (mat.stockBundles > 0 && mat.stockLoosePcs === 0) {
        return {
          ...mat,
          stockBundles: nextPcs,
        };
      }
      return {
        ...mat,
        stockLoosePcs: nextPcs,
      };
    });
  };

  const updateDispatchStatus = (dispatchId: string, status: DispatchStatus) => {
    setState((prev) => {
      const target = prev.dispatches.find((d) => d.id === dispatchId);
      if (!target) return prev;

      const wasBooked = target.status === 'Booked';
      const willBeBooked = status === 'Booked';

      let nextMaterials = prev.materials;
      let nextDeducted = target.deductedFromStock;

      if (wasBooked && !willBeBooked && !target.deductedFromStock && prev.preferences.autoDeductStock) {
        nextMaterials = applyStockDeltaForLines(prev.materials, target.items, 'deduct');
        nextDeducted = true;
      } else if (!wasBooked && willBeBooked && target.deductedFromStock) {
        nextMaterials = applyStockDeltaForLines(prev.materials, target.items, 'restore');
        nextDeducted = false;
      }

      return {
        ...prev,
        materials: nextMaterials,
        dispatches: prev.dispatches.map((d) =>
          d.id === dispatchId ? { ...d, status, deductedFromStock: nextDeducted } : d
        ),
      };
    });
  };

  const updateDispatchRates = (dispatchId: string, lineRates: Record<string, number>) => {
    setState((prev) => ({
      ...prev,
      dispatches: prev.dispatches.map((d) => {
        if (d.id !== dispatchId) return d;
        const updatedItems = d.items.map((line) => {
          const newRate = lineRates[line.id] ?? line.rateAED;
          return {
            ...line,
            rateAED: newRate,
            lineTotalAED: Math.round(line.totalPcs * newRate * 100) / 100,
          };
        });
        const totalAmountAED = updatedItems.reduce((s, l) => s + l.lineTotalAED, 0);
        return { ...d, items: updatedItems, totalAmountAED };
      }),
    }));
  };

  const deleteDispatch = (dispatchId: string) => {
    setState((prev) => ({
      ...prev,
      dispatches: prev.dispatches.filter((d) => d.id !== dispatchId),
    }));
  };

  const addPayment = (input: NewPaymentInput): PaymentRecord => {
    const voucherNo = nextSequentialCode(
      'RV',
      state.payments.map((p) => p.voucherNo),
      201
    );

    const record: PaymentRecord = {
      id: makeId('pay'),
      voucherNo,
      date: input.date,
      partyId: input.partyId,
      amountAED: input.amountAED,
      method: input.method,
      receivedBy: input.receivedBy.trim(),
      forwardedTo: input.forwardedTo.trim(),
      referenceNo: input.referenceNo.trim(),
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const nextHandlers = [...prev.knownHandlers];
      for (const candidate of [record.receivedBy, record.forwardedTo]) {
        if (candidate && !nextHandlers.some((h) => h.toLowerCase() === candidate.toLowerCase())) {
          nextHandlers.push(candidate);
        }
      }

      return {
        ...prev,
        payments: [record, ...prev.payments],
        knownHandlers: nextHandlers,
      };
    });

    return record;
  };

  const deletePayment = (paymentId: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
  };

  const addMaterial = (input: NewMaterialInput): MaterialItem => {
    const item: MaterialItem = {
      id: makeId('mat'),
      ...input,
    };
    setState((prev) => ({
      ...prev,
      materials: [...prev.materials, item],
    }));
    return item;
  };

  const updateMaterialRate = (materialId: string, newRateAED: number) => {
    setState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === materialId ? { ...m, defaultRateAED: Math.max(0, newRateAED) } : m
      ),
    }));
  };

  const restockMaterial = (
    materialId: string,
    bundlesDelta: number,
    loosePcsDelta: number,
    note: string
  ) => {
    setState((prev) => {
      const target = prev.materials.find((m) => m.id === materialId);
      if (!target) return prev;
      const pcsAdded = bundlesDelta * target.defaultPcsPerBundle + loosePcsDelta;
      return {
        ...prev,
        materials: prev.materials.map((m) =>
          m.id === materialId
            ? {
                ...m,
                stockBundles: Math.max(0, m.stockBundles + bundlesDelta),
                stockLoosePcs: Math.max(0, m.stockLoosePcs + loosePcsDelta),
              }
            : m
        ),
        stockAdjustments: [
          {
            id: makeId('adj'),
            date: getTodayISO(),
            materialId,
            materialName: target.name,
            type: 'Stock In',
            bundlesDelta,
            pcsDelta: pcsAdded,
            note: note.trim() || 'Yard stock received',
            createdAt: new Date().toISOString(),
          },
          ...prev.stockAdjustments,
        ],
      };
    });
  };

  const setMaterialStock = (
    materialId: string,
    stockBundles: number,
    stockLoosePcs: number,
    spec?: string,
    note?: string
  ) => {
    setState((prev) => {
      const target = prev.materials.find((m) => m.id === materialId);
      if (!target) return prev;
      const nextBundles = Math.max(0, stockBundles);
      const nextLoose = Math.max(0, stockLoosePcs);
      const prevTotal = target.stockBundles * target.defaultPcsPerBundle + target.stockLoosePcs;
      const nextTotal = nextBundles * target.defaultPcsPerBundle + nextLoose;
      const deltaPcs = nextTotal - prevTotal;

      return {
        ...prev,
        materials: prev.materials.map((m) =>
          m.id === materialId
            ? {
                ...m,
                stockBundles: nextBundles,
                stockLoosePcs: nextLoose,
                spec: spec !== undefined ? spec.trim() || m.spec : m.spec,
              }
            : m
        ),
        stockAdjustments: [
          {
            id: makeId('adj'),
            date: getTodayISO(),
            materialId,
            materialName: target.name,
            type: 'Adjustment',
            bundlesDelta: nextBundles - target.stockBundles,
            pcsDelta: deltaPcs,
            note: (note || '').trim() || 'Manual stock update',
            createdAt: new Date().toISOString(),
          },
          ...prev.stockAdjustments,
        ],
      };
    });
  };

  const deleteMaterial = (materialId: string) => {
    setState((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== materialId),
    }));
  };

  const clearAllStockCounts = () => {
    setState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => ({
        ...m,
        stockBundles: 0,
        stockLoosePcs: 0,
      })),
    }));
  };

  const addParty = (input: NewPartyInput): PartyRecord => {
    const party: PartyRecord = {
      id: makeId('party'),
      ...input,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      parties: [...prev.parties, party],
    }));
    return party;
  };

  const exportBackupJSON = (): string => {
    return JSON.stringify(state, null, 2);
  };

  const importBackupJSON = (rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<LedgerState>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.parties) ||
        !Array.isArray(parsed.materials) ||
        !Array.isArray(parsed.dispatches) ||
        !Array.isArray(parsed.payments)
      ) {
        return { ok: false, error: 'Invalid backup file format. Missing required ledger tables.' };
      }
      setState({
        ...INITIAL_SEED_STATE,
        ...parsed,
        materials: normalizeMaterials(parsed.materials),
        preferences: {
          ...INITIAL_SEED_STATE.preferences,
          ...(parsed.preferences || {}),
        },
        businessProfile: {
          ...INITIAL_SEED_STATE.businessProfile,
          ...(parsed.businessProfile || {}),
        },
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file. Ensure it is a valid Al Nouf backup.' };
    }
  };

  const resetToDemoData = () => {
    setState((prev) => ({
      ...INITIAL_SEED_STATE,
      preferences: prev.preferences,
    }));
  };

  const clearAllRecords = () => {
    setState((prev) => ({
      ...prev,
      dispatches: [],
      payments: [],
      stockAdjustments: [],
    }));
  };

  const partySummaries = useMemo<PartyBalanceSummary[]>(() => {
    return state.parties.map((party) => {
      const partyDispatches = state.dispatches.filter((d) => d.partyId === party.id);
      const bookedDispatches = partyDispatches.filter((d) => d.status === 'Booked');
      const activeDispatches = partyDispatches.filter((d) => d.status !== 'Booked');
      const pendingDispatches = partyDispatches.filter(
        (d) => d.status === 'Pending' || d.status === 'Loaded'
      );
      const deliveredDispatches = partyDispatches.filter(
        (d) => d.status === 'Delivered' || d.status === 'Invoiced'
      );

      const partyPayments = state.payments
        .filter((p) => p.partyId === party.id)
        .slice()
        .sort((a, b) => `${b.date}T${b.createdAt}`.localeCompare(`${a.date}T${a.createdAt}`));

      const dispatchedAED = activeDispatches.reduce((s, d) => s + d.totalAmountAED, 0);
      const paidAED = partyPayments.reduce((s, p) => s + p.amountAED, 0);
      const totalPcs = activeDispatches.reduce((s, d) => s + d.totalPcs, 0);

      const bookedMap = new Map<string, BookedItemAggregate>();
      for (const bd of bookedDispatches) {
        for (const item of bd.items) {
          const prev = bookedMap.get(item.label) || { label: item.label, bundles: 0, totalPcs: 0 };
          prev.bundles += item.bundles;
          prev.totalPcs += item.totalPcs;
          bookedMap.set(item.label, prev);
        }
      }

      const lastPay = partyPayments[0];

      return {
        party,
        dispatchedAED,
        paidAED,
        netBalanceAED: party.openingBalanceAED + dispatchedAED - paidAED,
        totalLoads: activeDispatches.length,
        totalPcs,
        bookedCount: bookedDispatches.length,
        bookedBundles: bookedDispatches.reduce((s, d) => s + d.totalBundles, 0),
        bookedPcs: bookedDispatches.reduce((s, d) => s + d.totalPcs, 0),
        bookedAED: bookedDispatches.reduce((s, d) => s + d.totalAmountAED, 0),
        bookedItems: Array.from(bookedMap.values()),
        pendingCount: pendingDispatches.length,
        pendingPcs: pendingDispatches.reduce((s, d) => s + d.totalPcs, 0),
        deliveredCount: deliveredDispatches.length,
        lastPaymentDate: lastPay?.date || '',
        lastPaymentAmountAED: lastPay?.amountAED || 0,
        lastPaymentReceiver: lastPay?.receivedBy || '',
      };
    });
  }, [state.parties, state.dispatches, state.payments]);

  const handlerSummaries = useMemo<HandlerCustodySummary[]>(() => {
    const map = new Map<string, HandlerCustodySummary>();
    const ensure = (name: string) => {
      const clean = name.trim();
      const existing = map.get(clean);
      if (existing) return existing;
      const fresh: HandlerCustodySummary = {
        name: clean,
        receivedAED: 0,
        forwardedOutAED: 0,
        receivedViaHandoffAED: 0,
        netHeldAED: 0,
      };
      map.set(clean, fresh);
      return fresh;
    };

    for (const p of state.payments) {
      if (p.receivedBy) {
        const rec = ensure(p.receivedBy);
        rec.receivedAED += p.amountAED;
        if (p.forwardedTo) {
          rec.forwardedOutAED += p.amountAED;
          const dest = ensure(p.forwardedTo);
          dest.receivedViaHandoffAED += p.amountAED;
        }
      }
    }

    return Array.from(map.values())
      .map((h) => ({
        ...h,
        netHeldAED: h.receivedAED - h.forwardedOutAED + h.receivedViaHandoffAED,
      }))
      .sort((a, b) => b.netHeldAED - a.netHeldAED);
  }, [state.payments]);

  return (
    <LedgerContext.Provider
      value={{
        state,
        partySummaries,
        handlerSummaries,
        toggleTheme,
        toggleShowPrices,
        setAutoDeductStock,
        addDispatch,
        updateDispatchStatus,
        updateDispatchRates,
        deleteDispatch,
        addPayment,
        deletePayment,
        addMaterial,
        updateMaterialRate,
        restockMaterial,
        setMaterialStock,
        deleteMaterial,
        clearAllStockCounts,
        addParty,
        exportBackupJSON,
        importBackupJSON,
        resetToDemoData,
        clearAllRecords,
      }}
    >
      {children}
    </LedgerContext.Provider>
  );
};

export function useLedgerStore() {
  const ctx = useContext(LedgerContext);
  if (!ctx) throw new Error('useLedgerStore must be used within LedgerProvider');
  return ctx;
}
