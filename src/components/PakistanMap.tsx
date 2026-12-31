import L from 'leaflet';
import { ExternalLink, Map as MapIcon, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface MapMarkerPoint {
  id: string;
  label: string;
  sublabel?: string;
  lat: number;
  lng: number;
  kind: 'province' | 'district' | 'protected-area' | 'curated-site' | 'gbif';
  selected?: boolean;
  note?: string;
  externalUrl?: string;
  onSelect?: () => void;
}

interface PakistanMapProps {
  markers: MapMarkerPoint[];
  viewMode?: 'pakistan' | 'south-punjab' | 'fit';
  heightClass?: string;
  onMarkerSelect?: (markerId: string) => void;
  showLegend?: boolean;
}

// Accurate simplified geographic coordinates [lng, lat] for Pakistan outline
const PAKISTAN_BORDER: Array<[number, number]> = [
  [61.62, 25.18],
  [62.35, 25.13],
  [63.48, 25.26],
  [64.63, 25.2],
  [65.52, 25.49],
  [66.65, 24.9],
  [67.02, 24.84],
  [67.45, 24.15],
  [68.18, 23.72],
  [69.52, 24.16],
  [70.18, 24.28],
  [71.08, 24.84],
  [70.95, 25.6],
  [70.35, 26.55],
  [69.85, 27.6],
  [70.5, 28.0],
  [71.85, 28.1],
  [73.2, 29.0],
  [73.95, 29.95],
  [74.45, 30.85],
  [74.6, 31.65],
  [75.35, 32.15],
  [74.5, 32.85],
  [73.85, 33.4],
  [74.4, 34.1],
  [75.5, 34.7],
  [76.9, 35.1],
  [77.25, 35.5],
  [76.1, 36.25],
  [75.4, 37.0],
  [74.55, 37.06],
  [73.2, 36.9],
  [72.45, 36.85],
  [71.5, 36.45],
  [71.15, 35.5],
  [71.05, 34.05],
  [69.9, 33.9],
  [70.3, 33.05],
  [69.25, 31.95],
  [68.4, 31.3],
  [66.9, 30.85],
  [66.35, 29.85],
  [64.3, 29.55],
  [62.5, 29.4],
  [60.9, 29.86],
  [61.7, 28.0],
  [63.0, 27.2],
  [61.85, 26.2],
  [61.62, 25.18],
];

// Approximate provincial dividers for cartographic context
const PUNJAB_OUTLINE: Array<[number, number]> = [
  [70.5, 28.0],
  [71.85, 28.1],
  [73.2, 29.0],
  [73.95, 29.95],
  [74.45, 30.85],
  [74.6, 31.65],
  [75.35, 32.15],
  [74.5, 32.85],
  [73.6, 33.5],
  [72.5, 33.8],
  [71.8, 33.0],
  [71.1, 32.6],
  [70.6, 31.6],
  [70.2, 30.8],
  [69.9, 29.6],
  [69.7, 28.6],
  [70.5, 28.0],
];

const SOUTH_PUNJAB_ZONE: Array<[number, number]> = [
  [69.65, 28.65],
  [70.5, 28.0],
  [71.85, 28.1],
  [73.2, 29.0],
  [73.65, 29.95],
  [73.1, 30.4],
  [72.2, 30.55],
  [71.2, 31.15],
  [70.55, 31.25],
  [70.1, 30.4],
  [69.85, 29.55],
  [69.65, 28.65],
];

const SINDH_OUTLINE: Array<[number, number]> = [
  [67.02, 24.84],
  [67.45, 24.15],
  [68.18, 23.72],
  [69.52, 24.16],
  [70.18, 24.28],
  [71.08, 24.84],
  [70.95, 25.6],
  [70.35, 26.55],
  [69.85, 27.6],
  [70.5, 28.0],
  [69.65, 28.65],
  [68.9, 28.2],
  [68.15, 27.9],
  [67.5, 26.8],
  [67.15, 25.6],
  [67.02, 24.84],
];

// Rivers [lng, lat]
const INDUS_RIVER: Array<[number, number]> = [
  [76.1, 35.2],
  [74.8, 35.75],
  [73.5, 35.5],
  [72.7, 34.5],
  [72.24, 33.9],
  [71.55, 32.95],
  [71.38, 32.44],
  [70.95, 31.1],
  [70.85, 30.51],
  [70.8, 29.6],
  [70.37, 28.95],
  [69.72, 28.42],
  [69.15, 27.95],
  [68.85, 27.69],
  [68.37, 25.4],
  [67.85, 24.55],
  [67.45, 24.12],
];

const CHENAB_RIVER: Array<[number, number]> = [
  [74.35, 32.7],
  [73.45, 32.15],
  [72.4, 31.3],
  [71.6, 30.45],
  [71.25, 29.95],
  [71.02, 29.35],
  [70.37, 28.95],
];

const SUTLEJ_RIVER: Array<[number, number]> = [
  [74.45, 31.05],
  [73.25, 30.22],
  [72.35, 29.85],
  [71.65, 29.45],
  [71.02, 29.35],
];

const CHOLISTAN_ZONE: Array<[number, number]> = [
  [70.55, 28.15],
  [71.85, 28.15],
  [73.1, 29.05],
  [72.85, 29.45],
  [71.65, 29.25],
  [70.85, 28.75],
  [70.55, 28.15],
];

const SVG_W = 860;
const SVG_H = 520;

interface Bounds {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
}

function createProjector(bounds: Bounds, pad = 34) {
  const midLatRad = (((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.cos(midLatRad);

  const geoW = Math.max((bounds.maxLng - bounds.minLng) * cosLat, 0.5);
  const geoH = Math.max(bounds.maxLat - bounds.minLat, 0.5);

  const availW = SVG_W - pad * 2;
  const availH = SVG_H - pad * 2;
  const scale = Math.min(availW / geoW, availH / geoH);

  const drawnW = geoW * scale;
  const drawnH = geoH * scale;
  const offsetX = (SVG_W - drawnW) / 2;
  const offsetY = (SVG_H - drawnH) / 2;

  return {
    toX: (lng: number) => offsetX + (lng - bounds.minLng) * cosLat * scale,
    toY: (lat: number) => offsetY + (bounds.maxLat - lat) * scale,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function markerColor(kind: MapMarkerPoint['kind'], selected?: boolean) {
  if (kind === 'gbif') return { fill: '#c48352', stroke: '#7a4b2a', r: 5 };
  if (kind === 'protected-area') return { fill: '#286446', stroke: '#faf9f6', r: selected ? 9.5 : 7.5 };
  if (kind === 'district') return { fill: selected ? '#173326' : '#566d60', stroke: '#faf9f6', r: selected ? 9.5 : 7 };
  if (kind === 'province') return { fill: selected ? '#173326' : '#6d5743', stroke: '#faf9f6', r: selected ? 10 : 7.5 };
  return { fill: '#173326', stroke: '#faf9f6', r: 7.5 };
}

export function PakistanMap({
  markers,
  viewMode = 'pakistan',
  heightClass = 'h-[440px]',
  onMarkerSelect,
  showLegend = true,
}: PakistanMapProps) {
  const [renderer, setRenderer] = useState<'vector' | 'leaflet'>('vector');
  const [activeMarker, setActiveMarker] = useState<MapMarkerPoint | null>(null);
  const [tileError, setTileError] = useState(false);

  // Sync active marker if externally selected
  useEffect(() => {
    const ext = markers.find((m) => m.selected);
    if (ext) setActiveMarker(ext);
  }, [markers]);

  // Compute projection bounds for Vector Atlas map
  const bounds = useMemo<Bounds>(() => {
    if (viewMode === 'south-punjab') {
      return { minLng: 69.2, maxLng: 73.9, minLat: 27.9, maxLat: 31.45 };
    }
    return { minLng: 60.4, maxLng: 77.6, minLat: 23.3, maxLat: 37.5 };
  }, [viewMode]);

  const proj = useMemo(() => createProjector(bounds, viewMode === 'south-punjab' ? 38 : 26), [bounds, viewMode]);

  const toPath = (coords: Array<[number, number]>, close = false) =>
    coords
      .map(([lng, lat], i) => `${i === 0 ? 'M' : 'L'}${proj.toX(lng).toFixed(1)},${proj.toY(lat).toFixed(1)}`)
      .join(' ') + (close ? ' Z' : '');

  // Optional Leaflet Street/Terrain map
  const leafletContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const groupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (renderer !== 'leaflet' || !leafletContainerRef.current) return;
    setTileError(false);

    const center: [number, number] =
      viewMode === 'south-punjab' ? [29.65, 71.35] : [30.2, 69.35];
    const zoom = viewMode === 'south-punjab' ? 7 : 5;

    const map = L.map(leafletContainerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    });

    tiles.on('tileerror', () => {
      setTileError(true);
    });

    tiles.addTo(map);
    groupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      groupRef.current = null;
    };
  }, [renderer, viewMode]);

  useEffect(() => {
    if (renderer !== 'leaflet' || !mapRef.current || !groupRef.current) return;
    const group = groupRef.current;
    group.clearLayers();

    const latLngs: L.LatLngExpression[] = [];
    for (const m of markers) {
      if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) continue;
      const st = markerColor(m.kind, m.selected);
      const circle = L.circleMarker([m.lat, m.lng], {
        radius: st.r,
        color: st.stroke,
        weight: 1.75,
        fillColor: st.fill,
        fillOpacity: 0.9,
      });

      const parts = [
        `<div style="font-family:'Public Sans',sans-serif;min-width:180px;">`,
        `<div style="font-family:'Fraunces',serif;font-size:14px;font-weight:600;">${escapeHtml(m.label)}</div>`,
        m.sublabel ? `<div style="font-size:11.5px;color:#58615b;">${escapeHtml(m.sublabel)}</div>` : '',
        `<div style="font-family:'IBM Plex Mono',monospace;font-size:11px;margin-top:3px;">${m.lat.toFixed(4)}° N, ${m.lng.toFixed(4)}° E</div>`,
        m.note ? `<div style="font-size:11px;margin-top:3px;">${escapeHtml(m.note)}</div>` : '',
        m.externalUrl
          ? `<a href="${escapeHtml(m.externalUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:4px;font-size:11px;color:#173326;text-decoration:underline;">View source ↗</a>`
          : '',
        `</div>`,
      ];
      circle.bindPopup(parts.join(''));
      circle.on('click', () => {
        setActiveMarker(m);
        if (m.onSelect) m.onSelect();
        else if (onMarkerSelect) onMarkerSelect(m.id);
      });
      circle.addTo(group);
      latLngs.push([m.lat, m.lng]);
    }

    if (viewMode === 'fit' && latLngs.length > 0) {
      if (latLngs.length === 1) {
        mapRef.current.setView(latLngs[0], 7, { animate: false });
      } else {
        mapRef.current.fitBounds(L.latLngBounds(latLngs), { padding: [36, 36], maxZoom: 9 });
      }
    }
  }, [markers, renderer, viewMode, onMarkerSelect]);

  // Graticule grid lines for scientific atlas accuracy
  const latTicks =
    viewMode === 'south-punjab' ? [28, 29, 30, 31] : [24, 28, 32, 36];
  const lngTicks =
    viewMode === 'south-punjab' ? [70, 71, 72, 73] : [62, 66, 70, 74];

  const hasCurated = markers.some((m) => m.kind === 'curated-site');
  const hasGbif = markers.some((m) => m.kind === 'gbif');
  const hasDistricts = markers.some((m) => m.kind === 'district');
  const hasPA = markers.some((m) => m.kind === 'protected-area');
  const hasProvince = markers.some((m) => m.kind === 'province');

  return (
    <div className="w-full border border-[#d8d0c2] dark:border-[#2a332d] bg-[#ece8de] dark:bg-[#151b18]">
      {/* Map Mode Toolbar */}
      <div className="px-3.5 py-2 border-b border-[#dfd9cd] dark:border-[#26302a] bg-[#faf9f6] dark:bg-[#141916] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex items-center gap-1.5 text-[#4a514c] dark:text-[#aeb6b0]">
          <MapIcon className="w-3.5 h-3.5 text-[#173326] dark:text-[#8eb89f]" aria-hidden="true" />
          <span className="font-medium">
            {viewMode === 'south-punjab'
              ? 'South Punjab regional map'
              : 'Pakistan geographical atlas'}
          </span>
          <span className="text-[#787f7a] dark:text-[#808983]">· No API key required</span>
        </div>

        <div className="inline-flex p-0.5 bg-[#ede8de] dark:bg-[#1d2520] border border-[#dad2c4] dark:border-[#2b352f]">
          <button
            type="button"
            onClick={() => setRenderer('vector')}
            className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              renderer === 'vector'
                ? 'bg-white dark:bg-[#274d3b] text-[#173326] dark:text-white shadow-xs'
                : 'text-[#555c57] dark:text-[#a1aba4] hover:text-[#1c201d]'
            }`}
          >
            Vector Atlas
          </button>
          <button
            type="button"
            onClick={() => setRenderer('leaflet')}
            className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              renderer === 'leaflet'
                ? 'bg-white dark:bg-[#274d3b] text-[#173326] dark:text-white shadow-xs'
                : 'text-[#555c57] dark:text-[#a1aba4] hover:text-[#1c201d]'
            }`}
          >
            OSM Tiles
          </button>
        </div>
      </div>

      {/* Map Canvas */}
      <div className={`relative w-full ${heightClass} overflow-hidden`}>
        {renderer === 'vector' ? (
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="w-full h-full block bg-[#e8edf0] dark:bg-[#13191d] select-none"
            role="img"
            aria-label={
              viewMode === 'south-punjab'
                ? 'Interactive vector map of South Punjab districts and protected areas'
                : 'Interactive vector map of Pakistan biodiversity occurrences'
            }
          >
            {/* Graticule grid */}
            {latTicks.map((lat) => {
              const y = proj.toY(lat);
              return (
                <g key={`lat-${lat}`}>
                  <line
                    x1={0}
                    y1={y}
                    x2={SVG_W}
                    y2={y}
                    className="stroke-[#d2d9dc] dark:stroke-[#232e33]"
                    strokeWidth="0.75"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={10}
                    y={y - 4}
                    className="fill-[#647077] dark:fill-[#768790] font-mono text-[10px]"
                  >
                    {lat}°N
                  </text>
                </g>
              );
            })}
            {lngTicks.map((lng) => {
              const x = proj.toX(lng);
              return (
                <g key={`lng-${lng}`}>
                  <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={SVG_H}
                    className="stroke-[#d2d9dc] dark:stroke-[#232e33]"
                    strokeWidth="0.75"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={x + 4}
                    y={SVG_H - 10}
                    className="fill-[#647077] dark:fill-[#768790] font-mono text-[10px]"
                  >
                    {lng}°E
                  </text>
                </g>
              );
            })}

            {/* Water label for Arabian Sea on full Pakistan view */}
            {viewMode !== 'south-punjab' && (
              <text
                x={proj.toX(64.5)}
                y={proj.toY(24.0)}
                textAnchor="middle"
                className="fill-[#6c828f] dark:fill-[#68808f] font-serif italic text-[14px] tracking-wide"
              >
                Arabian Sea
              </text>
            )}

            {/* Pakistan landmass */}
            <path
              d={toPath(PAKISTAN_BORDER, true)}
              className="fill-[#f5f2ea] dark:fill-[#1d2420] stroke-[#948b7b] dark:stroke-[#4c5a51]"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            {/* Province subtle fills */}
            <path
              d={toPath(SINDH_OUTLINE, true)}
              className="fill-[#efeae0] dark:fill-[#1a211d] stroke-[#c7beae] dark:stroke-[#38443d]"
              strokeWidth="0.85"
            />
            <path
              d={toPath(PUNJAB_OUTLINE, true)}
              className="fill-[#ede9dd] dark:fill-[#1f2822] stroke-[#bdb4a3] dark:stroke-[#415046]"
              strokeWidth="1"
            />

            {/* South Punjab highlight */}
            <path
              d={toPath(SOUTH_PUNJAB_ZONE, true)}
              className="fill-[#dfe8e1] dark:fill-[#22352a] stroke-[#5b7f69] dark:stroke-[#5a856b]"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />

            {/* Cholistan desert stipple region */}
            <path
              d={toPath(CHOLISTAN_ZONE, true)}
              className="fill-[#e6dec9] dark:fill-[#2c271d] stroke-[#b7a581] dark:stroke-[#6a5c42]"
              strokeWidth="0.9"
              opacity="0.85"
            />

            {/* Major Rivers */}
            <path
              d={toPath(INDUS_RIVER)}
              fill="none"
              className="stroke-[#5c8ca6] dark:stroke-[#5385a3]"
              strokeWidth={viewMode === 'south-punjab' ? '3' : '2.2'}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={toPath(CHENAB_RIVER)}
              fill="none"
              className="stroke-[#6e9cb5] dark:stroke-[#497691]"
              strokeWidth={viewMode === 'south-punjab' ? '2.2' : '1.4'}
              strokeLinecap="round"
            />
            <path
              d={toPath(SUTLEJ_RIVER)}
              fill="none"
              className="stroke-[#7aa6be] dark:stroke-[#426b82]"
              strokeWidth={viewMode === 'south-punjab' ? '1.8' : '1.2'}
              strokeLinecap="round"
            />

            {/* Subtle Geographic Reference Labels */}
            {viewMode === 'south-punjab' ? (
              <>
                <text
                  x={proj.toX(71.85)}
                  y={proj.toY(28.58)}
                  textAnchor="middle"
                  className="fill-[#7c6a4a] dark:fill-[#b39f79] font-serif italic text-[13px] pointer-events-none"
                >
                  Cholistan Desert
                </text>
                <text
                  x={proj.toX(70.52)}
                  y={proj.toY(30.1)}
                  textAnchor="end"
                  className="fill-[#3f6b84] dark:fill-[#7db0cd] font-serif italic text-[11px] pointer-events-none"
                >
                  Indus River
                </text>
              </>
            ) : (
              <>
                <text
                  x={proj.toX(65.3)}
                  y={proj.toY(28.2)}
                  textAnchor="middle"
                  className="fill-[#7d776a] dark:fill-[#8f9992] font-sans text-[11px] tracking-wider pointer-events-none"
                >
                  BALOCHISTAN
                </text>
                <text
                  x={proj.toX(68.9)}
                  y={proj.toY(26.1)}
                  textAnchor="middle"
                  className="fill-[#7d776a] dark:fill-[#8f9992] font-sans text-[10px] tracking-wider pointer-events-none"
                >
                  SINDH
                </text>
                <text
                  x={proj.toX(72.6)}
                  y={proj.toY(31.6)}
                  textAnchor="middle"
                  className="fill-[#54695c] dark:fill-[#89a593] font-sans text-[10px] tracking-wider pointer-events-none"
                >
                  PUNJAB
                </text>
                <text
                  x={proj.toX(74.4)}
                  y={proj.toY(35.8)}
                  textAnchor="middle"
                  className="fill-[#7d776a] dark:fill-[#8f9992] font-sans text-[9.5px] tracking-wider pointer-events-none"
                >
                  GILGIT-BALTISTAN
                </text>
                <text
                  x={proj.toX(72.0)}
                  y={proj.toY(34.7)}
                  textAnchor="middle"
                  className="fill-[#7d776a] dark:fill-[#8f9992] font-sans text-[9px] tracking-wider pointer-events-none"
                >
                  KP
                </text>
              </>
            )}

            {/* Plotted Documented Coordinate Markers */}
            {markers.map((m) => {
              if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) return null;
              const cx = proj.toX(m.lng);
              const cy = proj.toY(m.lat);
              const isSelected = activeMarker?.id === m.id || m.selected;
              const st = markerColor(m.kind, isSelected);
              const showTextLabel =
                viewMode === 'south-punjab'
                  ? m.kind === 'district'
                  : m.kind === 'province' || m.kind === 'curated-site';

              return (
                <g
                  key={m.id}
                  className="cursor-pointer"
                  onClick={() => {
                    setActiveMarker(m);
                    if (m.onSelect) m.onSelect();
                    else if (onMarkerSelect) onMarkerSelect(m.id);
                  }}
                >
                  {isSelected && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={st.r + 5}
                      fill="none"
                      stroke="#173326"
                      strokeWidth="1.5"
                      className="dark:stroke-[#9fc5ae]"
                      opacity="0.65"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={st.r}
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth="1.6"
                    opacity={m.kind === 'gbif' ? 0.85 : 0.95}
                  >
                    <title>{`${m.label} (${m.lat.toFixed(3)}°N, ${m.lng.toFixed(3)}°E)`}</title>
                  </circle>
                  {showTextLabel && m.kind !== 'gbif' && (
                    <text
                      x={cx}
                      y={cy - st.r - 5}
                      textAnchor="middle"
                      className="fill-[#1c201d] dark:fill-[#ecebe5] font-sans text-[10px] font-medium pointer-events-none"
                      style={{ paintOrder: 'stroke', stroke: 'var(--tw-stroke-color, rgba(250,249,246,0.85))', strokeWidth: 3 }}
                    >
                      {m.label.replace(' District', '')}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        ) : (
          <div className="w-full h-full relative">
            <div ref={leafletContainerRef} className="w-full h-full" />
            {tileError && (
              <div className="absolute top-3 left-3 right-3 z-[400] p-3 bg-amber-50 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-100 flex items-center justify-between gap-3">
                <span>
                  External OpenStreetMap tiles are blocked or slow in this browser environment.
                  Switch back to Vector Atlas for instant zero-key cartography.
                </span>
                <button
                  type="button"
                  onClick={() => setRenderer('vector')}
                  className="underline font-medium whitespace-nowrap cursor-pointer"
                >
                  Use Vector Atlas
                </button>
              </div>
            )}
          </div>
        )}

        {/* Active Marker Inspector Card */}
        {activeMarker && renderer === 'vector' && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 p-3.5 bg-[#faf9f6]/95 dark:bg-[#171c19]/95 border border-[#cfc7b8] dark:border-[#323d36] shadow-lg backdrop-blur-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-serif text-base font-medium text-[#1c201d] dark:text-[#eeede7] leading-snug">
                  {activeMarker.label}
                </p>
                {activeMarker.sublabel && (
                  <p className="text-xs text-[#59605b] dark:text-[#9ea7a1] mt-0.5">
                    {activeMarker.sublabel}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close marker details"
                onClick={() => setActiveMarker(null)}
                className="p-1 text-[#636a65] hover:text-[#1c201d] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="mt-2 font-mono text-[11px] text-[#4a514c] dark:text-[#a8b0aa]">
              {activeMarker.lat.toFixed(4)}° N, {activeMarker.lng.toFixed(4)}° E
            </p>
            {activeMarker.note && (
              <p className="mt-1.5 text-xs text-[#3b423d] dark:text-[#c5ccc7] leading-relaxed">
                {activeMarker.note}
              </p>
            )}
            {activeMarker.externalUrl && (
              <a
                href={activeMarker.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#173326] dark:text-[#a2c9b2] hover:underline"
              >
                <span>Open source record</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {showLegend && (
        <div className="px-4 py-2.5 border-t border-[#dfd9cd] dark:border-[#26302a] bg-[#faf9f6] dark:bg-[#141916] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4f5651] dark:text-[#a6afa9]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {hasProvince && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6d5743] inline-block" aria-hidden="true" />
                Province / territory
              </span>
            )}
            {hasDistricts && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#566d60] inline-block" aria-hidden="true" />
                South Punjab district
              </span>
            )}
            {hasPA && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#286446] inline-block" aria-hidden="true" />
                Protected area / Ramsar
              </span>
            )}
            {hasCurated && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#173326] inline-block" aria-hidden="true" />
                Verified documented site
              </span>
            )}
            {hasGbif && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#c48352] border border-[#7a4b2a] inline-block" aria-hidden="true" />
                Live GBIF coordinate (PK)
              </span>
            )}
          </div>
          <span className="font-mono text-[11px] text-[#676e69] dark:text-[#8c958f]">
            Click markers to inspect coordinates
          </span>
        </div>
      )}
    </div>
  );
}
