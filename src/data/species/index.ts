import type { BiologicalGroup, HabitatType, Kingdom, OccurrenceStatus, ProvinceId, SpeciesRecord } from '../../types/biodiversity';
import { ANIMALS_INVERTEBRATES } from './animalsInvertebrates';
import { ANIMALS_VERTEBRATES } from './animalsVertebrates';
import { EXPANDED_PAKISTAN_SPECIES } from './expandedPakistan';
import { FUNGI_AND_OTHERS } from './fungiAndOthers';
import { PLANTS_DATA } from './plants';

export const ALL_SPECIES: SpeciesRecord[] = [
  ...ANIMALS_VERTEBRATES,
  ...ANIMALS_INVERTEBRATES,
  ...PLANTS_DATA,
  ...FUNGI_AND_OTHERS,
  ...EXPANDED_PAKISTAN_SPECIES,
];

export const ALL_GROUPS: BiologicalGroup[] = [
  'Mammals',
  'Birds',
  'Reptiles',
  'Amphibians',
  'Freshwater fish',
  'Marine life',
  'Insects',
  'Arachnids',
  'Molluscs',
  'Crustaceans',
  'Trees',
  'Shrubs',
  'Herbs & medicinal plants',
  'Grasses & reeds',
  'Aquatic & wetland plants',
  'Fungi',
  'Lichens',
  'Algae & cyanobacteria',
];

export const ALL_HABITATS: HabitatType[] = [
  'Desert',
  'Forest',
  'River',
  'Wetland',
  'Grassland',
  'Scrubland',
  'Mountain',
  'Agricultural landscape',
  'Freshwater',
  'Marine environment',
];

export const ALL_OCCURRENCE_STATUSES: OccurrenceStatus[] = [
  'Native',
  'Endemic',
  'Migratory',
  'Introduced',
  'Naturalized',
  'Historically recorded',
  'Uncertain',
];

export function getSpeciesBySlug(slug: string): SpeciesRecord | undefined {
  return ALL_SPECIES.find((s) => s.slug === slug);
}

export function getSpeciesByKingdom(kingdom: Kingdom): SpeciesRecord[] {
  return ALL_SPECIES.filter((s) => s.kingdom === kingdom);
}

export function getSpeciesBySouthPunjabDistrict(district: string): SpeciesRecord[] {
  return ALL_SPECIES.filter((s) =>
    s.southPunjabDistricts.some((d) => d.toLowerCase() === district.toLowerCase()),
  );
}

export function getSpeciesByProvince(province: ProvinceId): SpeciesRecord[] {
  return ALL_SPECIES.filter((s) => s.provinces.includes(province));
}

export function getSpeciesCountsByGroup(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const s of ALL_SPECIES) {
    counts[s.group] = (counts[s.group] ?? 0) + 1;
  }
  return counts;
}
