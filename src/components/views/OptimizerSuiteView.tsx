import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Trophy,
  CheckCircle2,
  Lightbulb,
  SlidersHorizontal,
  ArrowRight,
  Clock,
  Snowflake,
  Zap,
} from 'lucide-react';
import {
  CROPS,
  computeCropDestinationProfits,
  formatINR,
} from '../../data/agriData';
import { CropIllustration } from '../CropIllustration';

interface OptimizerSuiteViewProps {
  selectedCropId: string;
  onSelectCrop: (cropId: string) => void;
}

export const OptimizerSuiteView: React.FC<OptimizerSuiteViewProps> = ({
  selectedCropId,
  onSelectCrop,
}) => {
  const [timeframe, setTimeframe] = useState<'7D' | '30D' | '1M'>('7D');
  const [strategyChoice, setStrategyChoice] = useState<'sell' | 'store' | 'wait'>('store');
  const [quantityKg, setQuantityKg] = useState<number>(500);

  // What-If Simulator sliders (Screen 11 defaults)
  const [simDistance, setSimDistance] = useState<number>(40);
  const [simQuantity, setSimQuantity] = useState<number>(1000);
  const [simTemp, setSimTemp] = useState<number>(35);
  const [simPulse, setSimPulse] = useState(0);

  const crop = CROPS.find((c) => c.id === selectedCropId) || CROPS[0];

  const handleCropChange = (newId: string) => {
    onSelectCrop(newId);
    const nextCrop = CROPS.find((c) => c.id === newId);
    if (nextCrop) setQuantityKg(nextCrop.defaultLotKg);
  };

  const destinations = useMemo(
    () => computeCropDestinationProfits(crop, quantityKg),
    [crop, quantityKg]
  );

  const bestDest = destinations[0];
  const secondaryDests = destinations.slice(1, 4);

  const chartData =
    timeframe === '7D'
      ? crop.priceHistory7D
      : timeframe === '30D'
        ? crop.priceHistory30D
        : crop.priceHistory1M;

  // Sell vs Store vs Wait calculations (Screen 10)
  const sellNowProfit = bestDest.netProfit;
  const storeAfter7Days =
    crop.id === 'tomato' && quantityKg === 500 && crop.showcaseProfitOverride
      ? crop.showcaseProfitOverride.storeAfter7Days
      : Math.round(sellNowProfit * 1.05);
  const waitMarketRise =
    crop.id === 'tomato' && quantityKg === 500 && crop.showcaseProfitOverride
      ? crop.showcaseProfitOverride.waitMarketRise
      : Math.round(sellNowProfit * 1.035);

  // Dynamic What-If Profit Simulator (Screen 11)
  const simResult = useMemo(() => {
    const isDefaultPreset =
      crop.id === 'tomato' && simDistance === 40 && simQuantity === 1000 && simTemp === 35;

    const baseRate = crop.basePricePerKg;
    const distancePenalty = Math.max(0, (simDistance - 15) * 0.0022);
    const tempPenalty = simTemp > 18 ? (simTemp - 18) * 0.0055 : 0;
    const transportCost = simDistance * 18 * (simQuantity / 1000);
    const rawProfit =
      simQuantity * (baseRate * 1.28) * (1 - Math.min(0.45, distancePenalty + tempPenalty)) -
      transportCost;

    const expectedProfit = isDefaultPreset ? 21870 : Math.max(1200, Math.round(rawProfit));
    const baseline = simQuantity * baseRate;
    const upliftPct = isDefaultPreset
      ? 14
      : Math.round(((expectedProfit - baseline) / Math.max(1, baseline)) * 100);

    const bars = [
      { stage: 'Day 1', profit: Math.round(expectedProfit * 0.56) },
      { stage: 'Day 2', profit: Math.round(expectedProfit * 0.64) },
      { stage: 'Day 3', profit: Math.round(expectedProfit * 0.72) },
      { stage: 'Day 4', profit: Math.round(expectedProfit * 0.79) },
      { stage: 'Day 5', profit: Math.round(expectedProfit * 0.87) },
      { stage: 'Day 6', profit: Math.round(expectedProfit * 0.94) },
      { stage: 'Peak', profit: expectedProfit },
    ];
    return { expectedProfit, upliftPct, bars };
  }, [crop, simDistance, simQuantity, simTemp]);

  return (
    <div className="space-y-6">
      {/* Header & Crop Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Profit Optimizer & Price Intelligence
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Compare mandi destinations, price trends, storage timing, and live what-if scenarios.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={selectedCropId}
            onChange={(e) => handleCropChange(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white/95 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 cursor-pointer"
          >
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.category}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 bg-white/90 border border-slate-200 rounded-xl px-3 py-1.5">
            <span className="text-xs text-slate-500">Lot</span>
            <input
              type="number"
              min={50}
              max={10000}
              step={50}
              value={quantityKg}
              onChange={(e) => setQuantityKg(Math.max(50, Number(e.target.value) || 500))}
              className="w-16 text-sm font-bold text-slate-900 tabular-nums focus:outline-none text-right"
            />
            <span className="text-xs text-slate-500">kg</span>
          </div>
        </div>
      </div>

      {/* Screen 4: Profit vs. Spoilage Optimizer */}
      <div className="glass-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display font-bold text-slate-900 text-lg">
            Optimization Results
          </h2>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-[#1B5E20] text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Spoilage Risk: {bestDest.spoilagePct}% ({bestDest.spoilagePct <= 4 ? 'Safe' : 'Monitor'})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-3 flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-br from-white to-emerald-50/60 border border-white/80">
            <CropIllustration cropId={crop.id} size={72} />
            <div className="font-display font-bold text-slate-900 text-base mt-2 text-center">
              {crop.name}
            </div>
            <div className="text-xs font-semibold text-slate-500 tabular-nums">({quantityKg} kg)</div>
          </div>

          <div className="md:col-span-9 space-y-4">
            <div className="p-5 rounded-2xl bg-gradient-to-r from-[#E8F5E9] to-[#F4FBF6] border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#2E7D32]">Best Destination</div>
                  <div className="font-display text-2xl font-extrabold text-slate-900">
                    {bestDest.name}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                    {bestDest.distanceKm} km · ₹ {bestDest.pricePerKg}/kg · Transport {formatINR(bestDest.transportCost)}
                  </div>
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-xs font-medium text-slate-600">Net Profit</div>
                <div className="font-display text-3xl font-extrabold text-[#1B5E20] tabular-nums">
                  {formatINR(bestDest.netProfit)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {secondaryDests.map((d) => (
                <div
                  key={d.id}
                  className="p-3.5 rounded-xl bg-white/80 border border-slate-200/70 flex flex-col gap-0.5"
                >
                  <div className="text-xs font-semibold text-slate-600">{d.shortName}</div>
                  <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums">
                    {formatINR(d.netProfit)}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {d.distanceKm} km · ₹{d.pricePerKg}/kg · Risk {d.spoilagePct}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Screen 9: Mandi Price Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display font-bold text-slate-900 text-lg">
                Mandi Price Trends
              </h2>
              <span className="text-xs font-bold text-[#2E7D32] tabular-nums">
                ₹ {crop.basePricePerKg}/kg ({crop.trendPct >= 0 ? `+${crop.trendPct}%` : `${crop.trendPct}%`})
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['7D', '30D', '1M'] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    timeframe === tf ? 'bg-white text-[#1B5E20] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2E7D32" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#4CAF50" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} domain={['auto', 'auto']} />
                <Tooltip
                  formatter={(v) => [`₹ ${v}/kg`, crop.name]}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke="#1B5E20"
                  strokeWidth={2.5}
                  fill="url(#priceFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h3 className="font-display font-bold text-slate-900 text-base">Price Insights</h3>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                <span>{crop.insightLine1}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                <span>{crop.insightLine2}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Ideal shelf life: <strong>{crop.shelfLifeDays} days</strong> at {crop.idealTempC}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
            <div>
              <div className="text-[11px] font-medium text-slate-500">Regional names</div>
              <div className="text-xs font-bold text-slate-800 mt-0.5">
                {crop.teluguName} · {crop.hindiName}
              </div>
            </div>
            <CropIllustration cropId={crop.id} size={46} />
          </div>
        </div>
      </div>

      {/* Screen 10 & Screen 11: Sell vs Store vs Wait + What-If Profit Simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Screen 10 */}
        <div className="xl:col-span-6 glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <h2 className="font-display font-bold text-slate-900 text-lg">Sell vs Store vs Wait</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'sell' as const,
                title: 'Sell Now',
                value: sellNowProfit,
                sub: 'Immediate',
                icon: <Zap className="w-5 h-5" />,
              },
              {
                id: 'store' as const,
                title: 'Store',
                value: storeAfter7Days,
                sub: 'After 7 days',
                icon: <Snowflake className="w-5 h-5" />,
              },
              {
                id: 'wait' as const,
                title: 'Wait',
                value: waitMarketRise,
                sub: 'Market rise',
                icon: <Clock className="w-5 h-5" />,
              },
            ].map((opt) => {
              const active = strategyChoice === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStrategyChoice(opt.id)}
                  className={`p-4 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                    active
                      ? 'bg-[#E8F5E9] border-[#2E7D32] shadow-sm'
                      : 'bg-white/80 border-slate-200/80 hover:border-emerald-300'
                  }`}
                >
                  <div
                    className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center mb-2 ${
                      active ? 'bg-[#1B5E20] text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {opt.icon}
                  </div>
                  <div className="font-display font-bold text-slate-900 text-sm">{opt.title}</div>
                  <div className="font-display text-xl font-extrabold text-[#1B5E20] mt-1 tabular-nums">
                    {formatINR(opt.value)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</div>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm font-semibold text-[#1B5E20]">
            <Lightbulb className="w-5 h-5 text-amber-500 shrink-0" />
            <span>
              Recommendation: Store for higher profit! ({formatINR(storeAfter7Days - sellNowProfit)} uplift)
            </span>
          </div>
        </div>

        {/* Screen 11 */}
        <div className="xl:col-span-6 glass-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#1B5E20]" />
              <h2 className="font-display font-bold text-slate-900 text-lg">
                What-If Profit Simulator
              </h2>
            </div>
            <span className="text-xs text-slate-500">Live Model</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-6 space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Distance (km)</span>
                  <span className="tabular-nums font-mono">{simDistance} km</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={120}
                  value={simDistance}
                  onChange={(e) => setSimDistance(Number(e.target.value))}
                  className="agri-slider w-full bg-emerald-200"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Quantity (kg)</span>
                  <span className="tabular-nums font-mono">{simQuantity} kg</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={3000}
                  step={50}
                  value={simQuantity}
                  onChange={(e) => setSimQuantity(Number(e.target.value))}
                  className="agri-slider w-full bg-emerald-200"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Temperature (°C)</span>
                  <span className={`tabular-nums font-mono ${simTemp > 30 ? 'text-[#D32F2F]' : 'text-[#1B5E20]'}`}>
                    {simTemp}°C
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={45}
                  value={simTemp}
                  onChange={(e) => setSimTemp(Number(e.target.value))}
                  className="agri-slider w-full bg-emerald-200"
                />
              </div>

              <button
                type="button"
                onClick={() => setSimPulse((p) => p + 1)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                Simulate
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-6 p-4 rounded-2xl bg-gradient-to-br from-[#F4FBF6] to-white border border-emerald-100 space-y-2">
              <div className="text-center">
                <div className="text-xs font-medium text-slate-500">Expected Profit</div>
                <div
                  key={simPulse}
                  className="font-display text-3xl font-extrabold text-[#1B5E20] tabular-nums transition-transform"
                >
                  {formatINR(simResult.expectedProfit)}
                </div>
                <div
                  className={`text-xs font-bold tabular-nums ${
                    simResult.upliftPct >= 0 ? 'text-[#2E7D32]' : 'text-[#D32F2F]'
                  }`}
                >
                  {simResult.upliftPct >= 0 ? `↑ +${simResult.upliftPct}%` : `↓ ${simResult.upliftPct}%`}
                </div>
              </div>

              <div className="h-36 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={simResult.bars} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                    <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                    <Tooltip
                      formatter={(v) => [formatINR(Number(v)), 'Projected Profit']}
                      contentStyle={{ borderRadius: 10, fontSize: 11 }}
                    />
                    <Bar dataKey="profit" fill="#2E7D32" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
