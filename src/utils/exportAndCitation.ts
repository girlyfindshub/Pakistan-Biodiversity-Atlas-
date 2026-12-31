export interface GeoJsonPointFeature {
  lat: number;
  lng: number;
  properties: Record<string, string | number | boolean | null | undefined>;
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

// Guard CSV/TSV cells against spreadsheet formula injection (=, +, -, @)
function sanitizeSpreadsheetCell(raw: string | number | null | undefined): string {
  const str = raw == null ? '' : String(raw);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvCell(raw: string | number | null | undefined): string {
  const safe = sanitizeSpreadsheetCell(raw);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function escapeTsvCell(raw: string | number | null | undefined): string {
  return sanitizeSpreadsheetCell(raw).replace(/[\t\r\n]+/g, ' ');
}

export function exportCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  triggerDownload(lines.join('\r\n'), filename, 'text/csv;charset=utf-8;');
}

export function exportDarwinCoreTsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const lines = [
    headers.map(escapeTsvCell).join('\t'),
    ...rows.map((row) => row.map(escapeTsvCell).join('\t')),
  ];
  triggerDownload(lines.join('\n'), filename, 'text/tab-separated-values;charset=utf-8;');
}

export function exportGeoJson(filename: string, points: GeoJsonPointFeature[]): void {
  const collection = {
    type: 'FeatureCollection',
    name: filename.replace(/\.geojson$/i, ''),
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
    },
    features: points
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
      .map((p) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [Number(p.lng.toFixed(6)), Number(p.lat.toFixed(6))],
        },
        properties: p.properties,
      })),
  };
  triggerDownload(
    JSON.stringify(collection, null, 2),
    filename,
    'application/geo+json;charset=utf-8;',
  );
}

export function exportJson(filename: string, data: unknown): void {
  triggerDownload(
    JSON.stringify(data, null, 2),
    filename,
    'application/json;charset=utf-8;',
  );
}

export interface CitationFormats {
  apa: string;
  bibtex: string;
  plain: string;
}

export function generateSpeciesCitations(params: {
  title: string;
  scientificName: string;
  authorship?: string;
  gbifKey?: number;
  url: string;
  isCurated: boolean;
  lastVerified?: string;
}): CitationFormats {
  const accessed = new Date().toISOString().slice(0, 10);
  const year = (params.lastVerified ?? accessed).slice(0, 4);
  const citeKey = params.scientificName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const sciFull = params.authorship
    ? `${params.scientificName} ${params.authorship}`
    : params.scientificName;

  if (params.isCurated) {
    const gbifPart = params.gbifKey
      ? ` Cross-referenced with GBIF Backbone Taxon Key ${params.gbifKey}.`
      : '';
    return {
      apa: `Pakistan Biodiversity Atlas. (${year}). ${params.title} (${params.scientificName}). Retrieved ${accessed}, from ${params.url}.${gbifPart}`,
      bibtex: `@misc{pba_${citeKey}_${year},
  author = {{Pakistan Biodiversity Atlas}},
  title = {${params.title} (${sciFull})},
  year = {${year}},
  url = {${params.url}},
  note = {Accessed ${accessed}${params.gbifKey ? `; GBIF taxonKey: ${params.gbifKey}` : ''}}
}`,
      plain: `${params.title} (${sciFull}) — Pakistan Biodiversity Atlas. Verified ${params.lastVerified ?? accessed}. Available at: ${params.url}`,
    };
  }

  const gbifUrl = params.gbifKey
    ? `https://www.gbif.org/species/${params.gbifKey}`
    : params.url;

  return {
    apa: `GBIF Secretariat. (${year}). ${sciFull}. In GBIF Backbone Taxonomy (Pakistan occurrence index, country=PK). Retrieved ${accessed}, from ${gbifUrl}`,
    bibtex: `@misc{gbif_${citeKey}_${params.gbifKey ?? year},
  author = {{GBIF Secretariat}},
  title = {${sciFull}},
  year = {${year}},
  howpublished = {GBIF Backbone Taxonomy (country=PK)},
  url = {${gbifUrl}},
  note = {Accessed ${accessed} via Pakistan Biodiversity Atlas}
}`,
    plain: `${sciFull} — GBIF Backbone Taxonomy & Pakistan Occurrence Index (country=PK). Source: ${gbifUrl} (accessed ${accessed}).`,
  };
}

export function generateDatasetCitation(
  scopeLabel: string,
  recordCount: number,
  pageUrl: string,
): CitationFormats {
  const accessed = new Date().toISOString().slice(0, 10);
  const year = accessed.slice(0, 4);
  return {
    apa: `Pakistan Biodiversity Atlas. (${year}). ${scopeLabel} (${recordCount} records). Data compiled from GBIF (country=PK) and curated regional sources. Retrieved ${accessed}, from ${pageUrl}`,
    bibtex: `@misc{pba_export_${year},
  author = {{Pakistan Biodiversity Atlas}},
  title = {${scopeLabel} (${recordCount} records)},
  year = {${year}},
  url = {${pageUrl}},
  note = {Accessed ${accessed}; underlying occurrence records sourced via GBIF (country=PK)}
}`,
    plain: `${scopeLabel} (${recordCount} records) — Pakistan Biodiversity Atlas export generated ${accessed}. Source URL: ${pageUrl}`,
  };
}
