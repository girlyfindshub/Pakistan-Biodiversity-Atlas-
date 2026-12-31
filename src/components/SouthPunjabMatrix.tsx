import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SOUTH_PUNJAB_DISTRICTS } from '../data/locations';
import { ALL_GROUPS, ALL_SPECIES } from '../data/species';
import { exportCsv } from '../utils/exportAndCitation';
import { ConservationLabel } from './ConservationLabel';

interface SouthPunjabMatrixProps {
  onSelectDistrict?: (districtName: string) => void;
}

const DISTRICT_SHORT_LABELS: Record<string, string> = {
  Bahawalpur: 'BWP',
  'Rahim Yar Khan': 'RYK',
  Multan: 'MUX',
  'Dera Ghazi Khan': 'DGK',
  Muzaffargarh: 'MZG',
  Rajanpur: 'RJP',
  Layyah: 'LYH',
  Lodhran: 'LDH',
  Khanewal: 'KWL',
  Vehari: 'VHR',
  Bahawalnagar: 'BWN',
};

export function SouthPunjabMatrix({ onSelectDistrict }: SouthPunjabMatrixProps) {
  const [districtA, setDistrictA] = useState('Bahawalpur');
  const [districtB, setDistrictB] = useState('Dera Ghazi Khan');
  const [groupFilter, setGroupFilter] = useState('');
  const [onlyDifferential, setOnlyDifferential] = useState(false);

  const districtNames = useMemo(
    () => SOUTH_PUNJAB_DISTRICTS.map((d) => d.name),
    [],
  );

  // All curated species with at least one documented South Punjab district
  const regionalSpecies = useMemo(
    () =>
      ALL_SPECIES.filter((s) => s.southPunjabDistricts.length > 0).sort((a, b) =>
        a.commonName.localeCompare(b.commonName),
      ),
    [],
  );

  // Precompute normalized lowercase district sets per species for O(1) lookups
  const speciesDistrictSets = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const sp of regionalSpecies) {
      map.set(
        sp.slug,
        new Set(sp.southPunjabDistricts.map((d) => d.trim().toLowerCase())),
      );
    }
    return map;
  }, [regionalSpecies]);

  // Precompute pairwise Jaccard comparison between District A and District B
  const comparison = useMemo(() => {
    const keyA = districtA.toLowerCase();
    const keyB = districtB.toLowerCase();

    const shared: typeof regionalSpecies = [];
    const onlyA: typeof regionalSpecies = [];
    const onlyB: typeof regionalSpecies = [];

    for (const sp of regionalSpecies) {
      const set = speciesDistrictSets.get(sp.slug);
      const inA = set?.has(keyA) ?? false;
      const inB = set?.has(keyB) ?? false;
      if (inA && inB) shared.push(sp);
      else if (inA) onlyA.push(sp);
      else if (inB) onlyB.push(sp);
    }

    const unionSize = shared.length + onlyA.length + onlyB.length;
    const jaccardPct =
      unionSize > 0 ? ((shared.length / unionSize) * 100).toFixed(1) : null;

    return { shared, onlyA, onlyB, unionSize, jaccardPct };
  }, [districtA, districtB, regionalSpecies, speciesDistrictSets]);

  // Filtered matrix rows
  const matrixRows = useMemo(() => {
    return regionalSpecies.filter((sp) => {
      if (groupFilter && sp.group !== groupFilter) return false;
      if (onlyDifferential) {
        const set = speciesDistrictSets.get(sp.slug);
        if (!set || set.size >= districtNames.length) return false;
      }
      return true;
    });
  }, [regionalSpecies, groupFilter, onlyDifferential, speciesDistrictSets, districtNames.length]);

  // Totals per district across currently visible matrix rows
  const districtTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const name of districtNames) {
      const key = name.toLowerCase();
      totals[name] = matrixRows.filter((sp) =>
        speciesDistrictSets.get(sp.slug)?.has(key),
      ).length;
    }
    return totals;
  }, [districtNames, matrixRows, speciesDistrictSets]);

  const handleExportMatrixCsv = () => {
    const headers = [
      'slug',
      'commonName',
      'scientificName',
      'group',
      'conservationStatus',
      ...districtNames,
      'documentedDistrictCount',
    ];
    const rows = matrixRows.map((sp) => {
      const set = speciesDistrictSets.get(sp.slug);
      const flags = districtNames.map((name) =>
        set?.has(name.toLowerCase()) ? 1 : 0,
      );
      const count = flags.reduce<number>((acc, v) => acc + v, 0);
      return [
        sp.slug,
        sp.commonName,
        sp.scientificName,
        sp.group,
        sp.conservationStatus,
        ...flags,
        count,
      ];
    });
    exportCsv('south-punjab-presence-absence-matrix.csv', headers, rows);
  };

  return (
    <section
      id="presence-matrix"
      className="mt-16 pt-10 border-t border-[#dfd9cd] dark:border-[#252e29]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#e6e0d5] dark:border-[#242d27]">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#173326] dark:text-[#9ec5ae]">
            Regional biogeography · Binary presence–absence comparison
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            District × Species Presence Matrix
          </h2>
          <p className="mt-2 text-sm text-[#545b56] dark:text-[#9fa8a2] leading-relaxed">
            Compare documented biodiversity overlap between any two South Punjab districts using the
            Jaccard similarity index (<span className="font-mono text-xs">|A ∩ B| / |A ∪ B|</span>),
            or export the binary matrix directly to CSV for R or Python ecological analysis.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportMatrixCsv}
          disabled={matrixRows.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#173326] hover:bg-[#214635] dark:bg-[#274d3b] dark:hover:bg-[#31604a] text-[#faf9f6] disabled:opacity-40 cursor-pointer transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export matrix CSV (1/0)</span>
        </button>
      </div>

      {/* Pairwise District Comparison Panel */}
      <div className="mt-8 p-6 border border-[#dfd9cd] dark:border-[#2a332d] bg-[#f4f0e8]/70 dark:bg-[#151b18]">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 pb-6 border-b border-[#ded7ca] dark:border-[#26302a]">
          <div className="flex-1 max-w-xs">
            <label
              htmlFor="matrix-district-a"
              className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5"
            >
              District A
            </label>
            <select
              id="matrix-district-a"
              value={districtA}
              onChange={(e) => setDistrictA(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#111513] border border-[#cfc7b8] dark:border-[#323d36] text-[#1c201d] dark:text-[#ecebe5]"
            >
              {districtNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden sm:block pb-2.5 text-xs font-mono text-[#69706b] dark:text-[#8f9892]">
            vs
          </div>

          <div className="flex-1 max-w-xs">
            <label
              htmlFor="matrix-district-b"
              className="block text-xs text-[#59605b] dark:text-[#9aa39d] mb-1.5"
            >
              District B
            </label>
            <select
              id="matrix-district-b"
              value={districtB}
              onChange={(e) => setDistrictB(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#111513] border border-[#cfc7b8] dark:border-[#323d36] text-[#1c201d] dark:text-[#ecebe5]"
            >
              {districtNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4-column Jaccard Summary Strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">Jaccard similarity</p>
            <p className="mt-1 font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
              {comparison.jaccardPct != null ? `${comparison.jaccardPct}%` : '—'}
            </p>
            <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#676e69] dark:text-[#8f9892]">
              {comparison.shared.length} / {comparison.unionSize} union species
            </p>
          </div>

          <div>
            <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">Shared species</p>
            <p className="mt-1 font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#1c201d] dark:text-[#eeede7]">
              {comparison.shared.length}
            </p>
            <p className="mt-0.5 text-[11px] text-[#676e69] dark:text-[#8f9892]">
              In both districts
            </p>
          </div>

          <div>
            <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">
              Only in {districtA}
            </p>
            <p className="mt-1 font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#1c201d] dark:text-[#eeede7]">
              {comparison.onlyA.length}
            </p>
            <p className="mt-0.5 text-[11px] text-[#676e69] dark:text-[#8f9892]">
              Absent from {districtB} baseline
            </p>
          </div>

          <div>
            <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">
              Only in {districtB}
            </p>
            <p className="mt-1 font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#1c201d] dark:text-[#eeede7]">
              {comparison.onlyB.length}
            </p>
            <p className="mt-0.5 text-[11px] text-[#676e69] dark:text-[#8f9892]">
              Absent from {districtA} baseline
            </p>
          </div>
        </div>

        {/* 3-Column Comparison Lists */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[
            { title: `Shared (${comparison.shared.length})`, items: comparison.shared },
            { title: `Only in ${districtA} (${comparison.onlyA.length})`, items: comparison.onlyA },
            { title: `Only in ${districtB} (${comparison.onlyB.length})`, items: comparison.onlyB },
          ].map((col) => (
            <div
              key={col.title}
              className="border-t border-[#d5cdbe] dark:border-[#2a332d] pt-3"
            >
              <h3 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5] mb-2.5">
                {col.title}
              </h3>
              {col.items.length === 0 ? (
                <p className="text-xs text-[#676e69] dark:text-[#8f9892] py-2">
                  None in current curated baseline.
                </p>
              ) : (
                <ul className="divide-y divide-[#e4ddd0] dark:divide-[#232c27] max-h-56 overflow-y-auto pr-1">
                  {col.items.map((sp) => (
                    <li key={sp.slug} className="py-2 flex items-baseline justify-between gap-2">
                      <Link
                        to={`/species/${sp.slug}`}
                        className="text-xs text-[#1c201d] dark:text-[#e6e5df] hover:text-[#173326] dark:hover:text-[#a2c9b2] min-w-0"
                      >
                        <span className="font-medium block truncate">{sp.commonName}</span>
                        <span className="font-serif italic text-[11px] text-[#616863] dark:text-[#969f99] block truncate">
                          {sp.scientificName}
                        </span>
                      </Link>
                      <ConservationLabel status={sp.conservationStatus} compact />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Full 11-District Presence-Absence Matrix Controls */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#e6e0d5] dark:border-[#242d27]">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#545b56] dark:text-[#9fa8a2]">
          <span className="font-mono tabular-nums">
            <strong className="text-[#1c201d] dark:text-[#eeede7]">{matrixRows.length}</strong>{' '}
            species × {districtNames.length} districts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 bg-[#173326] dark:bg-[#75b590] inline-block"
              aria-hidden="true"
            />
            <span>Documented record</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[#b5aea1] dark:text-[#445048] font-mono">—</span>
            <span>Not documented in baseline</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter presence matrix by biological group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white dark:bg-[#171c19] border border-[#d4ccbe] dark:border-[#2e3832] text-[#1c201d] dark:text-[#ecebe5]"
          >
            <option value="">All biological groups</option>
            {ALL_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#3e4640] dark:text-[#c4ccc6] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyDifferential}
              onChange={(e) => setOnlyDifferential(e.target.checked)}
              className="accent-[#173326]"
            />
            <span>Differential only (exclude ubiquitous)</span>
          </label>
        </div>
      </div>

      {/* Scrollable Matrix Table with Sticky Species Column */}
      <div className="overflow-x-auto border-b border-[#dfd9cd] dark:border-[#252e29]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#d5cdbe] dark:border-[#2b342e] bg-[#f4f0e8]/70 dark:bg-[#161c19]">
              <th className="sticky left-0 z-10 bg-[#f4f0e8] dark:bg-[#161c19] py-3 pr-4 pl-2 font-medium text-[#4f5651] dark:text-[#aeb6b0] min-w-[210px]">
                Species
              </th>
              <th className="py-3 px-2 font-medium text-[#5c635e] dark:text-[#959e98] whitespace-nowrap">
                Group
              </th>
              {districtNames.map((name) => {
                const isCompared = name === districtA || name === districtB;
                return (
                  <th
                    key={name}
                    scope="col"
                    className={`py-3 px-2 text-center font-mono text-[11px] whitespace-nowrap ${
                      isCompared
                        ? 'text-[#173326] dark:text-[#9ec5ae] font-semibold'
                        : 'text-[#5c635e] dark:text-[#959e98] font-medium'
                    }`}
                    title={`${name} — click to filter regional view`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDistrict?.(name)}
                      className="cursor-pointer hover:underline underline-offset-2"
                    >
                      {DISTRICT_SHORT_LABELS[name] ?? name.slice(0, 3).toUpperCase()}
                    </button>
                  </th>
                );
              })}
              <th className="py-3 pl-2 pr-2 text-right font-mono text-[11px] font-medium text-[#5c635e] dark:text-[#959e98] whitespace-nowrap">
                Total
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#ece7dc] dark:divide-[#232c27]">
            {matrixRows.length === 0 ? (
              <tr>
                <td
                  colSpan={districtNames.length + 3}
                  className="py-10 text-center text-[#5c635e] dark:text-[#98a19b]"
                >
                  No South Punjab species match the current matrix filter.
                </td>
              </tr>
            ) : (
              matrixRows.map((sp) => {
                const set = speciesDistrictSets.get(sp.slug);
                const rowCount = districtNames.reduce(
                  (acc, name) => acc + (set?.has(name.toLowerCase()) ? 1 : 0),
                  0,
                );
                return (
                  <tr
                    key={sp.slug}
                    className="hover:bg-[#f4f0e8]/55 dark:hover:bg-[#19201c] transition-colors"
                  >
                    <td className="sticky left-0 z-10 bg-[#faf9f6] dark:bg-[#111513] py-2.5 pr-4 pl-2 border-r border-[#ece7dc] dark:border-[#232c27]">
                      <Link
                        to={`/species/${sp.slug}`}
                        className="group block leading-tight"
                      >
                        <span className="font-medium text-[#1c201d] dark:text-[#eeede7] group-hover:text-[#173326] dark:group-hover:text-[#a2c9b2]">
                          {sp.commonName}
                        </span>
                        <span className="block font-serif italic text-[11px] text-[#646b66] dark:text-[#929b95] mt-0.5">
                          {sp.scientificName}
                        </span>
                      </Link>
                    </td>
                    <td className="py-2.5 px-2 text-[#545b56] dark:text-[#a2aba5] whitespace-nowrap">
                      {sp.group}
                    </td>
                    {districtNames.map((name) => {
                      const present = set?.has(name.toLowerCase()) ?? false;
                      const isCompared = name === districtA || name === districtB;
                      return (
                        <td
                          key={name}
                          className={`py-2.5 px-2 text-center ${
                            isCompared ? 'bg-[#ebe6da]/45 dark:bg-[#1b241f]/55' : ''
                          }`}
                        >
                          {present ? (
                            <span
                              className="inline-block w-3 h-3 bg-[#173326] dark:bg-[#75b590]"
                              role="img"
                              aria-label={`Documented in ${name}`}
                              title={`${sp.commonName} — documented in ${name}`}
                            />
                          ) : (
                            <span
                              className="font-mono text-[#c4bdb0] dark:text-[#3b463f]"
                              aria-label={`Not documented in ${name}`}
                            >
                              —
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-2.5 pl-2 pr-2 text-right font-mono tabular-nums text-[#3f4641] dark:text-[#c4ccc6]">
                      {rowCount}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          <tfoot>
            <tr className="border-t border-[#d5cdbe] dark:border-[#2b342e] bg-[#f4f0e8]/55 dark:bg-[#151b18] font-mono tabular-nums text-[11px]">
              <td className="sticky left-0 z-10 bg-[#f4f0e8] dark:bg-[#151b18] py-2.5 pr-4 pl-2 font-sans font-semibold text-[#1c201d] dark:text-[#eeede7]">
                District totals ({matrixRows.length} rows)
              </td>
              <td className="py-2.5 px-2" />
              {districtNames.map((name) => (
                <td
                  key={name}
                  className="py-2.5 px-2 text-center font-medium text-[#173326] dark:text-[#a2c9b2]"
                >
                  {districtTotals[name]}
                </td>
              ))}
              <td className="py-2.5 pl-2 pr-2 text-right text-[#676e69] dark:text-[#8f9892]">
                / {districtNames.length}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
