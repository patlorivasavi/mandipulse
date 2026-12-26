import React, { useState } from 'react';
import {
  TrendingUp,
  Package,
  ShieldCheck,
  MapPin,
  Sun,
  Wind,
  Droplets,
  ArrowRight,
  Plus,
  Tractor,
  Sprout,
} from 'lucide-react';
import { CROPS, CropItem, formatINR, NavTab, UserRole } from '../../data/agriData';
import { CropIllustration } from '../CropIllustration';

const FARM_AERIAL_IMG = '/src/assets/images/farm_aerial_hyderabad_1797935363938.jpg';
const TRACTOR_PREVIEW_IMG = '/src/assets/images/exchange_tractor_mahindra_1798026474189.jpg';

interface DashboardViewProps {
  userName: string;
  role: UserRole;
  selectedCropId: string;
  onSelectCrop: (cropId: string) => void;
  onNavigate: (tab: NavTab) => void;
  activeLotKg: number;
  onAddQuickLot: (crop: CropItem, qty: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userName,
  role,
  selectedCropId,
  onSelectCrop,
  onNavigate,
  activeLotKg,
  onAddQuickLot,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Vegetable' | 'Fruit' | 'Leafy Green'>('All');
  const firstName = userName.split(' ')[0] || 'Vasavi';

  const filteredCrops =
    categoryFilter === 'All' ? CROPS : CROPS.filter((c) => c.category === categoryFilter);

  const canSeeFinancials = role === 'farmer' || role === 'admin';

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Good Morning, {firstName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Let&apos;s make your harvest more profitable today.
          </p>
        </div>
        <button
          onClick={() => onNavigate('optimizer')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-semibold transition-colors shadow-sm self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          Optimize Harvest
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 3 Primary KPI Glass Cards (Screen 2) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#2E7D32] flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {canSeeFinancials ? '₹ 1,24,500' : 'Protected'}
              </span>
              {canSeeFinancials && (
                <span className="text-xs font-bold text-[#2E7D32] tabular-nums">↑ +12%</span>
              )}
            </div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">
              {canSeeFinancials ? 'Potential Profit · This Week' : 'Financials restricted by role'}
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
              {activeLotKg.toLocaleString('en-IN')} kg
            </div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">
              Total Produce · 12 Active Varieties
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#1B5E20] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">98%</span>
              <span className="text-xs font-semibold text-[#2E7D32]">Optimal</span>
            </div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">
              Crop Health · Low Spoilage Risk
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Farm Location Aerial Card + Live Weather Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 glass-card rounded-2xl overflow-hidden relative min-h-[260px] flex flex-col justify-between">
          <img
            src={FARM_AERIAL_IMG}
            alt="Aerial view of farmland in Hyderabad, Telangana"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/30 to-slate-900/20" />

          <div className="relative z-10 p-6 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-200 tracking-wide">Your Farm Location</p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
                Hyderabad, Telangana
              </h2>
              <p className="text-xs text-white/80 mt-1">
                Rajendranagar Agri Cluster · 17.3260° N, 78.3820° E
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
          </div>

          <div className="relative z-10 p-6 pt-0 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-white/90">
              Nearest Best Mandi: <strong className="text-white">Kothapet (24 km)</strong>
            </div>
            <button
              onClick={() => onNavigate('market')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-semibold transition-colors shadow-md cursor-pointer whitespace-nowrap"
            >
              View on Map
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Weather Widget */}
        <div className="lg:col-span-4 glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-base">Live Weather</h2>
              <span className="text-xs text-slate-500">Hyderabad</span>
            </div>

            <div className="flex items-center gap-4 my-6">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                <Sun className="w-9 h-9" />
              </div>
              <div>
                <div className="font-display text-4xl font-extrabold text-slate-900 tabular-nums">
                  32°C
                </div>
                <div className="text-sm font-medium text-slate-600">Clear Sky</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200/70">
            <div className="flex items-center gap-2.5">
              <Droplets className="w-4 h-4 text-sky-600 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Humidity</div>
                <div className="font-display font-bold text-slate-900 text-sm tabular-nums">58%</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Wind className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Wind</div>
                <div className="font-display font-bold text-slate-900 text-sm tabular-nums">12 km/h</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Farmer Spotlights: Crop Care & Soil Lab + KisanLink Exchange */}
      {canSeeFinancials && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-card rounded-2xl p-5 sm:p-6 bg-gradient-to-br from-[#F0FAF2]/95 via-white/95 to-[#E1F3E6]/85 flex flex-col justify-between gap-4 border border-emerald-200/70">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20]">
                <Sprout className="w-4 h-4" />
                <span>Crop Care &amp; Soil Lab</span>
              </div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                Upload crop or soil photos for complete seed-to-sale care
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Get exact sowing dates, fertilizers, pest protection, watering schedules, harvest cut timing, and best mandi selling strategy in English, Telugu, or Hindi.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('cropcare')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Crop &amp; Soil Lab
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="glass-card rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
            <div className="sm:col-span-5 relative min-h-[150px] overflow-hidden">
              <img
                src={TRACTOR_PREVIEW_IMG}
                alt="Tractor available for farmer-to-farmer sharing"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-3 bg-gradient-to-br from-white/95 to-[#E8F5E9]/70">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20]">
                  <Tractor className="w-4 h-4" />
                  <span>KisanLink Exchange</span>
                </div>
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  Share or rent tractors &amp; farm tools nearby
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Connect directly with farmers in Chevella, Moinabad &amp; Rajendranagar.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('exchange')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Open Exchange
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expanded Vegetable & Fruit Harvest Desk (12 Telangana Produce Items) */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-lg">
              Live Harvest Board · 12 Telangana Crops
            </h2>
            <p className="text-xs text-slate-500">
              Select any vegetable or fruit to inspect live mandi rates and run optimization.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl self-start sm:self-auto">
            {(['All', 'Vegetable', 'Fruit', 'Leafy Green'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-white text-[#1B5E20] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredCrops.map((crop) => {
            const isSelected = crop.id === selectedCropId;
            return (
              <div
                key={crop.id}
                onClick={() => onSelectCrop(crop.id)}
                className={`rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-emerald-50/80 border-[#2E7D32] shadow-sm'
                    : 'bg-white/75 border-slate-200/70 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CropIllustration cropId={crop.id} size={42} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-slate-900 text-sm truncate">
                        {crop.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {crop.category} · {crop.teluguName}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-slate-200/60">
                  <div>
                    <div className="text-[11px] text-slate-500">Best Rate</div>
                    <div className="font-display font-extrabold text-slate-900 text-base tabular-nums">
                      {canSeeFinancials ? formatINR(crop.basePricePerKg) + '/kg' : crop.idealTempC}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {canSeeFinancials && (
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          crop.trendPct >= 0 ? 'text-[#2E7D32]' : 'text-[#D32F2F]'
                        }`}
                      >
                        {crop.trendPct >= 0 ? `+${crop.trendPct}%` : `${crop.trendPct}%`}
                      </span>
                    )}
                    <button
                      type="button"
                      title={`Log +100 kg ${crop.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddQuickLot(crop, 100);
                      }}
                      className="w-7 h-7 rounded-lg bg-[#1B5E20]/10 hover:bg-[#1B5E20] text-[#1B5E20] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
