import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Thermometer,
  Droplets,
  Gauge,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Cpu,
  Cloud,
  Snowflake,
  ArrowRight,
} from 'lucide-react';
import { COLD_STORAGE_BAYS, NavTab, UserRole } from '../../data/agriData';

const TRUCK_NORMAL_IMG = '/src/assets/images/cold_chain_truck_normal_1797935367592.jpg';

interface ColdChainSuiteViewProps {
  role: UserRole;
  tempAlertActive: boolean;
  truckTempC: number;
  truckHumidityPct: number;
  edgeLatencyMs: number;
  onNavigate: (tab: NavTab) => void;
}

export const ColdChainSuiteView: React.FC<ColdChainSuiteViewProps> = ({
  role,
  tempAlertActive,
  truckTempC,
  truckHumidityPct,
  edgeLatencyMs,
  onNavigate,
}) => {
  const [compareMode, setCompareMode] = useState(true);
  const [processingMode, setProcessingMode] = useState<'fog' | 'cloud'>('fog');

  const showEdgeLab = role === 'cold_storage' || role === 'admin' || role === 'transporter';

  const telemetryData = useMemo(() => {
    const base = [
      { t: '12:00', temp: 2.1, humidity: 76, latency: 41 },
      { t: '12:05', temp: 2.0, humidity: 77, latency: 38 },
      { t: '12:10', temp: 2.2, humidity: 78, latency: 44 },
      { t: '12:15', temp: 1.9, humidity: 77, latency: 42 },
      { t: '12:20', temp: tempAlertActive ? 9.5 : 2.1, humidity: tempAlertActive ? 86 : 78, latency: tempAlertActive ? 54 : 45 },
      { t: '12:25', temp: tempAlertActive ? 12.8 : 2.0, humidity: tempAlertActive ? 89 : 78, latency: processingMode === 'cloud' ? 420 : edgeLatencyMs },
      { t: '12:30', temp: truckTempC, humidity: truckHumidityPct, latency: processingMode === 'cloud' ? 485 : edgeLatencyMs },
    ];
    return base;
  }, [tempAlertActive, truckTempC, truckHumidityPct, edgeLatencyMs, processingMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Cold-Chain Monitor
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Live refrigerated vehicle telemetry, storage bay health, and edge-processing latency benchmarks.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-xs font-bold text-[#D32F2F] self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-[#D32F2F] animate-pulse" />
          LIVE
        </div>
      </div>

      {/* Screen 5: Truck & Sensor Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 glass-card rounded-2xl overflow-hidden relative min-h-[250px] flex flex-col justify-end">
          <img
            src={TRUCK_NORMAL_IMG}
            alt="Refrigerated cold-chain truck on highway"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/20" />
          <div className="relative z-10 p-5 flex items-center justify-between text-white">
            <div>
              <div className="text-xs text-white/80">Active Reefer Unit</div>
              <div className="font-display font-bold text-lg">TS-09-CC-4821 · Mango Lot</div>
            </div>
            <button
              onClick={() => onNavigate('rescue')}
              className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Inspect Lab
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="text-sm font-display font-bold text-slate-900">Sensor Telemetry</div>

          <div className="grid grid-cols-3 gap-3">
            <div className={`p-3.5 rounded-2xl border text-center ${tempAlertActive ? 'bg-red-50 border-red-200' : 'bg-slate-50/90 border-slate-200/70'}`}>
              <Thermometer className={`w-5 h-5 mx-auto mb-1.5 ${tempAlertActive ? 'text-[#D32F2F]' : 'text-[#1B5E20]'}`} />
              <div className={`font-display text-2xl font-extrabold tabular-nums ${tempAlertActive ? 'text-[#D32F2F]' : 'text-slate-900'}`}>
                {truckTempC}°C
              </div>
              <div className="text-[11px] font-medium text-slate-500">Temp</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/60 text-center">
              <Droplets className="w-5 h-5 mx-auto mb-1.5 text-sky-600" />
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {truckHumidityPct}%
              </div>
              <div className="text-[11px] font-medium text-slate-500">Humidity</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/60 text-center">
              <Gauge className="w-5 h-5 mx-auto mb-1.5 text-indigo-600" />
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {processingMode === 'cloud' ? '485 ms' : `${edgeLatencyMs} ms`}
              </div>
              <div className="text-[11px] font-medium text-slate-500">Latency</div>
            </div>
          </div>

          {tempAlertActive ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[#D32F2F]">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>ALERT · Temp spike above threshold!</span>
              </div>
              <button
                onClick={() => onNavigate('rescue')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D32F2F] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Rescue <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <div className="inline-flex items-center gap-1.5 font-display font-extrabold text-[#1B5E20] text-base">
                <CheckCircle2 className="w-5 h-5 text-[#2E7D32]" />
                SAFE
              </div>
              <div className="text-xs font-medium text-[#2E7D32] mt-0.5">All systems normal</div>
            </div>
          )}
        </div>
      </div>

      {/* Multi-line Telemetry Chart */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="font-display font-bold text-slate-900 text-base mb-4">
          Live Stream History (Temperature · Humidity · Latency)
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={telemetryData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="t" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="temp" name="Temp (°C)" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="latency" name="Latency (ms)" stroke="#9333EA" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cold Storage Bays Table (Cold Storage Operator & Admin focus) */}
      {(role === 'cold_storage' || role === 'admin') && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Snowflake className="w-5 h-5 text-sky-600" />
            <h2 className="font-display font-bold text-slate-900 text-lg">
              Cold Storage Chamber Bays
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Chamber ID</th>
                  <th className="py-2.5 pr-4 font-semibold">Facility</th>
                  <th className="py-2.5 pr-4 font-semibold">Assignment</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Temp</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Humidity</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Load</th>
                  <th className="py-2.5 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {COLD_STORAGE_BAYS.map((bay) => (
                  <tr key={bay.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900">{bay.id}</td>
                    <td className="py-3 pr-4 text-slate-700">{bay.facility}</td>
                    <td className="py-3 pr-4 text-slate-600">{bay.bay}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums font-semibold text-slate-900">{bay.tempC}°C</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-700">{bay.humidityPct}%</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-700">{bay.usedPct}%</td>
                    <td className="py-3 text-right font-semibold text-xs text-[#2E7D32]">{bay.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Screen 6: Fog & Edge Lab */}
      {showEdgeLab && (
        <div className="rounded-3xl p-6 bg-slate-950 text-white border border-slate-800 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight">Fog & Edge Lab</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Compare on-truck edge decision latency against cloud-only round trips.
              </p>
            </div>
            <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-200 cursor-pointer select-none">
              Compare Mode
              <button
                type="button"
                role="switch"
                aria-checked={compareMode}
                onClick={() => setCompareMode((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  compareMode ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    compareMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>
          </div>

          <div className={`grid gap-5 items-stretch ${compareMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
            {/* Fog Edge Card */}
            <button
              type="button"
              onClick={() => setProcessingMode('fog')}
              className={`text-left rounded-2xl p-6 border transition-all cursor-pointer ${
                processingMode === 'fog'
                  ? 'bg-emerald-950/60 border-emerald-400/70'
                  : 'bg-slate-900/70 border-slate-800 hover:border-emerald-700'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="inline-flex items-center gap-2 font-display font-bold text-lg text-emerald-300">
                  <Cpu className="w-5 h-5" />
                  Fog Edge Processing
                </div>
                <span className="text-xs font-semibold text-emerald-400">
                  {processingMode === 'fog' ? 'Active' : 'Select'}
                </span>
              </div>
              <div className="text-xs text-slate-400">Latency</div>
              <div className="font-display text-3xl font-extrabold text-white tabular-nums mt-0.5 mb-5">
                15 – 42 ms
              </div>
              <div className="space-y-2.5 text-sm text-emerald-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Real-time Alerts</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Works Offline</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Local Processing</span>
                </div>
              </div>
            </button>

            {/* Cloud Only Card */}
            {compareMode && (
              <button
                type="button"
                onClick={() => setProcessingMode('cloud')}
                className={`text-left rounded-2xl p-6 border transition-all cursor-pointer ${
                  processingMode === 'cloud'
                    ? 'bg-sky-950/50 border-sky-400/70'
                    : 'bg-slate-900/70 border-slate-800 hover:border-sky-700'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="inline-flex items-center gap-2 font-display font-bold text-lg text-sky-300">
                    <Cloud className="w-5 h-5" />
                    Cloud Only
                  </div>
                  <span className="text-xs font-semibold text-sky-400">
                    {processingMode === 'cloud' ? 'Active' : 'Select'}
                  </span>
                </div>
                <div className="text-xs text-slate-400">Latency</div>
                <div className="font-display text-3xl font-extrabold text-white tabular-nums mt-0.5 mb-5">
                  240 – 610 ms
                </div>
                <div className="space-y-2.5 text-sm text-slate-300">
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>Higher Delay</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>Needs Strong Network</span>
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
