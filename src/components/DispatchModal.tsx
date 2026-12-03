import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLedgerStore } from '../store/useLedgerStore';
import { DispatchStatus, MaterialCategory, PlywoodGroup } from '../types';
import { formatAED, formatNumber, getTodayISO } from '../utils/formatters';
import { SPRING_CARD, SPRING_PILL, SPRING_SHEET, SPRING_TAP } from '../utils/motion';
import {
  HARDWARE_SIZE_CHIPS,
  MURABA_SIZE_CHIPS,
  MURABA_TYPE_CHIPS,
  PLYWOOD_BRAND_CHIPS,
  PLYWOOD_GROUPS,
  PLYWOOD_SIZE_CHIPS,
  appendQuickChip,
  buildManualItemLabel,
  buildPlywoodLabel,
  getPlywoodGroupMeta,
  resolveMaterialPlywoodGroup,
} from '../utils/plywood';

interface DispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStatus?: DispatchStatus;
  initialPartyId?: string;
}

type MaterialPickerTab = PlywoodGroup | 'muraba' | 'other-items';

interface DraftLine {
  key: string;
  pickerTab: MaterialPickerTab;
  materialId: string;
  plywoodGroup?: PlywoodGroup;
  manualPlywoodType: string;
  manualSize: string;
  saveToStock: boolean;
  label: string;
  category: MaterialCategory;
  bundles: number;
  pcsPerBundle: number;
  totalPcs: number;
  rateAED: number;
}

export const DispatchModal: React.FC<DispatchModalProps> = ({
  isOpen,
  onClose,
  initialStatus,
  initialPartyId,
}) => {
  const { state, addDispatch, addMaterial, addParty } = useLedgerStore();

  const defaultMat =
    state.materials.find((m) => m.category === 'Plywood' && resolveMaterialPlywoodGroup(m) === 'green-pvc') ||
    state.materials[0];
  const defaultPlywoodGroup: PlywoodGroup =
    (defaultMat && resolveMaterialPlywoodGroup(defaultMat)) || 'green-pvc';

  const [date, setDate] = useState(getTodayISO());
  const [partyId, setPartyId] = useState(state.parties[0]?.id || '');
  const [showNewParty, setShowNewParty] = useState(false);
  const [newPartyName, setNewPartyName] = useState('');

  const [driverName, setDriverName] = useState(state.knownDrivers[0] || 'Shoaib');
  const [showCustomDriver, setShowCustomDriver] = useState(false);

  const [vehicleType, setVehicleType] = useState<'Pickup' | 'Truck' | 'Self-Collect'>('Pickup');
  const [status, setStatus] = useState<DispatchStatus>(initialStatus || 'Delivered');
  const [deductStock, setDeductStock] = useState(state.preferences.autoDeductStock);
  const [notes, setNotes] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showCustomLine, setShowCustomLine] = useState<Record<string, boolean>>({});
  const [showMurabaSection, setShowMurabaSection] = useState(false);
  const [showMurabaCustom, setShowMurabaCustom] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setShowMoreOptions(false);
    if (initialStatus) {
      setStatus(initialStatus);
      if (initialStatus === 'Booked') {
        setDriverName('To Be Assigned');
        setShowCustomDriver(false);
      } else if (driverName === 'To Be Assigned') {
        setDriverName(state.knownDrivers[0] || 'Shoaib');
      }
    }
    if (initialPartyId) {
      setPartyId(initialPartyId);
      setShowNewParty(false);
    }
  }, [isOpen, initialStatus, initialPartyId]);

  // Separate Muraba field state
  const murabaItems = state.materials.filter((m) => m.category === 'Muraba');
  const [murabaMaterialId, setMurabaMaterialId] = useState('');
  const [murabaType, setMurabaType] = useState('');
  const [murabaSize, setMurabaSize] = useState('');
  const [murabaPcs, setMurabaPcs] = useState(0);
  const [murabaRate, setMurabaRate] = useState(28);
  const [murabaSaveToStock, setMurabaSaveToStock] = useState(false);

  const [lines, setLines] = useState<DraftLine[]>(() => [
    {
      key: 'line-1',
      pickerTab:
        defaultMat?.category === 'Plywood'
          ? defaultPlywoodGroup
          : 'other-items',
      materialId: defaultMat?.id || '',
      plywoodGroup: defaultMat?.category === 'Plywood' ? defaultPlywoodGroup : undefined,
      manualPlywoodType: defaultMat?.name || '',
      manualSize: defaultMat?.spec || '',
      saveToStock: false,
      label: defaultMat?.name || 'Camel Green Plywood',
      category: defaultMat?.category || 'Plywood',
      bundles: 4,
      pcsPerBundle: defaultMat?.defaultPcsPerBundle || 50,
      totalPcs: 4 * (defaultMat?.defaultPcsPerBundle || 50),
      rateAED: defaultMat?.defaultRateAED || 0,
    },
  ]);

  const switchLinePickerTab = (key: string, nextTab: MaterialPickerTab) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        if (nextTab === 'muraba') {
          const firstMuraba = state.materials.find((m) => m.category === 'Muraba');
          if (!firstMuraba) {
            return {
              ...l,
              pickerTab: 'muraba',
              materialId: '',
              plywoodGroup: undefined,
              manualPlywoodType: '',
              manualSize: '',
              saveToStock: false,
              label: 'Muraba',
              category: 'Muraba',
              bundles: 0,
              pcsPerBundle: 1,
              totalPcs: 200,
              rateAED: 28,
            };
          }
          return {
            ...l,
            pickerTab: 'muraba',
            materialId: firstMuraba.id,
            plywoodGroup: undefined,
            manualPlywoodType: firstMuraba.name,
            manualSize: firstMuraba.spec,
            saveToStock: false,
            label: firstMuraba.name,
            category: 'Muraba',
            pcsPerBundle: firstMuraba.defaultPcsPerBundle,
            bundles: 0,
            totalPcs: 200,
            rateAED: firstMuraba.defaultRateAED,
          };
        }

        if (nextTab === 'other-items') {
          const firstOther = state.materials.find(
            (m) => m.category !== 'Plywood' && m.category !== 'Muraba'
          );
          if (!firstOther) {
            return {
              ...l,
              pickerTab: 'other-items',
              materialId: '',
              plywoodGroup: undefined,
              manualPlywoodType: '',
              manualSize: '',
              saveToStock: false,
              label: '',
              category: 'GI Fencing',
              bundles: 0,
              pcsPerBundle: 1,
              totalPcs: 100,
            };
          }
          const isBundled = firstOther.defaultPcsPerBundle > 1 || firstOther.category === 'Hardware';
          const bundles = isBundled ? 4 : 0;
          return {
            ...l,
            pickerTab: 'other-items',
            materialId: firstOther.id,
            plywoodGroup: undefined,
            manualPlywoodType: firstOther.name,
            manualSize: firstOther.spec,
            saveToStock: false,
            label: firstOther.name,
            category: firstOther.category,
            pcsPerBundle: firstOther.defaultPcsPerBundle,
            bundles,
            totalPcs: isBundled ? bundles * firstOther.defaultPcsPerBundle : 100,
            rateAED: firstOther.defaultRateAED,
          };
        }

        const firstInGroup = state.materials.find(
          (m) => m.category === 'Plywood' && resolveMaterialPlywoodGroup(m) === nextTab
        );
        const pcsPerBundle = firstInGroup?.defaultPcsPerBundle || 50;
        const bundles = l.bundles > 0 ? l.bundles : 4;
        if (firstInGroup) {
          return {
            ...l,
            pickerTab: nextTab,
            materialId: firstInGroup.id,
            plywoodGroup: nextTab,
            manualPlywoodType: firstInGroup.name,
            manualSize: firstInGroup.spec,
            saveToStock: false,
            label: firstInGroup.name,
            category: 'Plywood',
            pcsPerBundle,
            bundles,
            totalPcs: bundles * pcsPerBundle,
            rateAED: firstInGroup.defaultRateAED,
          };
        }

        return {
          ...l,
          pickerTab: nextTab,
          materialId: '',
          plywoodGroup: nextTab,
          manualPlywoodType: '',
          manualSize: '',
          saveToStock: false,
          label: getPlywoodGroupMeta(nextTab).label,
          category: 'Plywood',
          pcsPerBundle: 50,
          bundles,
          totalPcs: bundles * 50,
          rateAED: 64,
        };
      })
    );
  };

  const selectMaterialForLine = (key: string, materialId: string) => {
    const mat = state.materials.find((m) => m.id === materialId);
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        if (!mat) {
          if (l.pickerTab === 'muraba') {
            return {
              ...l,
              materialId: '',
              plywoodGroup: undefined,
              manualPlywoodType: '',
              manualSize: '',
              label: 'Muraba',
              category: 'Muraba',
              bundles: 0,
              pcsPerBundle: 1,
              totalPcs: 200,
            };
          }
          if (l.pickerTab !== 'other-items') {
            const grp = l.pickerTab;
            return {
              ...l,
              materialId: '',
              plywoodGroup: grp,
              manualPlywoodType: '',
              manualSize: '',
              label: getPlywoodGroupMeta(grp).label,
              category: 'Plywood',
              pcsPerBundle: 50,
              bundles: l.bundles > 0 ? l.bundles : 4,
              totalPcs: (l.bundles > 0 ? l.bundles : 4) * 50,
            };
          }
          return {
            ...l,
            materialId: '',
            manualPlywoodType: '',
            manualSize: '',
            label: '',
            category: 'GI Fencing',
            bundles: 0,
            pcsPerBundle: 1,
            totalPcs: 100,
          };
        }
        const pcsPerBundle = mat.defaultPcsPerBundle;
        const isBundled = pcsPerBundle > 1 || mat.category === 'Hardware';
        const bundles = isBundled ? 4 : 0;
        const totalPcs = isBundled ? bundles * pcsPerBundle : 200;
        const resolvedGroup = resolveMaterialPlywoodGroup(mat);
        const nextTab: MaterialPickerTab =
          mat.category === 'Plywood' && resolvedGroup
            ? resolvedGroup
            : mat.category === 'Muraba'
              ? 'muraba'
              : 'other-items';

        return {
          ...l,
          pickerTab: nextTab,
          materialId: mat.id,
          plywoodGroup: resolvedGroup,
          manualPlywoodType: mat.name,
          manualSize: mat.spec,
          saveToStock: false,
          label: mat.name,
          category: mat.category,
          pcsPerBundle,
          bundles,
          totalPcs,
          rateAED: mat.defaultRateAED,
        };
      })
    );
  };

  const updateManualEntry = (key: string, nextManualType: string, nextManualSize: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const linkedMat = l.materialId
          ? state.materials.find((m) => m.id === l.materialId)
          : undefined;
        const stillMatchesLinked =
          linkedMat &&
          linkedMat.name.trim().toLowerCase() === nextManualType.trim().toLowerCase() &&
          linkedMat.spec.trim().toLowerCase() === nextManualSize.trim().toLowerCase();

        let nextLabel = '';
        if (stillMatchesLinked) {
          nextLabel = linkedMat.name;
        } else if (l.pickerTab === 'muraba') {
          nextLabel = buildManualItemLabel('Muraba', nextManualType, nextManualSize);
        } else if (l.pickerTab === 'other-items') {
          nextLabel = buildManualItemLabel('', nextManualType, nextManualSize);
        } else {
          nextLabel = buildPlywoodLabel(l.pickerTab, nextManualType, nextManualSize);
        }

        return {
          ...l,
          materialId: stillMatchesLinked ? l.materialId : '',
          plywoodGroup:
            l.pickerTab !== 'muraba' && l.pickerTab !== 'other-items'
              ? l.pickerTab
              : undefined,
          manualPlywoodType: nextManualType,
          manualSize: nextManualSize,
          label: nextLabel,
        };
      })
    );
  };

  const selectMurabaPreset = (materialId: string) => {
    const mat = state.materials.find((m) => m.id === materialId);
    if (!mat) {
      setMurabaMaterialId('');
      setMurabaType('');
      setMurabaSize('');
      return;
    }
    setMurabaMaterialId(mat.id);
    setMurabaType(mat.name);
    setMurabaSize(mat.spec);
    setMurabaRate(mat.defaultRateAED);
    setMurabaSaveToStock(false);
    if (murabaPcs === 0) setMurabaPcs(200);
  };

  const updateMurabaManual = (nextType: string, nextSize: string) => {
    const linked = murabaMaterialId
      ? state.materials.find((m) => m.id === murabaMaterialId)
      : undefined;
    const stillMatches =
      linked &&
      linked.name.trim().toLowerCase() === nextType.trim().toLowerCase() &&
      linked.spec.trim().toLowerCase() === nextSize.trim().toLowerCase();
    if (!stillMatches) {
      setMurabaMaterialId('');
    }
    setMurabaType(nextType);
    setMurabaSize(nextSize);
  };

  const setLineBundles = (key: string, nextBundles: number) => {
    const safeBundles = Math.max(0, nextBundles);
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const nextTotal =
          l.pcsPerBundle > 0 ? safeBundles * l.pcsPerBundle : l.totalPcs;
        return { ...l, bundles: safeBundles, totalPcs: nextTotal };
      })
    );
  };

  const setLinePieces = (key: string, nextPieces: number) => {
    const safePieces = Math.max(0, nextPieces);
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, totalPcs: safePieces } : l))
    );
  };

  const addLine = () => {
    const mat = state.materials[0];
    const grp = (mat && resolveMaterialPlywoodGroup(mat)) || 'green-pvc';
    setLines((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}-${prev.length}`,
        pickerTab:
          mat?.category === 'Plywood'
            ? grp
            : 'other-items',
        materialId: mat?.id || '',
        plywoodGroup: mat?.category === 'Plywood' ? grp : undefined,
        manualPlywoodType: mat?.name || '',
        manualSize: mat?.spec || '',
        saveToStock: false,
        label: mat?.name || '',
        category: mat?.category || 'Plywood',
        bundles: 1,
        pcsPerBundle: mat?.defaultPcsPerBundle || 50,
        totalPcs: mat?.defaultPcsPerBundle || 50,
        rateAED: mat?.defaultRateAED || 0,
      },
    ]);
  };

  const removeLine = (key: string) => {
    if (lines.length === 1) return;
    setLines((prev) => prev.filter((l) => l.key !== key));
  };

  const grandTotalPcs =
    lines.reduce((s, l) => s + (l.totalPcs || 0), 0) + (murabaPcs > 0 ? murabaPcs : 0);
  const grandTotalAED =
    lines.reduce((s, l) => s + (l.totalPcs || 0) * (l.rateAED || 0), 0) +
    (murabaPcs > 0 ? murabaPcs * murabaRate : 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    let resolvedPartyId = partyId;
    if (showNewParty) {
      if (!newPartyName.trim()) {
        setErrorMsg('Please write the new party name.');
        return;
      }
      const created = addParty({
        name: newPartyName.trim(),
        phone: '',
        location: '',
        openingBalanceAED: 0,
        notes: '',
      });
      resolvedPartyId = created.id;
    }

    if (!resolvedPartyId) {
      setErrorMsg('Please tap a party name.');
      return;
    }
    if (status !== 'Booked' && !driverName.trim()) {
      setErrorMsg('Please tap or enter a driver name.');
      return;
    }
    const validLines = lines.filter((l) => l.label.trim() && l.totalPcs > 0);
    if (validLines.length === 0 && murabaPcs <= 0) {
      setErrorMsg('Please enter Plywood or Muraba quantity above 0.');
      return;
    }

    const preparedItems = validLines.map((l) => {
      let resolvedMaterialId = l.materialId || undefined;
      if (!resolvedMaterialId && l.saveToStock) {
        const createdMat = addMaterial({
          name: l.label.trim(),
          category: l.category,
          plywoodGroup: l.category === 'Plywood' ? l.plywoodGroup : undefined,
          spec:
            l.manualSize.trim() ||
            (l.plywoodGroup ? getPlywoodGroupMeta(l.plywoodGroup).label : 'Standard Yard Size'),
          defaultPcsPerBundle: Math.max(1, l.pcsPerBundle),
          defaultRateAED: Math.max(0, l.rateAED),
          stockBundles: 0,
          stockLoosePcs: 0,
          lowStockThresholdPcs: 100,
        });
        resolvedMaterialId = createdMat.id;
      }

      return {
        materialId: resolvedMaterialId,
        label: l.label.trim(),
        category: l.category,
        plywoodGroup: l.plywoodGroup,
        bundles: l.bundles,
        pcsPerBundle: l.pcsPerBundle,
        totalPcs: l.totalPcs,
        rateAED: l.rateAED,
      };
    });

    if (murabaPcs > 0) {
      const linkedMuraba = murabaMaterialId
        ? state.materials.find((m) => m.id === murabaMaterialId)
        : undefined;
      const murabaLabel = linkedMuraba
        ? linkedMuraba.name
        : buildManualItemLabel('Muraba', murabaType, murabaSize);
      let resolvedMurabaId = linkedMuraba?.id;

      if (!resolvedMurabaId && murabaSaveToStock) {
        const createdMuraba = addMaterial({
          name: murabaLabel,
          category: 'Muraba',
          spec: murabaSize.trim() || 'Standard Yard Size',
          defaultPcsPerBundle: 1,
          defaultRateAED: Math.max(0, murabaRate),
          stockBundles: 0,
          stockLoosePcs: 0,
          lowStockThresholdPcs: 200,
        });
        resolvedMurabaId = createdMuraba.id;
      }

      preparedItems.push({
        materialId: resolvedMurabaId,
        label: murabaLabel,
        category: 'Muraba',
        plywoodGroup: undefined,
        bundles: 0,
        pcsPerBundle: 1,
        totalPcs: murabaPcs,
        rateAED: murabaRate,
      });
    }

    addDispatch({
      date,
      partyId: resolvedPartyId,
      driverName: driverName.trim(),
      vehicleType,
      status,
      deductStock,
      notes,
      items: preparedItems,
    });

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
            className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2E] shadow-2xl"
          >
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />

            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Quick Add Load
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tap Party, Driver, Item & Quantity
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

              {/* Order Stage Selector: Booked / Pending / Delivered */}
              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Order Stage
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'Booked', label: 'Booked', hint: 'Reserve first' },
                      { id: 'Pending', label: 'Pending', hint: 'Loading / on way' },
                      { id: 'Delivered', label: 'Delivered', hint: 'Sent to site' },
                    ] as { id: DispatchStatus; label: string; hint: string }[]
                  ).map((opt) => {
                    const active =
                      status === opt.id ||
                      (opt.id === 'Pending' && status === 'Loaded') ||
                      (opt.id === 'Delivered' && status === 'Invoiced');
                    return (
                      <motion.button
                        whileTap={SPRING_TAP}
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setStatus(opt.id);
                          if (opt.id === 'Booked' && !showCustomDriver) {
                            setDriverName('To Be Assigned');
                          } else if (opt.id !== 'Booked' && driverName === 'To Be Assigned') {
                            setDriverName(state.knownDrivers[0] || 'Shoaib');
                          }
                        }}
                        className={`min-h-[46px] rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div
                          className={`text-[10px] ${
                            active
                              ? 'text-white/80 dark:text-slate-900/80'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {opt.hint}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
                {status === 'Booked' && (
                  <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                    Yard Stock is deducted later when you mark this booking Pending or Delivered.
                  </p>
                )}
              </div>

              {/* Step 1: Tap Party */}
              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  1. Pick Party
                </div>
                <div className="flex flex-wrap gap-2">
                  {state.parties.map((p) => {
                    const active = !showNewParty && partyId === p.id;
                    return (
                      <motion.button
                        whileTap={SPRING_TAP}
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setShowNewParty(false);
                          setPartyId(p.id);
                        }}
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
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="button"
                    onClick={() => setShowNewParty((v) => !v)}
                    className={`min-h-[44px] px-3.5 rounded-xl text-sm font-medium border transition-colors ${
                      showNewParty
                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-400'
                        : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-dashed border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    + New Party
                  </motion.button>
                </div>
                {showNewParty && (
                  <input
                    type="text"
                    value={newPartyName}
                    onChange={(e) => setNewPartyName(e.target.value)}
                    placeholder="Write new party name..."
                    className="mt-2.5 w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                )}
              </div>

              {/* Step 2 & 3: Material & Bundles */}
              <div className="space-y-4">
                {lines.map((line, idx) => {
                  const isBundled = line.pcsPerBundle > 1 || line.category === 'Hardware';
                  const isPlywoodTab =
                    line.pickerTab !== 'muraba' && line.pickerTab !== 'other-items';
                  const isMurabaTab = line.pickerTab === 'muraba';
                  const tabMaterials =
                    line.pickerTab === 'muraba'
                      ? state.materials.filter((m) => m.category === 'Muraba')
                      : line.pickerTab === 'other-items'
                        ? state.materials.filter(
                            (m) => m.category !== 'Plywood' && m.category !== 'Muraba'
                          )
                        : state.materials.filter(
                            (m) =>
                              m.category === 'Plywood' &&
                              resolveMaterialPlywoodGroup(m) === line.pickerTab
                          );

                  const typeChips = isPlywoodTab
                    ? PLYWOOD_BRAND_CHIPS
                    : isMurabaTab
                      ? MURABA_TYPE_CHIPS
                      : [];
                  const sizeChips = isPlywoodTab
                    ? PLYWOOD_SIZE_CHIPS
                    : isMurabaTab
                      ? MURABA_SIZE_CHIPS
                      : HARDWARE_SIZE_CHIPS;

                  return (
                    <div
                      key={line.key}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 p-4 space-y-4 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {lines.length > 1
                            ? `3. Pick Item #${idx + 1}`
                            : '3. Pick Material Tab or Write Manually'}
                        </span>
                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLine(line.key)}
                            className="text-xs font-medium text-red-600 dark:text-red-400 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      {/* Plywood Green / Black / Brown / Other + Muraba + Fencing & Wire */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {PLYWOOD_GROUPS.map((group) => {
                          const active = line.pickerTab === group.id;
                          return (
                            <button
                              key={group.id}
                              type="button"
                              onClick={() => switchLinePickerTab(line.key, group.id)}
                              className={`relative min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                                active
                                  ? 'text-white dark:text-slate-950 border-transparent'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {active && (
                                <motion.div
                                  layoutId={`load-tab-${line.key}`}
                                  transition={SPRING_PILL}
                                  className="absolute inset-0 rounded-xl bg-[#0F2942] dark:bg-amber-500 shadow-xs"
                                />
                              )}
                              <span
                                aria-hidden="true"
                                className={`relative z-10 w-2.5 h-2.5 rounded-xs shrink-0 border border-black/15 dark:border-white/25 ${group.swatchClass}`}
                              />
                              <span className="relative z-10">{group.label}</span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => switchLinePickerTab(line.key, 'other-items')}
                          className={`relative min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                            line.pickerTab === 'other-items'
                              ? 'text-white dark:text-slate-950 border-transparent'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {line.pickerTab === 'other-items' && (
                            <motion.div
                              layoutId={`load-tab-${line.key}`}
                              transition={SPRING_PILL}
                              className="absolute inset-0 rounded-xl bg-[#0F2942] dark:bg-amber-500 shadow-xs"
                            />
                          )}
                          <span className="relative z-10">Fencing & Wire</span>
                        </button>
                      </div>

                      {/* Saved Yard Stock Chips inside the active tab */}
                      <div className="flex flex-wrap gap-2">
                        {tabMaterials.map((m) => {
                          const active = line.materialId === m.id;
                          return (
                            <motion.button
                              whileTap={SPRING_TAP}
                              key={m.id}
                              type="button"
                              onClick={() => {
                                selectMaterialForLine(line.key, m.id);
                                setShowCustomLine((prev) => ({ ...prev, [line.key]: false }));
                              }}
                              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors text-left ${
                                active
                                  ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-sm'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {m.name}
                            </motion.button>
                          );
                        })}
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => {
                            selectMaterialForLine(line.key, '');
                            setShowCustomLine((prev) => ({ ...prev, [line.key]: true }));
                          }}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                            line.materialId === '' || showCustomLine[line.key]
                              ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-400'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-dashed border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {isPlywoodTab
                            ? '+ Custom Type / Size'
                            : isMurabaTab
                              ? '+ Custom Muraba'
                              : '+ Custom Item'}
                        </motion.button>
                      </div>

                      {/* Collapsible Manual Type + Manual Size Box */}
                      {(showCustomLine[line.key] || line.materialId === '') && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3.5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              {isPlywoodTab
                                ? 'Plywood Type (Write Manually)'
                                : isMurabaTab
                                  ? 'Muraba Type / Color (Write Manually)'
                                  : 'Item Name (Write Manually)'}
                            </label>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[50%]">
                              {line.label || (isPlywoodTab ? getPlywoodGroupMeta(line.pickerTab as PlywoodGroup).label : 'Custom Item')}
                            </span>
                          </div>

                          <input
                            type="text"
                            value={line.manualPlywoodType}
                            onChange={(e) =>
                              updateManualEntry(line.key, e.target.value, line.manualSize)
                            }
                            placeholder={
                              isPlywoodTab
                                ? getPlywoodGroupMeta(line.pickerTab as PlywoodGroup).placeholder
                                : isMurabaTab
                                  ? 'Write Muraba manually (e.g. Whitewood Blue, Austria White)...'
                                  : 'Write item name manually (e.g. GI Fencing Panel, Seam Wire)...'
                            }
                            className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />

                          {typeChips.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {typeChips.map((chip) => (
                                <motion.button
                                  whileTap={SPRING_TAP}
                                  key={chip}
                                  type="button"
                                  onClick={() =>
                                    updateManualEntry(
                                      line.key,
                                      appendQuickChip(line.manualPlywoodType, chip),
                                      line.manualSize
                                    )
                                  }
                                  className="min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  + {chip}
                                </motion.button>
                              ))}
                            </div>
                          )}

                          <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-2">
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Size (Write Manually)
                            </label>
                            <input
                              type="text"
                              value={line.manualSize}
                              onChange={(e) =>
                                updateManualEntry(line.key, line.manualPlywoodType, e.target.value)
                              }
                              placeholder={
                                isPlywoodTab
                                  ? 'Write size manually (e.g. 18mm, 12mm, 8x4 ft)...'
                                  : isMurabaTab
                                    ? 'Write size manually (e.g. 4m, 60cm, 70x70mm)...'
                                    : 'Write size manually (e.g. 2M x 2M, 0.30mm)...'
                              }
                              className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              {sizeChips.map((chip) => (
                                <motion.button
                                  whileTap={SPRING_TAP}
                                  key={chip}
                                  type="button"
                                  onClick={() =>
                                    updateManualEntry(
                                      line.key,
                                      line.manualPlywoodType,
                                      appendQuickChip(line.manualSize, chip)
                                    )
                                  }
                                  className="min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  + {chip}
                                </motion.button>
                              ))}
                            </div>
                          </div>

                          {line.materialId === '' &&
                            (line.manualPlywoodType.trim() !== '' || line.manualSize.trim() !== '') && (
                              <label className="flex items-center gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={line.saveToStock}
                                  onChange={(e) =>
                                    setLines((prev) =>
                                      prev.map((item) =>
                                        item.key === line.key
                                          ? { ...item, saveToStock: e.target.checked }
                                          : item
                                      )
                                    )
                                  }
                                  className="h-4 w-4 rounded border-slate-300 text-[#0F2942] focus:ring-amber-500"
                                />
                                <span>Save this item & size to Yard Stock for next time</span>
                              </label>
                            )}
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            3. {isBundled ? 'How Many Bundles?' : 'How Many Pieces?'}
                          </span>
                          <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                            = {formatNumber(line.totalPcs)} pcs
                          </span>
                        </div>

                        {isBundled ? (
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-2">
                              <motion.button
                                whileTap={SPRING_TAP}
                                type="button"
                                onClick={() => setLineBundles(line.key, line.bundles - 1)}
                                aria-label="Minus 1 bundle"
                                className="min-h-[48px] min-w-[52px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-2xs"
                              >
                                <Minus className="w-5 h-5" />
                              </motion.button>

                              <input
                                type="number"
                                min={0}
                                value={line.bundles}
                                onChange={(e) => setLineBundles(line.key, Number(e.target.value))}
                                className="flex-1 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-mono-num text-xl font-bold text-slate-900 dark:text-white"
                              />

                              <motion.button
                                whileTap={SPRING_TAP}
                                type="button"
                                onClick={() => setLineBundles(line.key, line.bundles + 1)}
                                aria-label="Plus 1 bundle"
                                className="min-h-[48px] min-w-[52px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-2xs"
                              >
                                <Plus className="w-5 h-5" />
                              </motion.button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {[0, 1, 2, 4, 6, 8, 10, 20].map((preset) => (
                                <motion.button
                                  whileTap={SPRING_TAP}
                                  key={preset}
                                  type="button"
                                  onClick={() => setLineBundles(line.key, preset)}
                                  className={`min-h-[38px] px-3 rounded-xl font-mono-num text-xs font-semibold border transition-colors ${
                                    line.bundles === preset
                                      ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-xs'
                                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                                  }`}
                                >
                                  {preset} bdl
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-2">
                              <motion.button
                                whileTap={SPRING_TAP}
                                type="button"
                                onClick={() => setLinePieces(line.key, line.totalPcs - 50)}
                                aria-label="Minus 50 pieces"
                                className="min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-2xs"
                              >
                                -50
                              </motion.button>
                              <input
                                type="number"
                                min={1}
                                value={line.totalPcs}
                                onChange={(e) => setLinePieces(line.key, Number(e.target.value))}
                                className="flex-1 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-mono-num text-xl font-bold text-slate-900 dark:text-white"
                              />
                              <motion.button
                                whileTap={SPRING_TAP}
                                type="button"
                                onClick={() => setLinePieces(line.key, line.totalPcs + 50)}
                                aria-label="Plus 50 pieces"
                                className="min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-2xs"
                              >
                                +50
                              </motion.button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {[100, 200, 300, 400, 500, 1000].map((preset) => (
                                <motion.button
                                  whileTap={SPRING_TAP}
                                  key={preset}
                                  type="button"
                                  onClick={() => setLinePieces(line.key, preset)}
                                  className={`min-h-[38px] px-3 rounded-xl font-mono-num text-xs font-semibold border transition-colors ${
                                    line.totalPcs === preset
                                      ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-xs'
                                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                                  }`}
                                >
                                  {preset} pcs
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {showMoreOptions && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">
                              Pcs in 1 Bundle
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={line.pcsPerBundle}
                              onChange={(e) => {
                                const val = Math.max(1, Number(e.target.value));
                                setLines((prev) =>
                                  prev.map((item) =>
                                    item.key === line.key
                                      ? {
                                          ...item,
                                          pcsPerBundle: val,
                                          totalPcs:
                                            item.bundles > 0 ? item.bundles * val : item.totalPcs,
                                        }
                                      : item
                                  )
                                );
                              }}
                              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">
                              Total Pieces
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={line.totalPcs}
                              onChange={(e) => setLinePieces(line.key, Number(e.target.value))}
                              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                            />
                          </div>
                          <div className="col-span-2 sm:col-span-1">
                            <label className="block text-[11px] text-slate-500 mb-1">
                              Price (AED / pc)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={line.rateAED}
                              onChange={(e) =>
                                setLines((prev) =>
                                  prev.map((item) =>
                                    item.key === line.key
                                      ? { ...item, rateAED: Math.max(0, Number(e.target.value)) }
                                      : item
                                  )
                                )
                              }
                              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Compact Separate Muraba Field */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 p-4 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Muraba (Separate Field)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {murabaPcs > 0
                        ? `${formatNumber(murabaPcs)} pcs selected`
                        : 'Optional — tap to add Muraba to this load'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {murabaPcs > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMurabaPcs(0);
                          setShowMurabaSection(false);
                        }}
                        className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                    <motion.button
                      whileTap={SPRING_TAP}
                      type="button"
                      onClick={() => setShowMurabaSection((v) => !v)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                        showMurabaSection || murabaPcs > 0
                          ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {showMurabaSection
                        ? 'Hide Muraba'
                        : murabaPcs > 0
                          ? `Edit Muraba (${formatNumber(murabaPcs)} pcs)`
                          : '+ Add Muraba'}
                    </motion.button>
                  </div>
                </div>

                {(showMurabaSection || murabaPcs > 0) && (
                  <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                    {/* Saved Muraba Quick Chips */}
                    <div className="flex flex-wrap gap-2">
                      {murabaItems.map((m) => {
                        const active = murabaMaterialId === m.id;
                        return (
                          <motion.button
                            whileTap={SPRING_TAP}
                            key={m.id}
                            type="button"
                            onClick={() => {
                              selectMurabaPreset(m.id);
                              setShowMurabaCustom(false);
                            }}
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                              active
                                ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-sm'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {m.name}
                          </motion.button>
                        );
                      })}
                      <motion.button
                        whileTap={SPRING_TAP}
                        type="button"
                        onClick={() => {
                          selectMurabaPreset('');
                          setShowMurabaCustom((v) => !v);
                        }}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                          showMurabaCustom || (murabaMaterialId === '' && murabaPcs > 0)
                            ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-400'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-dashed border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        + Custom Type / Size
                      </motion.button>
                    </div>

                    {/* Collapsible Manual Muraba Type & Size */}
                    {(showMurabaCustom || (murabaMaterialId === '' && (murabaType !== '' || murabaSize !== ''))) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3">
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Muraba Type / Color
                          </label>
                          <input
                            type="text"
                            value={murabaType}
                            onChange={(e) => updateMurabaManual(e.target.value, murabaSize)}
                            placeholder="e.g. Whitewood Blue, Austria White..."
                            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {MURABA_TYPE_CHIPS.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() =>
                                  updateMurabaManual(appendQuickChip(murabaType, chip), murabaSize)
                                }
                                className="min-h-[30px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
                              >
                                + {chip}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Muraba Size
                          </label>
                          <input
                            type="text"
                            value={murabaSize}
                            onChange={(e) => updateMurabaManual(murabaType, e.target.value)}
                            placeholder="e.g. 4m, 60cm, 70x70mm..."
                            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {MURABA_SIZE_CHIPS.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() =>
                                  updateMurabaManual(murabaType, appendQuickChip(murabaSize, chip))
                                }
                                className="min-h-[30px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
                              >
                                + {chip}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Muraba Pieces Counter */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => setMurabaPcs((p) => Math.max(0, p - 50))}
                          className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-2xs"
                        >
                          -50
                        </motion.button>
                        <input
                          type="number"
                          min={0}
                          value={murabaPcs}
                          onChange={(e) => setMurabaPcs(Math.max(0, Number(e.target.value)))}
                          aria-label="Muraba pieces"
                          className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-mono-num text-lg font-bold text-slate-900 dark:text-white"
                        />
                        <motion.button
                          whileTap={SPRING_TAP}
                          type="button"
                          onClick={() => setMurabaPcs((p) => p + 50)}
                          className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-2xs"
                        >
                          +50
                        </motion.button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[0, 100, 200, 300, 400, 500, 1000].map((preset) => (
                          <motion.button
                            whileTap={SPRING_TAP}
                            key={preset}
                            type="button"
                            onClick={() => setMurabaPcs(preset)}
                            className={`min-h-[36px] px-2.5 rounded-xl font-mono-num text-xs font-semibold border transition-colors ${
                              murabaPcs === preset
                                ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-xs'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {preset} pcs
                          </motion.button>
                        ))}
                      </div>
                    </div>

                    {showMoreOptions && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
                        <div className="flex-1">
                          <label className="block text-[11px] text-slate-500 mb-1">
                            Muraba Price (AED / pc)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={murabaRate}
                            onChange={(e) => setMurabaRate(Math.max(0, Number(e.target.value)))}
                            className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                          />
                        </div>
                      </div>
                    )}

                    {murabaMaterialId === '' && murabaPcs > 0 && (
                      <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={murabaSaveToStock}
                          onChange={(e) => setMurabaSaveToStock(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-[#0F2942] focus:ring-amber-500"
                        />
                        <span>Save this Muraba & size to Yard Stock for next time</span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              {/* Hidden More Options Drawer (Driver, Add More Items, Price, Date, Note) */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowMoreOptions((v) => !v)}
                  className="w-full min-h-[44px] flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-4 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <span className="truncate">
                    More Options · Driver: {driverName || 'None'} · Price · Date · Note
                  </span>
                  {showMoreOptions ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>

                <AnimatePresence>
                  {showMoreOptions && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={SPRING_CARD}
                      className="mt-3 space-y-3.5 rounded-xl border border-slate-200 dark:border-slate-800 p-4"
                    >
                      {/* Driver Picker */}
                      <div>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                          Driver {status === 'Booked' ? '(Optional)' : ''}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {status === 'Booked' && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowCustomDriver(false);
                                setDriverName('To Be Assigned');
                              }}
                              className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border ${
                                !showCustomDriver && driverName === 'To Be Assigned'
                                  ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              To Be Assigned
                            </button>
                          )}
                          {state.knownDrivers.map((d) => {
                            const active = !showCustomDriver && driverName === d;
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() => {
                                  setShowCustomDriver(false);
                                  setDriverName(d);
                                }}
                                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border ${
                                  active
                                    ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {d}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => {
                              setShowCustomDriver(true);
                              setDriverName('');
                            }}
                            className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border ${
                              showCustomDriver
                                ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-400'
                                : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-dashed border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            + Other
                          </button>
                        </div>
                        {showCustomDriver && (
                          <input
                            type="text"
                            value={driverName}
                            onChange={(e) => setDriverName(e.target.value)}
                            placeholder="Write driver name..."
                            className="mt-2 w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={addLine}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Another Item to Same Load</span>
                      </button>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                            Vehicle
                          </label>
                          <select
                            value={vehicleType}
                            onChange={(e) =>
                              setVehicleType(
                                e.target.value as 'Pickup' | 'Truck' | 'Self-Collect'
                              )
                            }
                            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm"
                          >
                            <option value="Pickup">Pickup</option>
                            <option value="Truck">Truck</option>
                            <option value="Self-Collect">Self-Collect</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                            Status
                          </label>
                          <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value as DispatchStatus)}
                            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm"
                          >
                            <option value="Booked">Booked</option>
                            <option value="Pending">Pending</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Invoiced">Bill Done</option>
                          </select>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Write note (optional)..."
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                      />

                      <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={deductStock}
                          onChange={(e) => setDeductStock(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-[#0F2942] focus:ring-amber-500"
                        />
                        <span>Minus pieces from Yard Stock automatically</span>
                      </label>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </form>

            <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-3.5 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl">
              <div className="text-xs text-slate-600 dark:text-slate-300 font-mono-num">
                Total:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {formatNumber(grandTotalPcs)} pcs
                </strong>
                {state.preferences.showPrices && grandTotalAED > 0 && (
                  <span> · AED {formatAED(grandTotalAED)}</span>
                )}
              </div>
              <div className="flex items-center gap-2.5">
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
                  {status === 'Booked'
                    ? 'Save Booking'
                    : status === 'Pending' || status === 'Loaded'
                      ? 'Save Pending Load'
                      : 'Save Load'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
