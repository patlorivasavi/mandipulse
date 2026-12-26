import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Truck,
  Leaf,
  Recycle,
  IndianRupee,
  TrendingDown,
  ChevronRight,
  ScanLine,
} from 'lucide-react';
import { ShipmentRecord, UserRole } from '../../data/agriData';

const IMPACT_BANNER_IMG = '/src/assets/images/impact_green_farm_banner_1797935369126.jpg';

interface PassportImpactViewProps {
  role: UserRole;
  shipments: ShipmentRecord[];
  onAdvanceStatus: (shipmentId: string) => void;
}

const STEPS: Array<ShipmentRecord['status']> = ['Harvest', 'Dispatch', 'In Transit', 'Delivered'];

// Deterministic crisp QR SVG generated from tracking ID
const QrCodeSvg: React.FC<{ seed: string }> = ({ seed }) => {
  const size = 21;
  const cells: boolean[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;
      const drawFinder = (lr: number, lc: number) =>
        lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);

      if (inTopLeft) return drawFinder(r, c);
      if (inTopRight) return drawFinder(r, c - (size - 7));
      if (inBottomLeft) return drawFinder(r - (size - 7), c);
      if (r === 7 || c === 7) return false;
      const code = seed.charCodeAt((r * 7 + c * 13) % seed.length);
      return (code + r * 3 + c * 5) % 2 === 0;
    })
  );

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-36 h-36 bg-white p-2 rounded-xl border border-slate-200 shadow-xs" aria-label={`QR code for ${seed}`}>
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0F172A" /> : null
        )
      )}
    </svg>
  );
};

export const PassportImpactView: React.FC<PassportImpactViewProps> = ({
  role,
  shipments,
  onAdvanceStatus,
}) => {
  const [selectedId, setSelectedId] = useState<string>(shipments[0]?.id || 'mp-trk-20261221');
  const current = shipments.find((s) => s.id === selectedId) || shipments[0];
  const stepIdx = STEPS.indexOf(current.status);
  const canUpdateCheckpoint = role === 'transporter' || role === 'cold_storage' || role === 'admin';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Shipment Digital Passport & Impact
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          QR-verified chain of custody across farm, reefer transit, and mandi handoff.
        </p>
      </div>

      {/* Shipment selector tabs */}
      <div className="flex flex-wrap gap-2">
        {shipments.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedId(s.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
              s.id === current.id
                ? 'bg-[#1B5E20] text-white border-[#1B5E20]'
                : 'bg-white/85 text-slate-700 border-slate-200 hover:border-emerald-300'
            }`}
          >
            {s.trackingId} · {s.cropName}
          </button>
        ))}
      </div>

      {/* Screen 12: Shipment Digital Passport */}
      <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <QrCodeSvg seed={current.trackingId} />
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <ScanLine className="w-3.5 h-3.5 text-[#1B5E20]" />
                Scan to verify
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display font-bold text-slate-900 text-lg">Shipment Details</h2>
              <div className="space-y-1.5 text-sm">
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24">Tracking ID:</span>
                  <span className="font-mono font-bold text-slate-900">{current.trackingId}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24">Crop:</span>
                  <span className="font-semibold text-slate-900">
                    {current.cropName} ({current.quantityKg} kg)
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24">From:</span>
                  <span className="font-semibold text-slate-900">{current.fromLocation}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24">To:</span>
                  <span className="font-semibold text-slate-900">
                    {current.reroutedTo ? `${current.reroutedTo} (Rerouted)` : current.toLocation}
                  </span>
                </div>
                <div className="flex gap-2 items-center">
                  <span className="text-slate-500 w-24">Status:</span>
                  <span className="font-bold text-[#2E7D32]">{current.status}</span>
                </div>
                {(role === 'transporter' || role === 'cold_storage' || role === 'admin') && (
                  <div className="flex gap-2">
                    <span className="text-slate-500 w-24">Reefer Unit:</span>
                    <span className="font-mono text-xs font-semibold text-slate-800 mt-0.5">
                      {current.truckId} · {current.temperatureC}°C · {current.humidityPct}% RH
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 self-stretch md:self-center justify-center">
            <div className="text-xs text-slate-500">{current.etaText}</div>
            {canUpdateCheckpoint && current.status !== 'Delivered' && (
              <button
                type="button"
                onClick={() => onAdvanceStatus(current.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Advance to {STEPS[Math.min(STEPS.length - 1, stepIdx + 1)]}
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            {!canUpdateCheckpoint && (
              <span className="text-[11px] text-slate-500">
                Checkpoint updates restricted to Transporter / Cold Storage roles
              </span>
            )}
          </div>
        </div>

        {/* 4-Step Progress Tracker */}
        <div className="pt-4 border-t border-slate-200/70">
          <div className="grid grid-cols-4 gap-2 relative">
            {STEPS.map((label, idx) => {
              const done = idx < stepIdx || (label === 'Delivered' && current.status === 'Delivered');
              const active = idx === stepIdx && !done;
              return (
                <div key={label} className="flex flex-col items-center text-center gap-2 relative">
                  {idx > 0 && (
                    <div
                      className={`hidden sm:block absolute top-4 right-1/2 w-full h-0.5 -z-0 ${
                        idx <= stepIdx ? 'bg-[#2E7D32]' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <div
                    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${
                      done
                        ? 'bg-[#2E7D32] text-white'
                        : active
                          ? 'bg-emerald-100 text-[#1B5E20] ring-2 ring-[#2E7D32]'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : active ? (
                      <Truck className="w-4 h-4" />
                    ) : (
                      <Circle className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      done || active ? 'text-[#1B5E20]' : 'text-slate-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Screen 13: Impact Dashboard */}
      <div className="rounded-3xl overflow-hidden relative shadow-xl min-h-[290px] flex flex-col justify-between p-6 sm:p-8">
        <img
          src={IMPACT_BANNER_IMG}
          alt="Sustainable green agricultural valley with wind turbines"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1B5E20]/85 via-white/35 to-white/55" />

        <div className="relative z-10 flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Our Impact
          </h2>
          <span className="text-xs font-semibold text-[#1B5E20] bg-white/80 backdrop-blur-sm px-3 py-1 rounded-full">
            Telangana Cluster · Season 2026
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-6">
          {[
            { icon: <Leaf className="w-6 h-6 text-[#2E7D32]" />, value: '12.5 t', label: 'Produce Saved' },
            { icon: <Recycle className="w-6 h-6 text-sky-600" />, value: '8.2 t', label: 'Spoilage Avoided' },
            { icon: <IndianRupee className="w-6 h-6 text-emerald-700" />, value: '₹ 3.1L', label: 'Farmer Income Protected' },
            { icon: <TrendingDown className="w-6 h-6 text-[#1B5E20]" />, value: '28%', label: 'Food Waste Reduction' },
          ].map((m) => (
            <div
              key={m.label}
              className="glass-card-strong rounded-2xl p-5 text-center flex flex-col items-center gap-2"
            >
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 flex items-center justify-center">
                {m.icon}
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                {m.value}
              </div>
              <div className="text-xs font-semibold text-slate-600">{m.label}</div>
            </div>
          ))}
        </div>

        <div className="relative z-10 text-center font-display text-xl sm:text-2xl font-bold text-white drop-shadow-sm">
          Greener Tomorrow, Together
        </div>
      </div>
    </div>
  );
};
