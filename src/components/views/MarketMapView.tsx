import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Trophy, MapPin, Navigation, ArrowRight, Layers, ShieldAlert, Snowflake } from 'lucide-react';
import {
  CROPS,
  MAP_LOCATIONS,
  MapLocation,
  computeCropDestinationProfits,
  formatINR,
  NavTab,
  UserRole,
} from '../../data/agriData';

interface MarketMapViewProps {
  role: UserRole;
  selectedCropId: string;
  onSelectCrop: (cropId: string) => void;
  onNavigate: (tab: NavTab) => void;
}

export const MarketMapView: React.FC<MarketMapViewProps> = ({
  role,
  selectedCropId,
  onSelectCrop,
  onNavigate,
}) => {
  const [showMandis, setShowMandis] = useState(true);
  const [showColdStorages, setShowColdStorages] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [mapMode, setMapMode] = useState<'leaflet' | 'schematic'>('leaflet');
  const [activeLocId, setActiveLocId] = useState<string>('kothapet');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const canSeeFinancials = role === 'farmer' || role === 'admin';
  const crop = CROPS.find((c) => c.id === selectedCropId) || CROPS[0];
  const destMetrics = computeCropDestinationProfits(crop, crop.defaultLotKg);
  const bestOption = destMetrics[0];

  const activeLoc: MapLocation =
    MAP_LOCATIONS.find((l) => l.id === activeLocId) || MAP_LOCATIONS[3];
  const activeDestMetric = destMetrics.find((m) => m.id === activeLoc.id) || bestOption;
  const farmLoc = MAP_LOCATIONS[0];

  const visibleLocations = MAP_LOCATIONS.filter((l) => {
    if (l.type === 'farm') return true;
    if (l.type === 'mandi') return showMandis;
    return showColdStorages;
  });

  // Real Leaflet OpenStreetMap initialization
  useEffect(() => {
    if (mapMode !== 'leaflet' || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [17.385, 78.4867],
        zoom: 11,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      mapInstanceRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, [mapMode]);

  // Update Leaflet markers & polylines when filters/crop/selection change
  useEffect(() => {
    if (mapMode !== 'leaflet' || !mapInstanceRef.current || !layerGroupRef.current) return;

    const group = layerGroupRef.current;
    group.clearLayers();

    if (showRoutes) {
      visibleLocations
        .filter((l) => l.id !== 'farm')
        .forEach((loc) => {
          const isActive = loc.id === activeLocId || (loc.id === bestOption.id && activeLocId === bestOption.id);
          const color =
            loc.type === 'cold_storage' ? '#0284C7' : isActive ? '#1B5E20' : '#DC2626';
          const weight = isActive ? 4.5 : 2.5;
          L.polyline(
            [
              [farmLoc.lat, farmLoc.lng],
              [(farmLoc.lat + loc.lat) / 2 + 0.012, (farmLoc.lng + loc.lng) / 2],
              [loc.lat, loc.lng],
            ],
            {
              color,
              weight,
              opacity: isActive ? 0.92 : 0.45,
              dashArray: loc.type === 'cold_storage' ? '7 6' : isActive ? undefined : '5 5',
            }
          ).addTo(group);
        });
    }

    visibleLocations.forEach((loc) => {
      const mandiPrice = crop.marketPrices[loc.id];
      const badgeBg =
        loc.type === 'farm'
          ? '#16A34A'
          : loc.type === 'cold_storage'
            ? '#0284C7'
            : loc.id === bestOption.id
              ? '#1B5E20'
              : '#DC2626';

      const subText =
        loc.type === 'mandi' && canSeeFinancials && mandiPrice !== undefined
          ? `<div style="font-size:11px;font-weight:700;color:#1B5E20;">₹${mandiPrice}/kg</div>`
          : loc.type === 'cold_storage'
            ? `<div style="font-size:10px;color:#0369A1;">${loc.tempSetC}</div>`
            : `<div style="font-size:10px;color:#15803D;">Origin</div>`;

      const icon = L.divIcon({
        className: 'mandipulse-pin-icon',
        html: `
          <div style="display:flex;align-items:center;gap:6px;background:rgba(255,255,255,0.96);padding:5px 10px 5px 6px;border-radius:999px;border:2px solid ${
            loc.id === activeLocId ? '#1B5E20' : 'rgba(255,255,255,0.9)'
          };box-shadow:0 8px 18px -6px rgba(15,23,42,0.28);white-space:nowrap;transform:translate(-16px,-16px);cursor:pointer;">
            <span style="width:22px;height:22px;border-radius:999px;background:${badgeBg};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">
              ${loc.type === 'farm' ? 'F' : loc.type === 'cold_storage' ? 'C' : 'M'}
            </span>
            <div style="line-height:1.15;">
              <div style="font-size:11px;font-weight:700;color:#0F172A;">${loc.shortName}</div>
              ${subText}
            </div>
          </div>
        `,
        iconSize: [120, 36],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([loc.lat, loc.lng], { icon }).addTo(group);
      marker.on('click', () => setActiveLocId(loc.id));
    });
  }, [mapMode, showMandis, showColdStorages, showRoutes, selectedCropId, activeLocId, canSeeFinancials, crop, visibleLocations, farmLoc, bestOption.id]);

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Mandi & Cold Storage Map
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            {canSeeFinancials
              ? `Live Hyderabad & Telangana routing for ${crop.name} (${crop.defaultLotKg} kg lot).`
              : `Operational corridors, road distances & cold-chain intake hubs (pricing hidden for ${role}).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSeeFinancials && (
            <select
              value={selectedCropId}
              onChange={(e) => onSelectCrop(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white/90 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 cursor-pointer"
            >
              {CROPS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (₹{c.basePricePerKg}/kg)
                </option>
              ))}
            </select>
          )}

          {/* Layer toggles */}
          <div className="flex items-center gap-1 p-1 bg-white/80 rounded-xl border border-white/70 shadow-xs">
            <button
              onClick={() => setShowMandis((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                showMandis ? 'bg-[#1B5E20] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mandis
            </button>
            <button
              onClick={() => setShowColdStorages((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                showColdStorages ? 'bg-sky-700 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cold Storages
            </button>
            <button
              onClick={() => setShowRoutes((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                showRoutes ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Routes
            </button>
          </div>

          <button
            onClick={() => setMapMode((m) => (m === 'leaflet' ? 'schematic' : 'leaflet'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/85 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            {mapMode === 'leaflet' ? 'Schematic View' : 'Live Street Map'}
          </button>
        </div>
      </div>

      {/* Main Map Viewport + Floating Best Option Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 glass-card rounded-2xl overflow-hidden relative min-h-[470px]">
          {mapMode === 'leaflet' ? (
            <div ref={mapContainerRef} className="w-full h-full min-h-[470px]" />
          ) : (
            /* Rich crisp schematic fallback map of Hyderabad */
            <div className="relative w-full h-full min-h-[470px] bg-gradient-to-br from-[#EAF3EE] via-[#E4EFEA] to-[#DCECE4] overflow-hidden">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                {/* Water & Greenbelts */}
                <ellipse cx="48" cy="36" rx="6" ry="3.5" fill="#BFDBFE" opacity="0.85" />
                <ellipse cx="22" cy="72" rx="11" ry="6" fill="#BBF7D0" opacity="0.45" />
                <ellipse cx="78" cy="28" rx="13" ry="8" fill="#BBF7D0" opacity="0.45" />
                {/* Outer Ring Road & Arterial highways */}
                <circle cx="52" cy="48" r="36" fill="none" stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="3 2" />
                <path d="M0 58 Q 30 50, 54 45 T 100 32" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                <path d="M40 0 Q 44 35, 42 100" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
                <path d="M12 18 Q 52 50, 92 84" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />
                <text x="48" y="34" fontSize="2.2" fill="#3B82F6" textAnchor="middle" fontWeight="600">
                  Hussain Sagar
                </text>
                <text x="15" y="14" fontSize="2.2" fill="#64748B" fontWeight="600">
                  Outer Ring Road (ORR)
                </text>

                {/* Active routes */}
                {showRoutes &&
                  visibleLocations
                    .filter((l) => l.id !== 'farm')
                    .map((loc) => {
                      const isSel = loc.id === activeLocId;
                      return (
                        <path
                          key={`r-${loc.id}`}
                          d={`M ${farmLoc.svgX} ${farmLoc.svgY} Q ${(farmLoc.svgX + loc.svgX) / 2} ${
                            (farmLoc.svgY + loc.svgY) / 2 - 5
                          } ${loc.svgX} ${loc.svgY}`}
                          fill="none"
                          stroke={
                            loc.type === 'cold_storage'
                              ? '#0284C7'
                              : isSel
                                ? '#1B5E20'
                                : '#DC2626'
                          }
                          strokeWidth={isSel ? '1.0' : '0.55'}
                          strokeDasharray={loc.type === 'cold_storage' ? '1.8 1.4' : isSel ? undefined : '1.4 1.4'}
                          opacity={isSel ? 0.95 : 0.45}
                        />
                      );
                    })}
              </svg>

              {/* Clickable HTML pins */}
              {visibleLocations.map((loc) => {
                const price = crop.marketPrices[loc.id];
                const isSel = loc.id === activeLocId;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setActiveLocId(loc.id)}
                    style={{ left: `${loc.svgX}%`, top: `${loc.svgY}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white/95 shadow-md border-2 transition-transform hover:scale-105 cursor-pointer whitespace-nowrap ${
                      isSel ? 'border-[#1B5E20] z-20 scale-105' : 'border-white z-10'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-white flex items-center justify-center shrink-0 ${
                        loc.type === 'farm'
                          ? 'bg-emerald-600'
                          : loc.type === 'cold_storage'
                            ? 'bg-sky-600'
                            : loc.id === bestOption.id
                              ? 'bg-[#1B5E20]'
                              : 'bg-red-600'
                      }`}
                    >
                      {loc.type === 'farm' ? (
                        <MapPin className="w-3.5 h-3.5" />
                      ) : loc.type === 'cold_storage' ? (
                        <Snowflake className="w-3.5 h-3.5" />
                      ) : (
                        <Navigation className="w-3 h-3" />
                      )}
                    </span>
                    <div className="text-left leading-tight">
                      <div className="text-[11px] font-bold text-slate-900">{loc.shortName}</div>
                      {loc.type === 'mandi' && canSeeFinancials && price !== undefined && (
                        <div className="text-[10px] font-semibold text-[#1B5E20] tabular-nums">
                          ₹ {price}/kg
                        </div>
                      )}
                      {loc.type === 'cold_storage' && (
                        <div className="text-[10px] text-sky-700 tabular-nums">{loc.tempSetC}</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Floating Right Card: Best Option / Selected Hub Details */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="glass-card-strong rounded-2xl p-6 flex flex-col justify-between flex-1">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  {activeLoc.type === 'cold_storage' ? (
                    <Snowflake className="w-5 h-5 text-sky-600" />
                  ) : (
                    <Trophy className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    {activeLoc.id === bestOption.id ? 'Best Option' : 'Selected Location'}
                  </div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900 leading-tight">
                    {activeLoc.name}
                  </h2>
                </div>
              </div>

              {activeLoc.type === 'mandi' && canSeeFinancials ? (
                <div className="py-3 border-y border-slate-200/70">
                  <div className="font-display text-3xl font-extrabold text-[#1B5E20] tabular-nums">
                    ₹ {activeDestMetric.pricePerKg}/kg
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {crop.name} wholesale spot rate · {activeLoc.openHours}
                  </div>
                </div>
              ) : activeLoc.type === 'cold_storage' ? (
                <div className="py-3 border-y border-slate-200/70">
                  <div className="font-display text-2xl font-extrabold text-sky-800 tabular-nums">
                    {activeLoc.tempSetC}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Available capacity: {activeLoc.availableMT} / {activeLoc.capacityMT} MT
                  </div>
                </div>
              ) : (
                <div className="py-3 border-y border-slate-200/70 flex items-start gap-2.5 text-xs text-slate-600">
                  <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                  <span>
                    Pricing & farmer profit figures are masked for the <strong>{role}</strong> role. Corridor distance and operational hours remain active.
                  </span>
                </div>
              )}

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Distance</span>
                  <span className="font-display font-bold text-slate-900 tabular-nums">
                    {activeLoc.distanceKm} km
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Estimated Drive</span>
                  <span className="font-display font-bold text-slate-900 tabular-nums">
                    {Math.max(12, Math.round(activeLoc.distanceKm * 1.6))} mins
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Transport Cost</span>
                  <span className="font-display font-bold text-slate-900 tabular-nums">
                    {role === 'cold_storage' ? 'Restricted' : formatINR(activeLoc.transportCost)}
                  </span>
                </div>
                {canSeeFinancials && activeLoc.type === 'mandi' && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                    <span className="font-semibold text-slate-800">Net Profit</span>
                    <span className="font-display text-xl font-extrabold text-[#1B5E20] tabular-nums">
                      {formatINR(activeDestMetric.netProfit)}
                    </span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-500 leading-relaxed pt-1">{activeLoc.address}</p>
            </div>

            <button
              onClick={() => onNavigate(canSeeFinancials ? 'optimizer' : 'coldchain')}
              className="mt-5 w-full py-3 px-4 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {canSeeFinancials ? 'View Details' : 'Open Cold-Chain Status'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
