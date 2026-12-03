import { MaterialItem, PlywoodGroup } from '../types';

export interface PlywoodGroupMeta {
  id: PlywoodGroup;
  label: string;
  shortLabel: string;
  swatchClass: string;
  placeholder: string;
  helperText: string;
}

export const PLYWOOD_GROUPS: PlywoodGroupMeta[] = [
  {
    id: 'green-pvc',
    label: 'Plywood Green',
    shortLabel: 'Green',
    swatchClass: 'bg-emerald-600',
    placeholder: 'Write Plywood type manually (e.g. Camel, Grand Plex, Jabal Shaiqa)...',
    helperText: 'Green film faced shuttering plywood',
  },
  {
    id: 'black-pvc',
    label: 'Plywood Black',
    shortLabel: 'Black',
    swatchClass: 'bg-slate-900 dark:bg-slate-200',
    placeholder: 'Write Plywood type manually (e.g. Black Film, Phenolic)...',
    helperText: 'Black film faced shuttering plywood',
  },
  {
    id: 'brown-pvc',
    label: 'Plywood Brown',
    shortLabel: 'Brown',
    swatchClass: 'bg-amber-800',
    placeholder: 'Write Plywood type manually (e.g. Brown Film, Shuttering)...',
    helperText: 'Brown film faced shuttering plywood',
  },
  {
    id: 'other-plywood',
    label: 'Other Plywood',
    shortLabel: 'Other Plywood',
    swatchClass: 'bg-amber-500',
    placeholder: 'Write Plywood type manually (e.g. Yellow, Marine, Commercial)...',
    helperText: 'Yellow, Marine / Waterproof, Commercial & other boards',
  },
];

export const PLYWOOD_BRAND_CHIPS: string[] = [
  'Camel',
  'Grand Plex',
  'Jabal Shaiqa',
  'Al Nouf',
  'Marine',
  'Commercial',
];

export const PLYWOOD_SIZE_CHIPS: string[] = [
  '18mm',
  '12mm',
  '21mm',
  '9mm',
  '8x4 ft',
];

export const MURABA_TYPE_CHIPS: string[] = [
  'Whitewood',
  'Blue',
  'White',
  'Yellow',
  'Austria',
  'Romania',
];

export const MURABA_SIZE_CHIPS: string[] = [
  '4m',
  '3.6m',
  '3m',
  '60cm',
  '70x70mm',
  '75x75mm',
  '100x100mm',
];

export const HARDWARE_SIZE_CHIPS: string[] = [
  '2M x 2M',
  '1.80m · 0.30mm',
  '25kg Roll',
  'Standard',
];

export const OTHER_PLYWOOD_GUIDE: { title: string; examples: string }[] = [
  { title: 'Yellow Film Plywood', examples: 'Camel Yellow, Grand Plex Yellow, Al Nouf Yellow' },
  { title: 'Marine / Waterproof', examples: '12mm, 18mm, 21mm WBP Marine Shuttering' },
  { title: 'Commercial / White', examples: 'Ordinary Red/White Core, Softwood Packing' },
  { title: 'Common Bundle Packing', examples: '42 pcs, 45 pcs, 50 pcs, 55 pcs per bundle' },
];

export function getPlywoodGroupMeta(group: PlywoodGroup): PlywoodGroupMeta {
  return PLYWOOD_GROUPS.find((g) => g.id === group) || PLYWOOD_GROUPS[0];
}

export function inferPlywoodGroup(name: string, spec = ''): PlywoodGroup {
  const combined = `${name} ${spec}`.toLowerCase();
  if (combined.includes('green')) return 'green-pvc';
  if (combined.includes('black')) return 'black-pvc';
  if (combined.includes('brown')) return 'brown-pvc';
  return 'other-plywood';
}

export function resolveMaterialPlywoodGroup(mat: MaterialItem): PlywoodGroup | undefined {
  if (mat.category !== 'Plywood') return undefined;
  return mat.plywoodGroup || inferPlywoodGroup(mat.name, mat.spec);
}

export function stripPvcWord(text: string): string {
  return text
    .replace(/\bpp\/pvc\b/gi, 'Film')
    .replace(/\bpvc\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+·\s+·/g, ' ·')
    .trim();
}

export function appendQuickChip(current: string, chip: string): string {
  const trimmed = current.trim();
  if (!trimmed) return chip;
  const lowerTokens = trimmed.toLowerCase().split(/\s+/);
  if (lowerTokens.includes(chip.toLowerCase())) return trimmed;
  return `${trimmed} ${chip}`;
}

export function buildPlywoodLabel(group: PlywoodGroup, manualType: string, manualSize = ''): string {
  const meta = getPlywoodGroupMeta(group);
  const cleanType = stripPvcWord(manualType);
  const cleanSize = manualSize.trim();

  let base = meta.label;
  if (cleanType) {
    const lowerType = cleanType.toLowerCase();
    const lowerLabel = meta.label.toLowerCase();
    if (lowerType.includes(lowerLabel)) {
      base = cleanType;
    } else if (group === 'other-plywood') {
      base = lowerType.includes('plywood') ? cleanType : `${cleanType} Plywood`;
    } else {
      base = `${meta.label} · ${cleanType}`;
    }
  }

  if (cleanSize && !base.toLowerCase().includes(cleanSize.toLowerCase())) {
    return `${base} (${cleanSize})`;
  }
  return base;
}

export function buildManualItemLabel(prefix: string, manualType: string, manualSize = ''): string {
  const cleanType = manualType.trim();
  const cleanSize = manualSize.trim();

  let base = cleanType || prefix;
  if (cleanType && prefix && !cleanType.toLowerCase().includes(prefix.toLowerCase())) {
    base = `${prefix} · ${cleanType}`;
  }

  if (cleanSize && !base.toLowerCase().includes(cleanSize.toLowerCase())) {
    return `${base} (${cleanSize})`;
  }
  return base;
}
