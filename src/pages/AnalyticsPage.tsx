import { AlertCircle, Download, Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/Breadcrumb';
import { CitationPanel } from '../components/CitationPanel';
import {
  GBIF_CHECKLIST,
  TOTAL_CATALOG_SPECIES_COUNT,
  UNIFIED_SPECIES_CATALOG,
} from '../data/gbifRegistry';
import { ALL_SPECIES } from '../data/species';
import {
  fetchPakistanGbifAnalytics,
  type PakistanGbifAnalytics,
} from '../services/gbifAnalyticsService';
import { formatBasisOfRecord } from '../services/gbifService';
import {
  exportCsv,
  exportJson,
  generateDatasetCitation,
} from '../utils/exportAndCitation';

function formatPercent(part: number, total: number): string {
  if (!total || total <= 0) return '—';
  const pct = (part / total) * 100;
  return pct < 0.1 && pct > 0 ? '<0.1%' : `${pct.toFixed(1)}%`;
}

export function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<PakistanGbifAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredYear, setHoveredYear] = useState<{ year: number; count: number } | null>(null);

  const loadAnalytics = (forceRefresh = false, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    fetchPakistanGbifAnalytics(signal, forceRefresh)
      .then((res) => {
        setAnalytics(res);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        setError(
          err.message ||
            'Unable to reach the live GBIF occurrence analytics API. Offline taxonomic audit remains available below.',
        );
        setLoading(false);
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    loadAnalytics(false, controller.signal);
    return () => controller.abort();
  }, []);

  // Offline taxonomic representation audit comparing local verified registry vs curated monographs
  const taxonomyAuditRows = useMemo(() => {
    const groupMap = new Map<
      string,
      { group: string; unifiedCount: number; curatedCount: number; gbifChecklistCount: number; totalPkRecords: number }
    >();

    for (const item of UNIFIED_SPECIES_CATALOG) {
      const normalized = item.groupLabel;
      const existing = groupMap.get(normalized) ?? {
        group: normalized,
        unifiedCount: 0,
        curatedCount: 0,
        gbifChecklistCount: 0,
        totalPkRecords: 0,
      };
      existing.unifiedCount += 1;
      if (item.isCurated) existing.curatedCount += 1;
      if (item.gbifKey) existing.gbifChecklistCount += 1;
      if (item.occurrenceCountPK) existing.totalPkRecords += item.occurrenceCountPK;
      groupMap.set(normalized, existing);
    }

    return Array.from(groupMap.values()).sort((a, b) => b.unifiedCount - a.unifiedCount);
  }, []);

  const maxUnifiedGroupCount = useMemo(
    () => Math.max(1, ...taxonomyAuditRows.map((r) => r.unifiedCount)),
    [taxonomyAuditRows],
  );

  // Compute temporal chart metrics
  const yearStats = useMemo(() => {
    if (!analytics || analytics.yearCounts.length === 0) return null;
    const years = analytics.yearCounts;
    const maxCount = Math.max(1, ...years.map((y) => y.count));
    const sumAll = years.reduce((acc, y) => acc + y.count, 0);
    const sumRecent = years.filter((y) => y.year >= 2015).reduce((acc, y) => acc + y.count, 0);
    const sumPre2010 = years.filter((y) => y.year < 2010).reduce((acc, y) => acc + y.count, 0);
    const peak = years.reduce((best, curr) => (curr.count > best.count ? curr : best), years[0]);
    return { maxCount, sumAll, sumRecent, sumPre2010, peak };
  }, [analytics]);

  const maxProvinceCount = useMemo(
    () => Math.max(1, ...(analytics?.stateProvinces.map((p) => p.count) ?? [1])),
    [analytics],
  );

  const maxBasisCount = useMemo(
    () => Math.max(1, ...(analytics?.basisOfRecord.map((b) => b.count) ?? [1])),
    [analytics],
  );

  const maxKingdomCount = useMemo(
    () => Math.max(1, ...(analytics?.kingdoms.map((k) => k.count) ?? [1])),
    [analytics],
  );

  const totalStateProvinceTagged = useMemo(
    () => (analytics?.stateProvinces ?? []).reduce((acc, p) => acc + p.count, 0),
    [analytics],
  );

  const handleExportCsv = () => {
    const headers = ['section', 'metric_or_label', 'count_or_value', 'share_or_secondary'];
    const rows: Array<Array<string | number>> = [];

    if (analytics) {
      rows.push(['summary', 'total_pk_records', analytics.totalRecords, '100%']);
      rows.push([
        'summary',
        'georeferenced_records',
        analytics.georeferencedCount,
        formatPercent(analytics.georeferencedCount, analytics.totalRecords),
      ]);
      rows.push([
        'summary',
        'georeferenced_no_geospatial_issue',
        analytics.noGeospatialIssueCount,
        formatPercent(analytics.noGeospatialIssueCount, analytics.georeferencedCount),
      ]);
      rows.push([
        'summary',
        'high_uncertainty_gt_10km',
        analytics.highUncertaintyCount,
        formatPercent(analytics.highUncertaintyCount, analytics.georeferencedCount),
      ]);
      rows.push([
        'summary',
        'undated_records',
        analytics.undatedCount,
        formatPercent(analytics.undatedCount, analytics.totalRecords),
      ]);

      for (const b of analytics.basisOfRecord) {
        rows.push([
          'basis_of_record',
          formatBasisOfRecord(b.name),
          b.count,
          formatPercent(b.count, analytics.totalRecords),
        ]);
      }
      for (const p of analytics.stateProvinces) {
        rows.push([
          'state_province',
          p.name,
          p.count,
          formatPercent(p.count, analytics.totalRecords),
        ]);
      }
      for (const k of analytics.kingdoms) {
        rows.push([
          'kingdom',
          k.name,
          k.count,
          formatPercent(k.count, analytics.totalRecords),
        ]);
      }
      for (const y of analytics.yearCounts) {
        rows.push(['year', String(y.year), y.count, '']);
      }
    }

    for (const r of taxonomyAuditRows) {
      rows.push([
        'local_taxonomic_audit',
        r.group,
        r.unifiedCount,
        `curated:${r.curatedCount};gbif_pk_vouchers:${r.totalPkRecords}`,
      ]);
    }

    exportCsv('pakistan-gbif-data-quality-audit.csv', headers, rows);
  };

  const handleExportJson = () => {
    exportJson('pakistan-gbif-data-quality-audit.json', {
      generatedAt: new Date().toISOString(),
      scope: 'Pakistan (country=PK) GBIF Data Quality & Sampling-Bias Audit',
      liveGbifAnalytics: analytics,
      localTaxonomicRegistryAudit: {
        totalUnifiedSpecies: TOTAL_CATALOG_SPECIES_COUNT,
        totalCuratedMonographs: ALL_SPECIES.length,
        totalGbifChecklistEntries: GBIF_CHECKLIST.length,
        groups: taxonomyAuditRows,
      },
    });
  };

  const pageUrl = typeof window !== 'undefined' ? window.location.href : 'https://pakistan-biodiversity-atlas.local/analytics';
  const citation = generateDatasetCitation(
    'GBIF Pakistan Data Quality & Sampling-Bias Audit Summary',
    analytics?.totalRecords ?? TOTAL_CATALOG_SPECIES_COUNT,
    pageUrl,
  );

  // Underrepresented local checklist groups (< 30 species indexed locally)
  const underrepresentedGroups = useMemo(
    () => taxonomyAuditRows.filter((r) => r.unifiedCount < 30),
    [taxonomyAuditRows],
  );

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 md:py-12">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Data Quality & Sampling-Bias Auditor' },
        ]}
      />

      {/* Editorial Header */}
      <header className="pb-8 border-b border-[#dfd9cd] dark:border-[#252e29] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#173326] dark:text-[#9ec5ae]">
            Live GBIF audit (country=PK) · Empirical spatial &amp; taxonomic diagnostics
          </p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl lg:text-[42px] font-medium text-[#1c201d] dark:text-[#eeede7]">
            Data Quality &amp; Sampling-Bias Auditor
          </h1>
          <p className="mt-3 text-sm md:text-[15px] text-[#4e5550] dark:text-[#a6afa9] leading-relaxed">
            Raw biodiversity repositories reflect where observers go, not necessarily where species
            live. This live auditor queries GBIF occurrence facets for Pakistan to expose temporal
            surges, provincial sampling skew, coordinate uncertainty, and taxonomic blind spots in
            our verified atlas registry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => loadAnalytics(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#cec6b7] dark:border-[#344038] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ebeae4] hover:border-[#173326] dark:hover:border-[#8eb89f] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh live data</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#173326] hover:bg-[#214635] dark:bg-[#274d3b] dark:hover:bg-[#31604a] text-[#faf9f6] cursor-pointer transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#cec6b7] dark:border-[#344038] bg-white dark:bg-[#171c19] text-[#1c201d] dark:text-[#ebeae4] hover:border-[#173326] dark:hover:border-[#8eb89f] cursor-pointer transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </div>
      </header>

      {/* Error / Offline Banner */}
      {error && (
        <div className="mt-6 p-4 border border-amber-300 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 flex items-start gap-3 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-800 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium text-amber-900 dark:text-amber-200">
              Live GBIF facets could not be refreshed
            </p>
            <p className="mt-0.5 text-xs text-amber-800/90 dark:text-amber-300/90">{error}</p>
          </div>
        </div>
      )}

      {/* 4-Column Live Quality KPI Strip */}
      <section className="mt-8 pb-8 border-b border-[#dfd9cd] dark:border-[#252e29]">
        {loading && !analytics ? (
          <div className="py-10 flex items-center gap-3 text-sm text-[#545b56] dark:text-[#9fa8a2]">
            <Loader2 className="w-4 h-4 animate-spin text-[#173326] dark:text-[#8eb89f]" />
            <span>Querying live GBIF Pakistan occurrence facets (7 parallel requests)...</span>
          </div>
        ) : analytics ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">
                  Total GBIF Pakistan records
                </p>
                <p className="mt-1.5 font-mono text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
                  {analytics.totalRecords.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-[#646b66] dark:text-[#8f9892]">
                  country=PK · snapshot {analytics.fetchedAt.slice(0, 10)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">
                  Georeferenced records
                </p>
                <p className="mt-1.5 font-mono text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
                  {formatPercent(analytics.georeferencedCount, analytics.totalRecords)}
                </p>
                <p className="mt-1 text-xs font-mono tabular-nums text-[#646b66] dark:text-[#8f9892]">
                  {analytics.georeferencedCount.toLocaleString()} with lat/lng
                </p>
              </div>

              <div>
                <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">
                  Issue-free coordinates
                </p>
                <p className="mt-1.5 font-mono text-3xl font-medium tabular-nums text-[#173326] dark:text-[#e6ece8]">
                  {formatPercent(analytics.noGeospatialIssueCount, analytics.georeferencedCount)}
                </p>
                <p className="mt-1 text-xs font-mono tabular-nums text-[#646b66] dark:text-[#8f9892]">
                  {analytics.noGeospatialIssueCount.toLocaleString()} of georeferenced
                </p>
              </div>

              <div>
                <p className="text-xs text-[#5d645f] dark:text-[#98a19b]">
                  High uncertainty (&gt;10 km) / Undated
                </p>
                <p className="mt-1.5 font-mono text-3xl font-medium tabular-nums text-[#8a4d1e] dark:text-[#e0a26c]">
                  {formatPercent(analytics.highUncertaintyCount, analytics.georeferencedCount)}
                  <span className="text-lg text-[#6a726c] dark:text-[#8f9892] font-normal mx-1.5">/</span>
                  {formatPercent(analytics.undatedCount, analytics.totalRecords)}
                </p>
                <p className="mt-1 text-xs font-mono tabular-nums text-[#646b66] dark:text-[#8f9892]">
                  {analytics.highUncertaintyCount.toLocaleString()} coarse · {analytics.undatedCount.toLocaleString()} undated
                </p>
              </div>
            </div>
          </>
        ) : null}
      </section>

      {/* Temporal Observation Trend (SVG Bar Chart) */}
      {analytics && yearStats && (
        <section className="mt-12 pb-12 border-b border-[#dfd9cd] dark:border-[#252e29]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                Temporal observation trend (1970–present)
              </h2>
              <p className="mt-1 text-sm text-[#545b56] dark:text-[#9fa8a2]">
                Annual count of GBIF Pakistan records showing historical specimen baselines versus
                the modern digital citizen-science surge.
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-[#3f4641] dark:text-[#c4ccc6] min-h-[20px]">
              {hoveredYear ? (
                <span>
                  <strong className="text-[#173326] dark:text-[#9ec5ae]">{hoveredYear.year}:</strong>{' '}
                  {hoveredYear.count.toLocaleString()} records (
                  {formatPercent(hoveredYear.count, yearStats.sumAll)} of post-1970)
                </span>
              ) : (
                <span>
                  Peak: {yearStats.peak.year} ({yearStats.peak.count.toLocaleString()}) ·{' '}
                  2015–present: {formatPercent(yearStats.sumRecent, yearStats.sumAll)}
                </span>
              )}
            </div>
          </div>

          <div className="p-5 border border-[#dfd9cd] dark:border-[#2a332d] bg-white dark:bg-[#151b18] overflow-x-auto">
            <svg
              viewBox="0 0 920 240"
              role="img"
              aria-label="Bar chart of annual GBIF occurrence records in Pakistan from 1970 to present"
              className="w-full min-w-[640px] h-auto"
              onMouseLeave={() => setHoveredYear(null)}
            >
              {/* Horizontal reference lines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = 200 - frac * 176;
                return (
                  <g key={frac}>
                    <line
                      x1="54"
                      x2="906"
                      y1={y}
                      y2={y}
                      className="stroke-[#ece6da] dark:stroke-[#232d27]"
                      strokeWidth="1"
                    />
                    <text
                      x="46"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#707872] dark:fill-[#8f9892] font-mono text-[10px]"
                    >
                      {Math.round(yearStats.maxCount * frac).toLocaleString()}
                    </text>
                  </g>
                );
              })}

              {/* Baseline */}
              <line
                x1="54"
                x2="906"
                y1="200"
                y2="200"
                className="stroke-[#c8bfb0] dark:stroke-[#38443c]"
                strokeWidth="1"
              />

              {/* Bars */}
              {analytics.yearCounts.map((pt, idx) => {
                const totalCols = analytics.yearCounts.length;
                const slot = 852 / Math.max(1, totalCols);
                const barW = Math.max(4, slot - 2.5);
                const x = 54 + idx * slot + (slot - barW) / 2;
                const h = Math.max(2, (pt.count / yearStats.maxCount) * 176);
                const y = 200 - h;
                const isSelected = hoveredYear?.year === pt.year;
                const isRecent = pt.year >= 2015;
                const showTick = idx === 0 || idx === totalCols - 1 || pt.year % 10 === 0;

                return (
                  <g
                    key={pt.year}
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.year}: ${pt.count.toLocaleString()} records`}
                    onMouseEnter={() => setHoveredYear(pt)}
                    onFocus={() => setHoveredYear(pt)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      className={
                        isSelected
                          ? 'fill-[#b35c20] dark:fill-[#e4a672]'
                          : isRecent
                            ? 'fill-[#173326] dark:fill-[#68a381]'
                            : 'fill-[#8ca093] dark:fill-[#3e5e4b]'
                      }
                    />
                    {showTick && (
                      <text
                        x={x + barW / 2}
                        y="220"
                        textAnchor="middle"
                        className="fill-[#626a64] dark:fill-[#959e98] font-mono text-[10px]"
                      >
                        {pt.year}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="mt-4 pt-3 border-t border-[#ece7dc] dark:border-[#242e28] flex flex-wrap items-center justify-between gap-3 text-xs text-[#59605b] dark:text-[#98a19b]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-[#8ca093] dark:bg-[#3e5e4b]" aria-hidden="true" />
                  <span>1970–2014 baseline ({yearStats.sumPre2010.toLocaleString()} pre-2010)</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-[#173326] dark:bg-[#68a381]" aria-hidden="true" />
                  <span>2015–present digital surge ({yearStats.sumRecent.toLocaleString()})</span>
                </span>
              </div>
              <span className="font-mono text-[11px]">
                Hover or tab across bars to inspect exact yearly counts
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Two-Column Spatial Bias & Basis of Record Breakdown */}
      {analytics && (
        <section className="mt-12 pb-12 border-b border-[#dfd9cd] dark:border-[#252e29] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Provincial Sampling Effort */}
          <div className="lg:col-span-7">
            <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Sampling effort by province / region label
            </h2>
            <p className="mt-1.5 text-xs text-[#59605b] dark:text-[#9ca59f] leading-relaxed">
              Top raw <span className="font-mono">stateProvince</span> values returned by GBIF. Note
              that spelling variants and missing tags ({' '}
              {formatPercent(
                Math.max(0, analytics.totalRecords - totalStateProvinceTagged),
                analytics.totalRecords,
              )}{' '}
              outside the top 12 labels) reveal regional metadata inconsistency.
            </p>

            <div className="mt-6 space-y-3">
              {analytics.stateProvinces.map((bucket) => {
                const widthPct = Math.max(1.5, (bucket.count / maxProvinceCount) * 100);
                return (
                  <div key={bucket.name} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-4 text-xs">
                      <span className="font-medium text-[#1c201d] dark:text-[#e6e5df] truncate">
                        {bucket.name}
                      </span>
                      <span className="font-mono tabular-nums text-[#545b56] dark:text-[#9fa8a2] whitespace-nowrap">
                        {bucket.count.toLocaleString()} · {formatPercent(bucket.count, analytics.totalRecords)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-[#ece7dc] dark:bg-[#1e2621]">
                      <div
                        className="h-full bg-[#173326] dark:bg-[#6da886]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Basis of Record & Kingdoms */}
          <div className="lg:col-span-5 space-y-10">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                Basis of record composition
              </h2>
              <p className="mt-1.5 text-xs text-[#59605b] dark:text-[#9ca59f]">
                Distinguishes field sightings from preserved museum and herbarium vouchers.
              </p>

              <div className="mt-5 space-y-3">
                {analytics.basisOfRecord.slice(0, 8).map((bucket) => {
                  const widthPct = Math.max(1.5, (bucket.count / maxBasisCount) * 100);
                  return (
                    <div key={bucket.name} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="text-[#1c201d] dark:text-[#e6e5df]">
                          {formatBasisOfRecord(bucket.name)}
                        </span>
                        <span className="font-mono tabular-nums text-[#545b56] dark:text-[#9fa8a2] whitespace-nowrap">
                          {bucket.count.toLocaleString()} ({formatPercent(bucket.count, analytics.totalRecords)})
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#ece7dc] dark:bg-[#1e2621]">
                        <div
                          className="h-full bg-[#52705d] dark:bg-[#82b597]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="font-serif text-xl font-medium text-[#1c201d] dark:text-[#eeede7]">
                Live GBIF kingdom distribution
              </h3>
              <div className="mt-4 space-y-2.5">
                {analytics.kingdoms.slice(0, 6).map((bucket) => {
                  const widthPct = Math.max(1.2, (bucket.count / maxKingdomCount) * 100);
                  return (
                    <div key={bucket.name} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="text-[#1c201d] dark:text-[#e6e5df]">{bucket.name}</span>
                        <span className="font-mono tabular-nums text-[#545b56] dark:text-[#9fa8a2]">
                          {bucket.count.toLocaleString()} ({formatPercent(bucket.count, analytics.totalRecords)})
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#ece7dc] dark:bg-[#1e2621]">
                        <div
                          className="h-full bg-[#8b6b43] dark:bg-[#c9a374]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Offline Taxonomic Representation Audit */}
      <section className="mt-12 pb-12 border-b border-[#dfd9cd] dark:border-[#252e29]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#1c201d] dark:text-[#eeede7]">
              Local registry taxonomic representation audit
            </h2>
            <p className="mt-1.5 text-sm text-[#545b56] dark:text-[#9fa8a2] max-w-3xl">
              Evaluates our offline <span className="font-mono">{TOTAL_CATALOG_SPECIES_COUNT}</span>-species
              verified registry against <span className="font-mono">{ALL_SPECIES.length}</span> curated
              full-monograph profiles to surface taxonomic blind spots. Always available offline.
            </p>
          </div>
          <Link
            to="/explore?source=checklist"
            className="text-xs font-medium text-[#173326] dark:text-[#a2c9b2] underline underline-offset-4 whitespace-nowrap"
          >
            Inspect Verified Registry
          </Link>
        </div>

        {underrepresentedGroups.length > 0 && (
          <p className="mt-4 text-xs text-[#6e461d] dark:text-[#deb07f]">
            <strong>Underrepresented groups (&lt;30 indexed species):</strong>{' '}
            {underrepresentedGroups.map((g) => `${g.group} (${g.unifiedCount})`).join(' · ')}.
          </p>
        )}

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#d5cdbe] dark:border-[#2b342e] text-xs font-medium text-[#5c635e] dark:text-[#959e98]">
                <th className="py-3 pr-4">Biological group</th>
                <th className="py-3 pr-4 text-right whitespace-nowrap">Indexed species</th>
                <th className="py-3 pr-4 text-right whitespace-nowrap">Curated monographs</th>
                <th className="py-3 pr-4 w-[32%] min-w-[180px]">Registry share vs curated</th>
                <th className="py-3 text-right whitespace-nowrap">Sum of PK vouchers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e0d5] dark:divide-[#242d27] text-xs">
              {taxonomyAuditRows.map((row) => {
                const totalW = Math.max(2, (row.unifiedCount / maxUnifiedGroupCount) * 100);
                const curatedW = Math.max(0, (row.curatedCount / maxUnifiedGroupCount) * 100);
                return (
                  <tr key={row.group} className="hover:bg-[#f4f0e8]/60 dark:hover:bg-[#19201c]">
                    <td className="py-3 pr-4">
                      <Link
                        to={`/explore?source=checklist&group=${encodeURIComponent(row.group)}`}
                        className="font-medium text-[#1c201d] dark:text-[#eeede7] hover:text-[#173326] dark:hover:text-[#a2c9b2]"
                      >
                        {row.group}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#1c201d] dark:text-[#eeede7]">
                      {row.unifiedCount}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#4f5651] dark:text-[#aeb6b0]">
                      {row.curatedCount}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="relative h-2.5 w-full bg-[#ece7dc] dark:bg-[#1e2621]">
                        <div
                          className="h-full bg-[#9ab0a1] dark:bg-[#3f614d]"
                          style={{ width: `${totalW}%` }}
                        />
                        {curatedW > 0 && (
                          <div
                            className="absolute inset-y-0 left-0 bg-[#173326] dark:bg-[#82be9a]"
                            style={{ width: `${curatedW}%` }}
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-[#545b56] dark:text-[#9fa8a2]">
                      {row.totalPkRecords > 0 ? row.totalPkRecords.toLocaleString() : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#59605b] dark:text-[#98a19b]">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#9ab0a1] dark:bg-[#3f614d]" aria-hidden="true" />
            <span>GBIF-indexed species in local checklist</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#173326] dark:bg-[#82be9a]" aria-hidden="true" />
            <span>Curated full-monograph profiles</span>
          </span>
        </div>
      </section>

      {/* Methodology Note + Academic Citation */}
      <section className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-3 text-sm text-[#424944] dark:text-[#c2c9c4] leading-relaxed">
          <h2 className="font-serif text-2xl font-medium text-[#1c201d] dark:text-[#eeede7]">
            Voucher-level quality audit criteria
          </h2>
          <p>
            Every live GBIF voucher table across the atlas applies client-side data hygiene flags
            to help researchers separate publication-ready records from noisy observations:
          </p>
          <ul className="divide-y divide-[#e6e0d5] dark:divide-[#242d27] border-t border-b border-[#e6e0d5] dark:border-[#242d27] text-xs">
            <li className="py-2.5">
              <strong className="text-[#1c201d] dark:text-[#eeede7]">Clean:</strong> Georeferenced
              inside Pakistan’s bounding envelope (23.2–37.5°N, 60.5–77.8°E), dated, locality
              present, uncertainty ≤10 km, and museum institution code recorded for specimens.
            </li>
            <li className="py-2.5">
              <strong className="text-[#8a4d1e] dark:text-[#e0a26c]">Caution:</strong> Missing date,
              missing locality/province label, missing institution code on preserved specimens, or
              coordinate uncertainty exceeding 10 km.
            </li>
            <li className="py-2.5">
              <strong className="text-red-800 dark:text-red-300">Limited:</strong> Missing
              coordinates or coordinates falling outside Pakistan’s approximate bounding envelope
              (potential centroid/transposition outlier).
            </li>
          </ul>
        </div>

        <div className="lg:col-span-6">
          <CitationPanel
            citations={citation}
            heading="Cite this data quality audit"
          />
        </div>
      </section>
    </div>
  );
}
