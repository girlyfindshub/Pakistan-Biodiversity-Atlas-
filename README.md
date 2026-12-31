# Pakistan Biodiversity Atlas

A research-oriented biodiversity discovery and spatial audit platform covering Pakistan’s verified flora, fauna, fungi, lichens, and algae—with dedicated district-level resolution across **South Punjab**.

Built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, and **Leaflet**, integrating live read-only queries against the **GBIF v1 Occurrence API** (`country=PK`) alongside curated taxonomic monographs.

---

## Key Features

- **Unified 700+ Species Registry** (`Explore`) — Deduplicates **54 curated full-monograph species profiles** with **708 GBIF-backbone-validated Pakistan records** across mammals, birds, reptiles, amphibians, freshwater & marine fishes, insects, arachnids, molluscs, crustaceans, plants, fungi, and algae.
- **URL-Driven Multi-Facet Search** — Filter by kingdom, biological group, family, province, district, habitat, IUCN Red List category, or Pakistan occurrence status with debounced search and shareable, refresh-safe query parameters.
- **South Punjab Biodiversity Explorer & Presence Matrix** (`/south-punjab`) — District-level records across 11 southern Punjab districts (Bahawalpur, Rahim Yar Khan, Multan, DG Khan, Muzaffargarh, Rajanpur, Layyah, Lodhran, Khanewal, Vehari, Bahawalnagar) with:
  - Interactive **Jaccard similarity** pairwise comparison (`|A ∩ B| / |A ∪ B|`) showing shared vs. unique taxa between any two districts.
  - Full **11-District × Species Presence–Absence Matrix** with differential filter and binary `1/0` CSV export for R (`vegan`) or Python ecological analysis.
- **Zero-Key Vector Atlas Map + Optional OSM Tiles** (`PakistanMap`) — Instant inline SVG map of Pakistan and South Punjab with Indus/Chenab/Sutlej rivers, clickable markers, and an optional live OpenStreetMap tile toggle with error fallback.
- **Live GBIF Data Quality & Sampling-Bias Auditor** (`/analytics`) — Queries 7 parallel GBIF occurrence facets for Pakistan to visualize:
  - Georeferenced share, coordinate-issue-free share, high uncertainty (`>10 km`), and undated record rates.
  - Interactive **temporal observation trend (1970–present)** highlighting pre-2010 baselines vs. post-2015 citizen-science surges.
  - Provincial sampling-effort skew, basis-of-record composition, live kingdom totals, and an **offline taxonomic representation audit** flagging underrepresented local groups.
- **Researcher Export & Academic Citation Engine** — Client-side exports in **CSV**, **Darwin Core TSV**, **GeoJSON** (CRS84 point features for QGIS), and **JSON**, guarded against spreadsheet formula injection (`=`, `+`, `-`, `@`), plus copyable **APA 7**, **BibTeX**, and plain-text citations.
- **Client-Side Voucher Quality Flags** — Every live GBIF occurrence row is audited locally (`Clean` / `Caution` / `Limited`) for missing coordinates, Pakistan bounding-envelope outliers (`23.2–37.5°N, 60.5–77.8°E`), uncertainty `>10 km`, missing dates, missing locality, and missing museum institution codes.
- **Scientific Honesty First** — Missing morphological or regional data is explicitly labeled `"Data unavailable"` or `"Not yet documented"` rather than fabricated; light and dark themes persist via `localStorage`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI & Routing | React 19, TypeScript, `react-router-dom` v7 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`, `@custom-variant dark`) |
| Mapping | Inline SVG Vector Atlas + optional Leaflet / OpenStreetMap tiles |
| Icons & Typography | `lucide-react`, Fraunces, Public Sans, IBM Plex Mono |
| External APIs | GBIF v1 Occurrence API (`country=PK`), Wikipedia REST summary thumbnails |
| Build & Checks | Vite 8, TypeScript (`tsc --noEmit`) |

---

## Project Structure

```text
src/
├── components/
│   ├── AtlasLayout.tsx        # 3-zone sticky header, expandable directory drawer, footer, theme toggle
│   ├── AtlasLogo.tsx          # Official SVG emblem (also served at /favicon.svg)
│   ├── CitationPanel.tsx      # Tabbed APA 7 / BibTeX / Plain citation generator + copy fallback
│   ├── ConservationLabel.tsx  # Standardized IUCN status indicator
│   ├── PakistanMap.tsx        # Zero-key SVG vector atlas + optional Leaflet OSM toggle
│   ├── SouthPunjabMatrix.tsx  # Pairwise Jaccard comparison + 11-district binary presence matrix
│   ├── SpeciesCard.tsx        # Grid/list card displaying full taxonomic lineage
│   └── SpecimenMedia.tsx      # Live Wikipedia reference photo loader with taxonomic plate fallback
├── data/
│   ├── gbifPakistanChecklist.json  # 708 validated GBIF species records (country=PK)
│   ├── gbifRegistry.ts             # Deduplicates curated monographs with GBIF checklist
│   ├── locations.ts                # 7 provinces/territories, 11 South Punjab districts, 8 reserves
│   ├── ecosystems.ts               # 8 Pakistani ecosystem profiles
│   ├── sources.ts                  # 17 attributed institutional authorities
│   └── species/                    # 54 curated full-monograph species records
├── pages/
│   ├── HomePage.tsx
│   ├── ExplorePage.tsx        # 3 tabs: Verified Registry, Curated Monographs, Live GBIF Vouchers
│   ├── SpeciesProfilePage.tsx # Dual renderer for curated slugs & /species/gbif-<key>
│   ├── SouthPunjabPage.tsx    # District explorer + presence matrix
│   ├── AnalyticsPage.tsx      # Live GBIF data quality & sampling-bias auditor
│   ├── LocationsPage.tsx
│   ├── EcosystemsPage.tsx
│   ├── ConservationPage.tsx
│   └── AboutMethodologyPages.tsx
├── services/
│   ├── gbifService.ts          # Abortable GBIF occurrence search & species lookup
│   ├── gbifAnalyticsService.ts # Parallel facet queries, caching & voucher quality auditor
│   └── mediaService.ts         # Wikipedia REST thumbnail lookup with null fallback
├── utils/
│   ├── exportAndCitation.ts    # CSV, Darwin Core TSV, GeoJSON, JSON, APA 7/BibTeX helpers
│   └── storage.ts              # Safe localStorage helpers (theme, view mode, recently viewed)
└── types/
    └── biodiversity.ts         # Shared domain types & labels
```

---

## Local Development

```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:3000
npm run lint     # Type-checks the project with tsc --noEmit
npm run build    # Produces the production bundle in dist/
npm run preview  # Previews the production build locally
```

No private API keys are required—the GBIF v1 Occurrence API and Wikipedia REST API are public, read-only, CORS-enabled endpoints.

---

## Architecture Highlights

- **URL as Single Source of Truth**: Active search terms, taxonomic/geographic filters, active data tab, sort order, and page number live in `useSearchParams` (`react-router-dom`) so every view is bookmarkable, shareable, and survives page reloads.
- **Resilient Async Data Fetching**: Live GBIF and Wikipedia requests use `AbortController` cleanup on unmount/parameter changes, in-memory caching for facet queries, and non-blocking error states that preserve offline registry browsing.
- **Safe Client-Side Exports**: `sanitizeSpreadsheetCell` neutralizes leading `=`, `+`, `-`, `@`, `\t`, or `\r` characters before RFC-4180 CSV/TSV escaping, preventing Excel/Sheets formula injection.
- **Accessible Visualizations**: Temporal bar charts and the presence–absence matrix use semantic HTML/SVG, `aria-label` attributes, keyboard focusable year bars, and `tabular-nums` alignment for numerical scanning.

---

## Scientific Disclaimer

This atlas is an expanding baseline reference portal rather than an exhaustive national inventory of Pakistan’s biodiversity. Species profiles distinguish clearly between taxonomic validity (Catalogue of Life, GBIF Backbone, Kew POWO, ASM MDD, etc.), global IUCN status, and verified geographical occurrence (`country=PK`). All district-level records reflect documented attribution only and do not assume presence across unrecorded neighbouring districts.
