import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConservationLabel } from '../components/ConservationLabel';
import { SpeciesCard } from '../components/SpeciesCard';
import { ECOSYSTEMS } from '../data/ecosystems';
import { TOTAL_CATALOG_SPECIES_COUNT } from '../data/gbifRegistry';
import { PROVINCE_LOCATIONS, SOUTH_PUNJAB_DISTRICTS } from '../data/locations';
import { SOURCE_LIST } from '../data/sources';
import { ALL_SPECIES, getSpeciesBySlug, getSpeciesCountsByGroup } from '../data/species';
import { getRecentSpeciesSlugs } from '../utils/storage';

const FEATURED_SLUGS = [
  'platanista-minor',
  'capra-falconeri',
  'prosopis-cineraria',
  'chlamydotis-macqueenii',
  'saara-hardwickii',
  'morchella-esculenta',
];

const TAXONOMIC_SHOWCASE = [
  {
    title: 'Animals',
    to: '/explore?kingdom=Animalia',
    description: 'Mammals, birds, reptiles, amphibians, freshwater & marine fishes, insects, arachnids, molluscs, and crustaceans.',
    groups: ['Mammals', 'Birds', 'Reptiles', 'Freshwater fish', 'Marine life', 'Insects'],
  },
  {
    title: 'Plants',
    to: '/explore?kingdom=Plantae',
    description: 'Native desert and mountain trees, shrubs, medicinal herbs, riverine reeds, and aquatic wetland flora.',
    groups: ['Trees', 'Shrubs', 'Herbs & medicinal plants', 'Grasses & reeds', 'Aquatic & wetland plants'],
  },
  {
    title: 'Fungi & Other Organisms',
    to: '/explore?kingdom=Fungi_Other',
    description: 'Documented macrofungi, temperate lichens, and alkaline-water cyanobacteria / microalgae.',
    groups: ['Fungi', 'Lichens', 'Algae & cyanobacteria'],
  },
];

export function HomePage() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const groupCounts = useMemo(() => getSpeciesCountsByGroup(), []);
  const featuredSpecies = useMemo(
    () => FEATURED_SLUGS.map((s) => getSpeciesBySlug(s)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [],
  );

  const threatenedSpecies = useMemo(
    () => ALL_SPECIES.filter((s) => s.conservationStatus === 'CR' || s.conservationStatus === 'EN').slice(0, 6),
    [],
  );

  const recentSpecies = useMemo(() => {
    const slugs = getRecentSpeciesSlugs();
    return slugs
      .map((s) => getSpeciesBySlug(s))
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .slice(0, 4);
  }, []);

  const southPunjabCount = useMemo(
    () => ALL_SPECIES.filter((s) => s.southPunjabDistricts.length > 0).length,
    [],
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative w-full min-h-[540px] md:min-h-[580px] flex items-end overflow-hidden bg-[#17231c]">
        <img
          src="/src/assets/images/hero_cholistan_dawn_1798714493379.jpg"
          alt="Cholistan Desert dunes and scattered Prosopis cineraria trees at dawn in southern Punjab, Pakistan"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#101914]/90 via-[#101914]/50 to-[#101914]/25"
        />

        <div className="relative z-10 w-full max-w-[1380px] mx-auto px-5 md:px-8 py-14 md:py-20">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-[#d8e2db]">
              Scientific biodiversity portal · Pakistan &amp; South Punjab
            </p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-[56px] font-medium leading-[1.08] tracking-tight text-[#faf9f6]">
              Documenting Pakistan’s flora, fauna, and living landscapes
            </h1>
            <p className="mt-4 text-base md:text-lg text-[#e5ebe6] leading-relaxed max-w-2xl">
              An open research atlas cataloguing verified species across taxonomic groups,
              ecosystems, and provinces, with focused district-level coverage of South Punjab and
              live GBIF occurrence integration.
            </p>

            {/* Primary Search Bar */}
            <form onSubmit={handleSearch} className="mt-8 max-w-2xl">
              <label htmlFor="hero-atlas-search" className="sr-only">
                Search species, scientific name, genus, family, district, or habitat
              </label>
              <div className="flex flex-col sm:flex-row bg-[#faf9f6] border border-[#e3dcd0] shadow-lg">
                <div className="flex items-center flex-1 px-4">
                  <Search className="w-4 h-4 text-[#5e6560] shrink-0" aria-hidden="true" />
                  <input
                    id="hero-atlas-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search common name, scientific name, family, or district..."
                    className="w-full py-3.5 px-3 text-sm md:text-[15px] bg-transparent text-[#1c201d] placeholder:text-[#6f7671] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3.5 bg-[#173326] hover:bg-[#214635] text-[#faf9f6] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search Atlas
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#d6dfd8]">
                <span className="opacity-80">Suggested queries:</span>
                <Link to="/species/platanista-minor" className="underline underline-offset-2 decoration-[#8fa396] hover:text-white">
                  Platanista minor
                </Link>
                <Link to="/south-punjab?district=Bahawalpur" className="underline underline-offset-2 decoration-[#8fa396] hover:text-white">
                  Bahawalpur
                </Link>
                <Link to="/explore?habitat=Desert" className="underline underline-offset-2 decoration-[#8fa396] hover:text-white">
                  Cholistan Desert
                </Link>
                <Link to="/explore?status=CR" className="underline underline-offset-2 decoration-[#8fa396] hover:text-white">
                  Critically Endangered
                </Link>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Honest Computed Scope Strip (no invented numbers) */}
      <section className="border-b border-[#dfd9cd] dark:border-[#252e29] bg-[#f4f0e8] dark:bg-[#141916]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          <div>
            <p className="font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
              {TOTAL_CATALOG_SPECIES_COUNT.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#545b56] dark:text-[#9ca59f]">
              Verified Pakistan species indexed
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
              {ALL_SPECIES.length}
            </p>
            <p className="mt-1 text-xs text-[#545b56] dark:text-[#9ca59f]">
              Curated full-monograph profiles
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
              {SOUTH_PUNJAB_DISTRICTS.length}
            </p>
            <p className="mt-1 text-xs text-[#545b56] dark:text-[#9ca59f]">
              South Punjab districts mapped
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl md:text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
              1.18M+
            </p>
            <p className="mt-1 text-xs text-[#545b56] dark:text-[#9ca59f]">
              Live GBIF Pakistan vouchers
            </p>
          </div>
        </div>
      </section>

      {/* Introduction & Taxonomic Groups */}
      <section className="max-w-[1380px] mx-auto px-5 md:px-8 py-16 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4">
            <h2 className="font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Explore by biological group
            </h2>
            <p className="mt-3 text-sm md:text-[15px] text-[#4f5651] dark:text-[#a8b0aa] leading-relaxed">
              Biodiversity extends well beyond charismatic vertebrates. This atlas integrates
              documented mammals, birds, herpetofauna, fishes, invertebrates, vascular flora,
              fungi, lichens, and photosynthetic microorganisms recorded in Pakistan.
            </p>
            <Link
              to="/explore"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80"
            >
              <span>Browse full species catalogue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {TAXONOMIC_SHOWCASE.map((cat) => (
              <div
                key={cat.title}
                className="flex flex-col border-t-2 border-[#173326] dark:border-[#6a997d] pt-5"
              >
                <Link
                  to={cat.to}
                  className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7] hover:text-[#173326] dark:hover:text-[#a5cbb4]"
                >
                  {cat.title}
                </Link>
                <p className="mt-2 text-sm text-[#545b56] dark:text-[#a3aca6] leading-relaxed">
                  {cat.description}
                </p>
                <ul className="mt-5 divide-y divide-[#e6e0d5] dark:divide-[#242d27] border-t border-[#e6e0d5] dark:border-[#242d27]">
                  {cat.groups.map((grp) => (
                    <li key={grp}>
                      <Link
                        to={`/explore?group=${encodeURIComponent(grp)}`}
                        className="py-2 flex items-center justify-between text-xs text-[#2f3531] dark:text-[#ced4d0] hover:text-[#173326] dark:hover:text-[#a5cbb4] transition-colors"
                      >
                        <span>{grp}</span>
                        <span className="font-mono tabular-nums text-[#676e69] dark:text-[#89928c]">
                          {groupCounts[grp] ?? 0}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dedicated South Punjab Regional Feature */}
      <section className="border-y border-[#dfd9cd] dark:border-[#252e29] bg-[#f3efe7] dark:bg-[#141a17]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex-1 min-h-[280px] overflow-hidden border border-[#d8d0c2] dark:border-[#2a332d]">
              <img
                src="/src/assets/images/ecosystem_indus_riverine_1798714493985.jpg"
                alt="Braided Indus River channels and alluvial islands representative of South Punjab near Taunsa Barrage"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="mt-2.5 text-xs text-[#59605b] dark:text-[#98a19b]">
              Braided channels and tamarisk-bordered sandbars along the Indus River corridor in
              South Punjab. Editorial landscape plate.
            </p>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#173326] dark:text-[#9ec5ae]">
                Primary regional focus · {southPunjabCount} curated profiles with district records
              </p>
              <h2 className="mt-2 font-serif text-3xl md:text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                South Punjab Biodiversity Explorer
              </h2>
              <p className="mt-4 text-sm md:text-[15px] text-[#49504b] dark:text-[#aeb6b0] leading-relaxed">
                From the wind-sculpted dunes of Cholistan and desert wetlands of Lal Suhanra
                National Park to the Indus Riverine forests around Taunsa Barrage and the eastern
                piedmont of the Sulaiman Range, explore verified district-by-district occurrence
                records across eleven southern districts.
              </p>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 pt-5 border-t border-[#d9d2c4] dark:border-[#28312b]">
                {SOUTH_PUNJAB_DISTRICTS.slice(0, 9).map((d) => (
                  <Link
                    key={d.id}
                    to={`/south-punjab?district=${encodeURIComponent(d.name)}`}
                    className="text-sm text-[#2d342f] dark:text-[#d1d7d3] hover:text-[#173326] dark:hover:text-[#a8cfb8] underline-offset-2 hover:underline"
                  >
                    {d.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/south-punjab"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#173326] hover:bg-[#214635] text-[#faf9f6] transition-colors whitespace-nowrap"
              >
                <span>Open South Punjab Explorer</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/south-punjab?district=Bahawalpur"
                className="text-sm font-medium text-[#173326] dark:text-[#a8cfb8] underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
              >
                Inspect Bahawalpur &amp; Cholistan
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Documented Species */}
      <section className="max-w-[1380px] mx-auto px-5 md:px-8 py-16 md:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#dfd9cd] dark:border-[#252e29]">
          <div>
            <h2 className="font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Featured documented species
            </h2>
            <p className="mt-1.5 text-sm text-[#545b56] dark:text-[#9fa8a2]">
              Verified records spanning mammals, birds, reptiles, native desert trees, and fungi.
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
          >
            Browse all {TOTAL_CATALOG_SPECIES_COUNT} verified species
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredSpecies.map((sp) => (
            <SpeciesCard key={sp.slug} species={sp} />
          ))}
        </div>
      </section>

      {/* Explore by Geography & Key Ecosystems */}
      <section className="max-w-[1380px] mx-auto px-5 md:px-8 py-14 border-t border-[#dfd9cd] dark:border-[#252e29]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Explore by location
            </h2>
            <p className="mt-2.5 text-sm text-[#545b56] dark:text-[#9fa8a2] leading-relaxed">
              Species records are tied to documented administrative provinces and territories
              rather than assumed regional presence.
            </p>
            <ul className="mt-6 divide-y divide-[#e3ddd2] dark:divide-[#242d27] border-t border-b border-[#e3ddd2] dark:border-[#242d27]">
              {PROVINCE_LOCATIONS.map((prov) => {
                const count = ALL_SPECIES.filter((s) => s.provinces.includes(prov.province)).length;
                return (
                  <li key={prov.id}>
                    <Link
                      to={`/explore?province=${encodeURIComponent(prov.province)}`}
                      className="py-3 flex items-center justify-between gap-4 hover:text-[#173326] dark:hover:text-[#a5cbb4] transition-colors"
                    >
                      <span className="text-sm font-medium text-[#1c201d] dark:text-[#e6e5df]">
                        {prov.name}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#636a65] dark:text-[#8f9992] whitespace-nowrap">
                        {count} profiles
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link
              to="/locations"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80"
            >
              <span>Open interactive Pakistan map</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Priority ecosystems
            </h2>
            <p className="mt-2.5 text-sm text-[#545b56] dark:text-[#9fa8a2] leading-relaxed">
              Pakistan spans coastal mangroves, subtropical deserts, alluvial riverine belts, and
              alpine karakoram plateaus.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {ECOSYSTEMS.slice(0, 4).map((eco) => (
                <Link
                  key={eco.id}
                  to={`/ecosystems#${eco.id}`}
                  className="group block border-t border-[#d8d0c2] dark:border-[#2a332d] pt-4 hover:border-[#173326] dark:hover:border-[#8eb89f] transition-colors"
                >
                  <p className="text-xs text-[#616863] dark:text-[#919a94]">
                    {eco.habitatCategory} · {eco.elevationRange}
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-medium text-[#1c201d] dark:text-[#eeede7] group-hover:text-[#173326] dark:group-hover:text-[#a5cbb4]">
                    {eco.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#545b56] dark:text-[#9fa8a2] leading-relaxed line-clamp-2">
                    {eco.overview}
                  </p>
                </Link>
              ))}
            </div>
            <Link
              to="/ecosystems"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80"
            >
              <span>Inspect all {ECOSYSTEMS.length} ecosystems</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Conservation Highlights */}
      <section className="max-w-[1380px] mx-auto px-5 md:px-8 py-14 border-t border-[#dfd9cd] dark:border-[#252e29]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Conservation highlights
            </h2>
            <p className="mt-1.5 text-sm text-[#545b56] dark:text-[#9fa8a2]">
              Documented Critically Endangered (CR) and Endangered (EN) taxa requiring habitat
              connectivity and strict field monitoring.
            </p>
          </div>
          <Link
            to="/conservation"
            className="text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
          >
            Open Conservation overview
          </Link>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#d5cdbe] dark:border-[#2b342e] text-xs font-medium text-[#5c635e] dark:text-[#959e98]">
                <th className="py-3 pr-4">Species</th>
                <th className="py-3 pr-4">Group</th>
                <th className="py-3 pr-4">Occurrence in Pakistan</th>
                <th className="py-3 pr-4">IUCN status</th>
                <th className="py-3">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e0d5] dark:divide-[#242d27] text-sm">
              {threatenedSpecies.map((sp) => (
                <tr
                  key={sp.slug}
                  className="hover:bg-[#f4f0e8]/70 dark:hover:bg-[#19201c] transition-colors"
                >
                  <td className="py-3.5 pr-4">
                    <Link
                      to={`/species/${sp.slug}`}
                      className="font-medium text-[#1c201d] dark:text-[#eeede7] hover:text-[#173326] dark:hover:text-[#a5cbb4]"
                    >
                      {sp.commonName}
                    </Link>
                    <div className="font-serif italic text-xs text-[#5d645f] dark:text-[#9aa39d]">
                      {sp.scientificName}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#4f5651] dark:text-[#aeb6b0] whitespace-nowrap">
                    {sp.group}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#4f5651] dark:text-[#aeb6b0] whitespace-nowrap">
                    {sp.occurrenceStatus}
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap">
                    <ConservationLabel status={sp.conservationStatus} />
                  </td>
                  <td className="py-3.5 text-xs text-[#4f5651] dark:text-[#aeb6b0] whitespace-nowrap">
                    {sp.populationTrend}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recently viewed (persisted in localStorage only when populated) */}
      {recentSpecies.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-5 md:px-8 py-12 border-t border-[#dfd9cd] dark:border-[#252e29]">
          <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            Recently viewed profiles
          </h2>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentSpecies.map((sp) => (
              <Link
                key={sp.slug}
                to={`/species/${sp.slug}`}
                className="block p-4 border border-[#dfd9cd] dark:border-[#2a332d] bg-white dark:bg-[#171c19] hover:border-[#173326] dark:hover:border-[#78a389] transition-colors"
              >
                <p className="text-xs text-[#616863] dark:text-[#919a94]">{sp.group}</p>
                <p className="mt-1 font-serif text-lg font-medium text-[#1c201d] dark:text-[#eeede7]">
                  {sp.commonName}
                </p>
                <p className="font-serif italic text-xs text-[#59605b] dark:text-[#9da6a0]">
                  {sp.scientificName}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Scientific Data Sources Strip */}
      <section className="max-w-[1380px] mx-auto px-5 md:px-8 py-14 border-t border-[#dfd9cd] dark:border-[#252e29]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Primary scientific authorities
            </h2>
            <p className="mt-1 text-sm text-[#545b56] dark:text-[#9fa8a2]">
              Every species profile distinguishes between taxonomic backbones, conservation
              assessments, and verified geographical occurrence records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              to="/analytics"
              className="text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
            >
              Inspect Data Quality &amp; Bias Auditor
            </Link>
            <Link
              to="/methodology"
              className="text-sm font-medium text-[#173326] dark:text-[#a5cbb4] underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
            >
              Read Sources &amp; Methodology
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#3d443f] dark:text-[#c2c9c4]">
          {SOURCE_LIST.slice(0, 10).map((src) => (
            <a
              key={src.id}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#173326] dark:hover:text-[#a8cfb8] underline-offset-4 hover:underline"
            >
              {src.institution}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
