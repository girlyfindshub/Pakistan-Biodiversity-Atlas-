import { AlertCircle, BookOpen, Download, ExternalLink, Grid2x2, List, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { CitationPanel } from '../components/CitationPanel';
import { ConservationLabel } from '../components/ConservationLabel';
import { SpeciesCard } from '../components/SpeciesCard';
import {
  GBIF_CHECKLIST,
  TOTAL_CATALOG_SPECIES_COUNT,
  UNIFIED_SPECIES_CATALOG,
} from '../data/gbifRegistry';
import { SOUTH_PUNJAB_DISTRICTS } from '../data/locations';
import { ALL_GROUPS, ALL_HABITATS, ALL_OCCURRENCE_STATUSES, ALL_SPECIES } from '../data/species';
import { auditVoucherQuality } from '../services/gbifAnalyticsService';
import { formatBasisOfRecord, searchGbifPakistan, type GbifSearchResponse } from '../services/gbifService';
import {
  CONSERVATION_LABELS,
  CONSERVATION_ORDER,
  PROVINCE_LABELS,
  type ConservationStatus,
  type ProvinceId,
} from '../types/biodiversity';
import {
  exportCsv,
  exportDarwinCoreTsv,
  exportGeoJson,
  exportJson,
  generateDatasetCitation,
  type GeoJsonPointFeature,
} from '../utils/exportAndCitation';
import { getStoredViewMode, setStoredViewMode, type ExploreViewMode } from '../utils/storage';

const CURATED_PAGE_SIZE = 9;
const CHECKLIST_PAGE_SIZE = 30;
const GBIF_PAGE_SIZE = 18;

const STATUS_OPTIONS: ConservationStatus[] = ['CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NE'];

type SourceTab = 'checklist' | 'atlas' | 'gbif';

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ExploreViewMode>(() => getStoredViewMode());
  const [showCitePanel, setShowCitePanel] = useState(false);

  // Determine active source tab cleanly — preserve direct links with province/district/habitat/status on curated atlas!
  const explicitSource = searchParams.get('source');
  const hasCuratedFacet = Boolean(
    searchParams.get('province') ||
      searchParams.get('district') ||
      searchParams.get('habitat') ||
      searchParams.get('status') ||
      searchParams.get('occurrence'),
  );
  const sourceParam: SourceTab =
    explicitSource === 'gbif'
      ? 'gbif'
      : explicitSource === 'atlas'
        ? 'atlas'
        : explicitSource === 'checklist'
          ? 'checklist'
          : hasCuratedFacet
            ? 'atlas'
            : 'checklist';

  // URL-backed filters (single source of truth for refresh/share/back-forward)
  const qParam = searchParams.get('q') ?? '';
  const kingdomParam = searchParams.get('kingdom') ?? '';
  const groupParam = searchParams.get('group') ?? '';
  const familyParam = searchParams.get('family') ?? '';
  const provinceParam = searchParams.get('province') ?? '';
  const districtParam = searchParams.get('district') ?? '';
  const habitatParam = searchParams.get('habitat') ?? '';
  const statusParam = searchParams.get('status') ?? '';
  const occurrenceParam = searchParams.get('occurrence') ?? '';
  const sortParam = searchParams.get('sort') ?? (sourceParam === 'checklist' ? 'records-desc' : 'name-asc');
  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [searchInput, setSearchInput] = useState(qParam);

  useEffect(() => {
    setSearchInput(qParam);
  }, [qParam]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== qParam) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) next.set('q', searchInput.trim());
        else next.delete('q');
        next.delete('page');
        setSearchParams(next, { replace: true });
      }
    }, 280);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchInput('');
    const next = new URLSearchParams();
    next.set('source', sourceParam);
    setSearchParams(next);
  };

  const handleViewChange = (mode: ExploreViewMode) => {
    setViewMode(mode);
    setStoredViewMode(mode);
  };

  // Unique districts for curated view
  const availableDistricts = useMemo(() => {
    const set = new Set<string>(SOUTH_PUNJAB_DISTRICTS.map((d) => d.name));
    for (const s of ALL_SPECIES) {
      for (const d of s.districts) {
        if (!d.toLowerCase().includes('historical')) set.add(d);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, []);

  // Unique families & checklist groups for Full Checklist filtering
  const checklistGroupOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of UNIFIED_SPECIES_CATALOG) {
      counts.set(item.groupLabel, (counts.get(item.groupLabel) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, []);

  const availableFamilies = useMemo(() => {
    const set = new Set<string>();
    for (const item of UNIFIED_SPECIES_CATALOG) {
      if (item.family && item.family !== 'Unclassified') set.add(item.family);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, []);

  // FULL VERIFIED CHECKLIST (700+ species!)
  const filteredChecklist = useMemo(() => {
    const q = qParam.trim().toLowerCase();
    const list = UNIFIED_SPECIES_CATALOG.filter((item) => {
      if (kingdomParam) {
        if (kingdomParam === 'Fungi_Other') {
          if (item.kingdom !== 'Fungi' && item.kingdom !== 'Chromista' && !item.kingdom.includes('Bacteria')) return false;
        } else if (item.kingdom !== kingdomParam) {
          return false;
        }
      }
      if (groupParam) {
        const lowerGroup = groupParam.toLowerCase();
        const matchGroup =
          item.groupLabel.toLowerCase() === lowerGroup ||
          (lowerGroup === 'freshwater fish' && item.groupLabel === 'Freshwater & marine fish') ||
          (lowerGroup === 'marine life' && item.groupLabel === 'Freshwater & marine fish') ||
          (lowerGroup === 'trees' && item.groupLabel === 'Plants') ||
          (lowerGroup === 'shrubs' && item.groupLabel === 'Plants') ||
          (lowerGroup === 'herbs & medicinal plants' && item.groupLabel === 'Plants') ||
          (lowerGroup === 'grasses & reeds' && item.groupLabel === 'Plants') ||
          (lowerGroup === 'aquatic & wetland plants' && item.groupLabel === 'Plants') ||
          (lowerGroup === 'algae & cyanobacteria' && item.groupLabel === 'Algae & chromists');
        if (!matchGroup) return false;
      }
      if (familyParam && item.family !== familyParam) return false;
      if (q) {
        const hay = [
          item.commonName,
          item.scientificName,
          item.authorship ?? '',
          item.groupLabel,
          item.kingdom,
          item.phylum,
          item.className,
          item.order,
          item.family,
          item.genus,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortParam) {
        case 'scientific-asc':
          return a.scientificName.localeCompare(b.scientificName);
        case 'name-asc':
          return (a.commonName || a.scientificName).localeCompare(b.commonName || b.scientificName);
        case 'family-asc':
          return a.family.localeCompare(b.family) || a.scientificName.localeCompare(b.scientificName);
        default:
          // Curated + highest Pakistan occurrence count first
          return (b.occurrenceCountPK ?? -1) - (a.occurrenceCountPK ?? -1) || Number(b.isCurated) - Number(a.isCurated);
      }
    });
  }, [qParam, kingdomParam, groupParam, familyParam, sortParam]);

  const checklistTotalPages = Math.max(1, Math.ceil(filteredChecklist.length / CHECKLIST_PAGE_SIZE));
  const safeChecklistPage = Math.min(pageParam, checklistTotalPages);
  const paginatedChecklist = filteredChecklist.slice(
    (safeChecklistPage - 1) * CHECKLIST_PAGE_SIZE,
    safeChecklistPage * CHECKLIST_PAGE_SIZE,
  );

  // Curated Atlas filtering (deep monographs)
  const filteredSpecies = useMemo(() => {
    const q = qParam.trim().toLowerCase();
    const list = ALL_SPECIES.filter((s) => {
      if (kingdomParam) {
        if (kingdomParam === 'Fungi_Other') {
          if (s.kingdom !== 'Fungi' && s.kingdom !== 'Chromista_Algae') return false;
        } else if (s.kingdom !== kingdomParam) {
          return false;
        }
      }
      if (groupParam && s.group !== groupParam) return false;
      if (provinceParam) {
        if (provinceParam === 'south-punjab') {
          if (s.southPunjabDistricts.length === 0) return false;
        } else if (!s.provinces.includes(provinceParam as ProvinceId)) {
          return false;
        }
      }
      if (districtParam) {
        const lowerDist = districtParam.toLowerCase();
        const matchDist =
          s.districts.some((d) => d.toLowerCase() === lowerDist) ||
          s.southPunjabDistricts.some((d) => d.toLowerCase() === lowerDist);
        if (!matchDist) return false;
      }
      if (habitatParam && !s.habitats.includes(habitatParam as (typeof ALL_HABITATS)[number])) {
        return false;
      }
      if (statusParam && s.conservationStatus !== statusParam) return false;
      if (occurrenceParam && s.occurrenceStatus !== occurrenceParam) return false;

      if (q) {
        const haystack = [
          s.commonName,
          s.scientificName,
          ...s.localNames,
          s.taxonomy.kingdom,
          s.taxonomy.phylumOrDivision,
          s.taxonomy.className,
          s.taxonomy.order,
          s.taxonomy.family,
          s.taxonomy.genus,
          s.group,
          s.summary,
          s.occurrenceStatus,
          s.conservationStatus,
          CONSERVATION_LABELS[s.conservationStatus],
          ...s.habitats,
          ...s.districts,
          ...s.southPunjabDistricts,
          ...s.provinces.map((p) => PROVINCE_LABELS[p]),
          ...s.protectedAreas,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortParam) {
        case 'name-desc':
          return b.commonName.localeCompare(a.commonName);
        case 'scientific-asc':
          return a.scientificName.localeCompare(b.scientificName);
        case 'status-threat':
          return (
            CONSERVATION_ORDER[a.conservationStatus] - CONSERVATION_ORDER[b.conservationStatus] ||
            a.commonName.localeCompare(b.commonName)
          );
        default:
          return a.commonName.localeCompare(b.commonName);
      }
    });
  }, [qParam, kingdomParam, groupParam, provinceParam, districtParam, habitatParam, statusParam, occurrenceParam, sortParam]);

  const curatedTotalPages = Math.max(1, Math.ceil(filteredSpecies.length / CURATED_PAGE_SIZE));
  const safeCuratedPage = Math.min(pageParam, curatedTotalPages);
  const paginatedSpecies = filteredSpecies.slice(
    (safeCuratedPage - 1) * CURATED_PAGE_SIZE,
    safeCuratedPage * CURATED_PAGE_SIZE,
  );

  // Live GBIF API state
  const [gbifData, setGbifData] = useState<GbifSearchResponse | null>(null);
  const [gbifLoading, setGbifLoading] = useState(false);
  const [gbifError, setGbifError] = useState<string | null>(null);

  useEffect(() => {
    if (sourceParam !== 'gbif') return;
    let active = true;
    const controller = new AbortController();
    setGbifLoading(true);
    setGbifError(null);

    const offset = (pageParam - 1) * GBIF_PAGE_SIZE;
    searchGbifPakistan(qParam, GBIF_PAGE_SIZE, offset, controller.signal)
      .then((res) => {
        if (active) {
          setGbifData(res);
          setGbifLoading(false);
        }
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        if (active) {
          setGbifError(
            err.message || 'Unable to connect to GBIF occurrence API. Your search query has been preserved.',
          );
          setGbifLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [sourceParam, qParam, pageParam]);

  const activeFilterCount = [
    kingdomParam,
    groupParam,
    familyParam,
    provinceParam,
    districtParam,
    habitatParam,
    statusParam,
    occurrenceParam,
  ].filter(Boolean).length;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://pakistan-biodiversity-atlas.local/explore';

  const handleExportChecklistCsv = () => {
    exportCsv(
      'pakistan-verified-species-registry.csv',
      [
        'gbifKey',
        'scientificName',
        'authorship',
        'commonName',
        'group',
        'kingdom',
        'phylum',
        'class',
        'order',
        'family',
        'genus',
        'occurrenceCountPK',
        'isCurated',
        'conservationStatus',
      ],
      filteredChecklist.map((item) => [
        item.gbifKey ?? '',
        item.scientificName,
        item.authorship ?? '',
        item.commonName,
        item.groupLabel,
        item.kingdom,
        item.phylum,
        item.className,
        item.order,
        item.family,
        item.genus,
        item.occurrenceCountPK ?? '',
        item.isCurated ? 'yes' : 'no',
        item.conservationStatus ?? '',
      ]),
    );
  };

  const handleExportChecklistJson = () => {
    exportJson('pakistan-verified-species-registry.json', {
      exportedAt: new Date().toISOString(),
      recordCount: filteredChecklist.length,
      filters: { q: qParam, kingdom: kingdomParam, group: groupParam, family: familyParam },
      records: filteredChecklist,
    });
  };

  const handleExportCuratedCsv = () => {
    exportCsv(
      'pakistan-curated-monographs.csv',
      [
        'slug',
        'commonName',
        'scientificName',
        'authority',
        'group',
        'kingdom',
        'phylum',
        'class',
        'order',
        'family',
        'genus',
        'conservationStatus',
        'occurrenceStatus',
        'provinces',
        'southPunjabDistricts',
        'habitats',
      ],
      filteredSpecies.map((s) => [
        s.slug,
        s.commonName,
        s.scientificName,
        s.taxonomy.authority ?? '',
        s.group,
        s.taxonomy.kingdom,
        s.taxonomy.phylumOrDivision,
        s.taxonomy.className,
        s.taxonomy.order,
        s.taxonomy.family,
        s.taxonomy.genus,
        s.conservationStatus,
        s.occurrenceStatus,
        s.provinces.map((p) => PROVINCE_LABELS[p]).join('; '),
        s.southPunjabDistricts.join('; '),
        s.habitats.join('; '),
      ]),
    );
  };

  const handleExportCuratedDwc = () => {
    exportDarwinCoreTsv(
      'pakistan-curated-monographs-dwc.tsv',
      [
        'occurrenceID',
        'basisOfRecord',
        'scientificName',
        'vernacularName',
        'kingdom',
        'phylum',
        'class',
        'order',
        'family',
        'genus',
        'countryCode',
        'stateProvince',
        'county',
        'locality',
        'decimalLatitude',
        'decimalLongitude',
        'occurrenceRemarks',
      ],
      filteredSpecies.flatMap((s) =>
        s.documentedSites.length > 0
          ? s.documentedSites.map((site, idx) => [
              `pba:${s.slug}:site-${idx + 1}`,
              'MaterialCitation',
              s.scientificName,
              s.commonName,
              s.taxonomy.kingdom,
              s.taxonomy.phylumOrDivision,
              s.taxonomy.className,
              s.taxonomy.order,
              s.taxonomy.family,
              s.taxonomy.genus,
              'PK',
              PROVINCE_LABELS[site.province],
              site.district ?? '',
              site.label,
              site.lat,
              site.lng,
              site.sourceNote ?? '',
            ])
          : [
              [
                `pba:${s.slug}`,
                'MaterialCitation',
                s.scientificName,
                s.commonName,
                s.taxonomy.kingdom,
                s.taxonomy.phylumOrDivision,
                s.taxonomy.className,
                s.taxonomy.order,
                s.taxonomy.family,
                s.taxonomy.genus,
                'PK',
                s.provinces.map((p) => PROVINCE_LABELS[p]).join('; '),
                s.southPunjabDistricts.join('; '),
                '',
                '',
                '',
                s.occurrenceStatus,
              ],
            ],
      ),
    );
  };

  const handleExportCuratedGeoJson = () => {
    const points: GeoJsonPointFeature[] = filteredSpecies.flatMap((s) =>
      s.documentedSites.map((site) => ({
        lat: site.lat,
        lng: site.lng,
        properties: {
          commonName: s.commonName,
          scientificName: s.scientificName,
          group: s.group,
          conservationStatus: s.conservationStatus,
          occurrenceStatus: s.occurrenceStatus,
          province: PROVINCE_LABELS[site.province],
          district: site.district ?? '',
          locality: site.label,
          sourceNote: site.sourceNote ?? '',
        },
      })),
    );
    exportGeoJson('pakistan-curated-monographs.geojson', points);
  };

  const handleExportGbifCsv = () => {
    const rows = gbifData?.results ?? [];
    exportCsv(
      'gbif-pakistan-vouchers.csv',
      [
        'gbifKey',
        'scientificName',
        'kingdom',
        'phylum',
        'class',
        'order',
        'family',
        'genus',
        'stateProvince',
        'locality',
        'decimalLatitude',
        'decimalLongitude',
        'eventDate',
        'basisOfRecord',
        'institutionCode',
        'qualityLevel',
        'qualityIssues',
      ],
      rows.map((occ) => {
        const audit = auditVoucherQuality(occ);
        return [
          occ.key,
          occ.acceptedScientificName || occ.scientificName,
          occ.kingdom ?? '',
          occ.phylum ?? '',
          occ.class ?? '',
          occ.order ?? '',
          occ.family ?? '',
          occ.genus ?? '',
          occ.stateProvince ?? '',
          occ.locality ?? '',
          occ.decimalLatitude ?? '',
          occ.decimalLongitude ?? '',
          occ.eventDate ? occ.eventDate.slice(0, 10) : occ.year ?? '',
          occ.basisOfRecord ?? '',
          occ.institutionCode ?? '',
          audit.level,
          audit.issues.join('; '),
        ];
      }),
    );
  };

  const handleExportGbifDwc = () => {
    const rows = gbifData?.results ?? [];
    exportDarwinCoreTsv(
      'gbif-pakistan-vouchers-dwc.tsv',
      [
        'gbifID',
        'scientificName',
        'kingdom',
        'phylum',
        'class',
        'order',
        'family',
        'genus',
        'countryCode',
        'stateProvince',
        'locality',
        'decimalLatitude',
        'decimalLongitude',
        'eventDate',
        'basisOfRecord',
        'institutionCode',
        'occurrenceRemarks',
      ],
      rows.map((occ) => {
        const audit = auditVoucherQuality(occ);
        return [
          occ.key,
          occ.acceptedScientificName || occ.scientificName,
          occ.kingdom ?? '',
          occ.phylum ?? '',
          occ.class ?? '',
          occ.order ?? '',
          occ.family ?? '',
          occ.genus ?? '',
          'PK',
          occ.stateProvince ?? '',
          occ.locality ?? '',
          occ.decimalLatitude ?? '',
          occ.decimalLongitude ?? '',
          occ.eventDate ? occ.eventDate.slice(0, 10) : occ.year ?? '',
          occ.basisOfRecord ?? '',
          occ.institutionCode ?? '',
          audit.issues.length > 0 ? `Audit (${audit.level}): ${audit.issues.join('; ')}` : 'Audit: Clean',
        ];
      }),
    );
  };

  const handleExportGbifGeoJson = () => {
    const points: GeoJsonPointFeature[] = (gbifData?.results ?? [])
      .filter((occ) => occ.decimalLatitude != null && occ.decimalLongitude != null)
      .map((occ) => {
        const audit = auditVoucherQuality(occ);
        return {
          lat: occ.decimalLatitude!,
          lng: occ.decimalLongitude!,
          properties: {
            gbifKey: occ.key,
            scientificName: occ.acceptedScientificName || occ.scientificName,
            stateProvince: occ.stateProvince ?? '',
            locality: occ.locality ?? '',
            eventDate: occ.eventDate ? occ.eventDate.slice(0, 10) : String(occ.year ?? ''),
            basisOfRecord: formatBasisOfRecord(occ.basisOfRecord),
            qualityLevel: audit.level,
            qualityIssues: audit.issues.join('; '),
            gbifUrl: `https://www.gbif.org/occurrence/${occ.key}`,
          },
        };
      });
    exportGeoJson('gbif-pakistan-vouchers.geojson', points);
  };

  const CuratedFilterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5]">Refine curated profiles</h2>
        {(activeFilterCount > 0 || qParam) && (
          <button type="button" onClick={resetAllFilters} className="text-xs text-[#173326] dark:text-[#9fc5ae] underline cursor-pointer">
            Reset all
          </button>
        )}
      </div>
      <div>
        <label htmlFor="filter-kingdom" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Broad group</label>
        <select id="filter-kingdom" value={kingdomParam} onChange={(e) => updateParam('kingdom', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All organisms</option>
          <option value="Animalia">Animals</option>
          <option value="Plantae">Plants</option>
          <option value="Fungi_Other">Fungi, Lichens &amp; Algae</option>
        </select>
      </div>
      <div>
        <label htmlFor="filter-group" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Taxonomic group</label>
        <select id="filter-group" value={groupParam} onChange={(e) => updateParam('group', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All biological groups</option>
          {ALL_GROUPS.map((g) => (<option key={g} value={g}>{g}</option>))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-province" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Province / region</label>
        <select id="filter-province" value={provinceParam} onChange={(e) => updateParam('province', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All Pakistan</option>
          <option value="south-punjab">South Punjab (focus region)</option>
          {Object.entries(PROVINCE_LABELS).map(([id, label]) => (<option key={id} value={id}>{label}</option>))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-district" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Documented district</label>
        <select id="filter-district" value={districtParam} onChange={(e) => updateParam('district', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All districts</option>
          {availableDistricts.map((d) => (<option key={d} value={d}>{d}</option>))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-habitat" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Habitat / ecosystem</label>
        <select id="filter-habitat" value={habitatParam} onChange={(e) => updateParam('habitat', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All habitats</option>
          {ALL_HABITATS.map((h) => (<option key={h} value={h}>{h}</option>))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-status" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">IUCN category</label>
        <select id="filter-status" value={statusParam} onChange={(e) => updateParam('status', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All categories</option>
          {STATUS_OPTIONS.map((code) => (<option key={code} value={code}>{code} — {CONSERVATION_LABELS[code]}</option>))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-occurrence" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Occurrence status</label>
        <select id="filter-occurrence" value={occurrenceParam} onChange={(e) => updateParam('occurrence', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All statuses</option>
          {ALL_OCCURRENCE_STATUSES.map((st) => (<option key={st} value={st}>{st}</option>))}
        </select>
      </div>
    </div>
  );

  const ChecklistFilterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5]">Filter full registry</h2>
        {(kingdomParam || groupParam || familyParam || qParam) && (
          <button type="button" onClick={resetAllFilters} className="text-xs text-[#173326] dark:text-[#9fc5ae] underline cursor-pointer">
            Reset all
          </button>
        )}
      </div>
      <div>
        <label htmlFor="chk-kingdom" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Kingdom</label>
        <select id="chk-kingdom" value={kingdomParam} onChange={(e) => updateParam('kingdom', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All kingdoms</option>
          <option value="Animalia">Animalia (Animals)</option>
          <option value="Plantae">Plantae (Plants)</option>
          <option value="Fungi_Other">Fungi, Chromista &amp; Bacteria</option>
        </select>
      </div>
      <div>
        <label htmlFor="chk-group" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Taxonomic group</label>
        <select id="chk-group" value={groupParam} onChange={(e) => updateParam('group', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All groups ({TOTAL_CATALOG_SPECIES_COUNT})</option>
          {checklistGroupOptions.map(([label, cnt]) => (
            <option key={label} value={label}>{label} ({cnt})</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="chk-family" className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5">Taxonomic family</label>
        <select id="chk-family" value={familyParam} onChange={(e) => updateParam('family', e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]">
          <option value="">All families ({availableFamilies.length})</option>
          {availableFamilies.map((f) => (<option key={f} value={f}>{f}</option>))}
        </select>
      </div>
      <div className="pt-4 border-t border-[#e3ddd2] dark:border-[#252e29] text-xs text-[#59605b] dark:text-[#9ca59f] leading-relaxed">
        Includes <span className="font-mono font-medium text-[#1c201d] dark:text-[#eeede7]">{ALL_SPECIES.length}</span> curated monographs and{' '}
        <span className="font-mono font-medium text-[#1c201d] dark:text-[#eeede7]">{GBIF_CHECKLIST.length}</span> GBIF-backbone-validated species documented in Pakistan (<span className="font-mono">country=PK</span>). Every row shows verified taxonomy and opens a full profile with live occurrence map.
      </div>
    </div>
  );

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Explore Species' }]} />

      <header className="pb-8 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <h1 className="font-serif text-3xl md:text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Explore Pakistan’s biodiversity
        </h1>
        <p className="mt-2.5 text-sm md:text-[15px] text-[#545b56] dark:text-[#a2aba5] max-w-3xl leading-relaxed">
          Browse <span className="font-mono font-medium text-[#1c201d] dark:text-[#eeede7]">{TOTAL_CATALOG_SPECIES_COUNT}</span> verified Pakistan species with full taxonomic classifications, filter curated monographs by South Punjab district or IUCN status, or query over 1.18 million live occurrence vouchers directly from GBIF.
        </p>

        {/* Search & 3-Mode Source Switch */}
        <div className="mt-6 flex flex-col xl:flex-row gap-4 xl:items-center justify-between">
          <div className="relative flex-1 max-w-2xl flex items-center bg-white dark:bg-[#171c19] border border-[#cfc7b8] dark:border-[#2e3832]">
            <Search className="w-4 h-4 text-[#636a65] ml-3.5 shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search species, scientific name, genus, family, order, or district..."
              className="w-full py-2.5 px-3 text-sm bg-transparent text-[#1c201d] dark:text-[#ecebe5] placeholder:text-[#7c837e] outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search query"
                className="p-2.5 text-[#69706b] hover:text-[#1c201d] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Biodiversity data source"
            className="inline-flex flex-wrap p-1 bg-[#ede8de] dark:bg-[#1a211d] border border-[#dcd4c6] dark:border-[#2a332d] self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sourceParam === 'checklist'}
              onClick={() => updateParam('source', 'checklist')}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceParam === 'checklist'
                  ? 'bg-white dark:bg-[#274d3b] text-[#173326] dark:text-[#faf9f6] shadow-xs'
                  : 'text-[#525954] dark:text-[#a6afa9] hover:text-[#1c201d]'
              }`}
            >
              Verified Registry ({TOTAL_CATALOG_SPECIES_COUNT})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceParam === 'atlas'}
              onClick={() => updateParam('source', 'atlas')}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceParam === 'atlas'
                  ? 'bg-white dark:bg-[#274d3b] text-[#173326] dark:text-[#faf9f6] shadow-xs'
                  : 'text-[#525954] dark:text-[#a6afa9] hover:text-[#1c201d]'
              }`}
            >
              Curated Monographs ({ALL_SPECIES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceParam === 'gbif'}
              onClick={() => updateParam('source', 'gbif')}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceParam === 'gbif'
                  ? 'bg-white dark:bg-[#274d3b] text-[#173326] dark:text-[#faf9f6] shadow-xs'
                  : 'text-[#525954] dark:text-[#a6afa9] hover:text-[#1c201d]'
              }`}
            >
              Live GBIF Vouchers
            </button>
          </div>
        </div>
      </header>

      {/* TAB 1: FULL VERIFIED PAKISTAN CHECKLIST (700+ SPECIES) */}
      {sourceParam === 'checklist' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-10 items-start">
          <aside className="hidden lg:block sticky top-24 pr-2">{ChecklistFilterPanel}</aside>

          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#313b35] bg-white dark:bg-[#171c19] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{mobileFiltersOpen ? 'Hide filters' : 'Show filters'}</span>
            </button>
            {mobileFiltersOpen && (
              <div className="mt-4 p-5 border border-[#dfd9cd] dark:border-[#2a332d] bg-[#f4f0e8]/60 dark:bg-[#151b18]">
                {ChecklistFilterPanel}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e6e0d5] dark:border-[#242d27]">
              <p className="text-sm text-[#4a514c] dark:text-[#aeb6b0]">
                <span className="font-mono font-medium tabular-nums text-[#1c201d] dark:text-[#eeede7]">
                  {filteredChecklist.length}
                </span>{' '}
                verified Pakistan species (page {safeChecklistPage} of {checklistTotalPages})
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportChecklistCsv}
                  disabled={filteredChecklist.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportChecklistJson}
                  disabled={filteredChecklist.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCitePanel((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border cursor-pointer ${
                    showCitePanel
                      ? 'border-[#173326] bg-[#173326] text-white'
                      : 'border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326]'
                  }`}
                >
                  <BookOpen className="w-3 h-3" aria-hidden="true" />
                  <span>Cite view</span>
                </button>

                <select
                  aria-label="Sort verified registry"
                  value={sortParam}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]"
                >
                  <option value="records-desc">Most recorded in Pakistan</option>
                  <option value="scientific-asc">Scientific name (A–Z)</option>
                  <option value="name-asc">Common / display name (A–Z)</option>
                  <option value="family-asc">Taxonomic family (A–Z)</option>
                </select>
              </div>
            </div>

            {showCitePanel && (
              <div className="mt-4">
                <CitationPanel
                  heading="Cite this filtered registry view"
                  citations={generateDatasetCitation(
                    `Verified Pakistan Species Registry${groupParam ? ` — ${groupParam}` : ''}${familyParam ? ` — ${familyParam}` : ''}`,
                    filteredChecklist.length,
                    currentUrl,
                  )}
                />
              </div>
            )}

            {paginatedChecklist.length === 0 ? (
              <div className="py-16 text-center text-sm text-[#5b625d] dark:text-[#9ca59f]">
                No species in the local 700+ registry matched “{qParam}”.{' '}
                <button
                  type="button"
                  onClick={() => updateParam('source', 'gbif')}
                  className="underline text-[#173326] dark:text-[#a2c9b2] cursor-pointer"
                >
                  Search all 1.18M+ live GBIF Pakistan vouchers
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#d5cdbe] dark:border-[#2b342e] text-xs font-medium text-[#5c635e] dark:text-[#959e98]">
                      <th className="py-3 pr-4">Species</th>
                      <th className="py-3 pr-4">Group</th>
                      <th className="py-3 pr-4">Full taxonomic classification</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right whitespace-nowrap">PK records</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e0d5] dark:divide-[#242d27] text-xs">
                    {paginatedChecklist.map((item) => (
                      <tr key={item.id} className="hover:bg-[#f4f0e8]/70 dark:hover:bg-[#19201c] transition-colors">
                        <td className="py-3 pr-4">
                          <Link
                            to={`/species/${item.routeSlug}`}
                            className="group block"
                          >
                            {item.commonName ? (
                              <>
                                <div className="text-sm font-medium text-[#1c201d] dark:text-[#eeede7] group-hover:text-[#173326] dark:group-hover:text-[#a5cbb4]">
                                  {item.commonName}
                                </div>
                                <div className="font-serif italic text-xs text-[#545b56] dark:text-[#a2aba5]">
                                  {item.scientificName}
                                </div>
                              </>
                            ) : (
                              <div className="font-serif italic text-sm font-medium text-[#1c201d] dark:text-[#eeede7] group-hover:text-[#173326] dark:group-hover:text-[#a5cbb4]">
                                {item.scientificName}
                              </div>
                            )}
                          </Link>
                        </td>
                        <td className="py-3 pr-4 text-[#4a514c] dark:text-[#aeb6b0] whitespace-nowrap">
                          {item.groupLabel}
                        </td>
                        <td className="py-3 pr-4 font-mono text-[11px] leading-relaxed text-[#575f59] dark:text-[#98a19b] max-w-[360px]">
                          {[item.kingdom, item.phylum, item.className, item.order, item.family, item.genus]
                            .filter((x) => x && x !== 'Unclassified')
                            .join(' › ')}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          {item.isCurated && item.conservationStatus ? (
                            <ConservationLabel status={item.conservationStatus as ConservationStatus} compact />
                          ) : (
                            <span className="text-[11px] text-[#646b66] dark:text-[#8f9892]">
                              GBIF verified
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right font-mono tabular-nums text-[#3f4641] dark:text-[#bfc7c1] whitespace-nowrap">
                          {item.occurrenceCountPK != null ? item.occurrenceCountPK.toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {checklistTotalPages > 1 && (
              <div className="mt-8 pt-5 border-t border-[#dfd9cd] dark:border-[#252e29] flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={safeChecklistPage <= 1}
                  onClick={() => updateParam('page', String(safeChecklistPage - 1))}
                  className="px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#333e37] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Previous page
                </button>
                <span className="text-xs font-mono tabular-nums text-[#59605b] dark:text-[#9ca59f]">
                  Page {safeChecklistPage} of {checklistTotalPages}
                </span>
                <button
                  type="button"
                  disabled={safeChecklistPage >= checklistTotalPages}
                  onClick={() => updateParam('page', String(safeChecklistPage + 1))}
                  className="px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#333e37] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Next page
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CURATED MONOGRAPHS (WITH DISTRICT/HABITAT/IUCN FILTERS) */}
      {sourceParam === 'atlas' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-10 items-start">
          <aside className="hidden lg:block sticky top-24 pr-2">{CuratedFilterPanel}</aside>

          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#313b35] bg-white dark:bg-[#171c19] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {mobileFiltersOpen ? 'Hide filters' : 'Show filters'}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>
            {mobileFiltersOpen && (
              <div className="mt-4 p-5 border border-[#dfd9cd] dark:border-[#2a332d] bg-[#f4f0e8]/60 dark:bg-[#151b18]">
                {CuratedFilterPanel}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#e6e0d5] dark:border-[#242d27]">
              <p className="text-sm text-[#4a514c] dark:text-[#aeb6b0]">
                <span className="font-mono font-medium tabular-nums text-[#1c201d] dark:text-[#eeede7]">
                  {filteredSpecies.length}
                </span>{' '}
                curated monographs
                {districtParam ? ` in ${districtParam}` : ''}
                {provinceParam === 'south-punjab'
                  ? ' in South Punjab'
                  : provinceParam
                    ? ` in ${PROVINCE_LABELS[provinceParam as ProvinceId] ?? provinceParam}`
                    : ''}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCuratedCsv}
                  disabled={filteredSpecies.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCuratedDwc}
                  disabled={filteredSpecies.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>DwC TSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCuratedGeoJson}
                  disabled={filteredSpecies.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>GeoJSON</span>
                </button>

                <select
                  aria-label="Sort curated profiles"
                  value={sortParam}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]"
                >
                  <option value="name-asc">Common name (A–Z)</option>
                  <option value="name-desc">Common name (Z–A)</option>
                  <option value="scientific-asc">Scientific name (A–Z)</option>
                  <option value="status-threat">Conservation priority (CR → NE)</option>
                </select>

                <div className="inline-flex border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19]">
                  <button
                    type="button"
                    onClick={() => handleViewChange('grid')}
                    aria-label="Grid view"
                    className={`p-1.5 cursor-pointer ${viewMode === 'grid' ? 'bg-[#ede8de] dark:bg-[#274d3b] text-[#173326] dark:text-white' : 'text-[#676e69]'}`}
                  >
                    <Grid2x2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleViewChange('list')}
                    aria-label="List view"
                    className={`p-1.5 cursor-pointer ${viewMode === 'list' ? 'bg-[#ede8de] dark:bg-[#274d3b] text-[#173326] dark:text-white' : 'text-[#676e69]'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {paginatedSpecies.length === 0 ? (
              <div className="py-16 text-center border-b border-[#e6e0d5] dark:border-[#242d27]">
                <p className="font-serif text-xl text-[#1c201d] dark:text-[#eeede7]">
                  No curated monographs match these filters
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={resetAllFilters} className="px-4 py-2 text-xs font-medium bg-[#173326] text-white cursor-pointer">
                    Reset filters
                  </button>
                  <button type="button" onClick={() => updateParam('source', 'checklist')} className="px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#333e37] cursor-pointer">
                    Search {TOTAL_CATALOG_SPECIES_COUNT} verified species
                  </button>
                </div>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {paginatedSpecies.map((sp) => (
                  <SpeciesCard key={sp.slug} species={sp} variant="grid" />
                ))}
              </div>
            ) : (
              <div className="mt-2">
                {paginatedSpecies.map((sp) => (
                  <SpeciesCard key={sp.slug} species={sp} variant="list" />
                ))}
              </div>
            )}

            {curatedTotalPages > 1 && (
              <div className="mt-10 pt-5 border-t border-[#dfd9cd] dark:border-[#252e29] flex items-center justify-between gap-4">
                <button type="button" disabled={safeCuratedPage <= 1} onClick={() => updateParam('page', String(safeCuratedPage - 1))} className="px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#333e37] disabled:opacity-40 cursor-pointer">
                  Previous page
                </button>
                <span className="text-xs font-mono tabular-nums text-[#59605b] dark:text-[#9ca59f]">
                  Page {safeCuratedPage} of {curatedTotalPages}
                </span>
                <button type="button" disabled={safeCuratedPage >= curatedTotalPages} onClick={() => updateParam('page', String(safeCuratedPage + 1))} className="px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#333e37] disabled:opacity-40 cursor-pointer">
                  Next page
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE GBIF OCCURRENCE VOUCHERS */}
      {sourceParam === 'gbif' && (
        <div className="mt-8">
          <div className="mb-6 pb-4 border-b border-[#e6e0d5] dark:border-[#242d27] flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                Live GBIF occurrence records (country = PK)
              </h2>
              <p className="mt-1 text-xs text-[#59605b] dark:text-[#9da6a0]">
                Direct query to api.gbif.org/v1/occurrence/search returning unedited museum specimens and observations.
              </p>
            </div>
            {gbifData && !gbifLoading && (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-mono tabular-nums text-[#4a514c] dark:text-[#aeb6b0]">
                  {gbifData.count.toLocaleString()} matching vouchers
                </span>
                <button
                  type="button"
                  onClick={handleExportGbifCsv}
                  disabled={gbifData.results.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportGbifDwc}
                  disabled={gbifData.results.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>DwC TSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportGbifGeoJson}
                  disabled={gbifData.results.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>GeoJSON</span>
                </button>
                <Link
                  to="/analytics"
                  className="text-xs font-medium text-[#173326] dark:text-[#a3cab3] underline underline-offset-4 whitespace-nowrap ml-1"
                >
                  Inspect Pakistan sampling bias
                </Link>
              </div>
            )}
          </div>

          {gbifLoading && (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#545b56] dark:text-[#a2aba5]">
              <Loader2 className="w-5 h-5 animate-spin text-[#173326] dark:text-[#8eb89f]" />
              <span>Querying live GBIF occurrence database for Pakistan...</span>
            </div>
          )}

          {gbifError && (
            <div className="p-5 border border-red-300 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-800 dark:text-red-300 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-red-900 dark:text-red-200">Live GBIF query unavailable</p>
                <p className="mt-1 text-red-800/90 dark:text-red-300/90">{gbifError}</p>
                <button type="button" onClick={() => updateParam('source', 'checklist')} className="mt-3 text-xs underline text-red-900 dark:text-red-200 cursor-pointer">
                  Browse offline {TOTAL_CATALOG_SPECIES_COUNT}-species Verified Registry
                </button>
              </div>
            </div>
          )}

          {!gbifLoading && !gbifError && gbifData && gbifData.results.length === 0 && (
            <div className="py-14 text-center text-sm text-[#59605b] dark:text-[#9ca59f]">
              No georeferenced GBIF occurrence records found for “{qParam}” in Pakistan.
            </div>
          )}

          {!gbifLoading && !gbifError && gbifData && gbifData.results.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#d5cdbe] dark:border-[#2b342e] text-xs font-medium text-[#5c635e] dark:text-[#959e98]">
                      <th className="py-3 pr-4">Scientific name</th>
                      <th className="py-3 pr-4">Taxonomic classification</th>
                      <th className="py-3 pr-4">Locality / Province</th>
                      <th className="py-3 pr-4">Coordinates</th>
                      <th className="py-3 pr-4">Date &amp; basis</th>
                      <th className="py-3 pr-4">Quality</th>
                      <th className="py-3">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e0d5] dark:divide-[#242d27] text-xs">
                    {gbifData.results.map((occ) => {
                      const audit = auditVoucherQuality(occ);
                      const auditColor =
                        audit.level === 'Clean'
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : audit.level === 'Caution'
                            ? 'text-[#8a4d1e] dark:text-[#e0a26c]'
                            : 'text-red-800 dark:text-red-300';
                      return (
                        <tr key={occ.key} className="hover:bg-[#f4f0e8]/60 dark:hover:bg-[#19201c]">
                          <td className="py-3 pr-4">
                            <span className="font-serif italic text-sm text-[#1c201d] dark:text-[#eeede7]">
                              {occ.acceptedScientificName || occ.scientificName}
                            </span>
                            {occ.vernacularName && (
                              <div className="text-[#5d645f] dark:text-[#98a19b]">{occ.vernacularName}</div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-[#4f5651] dark:text-[#aeb6b0] max-w-[260px]">
                            <div className="font-mono text-[11px] leading-relaxed">
                              {[occ.kingdom, occ.phylum, occ.class, occ.order, occ.family, occ.genus]
                                .filter(Boolean)
                                .join(' › ') || 'Unclassified'}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-[#4f5651] dark:text-[#aeb6b0] max-w-[200px]">
                            <div className="truncate">{occ.locality || 'Locality unrecorded'}</div>
                            <div className="text-[#6c736e] dark:text-[#8c958f]">{occ.stateProvince || 'Pakistan'}</div>
                          </td>
                          <td className="py-3 pr-4 font-mono tabular-nums text-[#4a514c] dark:text-[#a8b0aa] whitespace-nowrap">
                            {occ.decimalLatitude != null && occ.decimalLongitude != null
                              ? `${occ.decimalLatitude.toFixed(3)}°N, ${occ.decimalLongitude.toFixed(3)}°E`
                              : 'Data unavailable'}
                          </td>
                          <td className="py-3 pr-4 text-[#4f5651] dark:text-[#aeb6b0] whitespace-nowrap">
                            <div className="font-mono tabular-nums">{occ.eventDate ? occ.eventDate.slice(0, 10) : occ.year ?? 'Undated'}</div>
                            <div className="text-[#6c736e] dark:text-[#8c958f]">{formatBasisOfRecord(occ.basisOfRecord)}</div>
                          </td>
                          <td className="py-3 pr-4 max-w-[180px]">
                            <span className={`font-medium ${auditColor}`}>
                              {audit.level}
                            </span>
                            {audit.issues.length > 0 && (
                              <span className="text-[#646b66] dark:text-[#8f9892]">
                                {' '}· {audit.issues.join(', ')}
                              </span>
                            )}
                          </td>
                          <td className="py-3 whitespace-nowrap">
                            <a href={`https://www.gbif.org/occurrence/${occ.key}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#173326] dark:text-[#a3cab3] hover:underline">
                              <span>GBIF</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 pt-4 border-t border-[#dfd9cd] dark:border-[#252e29] flex items-center justify-between">
                <button type="button" disabled={pageParam <= 1} onClick={() => updateParam('page', String(pageParam - 1))} className="px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#333e37] disabled:opacity-40 cursor-pointer">
                  Previous
                </button>
                <span className="text-xs font-mono tabular-nums text-[#59605b] dark:text-[#9ca59f]">
                  Page {pageParam}
                </span>
                <button type="button" disabled={gbifData.endOfRecords} onClick={() => updateParam('page', String(pageParam + 1))} className="px-4 py-2 text-xs font-medium border border-[#d2cabd] dark:border-[#333e37] disabled:opacity-40 cursor-pointer">
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
