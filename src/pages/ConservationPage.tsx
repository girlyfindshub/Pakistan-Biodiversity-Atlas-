import { ExternalLink } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { ConservationLabel } from '../components/ConservationLabel';
import { KEY_PROTECTED_AREAS } from '../data/locations';
import { ALL_SPECIES } from '../data/species';
import {
  CONSERVATION_LABELS,
  CONSERVATION_ORDER,
  type ConservationStatus,
} from '../types/biodiversity';

const CATEGORIES: ConservationStatus[] = ['CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NE'];

export function ConservationPage() {
  const breakdown = useMemo(() => {
    const counts: Record<ConservationStatus, number> = {
      CR: 0,
      EN: 0,
      VU: 0,
      NT: 0,
      LC: 0,
      DD: 0,
      NE: 0,
    };
    for (const s of ALL_SPECIES) {
      counts[s.conservationStatus] += 1;
    }
    return CATEGORIES.map((code) => ({
      code,
      label: CONSERVATION_LABELS[code],
      count: counts[code],
    }));
  }, []);

  const threatenedList = useMemo(
    () =>
      ALL_SPECIES.filter(
        (s) =>
          s.conservationStatus === 'CR' ||
          s.conservationStatus === 'EN' ||
          s.conservationStatus === 'VU',
      ).sort(
        (a, b) =>
          CONSERVATION_ORDER[a.conservationStatus] - CONSERVATION_ORDER[b.conservationStatus] ||
          a.commonName.localeCompare(b.commonName),
      ),
    [],
  );

  const maxCount = Math.max(...breakdown.map((b) => b.count), 1);

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Conservation' }]} />

      <header className="pb-10 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <h1 className="font-serif text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Conservation status &amp; protected areas
        </h1>
        <p className="mt-3 text-sm md:text-[15.5px] text-[#4f5651] dark:text-[#a8b0aa] max-w-3xl leading-relaxed">
          Global IUCN Red List categories are presented alongside regional occurrence notes in
          Pakistan. A species classified as Least Concern globally (such as Blackbuck) may still
          face severe regional extirpation or require active reintroduction locally.
        </p>
      </header>

      {/* Honest Computed IUCN Distribution */}
      <section className="py-12 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          IUCN Red List breakdown of curated atlas profiles ({ALL_SPECIES.length} records)
        </h2>
        <p className="mt-1.5 text-xs text-[#5d645f] dark:text-[#98a19b]">
          Reflects only the currently curated baseline dataset inside this atlas — not Pakistan’s
          complete national species Red List distribution.
        </p>

        <div className="mt-6 space-y-3 max-w-3xl">
          {breakdown.map((item) => {
            const widthPct = Math.round((item.count / maxCount) * 100);
            return (
              <Link
                key={item.code}
                to={`/explore?status=${item.code}`}
                className="group grid grid-cols-[190px_1fr_48px] sm:grid-cols-[230px_1fr_48px] items-center gap-4 py-1 hover:opacity-85 transition-opacity"
              >
                <ConservationLabel status={item.code} />
                <div className="h-2.5 bg-[#eae4d9] dark:bg-[#1f2723] overflow-hidden">
                  <div
                    className="h-full bg-[#173326] dark:bg-[#6a997d] transition-transform duration-300"
                    style={{ width: `${item.count > 0 ? Math.max(widthPct, 4) : 0}%` }}
                  />
                </div>
                <span className="font-mono text-xs tabular-nums text-right text-[#1c201d] dark:text-[#eeede7]">
                  {item.count}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Threatened Species Table */}
      <section className="py-12 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Threatened taxa (CR, EN &amp; VU)
        </h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#d5cdbe] dark:border-[#2b342e] text-xs font-medium text-[#5c635e] dark:text-[#959e98]">
                <th className="py-3 pr-4">Species</th>
                <th className="py-3 pr-4">Group</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Pakistan occurrence</th>
                <th className="py-3">Primary documented threats</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e0d5] dark:divide-[#242d27] text-xs">
              {threatenedList.map((sp) => (
                <tr key={sp.slug} className="hover:bg-[#f4f0e8]/60 dark:hover:bg-[#19201c]">
                  <td className="py-3.5 pr-4 whitespace-nowrap">
                    <Link
                      to={`/species/${sp.slug}`}
                      className="text-sm font-medium text-[#1c201d] dark:text-[#eeede7] hover:text-[#173326] dark:hover:text-[#a2c9b2]"
                    >
                      {sp.commonName}
                    </Link>
                    <div className="font-serif italic text-[#5c635e] dark:text-[#9aa39d]">
                      {sp.scientificName}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap text-[#4a514c] dark:text-[#aeb6b0]">
                    {sp.group}
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap">
                    <ConservationLabel status={sp.conservationStatus} compact />
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap text-[#4a514c] dark:text-[#aeb6b0]">
                    {sp.occurrenceStatus}
                  </td>
                  <td className="py-3.5 text-[#49504b] dark:text-[#b0b8b2] max-w-md leading-relaxed">
                    {sp.threats}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Protected Areas */}
      <section className="py-12">
        <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Key protected areas &amp; Ramsar sites
        </h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {KEY_PROTECTED_AREAS.map((pa) => (
            <div
              key={pa.id}
              className="p-6 border border-[#dfd9cd] dark:border-[#2a332d] bg-white dark:bg-[#171c19]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#606762] dark:text-[#939c96]">
                <span>{pa.areaNote}</span>
                {pa.isSouthPunjab && (
                  <span className="text-[#173326] dark:text-[#a2c9b2] font-medium">
                    South Punjab
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                {pa.name}
              </h3>
              <p className="mt-2 text-sm text-[#4f5651] dark:text-[#a8b0aa] leading-relaxed">
                {pa.description}
              </p>
              <div className="mt-4 pt-3 border-t border-[#ece7dc] dark:border-[#242d27] flex items-center justify-between gap-3 text-xs">
                <span className="font-mono text-[#646b66] dark:text-[#8f9892]">
                  {pa.lat.toFixed(3)}°N, {pa.lng.toFixed(3)}°E
                </span>
                {pa.sourceUrl && (
                  <a
                    href={pa.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#173326] dark:text-[#a2c9b2] hover:underline"
                  >
                    <span>Reference</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
