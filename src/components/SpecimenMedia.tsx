import { useEffect, useState } from 'react';
import { fetchSpeciesReferencePhoto } from '../services/mediaService';
import type { SpeciesRecord, WikimediaImageResult } from '../types/biodiversity';

interface SpecimenMediaProps {
  species: SpeciesRecord;
  aspectClass?: string;
  showCaption?: boolean;
  priority?: boolean;
}

export function SpecimenMedia({
  species,
  aspectClass = 'aspect-[4/3]',
  showCaption = false,
  priority = false,
}: SpecimenMediaProps) {
  const [wikiImage, setWikiImage] = useState<WikimediaImageResult | null>(null);
  const [failed, setFailed] = useState(false);

  const hasEditorial = Boolean(species.editorialImage?.src);

  useEffect(() => {
    if (hasEditorial) return;
    let active = true;
    const controller = new AbortController();

    fetchSpeciesReferencePhoto(species.scientificName, controller.signal)
      .then((res) => {
        if (active) setWikiImage(res);
      })
      .catch(() => {
        if (active) setWikiImage(null);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [species.scientificName, hasEditorial]);

  const activeSrc = hasEditorial
    ? species.editorialImage!.src
    : wikiImage?.thumbUrl ?? null;

  const altText = hasEditorial
    ? species.editorialImage!.caption
    : `${species.commonName} (${species.scientificName})`;

  const showImg = Boolean(activeSrc) && !failed;

  return (
    <figure className="w-full">
      <div
        className={`relative w-full ${aspectClass} overflow-hidden bg-[#efeae0] dark:bg-[#1a211d] border border-[#ddd6c8] dark:border-[#2a332d]`}
      >
        {showImg ? (
          <img
            src={activeSrc!}
            alt={altText}
            loading={priority ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col justify-between p-5 bg-[#f2ede3] dark:bg-[#181f1b] text-[#3a3f3b] dark:text-[#b9c0bb]">
            {/* Minimalist archival herbarium plate geometry */}
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full opacity-[0.14] dark:opacity-[0.1] pointer-events-none"
              viewBox="0 0 320 240"
              preserveAspectRatio="none"
            >
              <line x1="16" y1="16" x2="304" y2="16" stroke="currentColor" strokeWidth="0.75" />
              <line x1="16" y1="224" x2="304" y2="224" stroke="currentColor" strokeWidth="0.75" />
              <line x1="16" y1="16" x2="16" y2="224" stroke="currentColor" strokeWidth="0.75" />
              <line x1="304" y1="16" x2="304" y2="224" stroke="currentColor" strokeWidth="0.75" />
              <line x1="160" y1="16" x2="160" y2="224" stroke="currentColor" strokeWidth="0.4" strokeDasharray="3 4" />
              <circle cx="160" cy="120" r="56" fill="none" stroke="currentColor" strokeWidth="0.5" />
              <circle cx="160" cy="120" r="3" fill="currentColor" />
            </svg>

            <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wide text-[#5d635f] dark:text-[#969f99]">
              <span>{species.taxonomy.order}</span>
              <span>{species.taxonomy.family}</span>
            </div>

            <div className="relative z-10 text-center px-3">
              <p className="font-serif italic text-lg md:text-xl leading-snug text-[#1c201d] dark:text-[#ecebe5]">
                {species.scientificName}
              </p>
              <p className="mt-1.5 text-[11px] font-sans text-[#5f6560] dark:text-[#969f99]">
                {species.group} · Archival specimen plate
              </p>
            </div>

            <div className="relative z-10 flex items-center justify-between text-[10px] font-mono tracking-wide text-[#6b706c] dark:text-[#869089]">
              <span>{species.occurrenceStatus}</span>
              <span>{species.conservationStatus}</span>
            </div>
          </div>
        )}
      </div>

      {showCaption && (
        <figcaption className="mt-2 text-xs text-[#59605b] dark:text-[#9aa39d] leading-relaxed flex flex-wrap items-baseline justify-between gap-2">
          <span>
            {hasEditorial
              ? species.editorialImage!.caption
              : wikiImage
                ? `Reference photograph: ${species.commonName} (${species.scientificName}).`
                : `Taxonomic plate for ${species.scientificName} (${species.taxonomy.family}). Live external photograph currently unavailable.`}
          </span>
          {!hasEditorial && wikiImage && (
            <a
              href={wikiImage.pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[#c8bfb0] underline-offset-2 hover:text-[#173326] dark:hover:text-[#cde0d4] whitespace-nowrap"
            >
              Source: Wikimedia Commons
            </a>
          )}
        </figcaption>
      )}
    </figure>
  );
}
