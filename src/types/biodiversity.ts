export type Kingdom = 'Animalia' | 'Plantae' | 'Fungi' | 'Chromista_Algae';

export type BiologicalGroup =
  | 'Mammals'
  | 'Birds'
  | 'Reptiles'
  | 'Amphibians'
  | 'Freshwater fish'
  | 'Marine life'
  | 'Insects'
  | 'Arachnids'
  | 'Molluscs'
  | 'Crustaceans'
  | 'Trees'
  | 'Shrubs'
  | 'Herbs & medicinal plants'
  | 'Grasses & reeds'
  | 'Aquatic & wetland plants'
  | 'Fungi'
  | 'Lichens'
  | 'Algae & cyanobacteria';

export type OccurrenceStatus =
  | 'Native'
  | 'Endemic'
  | 'Migratory'
  | 'Introduced'
  | 'Naturalized'
  | 'Historically recorded'
  | 'Uncertain';

export type ConservationStatus =
  | 'CR' // Critically Endangered
  | 'EN' // Endangered
  | 'VU' // Vulnerable
  | 'NT' // Near Threatened
  | 'LC' // Least Concern
  | 'DD' // Data Deficient
  | 'NE'; // Not Evaluated

export type HabitatType =
  | 'Desert'
  | 'Forest'
  | 'River'
  | 'Wetland'
  | 'Grassland'
  | 'Scrubland'
  | 'Mountain'
  | 'Agricultural landscape'
  | 'Freshwater'
  | 'Marine environment';

export type ProvinceId =
  | 'punjab'
  | 'sindh'
  | 'khyber-pakhtunkhwa'
  | 'balochistan'
  | 'gilgit-baltistan'
  | 'azad-kashmir'
  | 'islamabad';

export type RecordVerification = 'Verified' | 'Provisional' | 'Historical';

export interface SourceReference {
  id: string;
  institution: string;
  title: string;
  category:
    | 'Occurrence'
    | 'Taxonomy'
    | 'Conservation'
    | 'Flora'
    | 'Fauna'
    | 'Regional Agency'
    | 'Literature';
  url: string;
  note?: string;
}

export interface DocumentedCoordinate {
  label: string;
  district?: string;
  province: ProvinceId;
  lat: number;
  lng: number;
  habitat?: string;
  sourceNote: string;
  isSouthPunjab?: boolean;
}

export interface TaxonomicClassification {
  kingdom: string;
  phylumOrDivision: string;
  className: string;
  order: string;
  family: string;
  genus: string;
  species: string;
  authority?: string;
}

export interface SpeciesRecord {
  slug: string;
  commonName: string;
  scientificName: string;
  localNames: string[];
  kingdom: Kingdom;
  group: BiologicalGroup;
  taxonomy: TaxonomicClassification;
  occurrenceStatus: OccurrenceStatus;
  conservationStatus: ConservationStatus;
  populationTrend: 'Increasing' | 'Stable' | 'Decreasing' | 'Unknown' | 'Data unavailable';
  verificationLevel: RecordVerification;
  habitats: HabitatType[];
  provinces: ProvinceId[];
  districts: string[];
  southPunjabDistricts: string[];
  protectedAreas: string[];
  elevationRange: string;
  summary: string;
  morphology: string;
  measurements: string;
  dietOrNutrition: string;
  behaviour: string;
  reproduction: string;
  ecologicalRole: string;
  naturalHabitat: string;
  globalDistribution: string;
  pakistanDistribution: string;
  southPunjabNotes: string;
  threats: string;
  conservationEfforts: string;
  scientificNotes: string;
  editorialImage?: {
    src: string;
    caption: string;
    credit: string;
  };
  wikimediaQuery: string;
  documentedSites: DocumentedCoordinate[];
  sourceIds: string[];
  lastVerified: string;
}

export interface LocationEntry {
  id: string;
  name: string;
  type: 'Province' | 'Territory' | 'District' | 'Protected Area' | 'Key Site';
  province: ProvinceId;
  isSouthPunjab?: boolean;
  lat: number;
  lng: number;
  areaNote?: string;
  elevationNote?: string;
  habitats: HabitatType[];
  description: string;
  keyEcosystems: string[];
  sourceUrl?: string;
}

export interface EcosystemRecord {
  id: string;
  name: string;
  regionLabel: string;
  habitatCategory: HabitatType;
  isSouthPunjabFocus: boolean;
  elevationRange: string;
  climateNote: string;
  image?: string;
  imageCaption?: string;
  overview: string;
  keyLocations: string[];
  ecologicalValue: string;
  conservationPressures: string[];
  sourceIds: string[];
}

export interface GbifOccurrence {
  key: number;
  scientificName: string;
  acceptedScientificName?: string;
  vernacularName?: string;
  kingdom?: string;
  phylum?: string;
  class?: string;
  order?: string;
  family?: string;
  genus?: string;
  decimalLatitude?: number;
  decimalLongitude?: number;
  stateProvince?: string;
  locality?: string;
  eventDate?: string;
  year?: number;
  basisOfRecord?: string;
  institutionCode?: string;
  datasetName?: string;
  recordedBy?: string;
  license?: string;
  media?: Array<{
    type?: string;
    identifier?: string;
    creator?: string;
    license?: string;
  }>;
}

export interface WikimediaImageResult {
  url: string;
  thumbUrl: string;
  title: string;
  artist?: string;
  license?: string;
  pageUrl: string;
}

export const CONSERVATION_LABELS: Record<ConservationStatus, string> = {
  CR: 'Critically Endangered',
  EN: 'Endangered',
  VU: 'Vulnerable',
  NT: 'Near Threatened',
  LC: 'Least Concern',
  DD: 'Data Deficient',
  NE: 'Not Evaluated',
};

export const CONSERVATION_ORDER: Record<ConservationStatus, number> = {
  CR: 0,
  EN: 1,
  VU: 2,
  NT: 3,
  LC: 4,
  DD: 5,
  NE: 6,
};

export const PROVINCE_LABELS: Record<ProvinceId, string> = {
  punjab: 'Punjab',
  sindh: 'Sindh',
  'khyber-pakhtunkhwa': 'Khyber Pakhtunkhwa',
  balochistan: 'Balochistan',
  'gilgit-baltistan': 'Gilgit-Baltistan',
  'azad-kashmir': 'Azad Jammu & Kashmir',
  islamabad: 'Islamabad Capital Territory',
};
