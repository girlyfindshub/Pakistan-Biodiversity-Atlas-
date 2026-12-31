import type { GbifOccurrence } from '../types/biodiversity';

export interface GbifSearchResponse {
  count: number;
  endOfRecords: boolean;
  results: GbifOccurrence[];
}

const occurrenceCache = new Map<string, GbifSearchResponse>();

const GBIF_BASE = 'https://api.gbif.org/v1';

export async function fetchGbifOccurrencesForSpecies(
  scientificName: string,
  limit = 25,
  signal?: AbortSignal,
): Promise<GbifSearchResponse> {
  const key = `species:${scientificName}:${limit}`;
  const cached = occurrenceCache.get(key);
  if (cached) return cached;

  const params = new URLSearchParams({
    country: 'PK',
    scientificName,
    limit: String(limit),
    hasGeospatialIssue: 'false',
  });

  const res = await fetch(`${GBIF_BASE}/occurrence/search?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`GBIF API returned HTTP ${res.status}. Live occurrence records are temporarily unavailable.`);
  }

  const data = (await res.json()) as GbifSearchResponse;
  occurrenceCache.set(key, data);
  return data;
}

export async function searchGbifPakistan(
  query: string,
  limit = 18,
  offset = 0,
  signal?: AbortSignal,
): Promise<GbifSearchResponse> {
  const trimmed = query.trim();
  const key = `search:${trimmed}:${limit}:${offset}`;
  const cached = occurrenceCache.get(key);
  if (cached) return cached;

  const params = new URLSearchParams({
    country: 'PK',
    limit: String(limit),
    offset: String(offset),
    hasGeospatialIssue: 'false',
  });
  if (trimmed) {
    params.set('q', trimmed);
  }

  const res = await fetch(`${GBIF_BASE}/occurrence/search?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`GBIF API returned HTTP ${res.status}. Unable to load live Pakistan occurrence records.`);
  }

  const data = (await res.json()) as GbifSearchResponse;
  occurrenceCache.set(key, data);
  return data;
}

export function formatBasisOfRecord(basis?: string): string {
  if (!basis) return 'Unrecorded';
  const map: Record<string, string> = {
    HUMAN_OBSERVATION: 'Human observation',
    PRESERVED_SPECIMEN: 'Preserved specimen',
    MACHINE_OBSERVATION: 'Machine observation',
    OBSERVATION: 'Field observation',
    LIVING_SPECIMEN: 'Living specimen',
    FOSSIL_SPECIMEN: 'Fossil specimen',
    MATERIAL_SAMPLE: 'Material sample',
  };
  return map[basis] ?? basis.replace(/_/g, ' ').toLowerCase();
}
