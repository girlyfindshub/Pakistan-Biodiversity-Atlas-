import type { GbifOccurrence } from '../types/biodiversity';

export interface FacetBucket {
  name: string;
  count: number;
}

export interface PakistanGbifAnalytics {
  fetchedAt: string;
  totalRecords: number;
  georeferencedCount: number;
  noGeospatialIssueCount: number;
  highUncertaintyCount: number;
  undatedCount: number;
  basisOfRecord: FacetBucket[];
  yearCounts: Array<{ year: number; count: number }>;
  stateProvinces: FacetBucket[];
  kingdoms: FacetBucket[];
}

export interface VoucherQualityAudit {
  level: 'Clean' | 'Caution' | 'Limited';
  issues: string[];
}

const GBIF_SEARCH = 'https://api.gbif.org/v1/occurrence/search';
const KINGDOM_LABELS: Record<string, string> = {
  '1': 'Animalia',
  '2': 'Archaea',
  '3': 'Bacteria',
  '4': 'Chromista',
  '5': 'Fungi',
  '6': 'Plantae',
  '7': 'Protozoa',
  '8': 'Viruses',
  '0': 'Incertae sedis',
};

let cachedAnalytics: PakistanGbifAnalytics | null = null;

async function fetchCountAndFacets(
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<{ count: number; facets: Array<{ field: string; counts: FacetBucket[] }> }> {
  const qs = new URLSearchParams({ country: 'PK', limit: '0', ...params });
  const res = await fetch(`${GBIF_SEARCH}?${qs.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`GBIF Analytics HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchPakistanGbifAnalytics(
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<PakistanGbifAnalytics> {
  if (cachedAnalytics && !forceRefresh) return cachedAnalytics;

  const [
    baseRes,
    geoRes,
    noIssueRes,
    highUncRes,
    yearRes,
    provRes,
    kingdomRes,
  ] = await Promise.all([
    fetchCountAndFacets({ facet: 'basisOfRecord', facetLimit: '12' }, signal),
    fetchCountAndFacets({ hasCoordinate: 'true' }, signal),
    fetchCountAndFacets({ hasCoordinate: 'true', hasGeospatialIssue: 'false' }, signal),
    fetchCountAndFacets({ coordinateUncertaintyInMeters: '10000,*' }, signal),
    fetchCountAndFacets({ facet: 'year', facetLimit: '100' }, signal),
    fetchCountAndFacets({ facet: 'stateProvince', facetLimit: '16' }, signal),
    fetchCountAndFacets({ facet: 'kingdomKey', facetLimit: '10' }, signal),
  ]);

  const totalRecords = baseRes.count ?? 0;
  const basisOfRecord = baseRes.facets?.[0]?.counts ?? [];

  const rawYearCounts = yearRes.facets?.[0]?.counts ?? [];
  const yearCounts = rawYearCounts
    .map((b) => ({ year: Number(b.name), count: b.count }))
    .filter((y) => Number.isFinite(y.year) && y.year >= 1970 && y.year <= new Date().getFullYear())
    .sort((a, b) => a.year - b.year);

  const datedSum = rawYearCounts.reduce((acc, b) => acc + b.count, 0);
  const undatedCount = Math.max(0, totalRecords - datedSum);

  const stateProvinces = (provRes.facets?.[0]?.counts ?? []).slice(0, 12);
  const kingdoms = (kingdomRes.facets?.[0]?.counts ?? []).map((b) => ({
    name: KINGDOM_LABELS[b.name] ?? `Kingdom ${b.name}`,
    count: b.count,
  }));

  const result: PakistanGbifAnalytics = {
    fetchedAt: new Date().toISOString(),
    totalRecords,
    georeferencedCount: geoRes.count ?? 0,
    noGeospatialIssueCount: noIssueRes.count ?? 0,
    highUncertaintyCount: highUncRes.count ?? 0,
    undatedCount,
    basisOfRecord,
    yearCounts,
    stateProvinces,
    kingdoms,
  };

  cachedAnalytics = result;
  return result;
}

export function auditVoucherQuality(
  occ: GbifOccurrence & { coordinateUncertaintyInMeters?: number; issues?: string[] },
): VoucherQualityAudit {
  const issues: string[] = [];

  if (occ.decimalLatitude == null || occ.decimalLongitude == null) {
    issues.push('No coordinates');
  } else {
    // Check rough Pakistan bounding box (23.5–37.2 N, 60.5–77.5 E)
    if (
      occ.decimalLatitude < 23.2 ||
      occ.decimalLatitude > 37.5 ||
      occ.decimalLongitude < 60.5 ||
      occ.decimalLongitude > 77.8
    ) {
      issues.push('Coordinate outlier');
    }
  }

  if (
    typeof occ.coordinateUncertaintyInMeters === 'number' &&
    occ.coordinateUncertaintyInMeters > 10000
  ) {
    issues.push(`High uncertainty (${Math.round(occ.coordinateUncertaintyInMeters / 1000)} km)`);
  }

  if (!occ.eventDate && !occ.year) {
    issues.push('Undated');
  }

  if (!occ.locality && !occ.stateProvince) {
    issues.push('No locality');
  }

  if (!occ.institutionCode && occ.basisOfRecord === 'PRESERVED_SPECIMEN') {
    issues.push('No institution code');
  }

  const level: VoucherQualityAudit['level'] =
    issues.some((i) => i.includes('outlier') || i.includes('No coordinates'))
      ? 'Limited'
      : issues.length > 0
        ? 'Caution'
        : 'Clean';

  return { level, issues };
}
