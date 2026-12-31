import rawChecklist from './gbifPakistanChecklist.json';
import { ALL_SPECIES } from './species';

export interface GbifChecklistEntry {
  gbifKey: number;
  scientificName: string;
  canonicalName: string;
  authorship: string;
  commonName: string;
  groupHint: string;
  occurrenceCountPK: number;
  kingdom: string;
  phylum: string;
  className: string;
  order: string;
  family: string;
  genus: string;
  taxonomicStatus: string;
}

export const GBIF_CHECKLIST: GbifChecklistEntry[] = rawChecklist as GbifChecklistEntry[];

// Map curated species by canonical scientific name (lowercased) for deduplication
const curatedByName = new Map(
  ALL_SPECIES.map((s) => [s.scientificName.trim().toLowerCase(), s]),
);

export const CHECKLIST_NON_DUPLICATES: GbifChecklistEntry[] = GBIF_CHECKLIST.filter(
  (g) => !curatedByName.has(g.canonicalName.trim().toLowerCase()),
);

export interface UnifiedCatalogItem {
  id: string;
  routeSlug: string;
  isCurated: boolean;
  commonName: string;
  scientificName: string;
  authorship?: string;
  groupLabel: string;
  kingdom: string;
  phylum: string;
  className: string;
  order: string;
  family: string;
  genus: string;
  occurrenceCountPK?: number;
  conservationStatus?: string;
  occurrenceStatus?: string;
  gbifKey?: number;
}

export const UNIFIED_SPECIES_CATALOG: UnifiedCatalogItem[] = [
  ...ALL_SPECIES.map((s) => {
    const matchedGbif = GBIF_CHECKLIST.find(
      (g) => g.canonicalName.trim().toLowerCase() === s.scientificName.trim().toLowerCase(),
    );
    return {
      id: `curated-${s.slug}`,
      routeSlug: s.slug,
      isCurated: true,
      commonName: s.commonName,
      scientificName: s.scientificName,
      authorship: s.taxonomy.authority,
      groupLabel: s.group,
      kingdom: s.taxonomy.kingdom,
      phylum: s.taxonomy.phylumOrDivision,
      className: s.taxonomy.className,
      order: s.taxonomy.order,
      family: s.taxonomy.family,
      genus: s.taxonomy.genus,
      occurrenceCountPK: matchedGbif?.occurrenceCountPK,
      conservationStatus: s.conservationStatus,
      occurrenceStatus: s.occurrenceStatus,
      gbifKey: matchedGbif?.gbifKey,
    };
  }),
  ...CHECKLIST_NON_DUPLICATES.map((g) => ({
    id: `gbif-${g.gbifKey}`,
    routeSlug: `gbif-${g.gbifKey}`,
    isCurated: false,
    commonName: g.commonName || '',
    scientificName: g.canonicalName,
    authorship: g.authorship,
    groupLabel: g.groupHint,
    kingdom: g.kingdom,
    phylum: g.phylum,
    className: g.className,
    order: g.order,
    family: g.family,
    genus: g.genus,
    occurrenceCountPK: g.occurrenceCountPK,
    gbifKey: g.gbifKey,
  })),
];

export const TOTAL_CATALOG_SPECIES_COUNT = UNIFIED_SPECIES_CATALOG.length;

export function getGbifEntryByKey(key: number): GbifChecklistEntry | undefined {
  return GBIF_CHECKLIST.find((g) => g.gbifKey === key);
}

export function getChecklistGroups(): Array<{ label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const item of UNIFIED_SPECIES_CATALOG) {
    const label = item.groupLabel;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}
