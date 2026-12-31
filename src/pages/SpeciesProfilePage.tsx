import { AlertCircle, Download, ExternalLink, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { CitationPanel } from '../components/CitationPanel';
import { ConservationLabel } from '../components/ConservationLabel';
import { PakistanMap, type MapMarkerPoint } from '../components/PakistanMap';
import { SpeciesCard } from '../components/SpeciesCard';
import { SpecimenMedia } from '../components/SpecimenMedia';
import { getGbifEntryByKey, type GbifChecklistEntry } from '../data/gbifRegistry';
import { SCIENTIFIC_SOURCES } from '../data/sources';
import { ALL_SPECIES, getSpeciesBySlug } from '../data/species';
import { auditVoucherQuality } from '../services/gbifAnalyticsService';
import {
  fetchGbifOccurrencesForSpecies,
  formatBasisOfRecord,
  type GbifSearchResponse,
} from '../services/gbifService';
import { PROVINCE_LABELS, type SpeciesRecord } from '../types/biodiversity';
import {
  exportDarwinCoreTsv,
  exportGeoJson,
  generateSpeciesCitations,
  type GeoJsonPointFeature,
} from '../utils/exportAndCitation';
import { pushRecentSpeciesSlug } from '../utils/storage';

function GbifChecklistProfileView({ entry }: { entry: GbifChecklistEntry }) {
  const [gbifState, setGbifState] = useState<{
    loading: boolean;
    error: string | null;
    data: GbifSearchResponse | null;
  }>({ loading: false, error: null, data: null });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    let active = true;
    const controller = new AbortController();
    setGbifState({ loading: true, error: null, data: null });

    fetchGbifOccurrencesForSpecies(entry.canonicalName, 25, controller.signal)
      .then((res) => {
        if (active) setGbifState({ loading: false, error: null, data: res });
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        if (active) {
          setGbifState({
            loading: false,
            error: err.message || 'Live GBIF occurrence lookup unavailable.',
            data: null,
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [entry.canonicalName]);

  const taxonomyRows: Array<[string, string]> = [
    ['Kingdom', entry.kingdom],
    ['Phylum / Division', entry.phylum],
    ['Class', entry.className],
    ['Order', entry.order],
    ['Family', entry.family],
    ['Genus', entry.genus],
    ['Species', entry.canonicalName],
  ];

  // Lightweight adapter strictly for SpecimenMedia reference photo / taxonomic SVG plate
  const mediaAdapter: SpeciesRecord = {
    slug: `gbif-${entry.gbifKey}`,
    commonName: entry.commonName || entry.canonicalName,
    scientificName: entry.canonicalName,
    localNames: [],
    kingdom: entry.kingdom === 'Plantae' ? 'Plantae' : entry.kingdom === 'Fungi' ? 'Fungi' : 'Animalia',
    group: entry.groupHint as SpeciesRecord['group'],
    taxonomy: {
      kingdom: entry.kingdom,
      phylumOrDivision: entry.phylum,
      className: entry.className,
      order: entry.order,
      family: entry.family,
      genus: entry.genus,
      species: entry.canonicalName,
      authority: entry.authorship,
    },
    occurrenceStatus: 'Native',
    conservationStatus: 'NE',
    populationTrend: 'Data unavailable',
    verificationLevel: 'Verified',
    habitats: [],
    provinces: [],
    districts: [],
    southPunjabDistricts: [],
    protectedAreas: [],
    elevationRange: 'Data unavailable',
    summary: '',
    morphology: 'Data unavailable',
    measurements: 'Data unavailable',
    dietOrNutrition: 'Data unavailable',
    behaviour: 'Data unavailable',
    reproduction: 'Data unavailable',
    ecologicalRole: 'Data unavailable',
    naturalHabitat: 'Data unavailable',
    globalDistribution: 'Data unavailable',
    pakistanDistribution: '',
    southPunjabNotes: '',
    threats: 'Data unavailable',
    conservationEfforts: 'Data unavailable',
    scientificNotes: '',
    wikimediaQuery: entry.canonicalName,
    documentedSites: [],
    sourceIds: ['gbif'],
    lastVerified: '2026-12-31',
  };

  const mapMarkers = useMemo<MapMarkerPoint[]>(() => {
    return (gbifState.data?.results ?? [])
      .filter((r) => r.decimalLatitude != null && r.decimalLongitude != null)
      .map((r) => ({
        id: `gbif-${r.key}`,
        label: r.locality || entry.canonicalName,
        sublabel: `${r.stateProvince || 'Pakistan'} · ${r.eventDate ? r.eventDate.slice(0, 10) : r.year ?? 'Undated'}`,
        lat: r.decimalLatitude!,
        lng: r.decimalLongitude!,
        kind: 'gbif',
        note: `${formatBasisOfRecord(r.basisOfRecord)}${r.institutionCode ? ` · ${r.institutionCode}` : ''}`,
        externalUrl: `https://www.gbif.org/occurrence/${r.key}`,
      }));
  }, [gbifState.data, entry.canonicalName]);

  const provincesFound = useMemo(() => {
    const set = new Set<string>();
    for (const r of gbifState.data?.results ?? []) {
      if (r.stateProvince) set.add(r.stateProvince);
    }
    return Array.from(set);
  }, [gbifState.data]);

  const handleExportGeoJson = () => {
    const points: GeoJsonPointFeature[] = (gbifState.data?.results ?? [])
      .filter((r) => r.decimalLatitude != null && r.decimalLongitude != null)
      .map((r) => {
        const audit = auditVoucherQuality(r);
        return {
          lat: r.decimalLatitude!,
          lng: r.decimalLongitude!,
          properties: {
            gbifKey: r.key,
            scientificName: entry.canonicalName,
            stateProvince: r.stateProvince ?? '',
            locality: r.locality ?? '',
            eventDate: r.eventDate ? r.eventDate.slice(0, 10) : String(r.year ?? ''),
            basisOfRecord: formatBasisOfRecord(r.basisOfRecord),
            qualityLevel: audit.level,
            qualityIssues: audit.issues.join('; '),
            gbifUrl: `https://www.gbif.org/occurrence/${r.key}`,
          },
        };
      });
    exportGeoJson(`${entry.canonicalName.toLowerCase().replace(/\s+/g, '-')}-gbif.geojson`, points);
  };

  const handleExportDwc = () => {
    exportDarwinCoreTsv(
      `${entry.canonicalName.toLowerCase().replace(/\s+/g, '-')}-dwc.tsv`,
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
      (gbifState.data?.results ?? []).map((r) => {
        const audit = auditVoucherQuality(r);
        return [
          r.key,
          entry.canonicalName,
          entry.kingdom,
          entry.phylum,
          entry.className,
          entry.order,
          entry.family,
          entry.genus,
          'PK',
          r.stateProvince ?? '',
          r.locality ?? '',
          r.decimalLatitude ?? '',
          r.decimalLongitude ?? '',
          r.eventDate ? r.eventDate.slice(0, 10) : r.year ?? '',
          r.basisOfRecord ?? '',
          r.institutionCode ?? '',
          audit.issues.length > 0 ? `Audit (${audit.level}): ${audit.issues.join('; ')}` : 'Audit: Clean',
        ];
      }),
    );
  };

  const profileUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://pakistan-biodiversity-atlas.local/species/gbif-${entry.gbifKey}`;
  const citations = generateSpeciesCitations({
    title: entry.commonName || entry.canonicalName,
    scientificName: entry.canonicalName,
    authorship: entry.authorship,
    gbifKey: entry.gbifKey,
    url: profileUrl,
    isCurated: false,
  });

  return (
    <article className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Explore Species', to: '/explore?source=checklist' },
          { label: entry.groupHint, to: `/explore?source=checklist&group=${encodeURIComponent(entry.groupHint)}` },
          { label: entry.commonName || entry.canonicalName },
        ]}
      />

      <header className="pb-8 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#59605b] dark:text-[#9ca59f]">
          <span>{entry.groupHint}</span>
          <span aria-hidden="true">·</span>
          <span>GBIF Verified Record (country=PK)</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {entry.occurrenceCountPK.toLocaleString()} indexed Pakistan records
          </span>
        </div>

        <h1 className="mt-3 font-serif text-4xl md:text-5xl font-medium tracking-tight text-[#1c201d] dark:text-[#eeede7]">
          {entry.commonName ? (
            entry.commonName
          ) : (
            <span className="italic">{entry.canonicalName}</span>
          )}
        </h1>
        <p className="mt-2 font-serif italic text-xl md:text-2xl text-[#4a514c] dark:text-[#b4bcb6]">
          {entry.canonicalName}
          {entry.authorship && (
            <span className="not-italic font-sans text-sm text-[#666d68] dark:text-[#8f9892] ml-2.5">
              {entry.authorship}
            </span>
          )}
        </p>

        {/* Taxonomic lineage strip */}
        <div className="mt-6 pt-4 border-t border-[#e6e0d5] dark:border-[#242d27] flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
          <span className="font-semibold text-[#1c201d] dark:text-[#eeede7] mr-1">
            Classification:
          </span>
          {taxonomyRows.map(([rank, val], idx) => (
            <span key={rank} className="inline-flex items-center gap-2">
              <Link
                to={`/explore?source=checklist&q=${encodeURIComponent(val)}`}
                className="text-[#3e4640] dark:text-[#c4ccc6] hover:text-[#173326] dark:hover:text-[#a2c9b2] underline-offset-2 hover:underline"
              >
                <span className="text-[#727974] dark:text-[#89928c] mr-1">{rank}</span>
                <span className={rank === 'Genus' || rank === 'Species' ? 'font-serif italic text-[13px]' : 'font-medium'}>
                  {val}
                </span>
              </Link>
              {idx < taxonomyRows.length - 1 && (
                <span aria-hidden="true" className="text-[#b5aea1] dark:text-[#445048]">›</span>
              )}
            </span>
          ))}
        </div>
      </header>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-10">
          <SpecimenMedia species={mediaAdapter} aspectClass="aspect-[16/10]" showCaption priority />

          {/* Scientific Transparency Notice */}
          <section className="max-w-3xl">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Record overview
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#2f3531] dark:text-[#d0d6d2]">
              This profile is sourced directly from the Global Biodiversity Information Facility
              (GBIF) taxonomic backbone and occurrence index for Pakistan (
              <span className="font-mono text-sm">gbifKey: {entry.gbifKey}</span>). It confirms{' '}
              <span className="font-mono font-medium">
                {entry.occurrenceCountPK.toLocaleString()}
              </span>{' '}
              documented occurrence records in Pakistan. Detailed descriptive fields (morphology,
              diet, local names, and regional IUCN notes) have not yet been manually curated into
              this atlas and are left honestly marked as unavailable rather than fabricated.
            </p>
          </section>

          {/* Interactive Occurrence Map */}
          <section className="pt-8 border-t border-[#dfd9cd] dark:border-[#252e29]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                  Verified GBIF occurrence map (Pakistan)
                </h2>
                <p className="mt-1 text-xs text-[#59605b] dark:text-[#9ca59f]">
                  Live georeferenced coordinates fetched from api.gbif.org for {entry.canonicalName}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {gbifState.loading && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#545b56] dark:text-[#9fa8a2]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Loading coordinates...
                  </span>
                )}
                {gbifState.data && gbifState.data.results.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleExportGeoJson}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>GeoJSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportDwc}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>DwC TSV</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <PakistanMap markers={mapMarkers} viewMode="pakistan" heightClass="h-[440px]" />

            {gbifState.error && (
              <div className="mt-3 p-3 border border-amber-300 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{gbifState.error}</span>
              </div>
            )}

            {gbifState.data && gbifState.data.results.length > 0 && (
              <div className="mt-5 overflow-x-auto border border-[#e3ddd2] dark:border-[#252e29]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#f4f0e8] dark:bg-[#171d19]">
                    <tr className="border-b border-[#dfd9cd] dark:border-[#26302a] text-[#59605b] dark:text-[#98a19b]">
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Locality / Province</th>
                      <th className="py-2 px-3">Coordinates</th>
                      <th className="py-2 px-3">Basis of record</th>
                      <th className="py-2 px-3">Quality</th>
                      <th className="py-2 px-3">Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ece7dc] dark:divide-[#232c27]">
                    {gbifState.data.results.slice(0, 12).map((r) => {
                      const audit = auditVoucherQuality(r);
                      const auditColor =
                        audit.level === 'Clean'
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : audit.level === 'Caution'
                            ? 'text-[#8a4d1e] dark:text-[#e0a26c]'
                            : 'text-red-800 dark:text-red-300';
                      return (
                        <tr key={r.key}>
                          <td className="py-2 px-3 font-mono tabular-nums whitespace-nowrap">
                            {r.eventDate ? r.eventDate.slice(0, 10) : r.year ?? 'Undated'}
                          </td>
                          <td className="py-2 px-3 max-w-[200px] truncate">
                            {r.locality || r.stateProvince || 'Pakistan'}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums whitespace-nowrap">
                            {r.decimalLatitude != null && r.decimalLongitude != null
                              ? `${r.decimalLatitude.toFixed(3)}°N, ${r.decimalLongitude.toFixed(3)}°E`
                              : 'Unrecorded'}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {formatBasisOfRecord(r.basisOfRecord)}
                          </td>
                          <td className="py-2 px-3 max-w-[160px]">
                            <span className={`font-medium ${auditColor}`}>{audit.level}</span>
                            {audit.issues.length > 0 && (
                              <span className="text-[#646b66] dark:text-[#8f9892]">
                                {' '}· {audit.issues.join(', ')}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <a
                              href={`https://www.gbif.org/occurrence/${r.key}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#173326] dark:text-[#a2c9b2] hover:underline"
                            >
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
            )}
          </section>

          {/* Reference External Authorities */}
          <section className="pt-8 border-t border-[#dfd9cd] dark:border-[#252e29]">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              External scientific references
            </h2>
            <ul className="mt-4 divide-y divide-[#e6e0d5] dark:divide-[#242d27] text-sm">
              <li className="py-3 flex items-center justify-between gap-4">
                <span>GBIF Species Backbone &amp; Pakistan Occurrences</span>
                <a
                  href={`https://www.gbif.org/species/${entry.gbifKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#173326] dark:text-[#a2c9b2] hover:underline whitespace-nowrap"
                >
                  <span>Open GBIF page</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li className="py-3 flex items-center justify-between gap-4">
                <span>IUCN Red List global assessment search</span>
                <a
                  href={`https://www.iucnredlist.org/search?query=${encodeURIComponent(entry.canonicalName)}&searchType=species`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#173326] dark:text-[#a2c9b2] hover:underline whitespace-nowrap"
                >
                  <span>Check IUCN Red List</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li className="py-3 flex items-center justify-between gap-4">
                <span>Catalogue of Life taxonomic lookup</span>
                <a
                  href={`https://www.catalogueoflife.org/data/search?q=${encodeURIComponent(entry.canonicalName)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#173326] dark:text-[#a2c9b2] hover:underline whitespace-nowrap"
                >
                  <span>Check Catalogue of Life</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </section>
        </div>

        {/* Right Taxonomic Accession Panel */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="p-6 bg-[#f4f0e8] dark:bg-[#161c19] border border-[#dfd9cd] dark:border-[#2a332d]">
            <h2 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5] pb-3 border-b border-[#d5cdbe] dark:border-[#2a332d]">
              Taxonomic classification
            </h2>
            <dl className="divide-y divide-[#e3ddd2] dark:divide-[#242d27] text-xs">
              {taxonomyRows.map(([rank, val]) => (
                <div key={rank} className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5d645f] dark:text-[#97a09a]">{rank}</dt>
                  <dd
                    className={`text-[#1c201d] dark:text-[#ecebe5] text-right ${
                      rank === 'Genus' || rank === 'Species' ? 'font-serif italic text-sm' : 'font-medium'
                    }`}
                  >
                    {val}
                  </dd>
                </div>
              ))}
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-[#5d645f] dark:text-[#97a09a]">Taxonomic status</dt>
                <dd className="font-mono text-[#1c201d] dark:text-[#ecebe5]">{entry.taxonomicStatus}</dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-[#5d645f] dark:text-[#97a09a]">GBIF Key</dt>
                <dd className="font-mono text-[#1c201d] dark:text-[#ecebe5]">{entry.gbifKey}</dd>
              </div>
            </dl>
          </div>

          <div className="p-6 border border-[#dfd9cd] dark:border-[#2a332d] bg-white dark:bg-[#171c19] text-xs space-y-3">
            <h2 className="font-semibold text-[#1c201d] dark:text-[#ecebe5] pb-2 border-b border-[#ece7dc] dark:border-[#26302a]">
              Pakistan occurrence summary
            </h2>
            <p className="text-[#4a514c] dark:text-[#aeb6b0]">
              Total indexed GBIF records:{' '}
              <span className="font-mono font-medium text-[#1c201d] dark:text-[#eeede7]">
                {entry.occurrenceCountPK.toLocaleString()}
              </span>
            </p>
            {provincesFound.length > 0 && (
              <p className="text-[#4a514c] dark:text-[#aeb6b0]">
                Sample recorded regions: {provincesFound.join(', ')}
              </p>
            )}
            <p className="text-[#646b66] dark:text-[#8f9892]">
              Descriptive biology / IUCN profile: Data unavailable locally (follow IUCN &amp; GBIF
              links).
            </p>
          </div>

          <CitationPanel citations={citations} heading="Cite this species record" />
        </aside>
      </div>
    </article>
  );
}

export function SpeciesProfilePage() {
  const { slug } = useParams<{ slug: string }>();

  // Handle GBIF checklist species profiles (/species/gbif-123456)
  if (slug && slug.startsWith('gbif-')) {
    const keyNum = Number(slug.replace('gbif-', ''));
    const entry = Number.isFinite(keyNum) ? getGbifEntryByKey(keyNum) : undefined;
    if (entry) {
      return <GbifChecklistProfileView entry={entry} />;
    }
  }

  const species = slug ? getSpeciesBySlug(slug) : undefined;

  const [gbifState, setGbifState] = useState<{
    loading: boolean;
    error: string | null;
    data: GbifSearchResponse | null;
  }>({ loading: false, error: null, data: null });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [slug]);

  useEffect(() => {
    if (!species) return;
    pushRecentSpeciesSlug(species.slug);

    let active = true;
    const controller = new AbortController();
    setGbifState({ loading: true, error: null, data: null });

    fetchGbifOccurrencesForSpecies(species.scientificName, 20, controller.signal)
      .then((res) => {
        if (active) setGbifState({ loading: false, error: null, data: res });
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        if (active) {
          setGbifState({
            loading: false,
            error: err.message || 'Live GBIF occurrence lookup unavailable.',
            data: null,
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [species]);

  const mapMarkers = useMemo<MapMarkerPoint[]>(() => {
    if (!species) return [];
    const curated: MapMarkerPoint[] = species.documentedSites.map((site, idx) => ({
      id: `curated-${idx}`,
      label: site.label,
      sublabel: site.district ? `${site.district} · ${PROVINCE_LABELS[site.province]}` : PROVINCE_LABELS[site.province],
      lat: site.lat,
      lng: site.lng,
      kind: 'curated-site',
      note: site.sourceNote,
    }));

    const live: MapMarkerPoint[] = (gbifState.data?.results ?? [])
      .filter((r) => r.decimalLatitude != null && r.decimalLongitude != null)
      .map((r) => ({
        id: `gbif-${r.key}`,
        label: r.locality || 'GBIF occurrence record',
        sublabel: `${r.stateProvince || 'Pakistan'} · ${r.eventDate ? r.eventDate.slice(0, 10) : r.year ?? 'Undated'}`,
        lat: r.decimalLatitude!,
        lng: r.decimalLongitude!,
        kind: 'gbif',
        note: `${formatBasisOfRecord(r.basisOfRecord)}${r.institutionCode ? ` · ${r.institutionCode}` : ''}`,
        externalUrl: `https://www.gbif.org/occurrence/${r.key}`,
      }));

    return [...curated, ...live];
  }, [species, gbifState.data]);

  const relatedSpecies = useMemo(() => {
    if (!species) return [];
    return ALL_SPECIES.filter(
      (s) => s.slug !== species.slug && (s.group === species.group || s.taxonomy.order === species.taxonomy.order),
    ).slice(0, 3);
  }, [species]);

  if (!species) {
    return (
      <div className="max-w-[900px] mx-auto px-5 md:px-8 py-20 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Species profile not found
        </h1>
        <p className="mt-3 text-sm text-[#545b56] dark:text-[#9fa8a2]">
          No curated or indexed record exists for “{slug}”.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/explore" className="px-5 py-2.5 text-sm font-medium bg-[#173326] text-white">
            Browse Explore Species
          </Link>
        </div>
      </div>
    );
  }

  const sources = species.sourceIds
    .map((id) => SCIENTIFIC_SOURCES[id])
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const taxonomyRows: Array<[string, string]> = [
    ['Kingdom', species.taxonomy.kingdom],
    ['Phylum / Division', species.taxonomy.phylumOrDivision],
    ['Class', species.taxonomy.className],
    ['Order', species.taxonomy.order],
    ['Family', species.taxonomy.family],
    ['Genus', species.taxonomy.genus],
    ['Species', species.taxonomy.species],
  ];

  const handleExportSpeciesGeoJson = () => {
    const curatedPts: GeoJsonPointFeature[] = species.documentedSites.map((site) => ({
      lat: site.lat,
      lng: site.lng,
      properties: {
        source: 'curated-atlas',
        commonName: species.commonName,
        scientificName: species.scientificName,
        province: PROVINCE_LABELS[site.province],
        district: site.district ?? '',
        locality: site.label,
        sourceNote: site.sourceNote ?? '',
      },
    }));
    const livePts: GeoJsonPointFeature[] = (gbifState.data?.results ?? [])
      .filter((r) => r.decimalLatitude != null && r.decimalLongitude != null)
      .map((r) => {
        const audit = auditVoucherQuality(r);
        return {
          lat: r.decimalLatitude!,
          lng: r.decimalLongitude!,
          properties: {
            source: 'gbif-live',
            gbifKey: r.key,
            commonName: species.commonName,
            scientificName: species.scientificName,
            stateProvince: r.stateProvince ?? '',
            locality: r.locality ?? '',
            eventDate: r.eventDate ? r.eventDate.slice(0, 10) : String(r.year ?? ''),
            basisOfRecord: formatBasisOfRecord(r.basisOfRecord),
            qualityLevel: audit.level,
            qualityIssues: audit.issues.join('; '),
          },
        };
      });
    exportGeoJson(`${species.slug}-occurrences.geojson`, [...curatedPts, ...livePts]);
  };

  const handleExportSpeciesDwc = () => {
    const curatedRows = species.documentedSites.map((site, idx) => [
      `pba:${species.slug}:site-${idx + 1}`,
      'MaterialCitation',
      species.scientificName,
      species.commonName,
      species.taxonomy.kingdom,
      species.taxonomy.phylumOrDivision,
      species.taxonomy.className,
      species.taxonomy.order,
      species.taxonomy.family,
      species.taxonomy.genus,
      'PK',
      PROVINCE_LABELS[site.province],
      site.district ?? '',
      site.label,
      site.lat,
      site.lng,
      '',
      site.sourceNote ?? '',
    ]);
    const liveRows = (gbifState.data?.results ?? []).map((r) => {
      const audit = auditVoucherQuality(r);
      return [
        `gbif:${r.key}`,
        r.basisOfRecord ?? '',
        species.scientificName,
        species.commonName,
        species.taxonomy.kingdom,
        species.taxonomy.phylumOrDivision,
        species.taxonomy.className,
        species.taxonomy.order,
        species.taxonomy.family,
        species.taxonomy.genus,
        'PK',
        r.stateProvince ?? '',
        '',
        r.locality ?? '',
        r.decimalLatitude ?? '',
        r.decimalLongitude ?? '',
        r.eventDate ? r.eventDate.slice(0, 10) : r.year ?? '',
        audit.issues.length > 0 ? `Audit (${audit.level}): ${audit.issues.join('; ')}` : 'Audit: Clean',
      ];
    });
    exportDarwinCoreTsv(
      `${species.slug}-occurrences-dwc.tsv`,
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
        'eventDate',
        'occurrenceRemarks',
      ],
      [...curatedRows, ...liveRows],
    );
  };

  const curatedProfileUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://pakistan-biodiversity-atlas.local/species/${species.slug}`;
  const curatedCitations = generateSpeciesCitations({
    title: species.commonName,
    scientificName: species.scientificName,
    authorship: species.taxonomy.authority,
    url: curatedProfileUrl,
    isCurated: true,
    lastVerified: species.lastVerified,
  });

  return (
    <article className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Explore Species', to: '/explore' },
          { label: species.group, to: `/explore?source=atlas&group=${encodeURIComponent(species.group)}` },
          { label: species.commonName },
        ]}
      />

      <header className="pb-8 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#59605b] dark:text-[#9ca59f]">
          <span>{species.group}</span>
          <span aria-hidden="true">·</span>
          <span>{species.occurrenceStatus} in Pakistan</span>
          <span aria-hidden="true">·</span>
          <span>Record verification: {species.verificationLevel}</span>
          <span aria-hidden="true">·</span>
          <ConservationLabel status={species.conservationStatus} />
        </div>

        <h1 className="mt-3 font-serif text-4xl md:text-5xl font-medium tracking-tight text-[#1c201d] dark:text-[#eeede7]">
          {species.commonName}
        </h1>
        <p className="mt-2 font-serif italic text-xl md:text-2xl text-[#4a514c] dark:text-[#b4bcb6]">
          {species.scientificName}
          {species.taxonomy.authority && (
            <span className="not-italic font-sans text-sm text-[#666d68] dark:text-[#8f9892] ml-2.5">
              {species.taxonomy.authority}
            </span>
          )}
        </p>

        {species.localNames.length > 0 && species.localNames[0] !== 'Data unavailable' && (
          <p className="mt-3 text-sm text-[#545b56] dark:text-[#9fa8a2]">
            Documented local names: <span className="text-[#1c201d] dark:text-[#e6e5df]">{species.localNames.join(' · ')}</span>
          </p>
        )}

        <div
          aria-label="Taxonomic classification lineage"
          className="mt-6 pt-4 border-t border-[#e6e0d5] dark:border-[#242d27] flex flex-wrap items-center gap-x-2 gap-y-2 text-xs"
        >
          <span className="font-semibold text-[#1c201d] dark:text-[#eeede7] mr-1">
            Classification:
          </span>
          {taxonomyRows.map(([rank, val], idx) => (
            <span key={rank} className="inline-flex items-center gap-2">
              <Link
                to={`/explore?source=checklist&q=${encodeURIComponent(val)}`}
                title={`Search all ${rank}: ${val}`}
                className="text-[#3e4640] dark:text-[#c4ccc6] hover:text-[#173326] dark:hover:text-[#a2c9b2] underline-offset-2 hover:underline"
              >
                <span className="text-[#727974] dark:text-[#89928c] mr-1">{rank}</span>
                <span className={rank === 'Genus' || rank === 'Species' ? 'font-serif italic text-[13px]' : 'font-medium'}>
                  {val}
                </span>
              </Link>
              {idx < taxonomyRows.length - 1 && (
                <span aria-hidden="true" className="text-[#b5aea1] dark:text-[#445048]">›</span>
              )}
            </span>
          ))}
        </div>
      </header>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-12">
          <SpecimenMedia species={species} aspectClass="aspect-[16/10]" showCaption priority />

          <section className="max-w-3xl">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Overview
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.75] text-[#2f3531] dark:text-[#d0d6d2]">
              {species.summary}
            </p>
          </section>

          <section className="pt-8 border-t border-[#dfd9cd] dark:border-[#252e29]">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Biological profile
            </h2>
            <dl className="mt-5 divide-y divide-[#e6e0d5] dark:divide-[#242d27]">
              {[
                ['Physical characteristics & morphology', species.morphology],
                ['Measurements & size', species.measurements],
                ['Diet or nutritional requirements', species.dietOrNutrition],
                ['Behaviour', species.behaviour],
                ['Reproductive biology & life cycle', species.reproduction],
                ['Ecological role', species.ecologicalRole],
              ].map(([label, value]) => (
                <div key={label} className="py-4 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6">
                  <dt className="text-xs font-medium text-[#5c635e] dark:text-[#98a19b]">{label}</dt>
                  <dd className="text-sm leading-relaxed text-[#2a302c] dark:text-[#d4dad6]">{value || 'Data unavailable'}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="pt-8 border-t border-[#dfd9cd] dark:border-[#252e29]">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Habitat &amp; geographical distribution
            </h2>
            <dl className="mt-5 divide-y divide-[#e6e0d5] dark:divide-[#242d27]">
              {[
                ['Natural habitat', species.naturalHabitat],
                ['Global distribution', species.globalDistribution],
                ['Distribution in Pakistan', species.pakistanDistribution],
                ['South Punjab regional status', species.southPunjabNotes],
                ['Documented provinces', species.provinces.map((p) => PROVINCE_LABELS[p]).join(', ')],
                ['Documented districts', species.districts.length > 0 ? species.districts.join(', ') : 'Data unavailable'],
                ['Associated protected areas', species.protectedAreas.length > 0 ? species.protectedAreas.join(', ') : 'Not yet documented in listed reserves'],
                ['Elevation range', species.elevationRange || 'Data unavailable'],
              ].map(([label, value]) => (
                <div key={label} className="py-4 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6">
                  <dt className="text-xs font-medium text-[#5c635e] dark:text-[#98a19b]">{label}</dt>
                  <dd className="text-sm leading-relaxed text-[#2a302c] dark:text-[#d4dad6]">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="pt-8 border-t border-[#dfd9cd] dark:border-[#252e29]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                  Documented occurrence map
                </h2>
                <p className="mt-1 text-xs text-[#59605b] dark:text-[#9ca59f]">
                  Plots verified regional reference sites alongside live GBIF coordinates (country=PK).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {gbifState.loading && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#545b56] dark:text-[#9fa8a2]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Querying GBIF...
                  </span>
                )}
                {!gbifState.loading && gbifState.data && (
                  <span className="text-xs font-mono tabular-nums text-[#4a514c] dark:text-[#a8b0aa]">
                    {gbifState.data.count.toLocaleString()} GBIF records in Pakistan
                  </span>
                )}
                {(species.documentedSites.length > 0 || (gbifState.data?.results.length ?? 0) > 0) && (
                  <>
                    <button
                      type="button"
                      onClick={handleExportSpeciesGeoJson}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>GeoJSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSpeciesDwc}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>DwC TSV</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <PakistanMap markers={mapMarkers} viewMode="pakistan" heightClass="h-[420px]" />

            {gbifState.error && (
              <div className="mt-3 p-3 border border-amber-300 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{gbifState.error} Showing curated documented sites only.</span>
              </div>
            )}

            {gbifState.data && gbifState.data.results.length > 0 && (
              <div className="mt-5 overflow-x-auto border border-[#e3ddd2] dark:border-[#252e29]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#f4f0e8] dark:bg-[#171d19]">
                    <tr className="border-b border-[#dfd9cd] dark:border-[#26302a] text-[#59605b] dark:text-[#98a19b]">
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Locality</th>
                      <th className="py-2 px-3">Coordinates</th>
                      <th className="py-2 px-3">Basis</th>
                      <th className="py-2 px-3">Quality</th>
                      <th className="py-2 px-3">Record</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ece7dc] dark:divide-[#232c27]">
                    {gbifState.data.results.slice(0, 8).map((r) => {
                      const audit = auditVoucherQuality(r);
                      const auditColor =
                        audit.level === 'Clean'
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : audit.level === 'Caution'
                            ? 'text-[#8a4d1e] dark:text-[#e0a26c]'
                            : 'text-red-800 dark:text-red-300';
                      return (
                        <tr key={r.key}>
                          <td className="py-2 px-3 font-mono tabular-nums whitespace-nowrap">
                            {r.eventDate ? r.eventDate.slice(0, 10) : r.year ?? 'Undated'}
                          </td>
                          <td className="py-2 px-3 max-w-[180px] truncate">{r.locality || r.stateProvince || 'Pakistan'}</td>
                          <td className="py-2 px-3 font-mono tabular-nums whitespace-nowrap">
                            {r.decimalLatitude != null && r.decimalLongitude != null
                              ? `${r.decimalLatitude.toFixed(3)}°N, ${r.decimalLongitude.toFixed(3)}°E`
                              : 'Unrecorded'}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">{formatBasisOfRecord(r.basisOfRecord)}</td>
                          <td className="py-2 px-3 max-w-[160px]">
                            <span className={`font-medium ${auditColor}`}>{audit.level}</span>
                            {audit.issues.length > 0 && (
                              <span className="text-[#646b66] dark:text-[#8f9892]">
                                {' '}· {audit.issues.join(', ')}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <a href={`https://www.gbif.org/occurrence/${r.key}`} target="_blank" rel="noopener noreferrer" className="text-[#173326] dark:text-[#a2c9b2] hover:underline inline-flex items-center gap-1">
                              <span>View</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="pt-8 border-t border-[#dfd9cd] dark:border-[#252e29]">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Conservation status &amp; threats
            </h2>
            <dl className="mt-5 divide-y divide-[#e6e0d5] dark:divide-[#242d27]">
              <div className="py-4 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6">
                <dt className="text-xs font-medium text-[#5c635e] dark:text-[#98a19b]">IUCN Red List category</dt>
                <dd><ConservationLabel status={species.conservationStatus} /></dd>
              </div>
              <div className="py-4 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6">
                <dt className="text-xs font-medium text-[#5c635e] dark:text-[#98a19b]">Population trend</dt>
                <dd className="text-sm text-[#2a302c] dark:text-[#d4dad6]">{species.populationTrend}</dd>
              </div>
              <div className="py-4 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6">
                <dt className="text-xs font-medium text-[#5c635e] dark:text-[#98a19b]">Major threats</dt>
                <dd className="text-sm leading-relaxed text-[#2a302c] dark:text-[#d4dad6]">{species.threats}</dd>
              </div>
              <div className="py-4 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6">
                <dt className="text-xs font-medium text-[#5c635e] dark:text-[#98a19b]">Conservation efforts</dt>
                <dd className="text-sm leading-relaxed text-[#2a302c] dark:text-[#d4dad6]">{species.conservationEfforts}</dd>
              </div>
              <div className="py-4 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6">
                <dt className="text-xs font-medium text-[#5c635e] dark:text-[#98a19b]">Scientific notes</dt>
                <dd className="text-sm leading-relaxed text-[#2a302c] dark:text-[#d4dad6]">{species.scientificNotes}</dd>
              </div>
            </dl>
          </section>

          <section className="pt-8 border-t border-[#dfd9cd] dark:border-[#252e29]">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              References &amp; scientific sources
            </h2>
            <ul className="mt-4 divide-y divide-[#e6e0d5] dark:divide-[#242d27]">
              {sources.map((src) => (
                <li key={src.id} className="py-3.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-[#1c201d] dark:text-[#eeede7]">
                      {src.institution}
                      <span className="ml-2 text-xs font-normal text-[#636a65] dark:text-[#8f9892]">{src.category}</span>
                    </p>
                    <p className="text-xs text-[#545b56] dark:text-[#9fa8a2] mt-0.5">{src.title}</p>
                  </div>
                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-[#173326] dark:text-[#a2c9b2] hover:underline whitespace-nowrap shrink-0">
                    <span>Visit source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs font-mono text-[#646b66] dark:text-[#8d9690]">
              Last verified against reference authorities: {species.lastVerified}
            </p>
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-24">
          <div className="p-6 bg-[#f4f0e8] dark:bg-[#161c19] border border-[#dfd9cd] dark:border-[#2a332d]">
            <h2 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5] pb-3 border-b border-[#d5cdbe] dark:border-[#2a332d]">
              Taxonomic classification
            </h2>
            <dl className="divide-y divide-[#e3ddd2] dark:divide-[#242d27] text-xs">
              {taxonomyRows.map(([rank, val]) => (
                <div key={rank} className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5d645f] dark:text-[#97a09a]">{rank}</dt>
                  <dd className={`text-[#1c201d] dark:text-[#ecebe5] text-right ${rank === 'Genus' || rank === 'Species' ? 'font-serif italic text-sm' : 'font-medium'}`}>
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="p-6 border border-[#dfd9cd] dark:border-[#2a332d] bg-white dark:bg-[#171c19]">
            <h2 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5] pb-3 border-b border-[#ece7dc] dark:border-[#26302a]">
              Quick ecological index
            </h2>
            <dl className="mt-3 space-y-3 text-xs">
              <div>
                <dt className="text-[#616863] dark:text-[#929b95] mb-1">Habitats</dt>
                <dd className="flex flex-wrap gap-x-2 gap-y-1 text-[#1c201d] dark:text-[#e6e5df]">
                  {species.habitats.map((h) => (
                    <Link key={h} to={`/explore?source=atlas&habitat=${encodeURIComponent(h)}`} className="underline underline-offset-2 decoration-[#c8bfb0] hover:text-[#173326] dark:hover:text-[#a2c9b2]">
                      {h}
                    </Link>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-[#616863] dark:text-[#929b95] mb-1">South Punjab districts</dt>
                <dd className="text-[#1c201d] dark:text-[#e6e5df] leading-relaxed">
                  {species.southPunjabDistricts.length > 0 ? (
                    species.southPunjabDistricts.map((d, i) => (
                      <span key={d}>
                        <Link to={`/south-punjab?district=${encodeURIComponent(d)}`} className="underline underline-offset-2 decoration-[#c8bfb0] hover:text-[#173326] dark:hover:text-[#a2c9b2]">
                          {d}
                        </Link>
                        {i < species.southPunjabDistricts.length - 1 ? ', ' : ''}
                      </span>
                    ))
                  ) : (
                    <span className="text-[#646b66] dark:text-[#8f9892]">Not documented in South Punjab</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <CitationPanel citations={curatedCitations} heading="Cite this species monograph" />
        </aside>
      </div>

      {relatedSpecies.length > 0 && (
        <section className="mt-20 pt-10 border-t border-[#dfd9cd] dark:border-[#252e29]">
          <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            Related records in {species.group}
          </h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedSpecies.map((rel) => (
              <SpeciesCard key={rel.slug} species={rel} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
