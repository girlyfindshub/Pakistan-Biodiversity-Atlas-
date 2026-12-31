import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { SOURCE_LIST } from '../data/sources';
import { ALL_SPECIES } from '../data/species';

export function AboutPage() {
  return (
    <div className="max-w-[920px] mx-auto px-5 md:px-8 py-10 md:py-14">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'About the Atlas' }]} />

      <h1 className="font-serif text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
        About the Pakistan Biodiversity Atlas
      </h1>

      <div className="mt-8 space-y-6 text-[15.5px] leading-[1.8] text-[#2f3531] dark:text-[#cfd5d1]">
        <p>
          The <strong>Pakistan Biodiversity Atlas</strong> is a frontend-first, research-oriented
          digital platform built to make verified information about Pakistan’s fauna, flora, fungi,
          lichens, and ecosystems accessible in a clear, structured scientific interface. It is
          designed for zoology and botany students, researchers, wildlife professionals, educators,
          and informed readers seeking accurate geographical context rather than generic summaries.
        </p>

        <p>
          While covering Pakistan nationally across seven administrative regions and major biomes
          from the Arabian Sea to the Karakoram, the platform places particular emphasis on{' '}
          <Link to="/south-punjab" className="underline text-[#173326] dark:text-[#a2c9b2]">
            South Punjab
          </Link>
          —documenting biodiversity across eleven southern districts including Bahawalpur,
          Rahim Yar Khan, Multan, Dera Ghazi Khan, Muzaffargarh, Rajanpur, Layyah, Lodhran,
          Khanewal, Vehari, and Bahawalnagar.
        </p>

        <h2 className="pt-4 font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Scope and honesty statement
        </h2>
        <p>
          This platform <strong>does not claim to be an exhaustive national inventory</strong> of
          Pakistan’s thousands of recorded species. It currently ships with{' '}
          <span className="font-mono">{ALL_SPECIES.length}</span> rigorously curated baseline
          species profiles representing mammals, birds, reptiles, amphibians, freshwater fishes,
          marine life, insects, arachnids, molluscs, crustaceans, vascular plants, fungi, lichens,
          and cyanobacteria—paired with live queries to the Global Biodiversity Information Facility
          (GBIF) API for broader occurrence discovery.
        </p>

        <h2 className="pt-4 font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Extensible architecture
        </h2>
        <p>
          Species accounts, taxonomy, geographical locations, ecosystem profiles, and source
          references are stored in modular, strongly typed data structures so additional verified
          records, herbarium vouchers, or provincial checklists can be added cleanly without
          redesigning the interface. All search queries, filters, and route states are stored
          directly in browser URLs for reliable refreshing, bookmarking, and citation sharing.
        </p>
      </div>

      <div className="mt-10 pt-6 border-t border-[#dfd9cd] dark:border-[#252e29] flex flex-wrap gap-5 text-sm">
        <Link
          to="/methodology"
          className="font-medium text-[#173326] dark:text-[#a2c9b2] underline underline-offset-4"
        >
          Read Sources &amp; Methodology
        </Link>
        <Link
          to="/analytics"
          className="font-medium text-[#173326] dark:text-[#a2c9b2] underline underline-offset-4"
        >
          Open Data Quality &amp; Bias Auditor
        </Link>
        <Link
          to="/explore"
          className="font-medium text-[#173326] dark:text-[#a2c9b2] underline underline-offset-4"
        >
          Explore curated species
        </Link>
      </div>
    </div>
  );
}

export function MethodologyPage() {
  return (
    <div className="max-w-[1080px] mx-auto px-5 md:px-8 py-10 md:py-14">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Sources & Methodology' }]} />

      <h1 className="font-serif text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
        Sources &amp; scientific methodology
      </h1>
      <p className="mt-3 text-sm md:text-[15.5px] text-[#4f5651] dark:text-[#a8b0aa] max-w-3xl leading-relaxed">
        Scientific credibility requires distinguishing between taxonomic validity, global
        conservation status, and verified geographical occurrence. This page documents how records
        in the Pakistan Biodiversity Atlas are verified, structured, and attributed.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 pb-12 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            1. Geographical verification standard
          </h2>
          <p className="mt-2.5 text-sm text-[#49504b] dark:text-[#b2bab4] leading-relaxed">
            Presence in a neighbouring country does not establish occurrence in Pakistan. Every
            curated profile requires documented occurrence records from recognized databases,
            institutional surveys, museum/herbarium records, or published national checklists.
            Species are explicitly categorized as Native, Endemic, Migratory, Introduced,
            Naturalized, Historically recorded, or Uncertain.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            2. Taxonomy vs. occurrence records
          </h2>
          <p className="mt-2.5 text-sm text-[#49504b] dark:text-[#b2bab4] leading-relaxed">
            Taxonomic backbones (Catalogue of Life, Kew POWO, ASM MDD, Reptile Database, ASW,
            MycoBank, AlgaeBase) confirm valid binomial names and ranks. Spatial occurrence is
            derived separately from GBIF (<span className="font-mono text-xs">country=PK</span>),
            Ramsar site documentation, eBird checklists, and provincial wildlife surveys.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            3. Handling missing or uncertain data
          </h2>
          <p className="mt-2.5 text-sm text-[#49504b] dark:text-[#b2bab4] leading-relaxed">
            Missing morphological measurements, unrecorded local names, or unverified district
            trends are displayed explicitly as “Data unavailable” or “Not yet documented.” No
            placeholder numbers, fictional coordinates, or synthetic citations are fabricated.
            Historical taxa such as Gharial (<em>Gavialis gangeticus</em>) and regionally
            reintroduced Blackbuck (<em>Antilope cervicapra</em>) carry explicit status notes.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            4. Live API integration &amp; privacy
          </h2>
          <p className="mt-2.5 text-sm text-[#49504b] dark:text-[#b2bab4] leading-relaxed">
            The application queries public read-only APIs directly from your browser: GBIF v1
            Occurrence API for verified Pakistan coordinates and Wikipedia/Wikimedia Commons REST
            endpoints for reference photographs. If an external API is temporarily unreachable, the
            interface reports the error clearly and retains your active search state.
          </p>
        </div>
        <div className="md:col-span-2 pt-4 border-t border-[#e6e0d5] dark:border-[#242d27]">
          <h2 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            5. Researcher exports, citations &amp; bias diagnostics
          </h2>
          <p className="mt-2 text-sm text-[#49504b] dark:text-[#b2bab4] leading-relaxed">
            Filtered species registries, regional district lists, and live GBIF voucher tables can
            be exported directly from the browser as <strong>CSV</strong>,{' '}
            <strong>Darwin Core TSV</strong>, <strong>GeoJSON</strong> (CRS84 point features for
            QGIS/GIS workflows), or <strong>JSON</strong>, with spreadsheet formula-injection
            sanitization enabled automatically. Individual species records and audit snapshots also
            generate formatted <strong>APA 7</strong>, <strong>BibTeX</strong>, and plain-text
            citations. See the{' '}
            <Link to="/analytics" className="underline text-[#173326] dark:text-[#a2c9b2]">
              Data Quality &amp; Sampling-Bias Auditor
            </Link>{' '}
            for live temporal, provincial, and taxonomic gap diagnostics.
          </p>
        </div>
      </div>

      {/* Institutional Source Registry */}
      <section className="mt-12">
        <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
          Attributed reference authorities
        </h2>
        <div className="mt-6 divide-y divide-[#e3ddd2] dark:divide-[#242d27] border-t border-b border-[#e3ddd2] dark:border-[#242d27]">
          {SOURCE_LIST.map((src) => (
            <div
              key={src.id}
              className="py-4 grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-3 md:gap-6 items-baseline"
            >
              <div>
                <p className="text-sm font-semibold text-[#1c201d] dark:text-[#eeede7]">
                  {src.institution}
                </p>
                <p className="text-xs text-[#646b66] dark:text-[#8f9892]">{src.category}</p>
              </div>
              <div>
                <p className="text-sm text-[#2f3531] dark:text-[#cfd5d1]">{src.title}</p>
                {src.note && (
                  <p className="mt-0.5 text-xs text-[#5d645f] dark:text-[#98a19b]">{src.note}</p>
                )}
              </div>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#173326] dark:text-[#a2c9b2] hover:underline whitespace-nowrap"
              >
                <span>Open source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs font-mono text-[#646b66] dark:text-[#8d9690]">
          Curated baseline last reviewed: October 2026
        </p>
      </section>
    </div>
  );
}
