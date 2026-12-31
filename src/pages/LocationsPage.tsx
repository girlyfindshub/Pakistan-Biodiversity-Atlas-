import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { PakistanMap, type MapMarkerPoint } from '../components/PakistanMap';
import { SpeciesCard } from '../components/SpeciesCard';
import { KEY_PROTECTED_AREAS, PROVINCE_LOCATIONS } from '../data/locations';
import { ALL_SPECIES } from '../data/species';
import type { ProvinceId } from '../types/biodiversity';

export function LocationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const provinceParam = (searchParams.get('province') ?? '') as ProvinceId | '';

  const selectProvince = (id: ProvinceId | '') => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('province', id);
    else next.delete('province');
    setSearchParams(next);
  };

  const selectedProvince = useMemo(
    () => PROVINCE_LOCATIONS.find((p) => p.province === provinceParam) ?? null,
    [provinceParam],
  );

  const matchingSpecies = useMemo(() => {
    if (!provinceParam) return ALL_SPECIES.slice(0, 9);
    return ALL_SPECIES.filter((s) => s.provinces.includes(provinceParam));
  }, [provinceParam]);

  const mapMarkers = useMemo<MapMarkerPoint[]>(() => {
    const provMarkers: MapMarkerPoint[] = PROVINCE_LOCATIONS.map((p) => ({
      id: p.id,
      label: p.name,
      sublabel: `${p.type} · ${p.areaNote ?? ''}`,
      lat: p.lat,
      lng: p.lng,
      kind: 'province',
      selected: provinceParam === p.province,
      note: p.keyEcosystems.join(' · '),
      onSelect: () => selectProvince(p.province),
    }));

    const paMarkers: MapMarkerPoint[] = KEY_PROTECTED_AREAS.map((pa) => ({
      id: pa.id,
      label: pa.name,
      sublabel: pa.areaNote,
      lat: pa.lat,
      lng: pa.lng,
      kind: 'protected-area',
      note: pa.keyEcosystems.join(' · '),
      externalUrl: pa.sourceUrl,
    }));

    return [...provMarkers, ...paMarkers];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provinceParam]);

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Explore by Location' }]} />

      <header className="pb-8 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <h1 className="font-serif text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Explore Pakistan by location
        </h1>
        <p className="mt-3 text-sm md:text-[15px] text-[#4f5651] dark:text-[#a8b0aa] max-w-3xl leading-relaxed">
          Select a province, territory, or protected area on the map to inspect verified regional
          biodiversity records. For district-level resolution inside southern Punjab, open the{' '}
          <Link to="/south-punjab" className="underline text-[#173326] dark:text-[#a3cab3]">
            South Punjab Biodiversity Explorer
          </Link>
          .
        </p>
      </header>

      <section className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <PakistanMap markers={mapMarkers} viewMode="pakistan" heightClass="h-[500px]" />
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5]">
              Provinces &amp; territories
            </h2>
            {provinceParam && (
              <button
                type="button"
                onClick={() => selectProvince('')}
                className="text-xs text-[#173326] dark:text-[#a2c9b2] underline cursor-pointer"
              >
                Show all Pakistan
              </button>
            )}
          </div>

          <div className="divide-y divide-[#e3ddd2] dark:divide-[#242d27] border-t border-b border-[#e3ddd2] dark:border-[#242d27]">
            {PROVINCE_LOCATIONS.map((p) => {
              const active = provinceParam === p.province;
              const count = ALL_SPECIES.filter((s) => s.provinces.includes(p.province)).length;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProvince(active ? '' : p.province)}
                  className={`w-full py-3 px-2 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#173326] text-[#faf9f6]'
                      : 'hover:bg-[#f4f0e8] dark:hover:bg-[#19201c] text-[#1c201d] dark:text-[#e6e5df]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium">{p.name}</div>
                    <div className={`text-[11px] ${active ? 'text-[#d4e2d9]' : 'text-[#676e69] dark:text-[#8f9892]'}`}>
                      {p.areaNote}
                    </div>
                  </div>
                  <span className={`font-mono text-xs tabular-nums ${active ? 'text-[#e2ece5]' : 'text-[#5c635e] dark:text-[#98a19b]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedProvince && (
            <div className="p-5 bg-[#f4f0e8] dark:bg-[#161c19] border border-[#dfd9cd] dark:border-[#2a332d]">
              <h3 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                {selectedProvince.name}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#49504b] dark:text-[#b2bab4]">
                {selectedProvince.description}
              </p>
              <Link
                to={`/explore?province=${encodeURIComponent(selectedProvince.province)}`}
                className="mt-3 inline-block text-xs font-medium text-[#173326] dark:text-[#a2c9b2] underline underline-offset-2"
              >
                Open full filtered list in Explore Species
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mt-16 pt-10 border-t border-[#dfd9cd] dark:border-[#252e29]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              {selectedProvince
                ? `Documented records in ${selectedProvince.name}`
                : 'Representative species across Pakistan'}
            </h2>
            <p className="mt-1 text-sm text-[#545b56] dark:text-[#9fa8a2]">
              {selectedProvince
                ? `${matchingSpecies.length} curated profiles verified within ${selectedProvince.name}.`
                : 'Select a province above or browse all profiles in Explore Species.'}
            </p>
          </div>
          <Link
            to={provinceParam ? `/explore?province=${encodeURIComponent(provinceParam)}` : '/explore'}
            className="text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4"
          >
            View all in Explore Species
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchingSpecies.map((sp) => (
            <SpeciesCard key={sp.slug} species={sp} />
          ))}
        </div>
      </section>
    </div>
  );
}
