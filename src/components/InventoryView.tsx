import React, { useMemo, useState } from 'react';
import { AlertTriangle, Boxes, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLedgerStore } from '../store/useLedgerStore';
import { MaterialCategory, MaterialItem, PlywoodGroup } from '../types';
import { formatNumber } from '../utils/formatters';
import {
  CARD_SURFACE,
  SPRING_CARD,
  SPRING_PILL,
  SPRING_SHEET,
  SPRING_TAP,
} from '../utils/motion';
import {
  HARDWARE_SIZE_CHIPS,
  MURABA_SIZE_CHIPS,
  MURABA_TYPE_CHIPS,
  OTHER_PLYWOOD_GUIDE,
  PLYWOOD_BRAND_CHIPS,
  PLYWOOD_GROUPS,
  PLYWOOD_SIZE_CHIPS,
  appendQuickChip,
  buildManualItemLabel,
  buildPlywoodLabel,
  getPlywoodGroupMeta,
  resolveMaterialPlywoodGroup,
} from '../utils/plywood';

export const InventoryView: React.FC = () => {
  const {
    state,
    addMaterial,
    updateMaterialRate,
    restockMaterial,
    setMaterialStock,
    deleteMaterial,
    clearAllStockCounts,
  } = useLedgerStore();
  const [categoryFilter, setCategoryFilter] = useState<'All' | MaterialCategory>('All');
  const [plywoodFilter, setPlywoodFilter] = useState<'all' | PlywoodGroup>('all');
  const [search, setSearch] = useState('');
  const [confirmZeroAll, setConfirmZeroAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Stock update modal (Set exact stock manually OR Add incoming stock)
  const [stockTarget, setStockTarget] = useState<MaterialItem | null>(null);
  const [stockMode, setStockMode] = useState<'set' | 'add'>('set');
  const [bundlesInput, setBundlesInput] = useState('0');
  const [looseInput, setLooseInput] = useState('0');
  const [editSizeInput, setEditSizeInput] = useState('');
  const [stockNote, setStockNote] = useState('');

  // Add new item modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<MaterialCategory>('Plywood');
  const [newPlywoodGroup, setNewPlywoodGroup] = useState<PlywoodGroup>('green-pvc');
  const [newSpec, setNewSpec] = useState('');
  const [newPcsPerBundle, setNewPcsPerBundle] = useState('50');
  const [newRate, setNewRate] = useState('60');
  const [newBundles, setNewBundles] = useState('0');
  const [newLoose, setNewLoose] = useState('0');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.materials.filter((m) => {
      if (categoryFilter !== 'All' && m.category !== categoryFilter) return false;
      if (
        (categoryFilter === 'All' || categoryFilter === 'Plywood') &&
        plywoodFilter !== 'all'
      ) {
        if (m.category !== 'Plywood') return false;
        if (resolveMaterialPlywoodGroup(m) !== plywoodFilter) return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.spec.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [state.materials, categoryFilter, plywoodFilter, search]);

  const openStockModal = (item: MaterialItem) => {
    setStockTarget(item);
    setStockMode('set');
    setBundlesInput(String(item.stockBundles));
    setLooseInput(String(item.stockLoosePcs));
    setEditSizeInput(item.spec);
    setStockNote('');
  };

  const handleOpenAddModal = () => {
    if (plywoodFilter !== 'all') {
      setNewCat('Plywood');
      setNewPlywoodGroup(plywoodFilter);
      setNewPcsPerBundle('50');
    } else if (categoryFilter !== 'All') {
      setNewCat(categoryFilter);
      setNewPcsPerBundle(categoryFilter === 'Plywood' ? '50' : '1');
    }
    setShowAddModal(true);
  };

  const handleStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockTarget) return;
    if (stockMode === 'set') {
      setMaterialStock(
        stockTarget.id,
        Number(bundlesInput) || 0,
        Number(looseInput) || 0,
        editSizeInput,
        stockNote
      );
    } else {
      restockMaterial(
        stockTarget.id,
        Number(bundlesInput) || 0,
        Number(looseInput) || 0,
        stockNote
      );
    }
    setStockTarget(null);
    setStockNote('');
  };

  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() && !newSpec.trim()) return;

    const cleanSize = newSpec.trim();
    const finalName =
      newCat === 'Plywood'
        ? buildPlywoodLabel(newPlywoodGroup, newName, cleanSize)
        : newCat === 'Muraba'
          ? buildManualItemLabel('Muraba', newName, cleanSize)
          : newName.trim() || `${newCat} ${cleanSize}`.trim();

    const defaultSpec =
      newCat === 'Plywood'
        ? getPlywoodGroupMeta(newPlywoodGroup).label
        : 'Standard Yard Size';

    addMaterial({
      name: finalName,
      category: newCat,
      plywoodGroup: newCat === 'Plywood' ? newPlywoodGroup : undefined,
      spec: cleanSize || defaultSpec,
      defaultPcsPerBundle: Math.max(1, Number(newPcsPerBundle) || 1),
      defaultRateAED: Math.max(0, Number(newRate) || 0),
      stockBundles: Math.max(0, Number(newBundles) || 0),
      stockLoosePcs: Math.max(0, Number(newLoose) || 0),
      lowStockThresholdPcs: 100,
    });
    setNewName('');
    setNewSpec('');
    setNewBundles('0');
    setNewLoose('0');
    setShowAddModal(false);
  };

  const activeSizeChips =
    newCat === 'Plywood'
      ? PLYWOOD_SIZE_CHIPS
      : newCat === 'Muraba'
        ? MURABA_SIZE_CHIPS
        : HARDWARE_SIZE_CHIPS;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 p-1 self-start overflow-x-auto max-w-full">
          {(['All', 'Plywood', 'Muraba', 'GI Fencing', 'Hardware'] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  if (cat !== 'All' && cat !== 'Plywood') {
                    setPlywoodFilter('all');
                  }
                }}
                className={`relative px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="stock-cat-pill"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Plywood, Muraba, size..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {!confirmZeroAll ? (
            <motion.button
              whileTap={SPRING_TAP}
              type="button"
              onClick={() => setConfirmZeroAll(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Zero All Stock</span>
            </motion.button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  clearAllStockCounts();
                  setConfirmZeroAll(false);
                }}
                className="min-h-[44px] rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white whitespace-nowrap"
              >
                Confirm Zero
              </button>
              <button
                type="button"
                onClick={() => setConfirmZeroAll(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}

          <motion.button
            whileTap={SPRING_TAP}
            type="button"
            onClick={handleOpenAddModal}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Stock Item</span>
          </motion.button>
        </div>
      </div>

      {/* 3 Main Plywood Tabs + 4th Other Plywood Tab */}
      {(categoryFilter === 'All' || categoryFilter === 'Plywood') && (
        <div className={`${CARD_SURFACE} p-2 flex items-center gap-1.5 overflow-x-auto`}>
          <button
            type="button"
            onClick={() => setPlywoodFilter('all')}
            className={`relative min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
              plywoodFilter === 'all'
                ? 'text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            {plywoodFilter === 'all' && (
              <motion.div
                layoutId="plywood-subtab-pill"
                transition={SPRING_PILL}
                className="absolute inset-0 rounded-xl bg-[#0F2942] dark:bg-amber-500 shadow-xs"
              />
            )}
            <span className="relative z-10">
              {categoryFilter === 'Plywood' ? 'All Plywood' : 'All Materials'}
            </span>
          </button>

          {PLYWOOD_GROUPS.map((group) => {
            const active = plywoodFilter === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  setCategoryFilter('Plywood');
                  setPlywoodFilter(group.id);
                }}
                className={`relative min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white dark:text-slate-950'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="plywood-subtab-pill"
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
        </div>
      )}

      {/* Other Plywood Reference Strip */}
      <AnimatePresence>
        {plywoodFilter === 'other-plywood' && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_CARD}
            className={`${CARD_SURFACE} p-4`}
          >
            <div className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
              Other Plywood Types in Yard
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800">
              {OTHER_PLYWOOD_GUIDE.map((entry, idx) => (
                <div
                  key={entry.title}
                  className={idx > 0 ? 'pt-2 sm:pt-0 sm:pl-3' : ''}
                >
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {entry.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {entry.examples}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Elevated Stock Box */}
      <div className={`${CARD_SURFACE} overflow-hidden`}>
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Boxes className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              No stock items found
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="mt-3 min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] dark:bg-amber-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Stock Item Manually</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <th className="py-3.5 px-4">Item Name & Size</th>
                  <th className="py-3.5 px-3">Type</th>
                  <th className="py-3.5 px-3 text-right">Bundles</th>
                  <th className="py-3.5 px-3 text-right">Pieces Left</th>
                  <th className="py-3.5 px-3 text-right">Price (AED)</th>
                  <th className="py-3.5 px-4 text-right">Manual Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filtered.map((m) => {
                  const totalPcs = m.stockBundles * m.defaultPcsPerBundle + m.stockLoosePcs;
                  const isLow = totalPcs > 0 && totalPcs <= m.lowStockThresholdPcs;
                  const plywoodGroup = resolveMaterialPlywoodGroup(m);
                  const groupMeta = plywoodGroup ? getPlywoodGroupMeta(plywoodGroup) : null;
                  const isConfirmingDel = confirmDeleteId === m.id;
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">{m.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {m.spec}
                          {m.defaultPcsPerBundle > 1 && ` · ${m.defaultPcsPerBundle} pcs in 1 bundle`}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {groupMeta ? groupMeta.label : m.category}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-slate-700 dark:text-slate-300">
                        {m.stockBundles > 0 ? formatNumber(m.stockBundles) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num">
                        <div
                          className={`font-semibold ${
                            totalPcs === 0
                              ? 'text-slate-400 dark:text-slate-500'
                              : isLow
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {formatNumber(totalPcs)}
                        </div>
                        {isLow && (
                          <div className="inline-flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Low stock</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={m.defaultRateAED}
                          onChange={(e) => updateMaterialRate(m.id, Number(e.target.value))}
                          aria-label={`Price AED for ${m.name}`}
                          className="w-20 min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-right font-mono-num text-xs text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <motion.button
                            whileTap={SPRING_TAP}
                            type="button"
                            onClick={() => openStockModal(m)}
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit Stock</span>
                          </motion.button>

                          {!isConfirmingDel ? (
                            <motion.button
                              whileTap={SPRING_TAP}
                              type="button"
                              onClick={() => setConfirmDeleteId(m.id)}
                              aria-label={`Remove ${m.name}`}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/60"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteMaterial(m.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="min-h-[36px] rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white"
                              >
                                Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 px-2 text-xs text-slate-600 dark:text-slate-300"
                              >
                                No
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit / Add Stock Modal */}
      <AnimatePresence>
        {stockTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setStockTarget(null);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.97 }}
              transition={SPRING_SHEET}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2E] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate pr-2">
                  {stockTarget.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setStockTarget(null)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setStockMode('set');
                    setBundlesInput(String(stockTarget.stockBundles));
                    setLooseInput(String(stockTarget.stockLoosePcs));
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    stockMode === 'set'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Set Exact Stock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStockMode('add');
                    setBundlesInput('5');
                    setLooseInput('0');
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    stockMode === 'add'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  + Add New Stock
                </button>
              </div>

              <form onSubmit={handleStockSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {stockMode === 'set' ? 'Total Bundles' : 'Add Bundles'} ({stockTarget.defaultPcsPerBundle} pcs/bdl)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={bundlesInput}
                      onChange={(e) => setBundlesInput(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {stockMode === 'set' ? 'Loose Pieces' : 'Add Loose Pieces'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={looseInput}
                      onChange={(e) => setLooseInput(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-num"
                    />
                  </div>
                </div>

                {stockMode === 'set' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Size / Spec (Write Manually)
                    </label>
                    <input
                      type="text"
                      value={editSizeInput}
                      onChange={(e) => setEditSizeInput(e.target.value)}
                      placeholder="e.g. 18mm, 4m, 70x70mm..."
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    value={stockNote}
                    onChange={(e) => setStockNote(e.target.value)}
                    placeholder={stockMode === 'set' ? 'Yard count check...' : 'New container came in...'}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="button"
                    onClick={() => setStockTarget(null)}
                    className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#0F2942] dark:bg-amber-500 text-sm font-semibold text-white dark:text-slate-950"
                  >
                    Save Stock
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Material Modal (Manual Stock, Muraba, Plywood, Size) */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAddModal(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.97 }}
              transition={SPRING_SHEET}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2E] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Add Stock Item Manually
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateMaterial} className="mt-4 space-y-3.5 max-h-[75vh] overflow-y-auto pr-0.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Category
                    </label>
                    <select
                      value={newCat}
                      onChange={(e) => {
                        const cat = e.target.value as MaterialCategory;
                        setNewCat(cat);
                        setNewPcsPerBundle(cat === 'Plywood' ? '50' : '1');
                      }}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                    >
                      <option value="Plywood">Plywood</option>
                      <option value="Muraba">Muraba</option>
                      <option value="GI Fencing">GI Fencing</option>
                      <option value="Hardware">Hardware</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Price per Piece (AED)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={newRate}
                      onChange={(e) => setNewRate(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-num"
                    />
                  </div>
                </div>

                {newCat === 'Plywood' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Plywood Tab
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {PLYWOOD_GROUPS.map((group) => {
                        const active = newPlywoodGroup === group.id;
                        return (
                          <button
                            key={group.id}
                            type="button"
                            onClick={() => setNewPlywoodGroup(group.id)}
                            className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold text-left transition-colors ${
                              active
                                ? 'bg-[#0F2942] dark:bg-amber-500 text-white dark:text-slate-950 border-transparent shadow-xs'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`w-2.5 h-2.5 rounded-xs shrink-0 border border-black/15 dark:border-white/25 ${group.swatchClass}`}
                            />
                            <span className="truncate">{group.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {newCat === 'Plywood'
                      ? 'Plywood Type (Write Manually)'
                      : newCat === 'Muraba'
                        ? 'Muraba Type / Color (Write Manually)'
                        : 'Item Name (Write Manually)'}
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={
                      newCat === 'Plywood'
                        ? getPlywoodGroupMeta(newPlywoodGroup).placeholder
                        : newCat === 'Muraba'
                          ? 'e.g. Whitewood Blue, Austria White...'
                          : 'e.g. GI Fencing Panel, Seam Wire...'
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                  />
                  {newCat === 'Plywood' && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PLYWOOD_BRAND_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setNewName((prev) => appendQuickChip(prev, chip))}
                          className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          + {chip}
                        </button>
                      ))}
                    </div>
                  )}
                  {newCat === 'Muraba' && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {MURABA_TYPE_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setNewName((prev) => appendQuickChip(prev, chip))}
                          className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          + {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Size (Write Manually)
                  </label>
                  <input
                    type="text"
                    value={newSpec}
                    onChange={(e) => setNewSpec(e.target.value)}
                    placeholder={
                      newCat === 'Plywood'
                        ? 'e.g. 18mm, 12mm, 8x4 ft...'
                        : newCat === 'Muraba'
                          ? 'e.g. 4m, 60cm, 70x70mm...'
                          : 'e.g. 2M x 2M, 0.30mm...'
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeSizeChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setNewSpec((prev) => appendQuickChip(prev, chip))}
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Pcs / Bundle
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={newPcsPerBundle}
                      onChange={(e) => setNewPcsPerBundle(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Bundles Now
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newBundles}
                      onChange={(e) => setNewBundles(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Loose Pcs
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newLoose}
                      onChange={(e) => setNewLoose(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono-num"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileTap={SPRING_TAP}
                    type="submit"
                    className="min-h-[42px] px-5 rounded-xl bg-[#0F2942] dark:bg-amber-500 text-sm font-semibold text-white dark:text-slate-950"
                  >
                    Save Item
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
