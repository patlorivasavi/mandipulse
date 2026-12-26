import React, { useEffect, useState } from 'react';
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
  AlertTriangle,
  MapPin,
  ArrowRight,
  Play,
  CheckCircle2,
  Thermometer,
  WifiOff,
  Radio,
  Droplets,
  Snowflake,
  Ban,
} from 'lucide-react';

const TRUCK_ALERT_IMG = '/src/assets/images/cold_chain_truck_alert_1797935367441.jpg';

export interface FaultState {
  tempSpike: boolean;
  networkFailure: boolean;
  mqttInterrupt: boolean;
  highHumidity: boolean;
  storageFailure: boolean;
  routeBlock: boolean;
}

interface HarvestRescueIoTViewProps {
  faults: FaultState;
  onToggleFault: (key: keyof FaultState) => void;
  tempAlertActive: boolean;
  truckTempC: number;
  reroutedFacility: string | null;
  onRunSimulation: () => void;
  onTakeRescueAction: () => void;
  onResetAll: () => void;
}

const FAULT_LIST: Array<{
  key: keyof FaultState;
  label: string;
  desc: string;
  icon: React.ReactNode;
  dotColor: string;
}> = [
  { key: 'tempSpike', label: 'Temp Spike', desc: 'Raise truck bay to 14°C', icon: <Thermometer className="w-4 h-4" />, dotColor: 'bg-amber-400' },
  { key: 'networkFailure', label: 'Network Failure', desc: 'Fallback to local fog node', icon: <WifiOff className="w-4 h-4" />, dotColor: 'bg-red-500' },
  { key: 'mqttInterrupt', label: 'MQTT Interrupt', desc: 'Packet retry buffering', icon: <Radio className="w-4 h-4" />, dotColor: 'bg-sky-500' },
  { key: 'highHumidity', label: 'High Humidity', desc: 'Spike RH above 92%', icon: <Droplets className="w-4 h-4" />, dotColor: 'bg-teal-500' },
  { key: 'storageFailure', label: 'Storage Failure', desc: 'Switch backup chiller bay', icon: <Snowflake className="w-4 h-4" />, dotColor: 'bg-purple-500' },
  { key: 'routeBlock', label: 'Route Block', desc: 'Reroute via ORR Exit 14', icon: <Ban className="w-4 h-4" />, dotColor: 'bg-emerald-500' },
];

function buildWave(tick: number, faults: FaultState) {
  return Array.from({ length: 14 }, (_, i) => {
    const x = i + tick;
    const tempBase = faults.tempSpike ? 14 : 2.5;
    const humBase = faults.highHumidity ? 36 : 22;
    const latBase = faults.networkFailure || faults.mqttInterrupt ? 32 : 12;
    return {
      time: `12:${String((i * 2 + tick) % 60).padStart(2, '0')}`,
      temp: Number((tempBase + Math.sin(x * 0.8) * (faults.tempSpike ? 4.5 : 1.5) + 4).toFixed(1)),
      humidity: Number((humBase + Math.cos(x * 0.65) * 6).toFixed(1)),
      latency: Number((latBase + Math.sin(x * 1.15) * (faults.networkFailure ? 9 : 4)).toFixed(1)),
    };
  });
}

export const HarvestRescueIoTView: React.FC<HarvestRescueIoTViewProps> = ({
  faults,
  onToggleFault,
  tempAlertActive,
  truckTempC,
  reroutedFacility,
  onRunSimulation,
  onTakeRescueAction,
  onResetAll,
}) => {
  const [tick, setTick] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 900);
    return () => window.clearInterval(id);
  }, [running]);

  const waveData = buildWave(tick, faults);

  const handleRun = () => {
    setRunning(true);
    onRunSimulation();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Harvest Rescue & IoT Lab
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Inject cold-chain faults, inspect live waveform spikes, and trigger emergency rerouting.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            onResetAll();
          }}
          className="px-4 py-2 rounded-xl bg-white/85 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer self-start sm:self-auto"
        >
          Reset Lab
        </button>
      </div>

      {/* Screen 7: Urgent Harvest Rescue Mode Card */}
      {tempAlertActive ? (
        <div className="glass-card-strong rounded-3xl overflow-hidden border border-red-200 shadow-xl">
          <div className="p-5 sm:p-6 bg-red-50/95 border-b border-red-200 flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#D32F2F] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#B71C1C]">
                Temperature Alert!
              </h2>
              <p className="text-sm font-semibold text-red-800 mt-0.5 tabular-nums">
                Truck temperature is {truckTempC}°C (↑ above safe threshold)
              </p>
            </div>
          </div>

          <div className="relative h-52 sm:h-60 w-full overflow-hidden">
            <img
              src={TRUCK_ALERT_IMG}
              alt="Refrigerated truck on sunlit highway during temperature alert"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-2 text-white">
              <div>
                <div className="text-xs text-amber-200 font-semibold">Harvest Rescue Mode Active</div>
                <div className="font-display font-bold text-lg">
                  TS-09-CC-4821 · 400 kg Mango in Transit
                </div>
              </div>
              <span className="text-xs font-mono bg-red-600/90 px-3 py-1 rounded-full font-bold tabular-nums">
                +{truckTempC - 4}°C Excursion
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 bg-white/95 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#1B5E20] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">Recommended Action</div>
                <div className="font-display font-bold text-slate-900 text-base">
                  Switch to Shamshabad Cold Storage
                </div>
                <div className="text-xs text-slate-500">
                  Bay D3 emergency slot reserved · 18 km (24 mins away)
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onTakeRescueAction}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-bold shadow-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Take Action
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-emerald-200 bg-emerald-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2E7D32] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-[#1B5E20] text-sm">
                {reroutedFacility
                  ? `Rescue Complete · Rerouted to ${reroutedFacility}`
                  : 'Cold-Chain Nominal · No Active Rescue Alerts'}
              </div>
              <div className="text-xs text-emerald-800/80">
                Toggle &ldquo;Temp Spike&rdquo; or press &ldquo;Run Simulation&rdquo; below to test Harvest Rescue Mode.
              </div>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-[#1B5E20] tabular-nums whitespace-nowrap">
            Bay Temp: {truckTempC}°C
          </span>
        </div>
      )}

      {/* Screen 14: MandiPulse IoT Lab */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-slate-900 text-base">Simulations</h2>
            <span className="text-[11px] text-slate-500">Toggle faults</span>
          </div>

          <div className="space-y-2">
            {FAULT_LIST.map((item) => {
              const active = faults[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleFault(item.key)}
                  className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-red-50/80 border-red-300 shadow-xs'
                      : 'bg-white/80 border-slate-200/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.dotColor}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{item.label}</div>
                      <div className="text-[11px] text-slate-500 truncate">{item.desc}</div>
                    </div>
                  </div>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                      active ? 'bg-[#D32F2F]' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        active ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dark Live Waveform Graph */}
        <div className="lg:col-span-8 rounded-2xl bg-slate-950 text-white p-5 flex flex-col justify-between gap-4 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base">Live Graphs</h3>
              <p className="text-[11px] text-slate-400">
                Real-time telemetry oscillation responding to active fault flags
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-400">
              {running ? 'STREAMING' : 'READY'}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={waveData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    fontSize: 11,
                    color: '#F8FAFC',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="temp" name="Temp" stroke="#38BDF8" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="humidity" name="Humidity" stroke="#4ADE80" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="latency" name="Latency" stroke="#C084FC" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={handleRun}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              Run Simulation
              <Play className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
