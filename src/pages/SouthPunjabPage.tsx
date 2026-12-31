import { Download } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { PakistanMap, type MapMarkerPoint } from '../components/PakistanMap';
import { SouthPunjabMatrix } from '../components/SouthPunjabMatrix';
import { SpeciesCard } from '../components/SpeciesCard';
import { ECOSYSTEMS } from '../data/ecosystems';
import { KEY_PROTECTED_AREAS, SOUTH_PUNJAB_DISTRICTS } from '../data/locations';
import { ALL_GROUPS, ALL_HABITATS, ALL_SPECIES } from '../data/species';
import { PROVINCE_LABELS, type HabitatType } from '../types/biodiversity';
import {
  exportCsv,
  exportGeoJson,
  type GeoJsonPointFeature,
} from '../utils/exportAndCitation';

export function SouthPunjabPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const districtParam = searchParams.get('district') ?? '';
  const habitatParam = searchParams.get('habitat') ?? '';
  const groupParam = searchParams.get('group') ?? '';

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const selectedDistrict = useMemo(
    () =>
      SOUTH_PUNJAB_DISTRICTS.find(
        (d) => d.name.toLowerCase() === districtParam.toLowerCase(),
      ) ?? null,
    [districtParam],
  );

  const southPunjabProtectedAreas = useMemo(
    () => KEY_PROTECTED_AREAS.filter((pa) => pa.isSouthPunjab),
    [],
  );

  const southPunjabEcosystems = useMemo(
    () => ECOSYSTEMS.filter((e) => e.isSouthPunjabFocus),
    [],
  );

  // Strict district-level filtering: only records documented in that district
  const matchingSpecies = useMemo(() => {
    return ALL_SPECIES.filter((s) => {
      if (s.southPunjabDistricts.length === 0) return false;
      if (districtParam) {
        const lower = districtParam.toLowerCase();
        if (!s.southPunjabDistricts.some((d) => d.toLowerCase() === lower)) return false;
      }
      if (habitatParam && !s.habitats.includes(habitatParam as HabitatType)) return false;
      if (groupParam && s.group !== groupParam) return false;
      return true;
    }).sort((a, b) => a.commonName.localeCompare(b.commonName));
  }, [districtParam, habitatParam, groupParam]);

  const mapMarkers = useMemo<MapMarkerPoint[]>(() => {
    const distMarkers: MapMarkerPoint[] = SOUTH_PUNJAB_DISTRICTS.map((d) => ({
      id: d.id,
      label: `${d.name} District`,
      sublabel: d.areaNote ? `Area: ${d.areaNote}` : undefined,
      lat: d.lat,
      lng: d.lng,
      kind: 'district',
      selected: selectedDistrict?.id === d.id,
      note: d.keyEcosystems.join(' · '),
      onSelect: () => updateFilter('district', d.name),
    }));

    const paMarkers: MapMarkerPoint[] = southPunjabProtectedAreas.map((pa) => ({
      id: pa.id,
      label: pa.name,
      sublabel: pa.areaNote,
      lat: pa.lat,
      lng: pa.lng,
      kind: 'protected-area',
      note: pa.keyEcosystems.join(' · '),
      externalUrl: pa.sourceUrl,
    }));

    return [...distMarkers, ...paMarkers];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDistrict, southPunjabProtectedAreas]);

  const handleExportCsv = () => {
    const scope = selectedDistrict ? selectedDistrict.name.toLowerCase().replace(/\s+/g, '-') : 'all-districts';
    exportCsv(
      `south-punjab-species-${scope}.csv`,
      [
        'slug',
        'commonName',
        'scientificName',
        'group',
        'kingdom',
        'order',
        'family',
        'conservationStatus',
        'occurrenceStatus',
        'southPunjabDistricts',
        'habitats',
      ],
      matchingSpecies.map((s) => [
        s.slug,
        s.commonName,
        s.scientificName,
        s.group,
        s.taxonomy.kingdom,
        s.taxonomy.order,
        s.taxonomy.family,
        s.conservationStatus,
        s.occurrenceStatus,
        s.southPunjabDistricts.join('; '),
        s.habitats.join('; '),
      ]),
    );
  };

  const handleExportGeoJson = () => {
    const scope = selectedDistrict ? selectedDistrict.name.toLowerCase().replace(/\s+/g, '-') : 'all-districts';
    const districtNameSet = new Set(SOUTH_PUNJAB_DISTRICTS.map((d) => d.name.toLowerCase()));
    const points: GeoJsonPointFeature[] = matchingSpecies.flatMap((s) =>
      s.documentedSites
        .filter((site) => {
          if (selectedDistrict) {
            return site.district?.toLowerCase() === selectedDistrict.name.toLowerCase();
          }
          return site.district ? districtNameSet.has(site.district.toLowerCase()) : site.province === 'punjab';
        })
        .map((site) => ({
          lat: site.lat,
          lng: site.lng,
          properties: {
            commonName: s.commonName,
            scientificName: s.scientificName,
            group: s.group,
            conservationStatus: s.conservationStatus,
            province: PROVINCE_LABELS[site.province],
            district: site.district ?? '',
            locality: site.label,
            sourceNote: site.sourceNote ?? '',
          },
        })),
    );
    exportGeoJson(`south-punjab-species-${scope}.geojson`, points);
  };

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'South Punjab Explorer' }]} />

      {/* Editorial Header */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#dfd9cd] dark:border-[#252e29] items-end">
        <div className="lg:col-span-7">
          <p className="text-xs font-medium text-[#173326] dark:text-[#9ec5ae]">
            Primary regional focus · 11 documented districts
          </p>
          <h1 className="mt-2 font-serif text-4xl md:text-5xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            South Punjab Biodiversity Explorer
          </h1>
          <p className="mt-4 text-sm md:text-[15.5px] text-[#4a514c] dark:text-[#aeb6b0] leading-relaxed max-w-2xl">
            South Punjab integrates starkly contrasting habitats across a relatively compact
            geography: the arid Cholistan dunes, Patisar desert wetlands at Lal Suhanra National
            Park, braided Indus riverine forests around Taunsa Barrage, canal-fed orchards, and
            the western piedmont rising toward the Sulaiman Range.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[16/9] overflow-hidden border border-[#d8d0c2] dark:border-[#2a332d]">
            <img
              src="/src/assets/images/ecosystem_lal_suhanra_1798714495581.jpg"
              alt="Lal Suhanra National Park wetland and desert scrub interface near Bahawalpur"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="mt-2 text-xs text-[#59605b] dark:text-[#98a19b]">
            Lal Suhanra National Park, Bahawalpur — desert scrub and wetland ecotone.
          </p>
        </div>
      </header>

      {/* Interactive Regional Map + District Selector */}
      <section className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <PakistanMap markers={mapMarkers} viewMode="south-punjab" heightClass="h-[460px]" />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5]">
                Select district
              </h2>
              {districtParam && (
                <button
                  type="button"
                  onClick={() => updateFilter('district', '')}
                  className="text-xs text-[#173326] dark:text-[#a2c9b2] underline cursor-pointer"
                >
                  All 11 districts
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SOUTH_PUNJAB_DISTRICTS.map((d) => {
                const active = selectedDistrict?.id === d.id;
                const count = ALL_SPECIES.filter((s) =>
                  s.southPunjabDistricts.some((x) => x.toLowerCase() === d.name.toLowerCase()),
                ).length;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => updateFilter('district', active ? '' : d.name)}
                    className={`px-3 py-2 text-left text-xs border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#173326] border-[#173326] text-[#faf9f6]'
                        : 'bg-white dark:bg-[#171c19] border-[#dcd4c6] dark:border-[#2a332d] text-[#2a302c] dark:text-[#d4dad6] hover:border-[#173326] dark:hover:border-[#6e9e82]'
                    }`}
                  >
                    <span className="truncate font-medium">{d.name}</span>
                    <span
                      className={`font-mono tabular-nums text-[11px] ${
                        active ? 'text-[#d2e0d7]' : 'text-[#6c736e] dark:text-[#8d9690]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedDistrict ? (
            <div className="p-5 bg-[#f4f0e8] dark:bg-[#161c19] border border-[#dfd9cd] dark:border-[#2a332d]">
              <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">
                District profile · {selectedDistrict.areaNote}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                {selectedDistrict.name}
              </h3>
              <p className="mt-2 text-sm text-[#424944] dark:text-[#c2c9c4] leading-relaxed">
                {selectedDistrict.description}
              </p>
              <p className="mt-3 text-xs text-[#59605b] dark:text-[#9aa39d]">
                <span className="font-medium text-[#1c201d] dark:text-[#e6e5df]">
                  Key ecosystems:{' '}
                </span>
                {selectedDistrict.keyEcosystems.join(', ')}
              </p>
              {selectedDistrict.elevationNote && (
                <p className="mt-1.5 text-xs font-mono text-[#646b66] dark:text-[#8f9892]">
                  Elevation: {selectedDistrict.elevationNote}
                </p>
              )}
            </div>
          ) : (
            <div className="p-5 bg-[#f4f0e8] dark:bg-[#161c19] border border-[#dfd9cd] dark:border-[#2a332d]">
              <p className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5]">
                Strict district attribution
              </p>
              <p className="mt-2 text-xs text-[#4f5651] dark:text-[#a8b0aa] leading-relaxed">
                Species are not automatically assigned to every district in South Punjab. For
                example, Indus River Dolphin appears strictly in riverine mainstem districts
                (Layyah, DG Khan, Muzaffargarh, Rajanpur, Rahim Yar Khan) and is omitted from
                inland desert districts.
              </p>
              <a
                href="#presence-matrix"
                className="mt-3 inline-block text-xs font-medium text-[#173326] dark:text-[#a2c9b2] underline underline-offset-4"
              >
                Compare districts in the Presence Matrix ↓
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Filtered Documented Species in South Punjab */}
      <section className="mt-16 pt-10 border-t border-[#dfd9cd] dark:border-[#252e29]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#e6e0d5] dark:border-[#242d27]">
          <div>
            <h2 className="font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              {selectedDistrict
                ? `Documented species in ${selectedDistrict.name}`
                : 'Documented South Punjab species'}
            </h2>
            <p className="mt-1 text-sm text-[#545b56] dark:text-[#9fa8a2]">
              <span className="font-mono tabular-nums">{matchingSpecies.length}</span> verified or
              provisional profiles matching active filters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter South Punjab species by habitat"
              value={habitatParam}
              onChange={(e) => updateFilter('habitat', e.target.value)}
              className="px-3 py-2 text-xs bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]"
            >
              <option value="">All habitats</option>
              {ALL_HABITATS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter South Punjab species by biological group"
              value={groupParam}
              onChange={(e) => updateFilter('group', e.target.value)}
              className="px-3 py-2 text-xs bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]"
            >
              <option value="">All biological groups</option>
              {ALL_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={matchingSpecies.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportGeoJson}
              disabled={matchingSpecies.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs border border-[#d4ccbe] dark:border-[#2e3832] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ecebe5] hover:border-[#173326] disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>GeoJSON</span>
            </button>
          </div>
        </div>

        {matchingSpecies.length === 0 ? (
          <div className="py-14 text-center text-sm text-[#59605b] dark:text-[#9ca59f]">
            No species currently match this combination of district, habitat, and taxonomic group.{' '}
            <button
              type="button"
              onClick={() => setSearchParams(new URLSearchParams())}
              className="underline text-[#173326] dark:text-[#a2c9b2] cursor-pointer"
            >
              Reset South Punjab filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matchingSpecies.map((sp) => (
              <SpeciesCard key={sp.slug} species={sp} />
            ))}
          </div>
        )}
      </section>

      {/* District × Species Presence Matrix & Jaccard Overlap Comparison */}
      <SouthPunjabMatrix
        onSelectDistrict={(name) => {
          updateFilter('district', name);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Protected Areas & Regional Ecosystems */}
      <section className="mt-20 pt-10 border-t border-[#dfd9cd] dark:border-[#252e29] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6">
          <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            Key protected areas
          </h2>
          <div className="mt-5 divide-y divide-[#e3ddd2] dark:divide-[#242d27] border-t border-b border-[#e3ddd2] dark:border-[#242d27]">
            {southPunjabProtectedAreas.map((pa) => (
              <div key={pa.id} className="py-4">
                <p className="text-xs font-mono text-[#616863] dark:text-[#919a94]">{pa.areaNote}</p>
                <h3 className="mt-1 font-serif text-lg font-medium text-[#1c201d] dark:text-[#eeede7]">
                  {pa.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#4f5651] dark:text-[#a8b0aa] leading-relaxed">
                  {pa.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            South Punjab ecosystems
          </h2>
          <div className="mt-5 divide-y divide-[#e3ddd2] dark:divide-[#242d27] border-t border-b border-[#e3ddd2] dark:border-[#242d27]">
            {southPunjabEcosystems.map((eco) => (
              <div key={eco.id} className="py-4">
                <div className="flex items-baseline justify-between gap-2">
                  <Link
                    to={`/ecosystems#${eco.id}`}
                    className="font-serif text-lg font-medium text-[#1c201d] dark:text-[#eeede7] hover:text-[#173326] dark:hover:text-[#a5cbb4]"
                  >
                    {eco.name}
                  </Link>
                  <span className="text-xs text-[#616863] dark:text-[#919a94] whitespace-nowrap">
                    {eco.habitatCategory}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#545b56] dark:text-[#9fa8a2] leading-relaxed">
                  {eco.overview}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
