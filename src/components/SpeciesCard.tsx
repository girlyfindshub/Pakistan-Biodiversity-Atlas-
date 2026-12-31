import { Link } from 'react-router-dom';
import type { SpeciesRecord } from '../types/biodiversity';
import { ConservationLabel } from './ConservationLabel';
import { SpecimenMedia } from './SpecimenMedia';

interface SpeciesCardProps {
  species: SpeciesRecord;
  variant?: 'grid' | 'list';
}

export function SpeciesCard({ species, variant = 'grid' }: SpeciesCardProps) {
  const hasSP = species.southPunjabDistricts.length > 0;

  if (variant === 'list') {
    return (
      <Link
        to={`/species/${species.slug}`}
        className="group grid grid-cols-1 md:grid-cols-[180px_1fr_auto] gap-5 items-center py-5 border-b border-[#dfd9cd] dark:border-[#2a332d] hover:bg-[#f4f0e8]/60 dark:hover:bg-[#19201c]/70 px-3 -mx-3 transition-colors duration-200"
      >
        <SpecimenMedia species={species} aspectClass="aspect-[4/3]" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5d635e] dark:text-[#98a19b]">
            <span>{species.group}</span>
            <span aria-hidden="true">·</span>
            <span>{species.occurrenceStatus}</span>
            {hasSP && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#173326] dark:text-[#9fc4ae] font-medium">South Punjab documented</span>
              </>
            )}
          </div>
          <h3 className="mt-1 font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7] group-hover:text-[#173326] dark:group-hover:text-[#a9ceb7] transition-colors">
            {species.commonName}
          </h3>
          <p className="font-serif italic text-sm text-[#4e5550] dark:text-[#aeb6b0]">
            {species.scientificName}
          </p>
          <p className="mt-1 text-[11px] font-mono text-[#626a64] dark:text-[#929b95] truncate">
            {species.taxonomy.kingdom} › {species.taxonomy.phylumOrDivision} › {species.taxonomy.className} › {species.taxonomy.order} › {species.taxonomy.family}
          </p>
          <p className="mt-2 text-sm text-[#4f5651] dark:text-[#aeb6b0] line-clamp-2 leading-relaxed max-w-3xl">
            {species.summary}
          </p>
        </div>
        <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
          <ConservationLabel status={species.conservationStatus} />
          <span className="text-xs font-mono tabular-nums text-[#636964] dark:text-[#8c958f]">
            {species.provinces.length} {species.provinces.length === 1 ? 'province' : 'provinces'}
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/species/${species.slug}`}
      className="group flex flex-col bg-white dark:bg-[#171c19] border border-[#dfd9cd] dark:border-[#2a332d] hover:border-[#a8a090] dark:hover:border-[#4b5950] transition-colors duration-200 overflow-hidden"
    >
      <SpecimenMedia species={species} aspectClass="aspect-[4/3]" />
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2 text-xs text-[#5e645f] dark:text-[#98a19b]">
          <span className="truncate">{species.group}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">{species.occurrenceStatus}</span>
        </div>

        <h3 className="mt-2 font-serif text-xl font-medium leading-snug text-[#1c201d] dark:text-[#eeede7] group-hover:text-[#173326] dark:group-hover:text-[#a9ceb7] transition-colors">
          {species.commonName}
        </h3>
        <p className="font-serif italic text-sm text-[#525954] dark:text-[#a9b1ab]">
          {species.scientificName}
        </p>
        <p className="mt-1.5 text-[11px] font-mono leading-snug text-[#626a64] dark:text-[#919a94]">
          {species.taxonomy.kingdom} › {species.taxonomy.className} › {species.taxonomy.order} › {species.taxonomy.family}
        </p>

        <p className="mt-3 text-sm text-[#4f5651] dark:text-[#aeb6b0] leading-relaxed line-clamp-2 flex-1">
          {species.summary}
        </p>

        <div className="mt-4 pt-3.5 border-t border-[#ece7dc] dark:border-[#252e29] flex items-center justify-between gap-3">
          <ConservationLabel status={species.conservationStatus} compact />
          <span className="text-xs text-[#5a615c] dark:text-[#959e98] truncate">
            {hasSP
              ? `${species.southPunjabDistricts.length} S. Punjab dist.`
              : species.verificationLevel}
          </span>
        </div>
      </div>
    </Link>
  );
}
