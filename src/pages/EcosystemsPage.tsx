import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { ECOSYSTEMS } from '../data/ecosystems';
import { ALL_SPECIES } from '../data/species';

export function EcosystemsPage() {
  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Ecosystems & Habitats' }]} />

      <header className="pb-10 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <h1 className="font-serif text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Ecosystems &amp; habitats of Pakistan
        </h1>
        <p className="mt-3 text-sm md:text-[15.5px] text-[#4f5651] dark:text-[#a8b0aa] max-w-3xl leading-relaxed">
          From the Arabian Sea deltaic mangroves at sea level to high-altitude Karakoram alpine
          plateaus exceeding 5,000 meters, Pakistan’s ecological zones shape distinct assemblages
          of native and migratory species.
        </p>
      </header>

      <div className="divide-y divide-[#dfd9cd] dark:divide-[#252e29]">
        {ECOSYSTEMS.map((eco, idx) => {
          const matchingCount = ALL_SPECIES.filter((s) =>
            s.habitats.includes(eco.habitatCategory),
          ).length;

          return (
            <section
              key={eco.id}
              id={eco.id}
              className="py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start scroll-mt-20"
            >
              <div className="lg:col-span-5">
                {eco.image ? (
                  <figure>
                    <div className="aspect-[4/3] overflow-hidden border border-[#d8d0c2] dark:border-[#2a332d]">
                      <img
                        src={eco.image}
                        alt={eco.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {eco.imageCaption && (
                      <figcaption className="mt-2 text-xs text-[#5d645f] dark:text-[#98a19b]">
                        {eco.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                ) : (
                  <div className="p-8 bg-[#f3efe7] dark:bg-[#161c19] border border-[#dfd9cd] dark:border-[#2a332d] min-h-[220px] flex flex-col justify-between">
                    <span className="font-mono text-xs text-[#616863] dark:text-[#919a94]">
                      Ecosystem {String(idx + 1).padStart(2, '0')} · {eco.habitatCategory}
                    </span>
                    <div>
                      <p className="font-serif text-2xl text-[#1c201d] dark:text-[#eeede7]">
                        {eco.name}
                      </p>
                      <p className="mt-1 text-xs font-mono text-[#5c635e] dark:text-[#969f99]">
                        {eco.elevationRange}
                      </p>
                    </div>
                    <p className="text-xs text-[#59605b] dark:text-[#9aa39d]">{eco.climateNote}</p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5c635e] dark:text-[#98a19b]">
                    <span>{eco.habitatCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span>{eco.elevationRange}</span>
                    {eco.isSouthPunjabFocus && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#173326] dark:text-[#a2c9b2] font-medium">
                          South Punjab focus
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-2 font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                    {eco.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#616863] dark:text-[#929b95]">
                    {eco.regionLabel}
                  </p>
                </div>

                <p className="text-[15px] leading-relaxed text-[#2f3531] dark:text-[#cfd5d1]">
                  {eco.overview}
                </p>

                <dl className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-[#e6e0d5] dark:border-[#242d27] text-xs">
                  <div>
                    <dt className="font-semibold text-[#1c201d] dark:text-[#ecebe5] mb-1.5">
                      Ecological value
                    </dt>
                    <dd className="text-[#49504b] dark:text-[#aab2ac] leading-relaxed">
                      {eco.ecologicalValue}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#1c201d] dark:text-[#ecebe5] mb-1.5">
                      Primary conservation pressures
                    </dt>
                    <dd>
                      <ul className="space-y-1 text-[#49504b] dark:text-[#aab2ac]">
                        {eco.conservationPressures.map((p) => (
                          <li key={p}>• {p}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>

                <div className="pt-2 flex flex-wrap items-center gap-5">
                  <Link
                    to={`/explore?habitat=${encodeURIComponent(eco.habitatCategory)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80"
                  >
                    <span>Explore {matchingCount} species in {eco.habitatCategory} habitats</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
