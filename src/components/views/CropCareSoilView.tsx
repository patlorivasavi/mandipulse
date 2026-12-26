import React, { useEffect, useRef, useState } from 'react';
import {
  Sprout,
  Upload,
  X,
  Droplets,
  ShieldAlert,
  FlaskConical,
  Scissors,
  Store,
  CalendarCheck,
  CheckCircle2,
  Bookmark,
  Trash2,
  Loader2,
  AlertCircle,
  MapPin,
  ArrowRight,
  Camera,
  Layers,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, formatFriendlyDbError } from '../../firebase';
import { CROPS, FARM_SEASONS, NavTab, SOIL_TYPES, UserRole } from '../../data/agriData';

export interface CropCarePlanData {
  detectedCrop: string;
  cropHealthStatus: string;
  healthSummary: string;
  detectedSoilType: string;
  soilAssessment: {
    phRange: string;
    drainage: string;
    preparationSteps: string[];
  };
  sowingGuidance: {
    bestWindow: string;
    seedRatePerAcre: string;
    spacing: string;
    germinationDays: string;
    method: string;
  };
  fertilizerPlan: Array<{
    stage: string;
    timing: string;
    fertilizer: string;
    dosagePerAcre: string;
    method: string;
  }>;
  pesticideAndProtection: Array<{
    issue: string;
    type: string;
    product: string;
    dosage: string;
    timing: string;
    safetyNote: string;
  }>;
  wateringSchedule: {
    dailyOrCycle: string;
    litersOrDepth: string;
    criticalStages: string[];
    methodTip: string;
  };
  harvestAndCut: {
    daysToHarvest: string;
    maturitySigns: string[];
    bestCutTime: string;
    postHarvestCare: string[];
  };
  sellingGuidance: {
    bestMandi: string;
    bestTiming: string;
    storageAdvice: string;
    estimatedPriceRange: string;
    profitTips: string[];
  };
  weeklyCareChecklist: Array<{
    week: string;
    focus: string;
    action: string;
  }>;
}

interface SavedPlanRecord {
  id: string;
  cropName: string;
  soilType: string;
  healthStatus: string;
  season: string;
  acreage: number;
  bestMandi: string;
  daysToHarvest: string;
  language: 'English' | 'Telugu' | 'Hindi';
  usedCropImage: boolean;
  usedSoilImage: boolean;
  plan: CropCarePlanData;
  isPersisted: boolean;
  savedAtLabel: string;
}

interface UploadedImage {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string; // raw base64 without prefix
  name: string;
}

interface CropCareSoilViewProps {
  role: UserRole;
  selectedCropId: string;
  onNavigate: (tab: NavTab) => void;
}

type PlanSection =
  | 'overview'
  | 'sowing'
  | 'fertilizer'
  | 'pesticides'
  | 'watering'
  | 'harvest'
  | 'selling'
  | 'checklist';

const SECTION_TABS: Array<{ id: PlanSection; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Soil & Health', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'sowing', label: 'When to Sow', icon: <Sprout className="w-3.5 h-3.5" /> },
  { id: 'fertilizer', label: 'Fertilizers', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  { id: 'pesticides', label: 'Pest Protection', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
  { id: 'watering', label: 'Watering', icon: <Droplets className="w-3.5 h-3.5" /> },
  { id: 'harvest', label: 'When to Cut', icon: <Scissors className="w-3.5 h-3.5" /> },
  { id: 'selling', label: 'When to Sell', icon: <Store className="w-3.5 h-3.5" /> },
  { id: 'checklist', label: 'Care Timeline', icon: <CalendarCheck className="w-3.5 h-3.5" /> },
];

async function compressImageFile(file: File): Promise<UploadedImage> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP photo.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick a photo under 12 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const maxSide = 1024;
        let width = img.naturalWidth;
        let height = img.naturalHeight;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser image processing unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
        resolve({
          dataUrl,
          mimeType: 'image/jpeg',
          data: base64,
          name: file.name,
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export const CropCareSoilView: React.FC<CropCareSoilViewProps> = ({
  role,
  selectedCropId,
  onNavigate,
}) => {
  const defaultCrop = CROPS.find((c) => c.id === selectedCropId)?.name || 'Tomato';

  const [cropName, setCropName] = useState(defaultCrop);
  const [soilType, setSoilType] = useState<string>(SOIL_TYPES[0].id);
  const [season, setSeason] = useState<string>(FARM_SEASONS[0]);
  const [acreage, setAcreage] = useState<string>('2');
  const [location, setLocation] = useState('Rajendranagar, Hyderabad');
  const [language, setLanguage] = useState<'English' | 'Telugu' | 'Hindi'>('English');

  const [cropImage, setCropImage] = useState<UploadedImage | null>(null);
  const [soilImage, setSoilImage] = useState<UploadedImage | null>(null);
  const cropInputRef = useRef<HTMLInputElement | null>(null);
  const soilInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [activePlan, setActivePlan] = useState<CropCarePlanData | null>(null);
  const [activeMeta, setActiveMeta] = useState<{
    season: string;
    acreage: number;
    language: 'English' | 'Telugu' | 'Hindi';
    usedCropImage: boolean;
    usedSoilImage: boolean;
  } | null>(null);
  const [activeSection, setActiveSection] = useState<PlanSection>('overview');
  const [checkedWeeks, setCheckedWeeks] = useState<Record<string, boolean>>({});

  const [saving, setSaving] = useState(false);
  const [savedPlans, setSavedPlans] = useState<SavedPlanRecord[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const canUse = role === 'farmer' || role === 'admin';

  // Load saved plans scoped strictly to the signed-in farmer/admin
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid || !canUse) return;
    let active = true;
    const loadSaved = async () => {
      setLoadingSaved(true);
      try {
        const q = query(
          collection(db, 'cropCarePlans'),
          where('ownerId', '==', uid),
          limit(15)
        );
        const snap = await getDocs(q);
        if (!active) return;
        const rows: SavedPlanRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          try {
            const parsed = JSON.parse(String(d.planJson || '{}')) as CropCarePlanData;
            if (!parsed.detectedCrop) return;
            rows.push({
              id: String(d.id || docSnap.id),
              cropName: String(d.cropName || parsed.detectedCrop),
              soilType: String(d.soilType || parsed.detectedSoilType),
              healthStatus: String(d.healthStatus || parsed.cropHealthStatus),
              season: String(d.season || 'Current Season'),
              acreage: Number(d.acreage) || 1,
              bestMandi: String(d.bestMandi || parsed.sellingGuidance?.bestMandi || ''),
              daysToHarvest: String(d.daysToHarvest || parsed.harvestAndCut?.daysToHarvest || ''),
              language: (d.language as 'English' | 'Telugu' | 'Hindi') || 'English',
              usedCropImage: Boolean(d.usedCropImage),
              usedSoilImage: Boolean(d.usedSoilImage),
              plan: parsed,
              isPersisted: true,
              savedAtLabel: 'Saved in account',
            });
          } catch {
            // Skip malformed historical entry gracefully
          }
        });
        setSavedPlans(rows);
      } catch {
        // Keep silent if user is previewing or lacks role document
      } finally {
        if (active) setLoadingSaved(false);
      }
    };
    loadSaved();
    return () => {
      active = false;
    };
  }, [canUse]);

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 4000);
  };

  const handleImagePick = async (
    event: React.ChangeEvent<HTMLInputElement>,
    kind: 'crop' | 'soil'
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setErrorMsg('');
    try {
      const processed = await compressImageFile(file);
      if (kind === 'crop') {
        setCropImage(processed);
      } else {
        setSoilImage(processed);
        if (soilType === SOIL_TYPES[0].id) {
          setSoilType('Detect from Soil Photo');
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (!cropName.trim() && !cropImage) {
      setErrorMsg('Please enter or select a crop name, or upload a photo of your crop.');
      return;
    }

    const numericAcreage = Math.max(0.25, Math.min(500, Number(acreage) || 1));

    setLoading(true);
    try {
      const res = await fetch('/api/crop-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropName: cropName.trim(),
          soilType,
          season,
          acreage: numericAcreage,
          location: location.trim() || 'Hyderabad, Telangana',
          language,
          cropImage: cropImage
            ? { mimeType: cropImage.mimeType, data: cropImage.data }
            : undefined,
          soilImage: soilImage
            ? { mimeType: soilImage.mimeType, data: soilImage.data }
            : undefined,
        }),
      });

      const payload = (await res.json()) as {
        plan?: CropCarePlanData;
        error?: string;
        usedCropImage?: boolean;
        usedSoilImage?: boolean;
      };

      if (!res.ok || !payload.plan) {
        setErrorMsg(payload.error || 'Could not generate your crop care plan. Please try again.');
        return;
      }

      setActivePlan(payload.plan);
      setActiveMeta({
        season,
        acreage: numericAcreage,
        language,
        usedCropImage: Boolean(payload.usedCropImage),
        usedSoilImage: Boolean(payload.usedSoilImage),
      });
      setCheckedWeeks({});
      setActiveSection('overview');
      showNotice(`Complete seed-to-sale plan ready for ${payload.plan.detectedCrop}.`);
    } catch {
      setErrorMsg('Could not reach the MandiPulse advisor service. Please check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePlan = async () => {
    if (!activePlan || !activeMeta) return;
    setSaving(true);
    setErrorMsg('');

    const planId = `plan_${Date.now()}`;
    const localRecord: SavedPlanRecord = {
      id: planId,
      cropName: activePlan.detectedCrop.slice(0, 80),
      soilType: activePlan.detectedSoilType.slice(0, 80),
      healthStatus: activePlan.cropHealthStatus.slice(0, 60),
      season: activeMeta.season.slice(0, 50),
      acreage: activeMeta.acreage,
      bestMandi: activePlan.sellingGuidance.bestMandi.slice(0, 120),
      daysToHarvest: activePlan.harvestAndCut.daysToHarvest.slice(0, 80),
      language: activeMeta.language,
      usedCropImage: activeMeta.usedCropImage,
      usedSoilImage: activeMeta.usedSoilImage,
      plan: activePlan,
      isPersisted: false,
      savedAtLabel: 'Saved for this session',
    };

    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        const planJson = JSON.stringify(activePlan);
        if (planJson.length > 23500) {
          setErrorMsg('This plan is slightly too detailed to save automatically.');
          setSaving(false);
          return;
        }
        await setDoc(doc(db, 'cropCarePlans', planId), {
          id: planId,
          ownerId: uid,
          cropName: localRecord.cropName,
          soilType: localRecord.soilType,
          healthStatus: localRecord.healthStatus,
          season: localRecord.season,
          acreage: localRecord.acreage,
          bestMandi: localRecord.bestMandi,
          daysToHarvest: localRecord.daysToHarvest,
          language: localRecord.language,
          usedCropImage: localRecord.usedCropImage,
          usedSoilImage: localRecord.usedSoilImage,
          planJson,
          createdAt: serverTimestamp(),
        });
        localRecord.isPersisted = true;
        localRecord.savedAtLabel = 'Saved in account';
        setSavedPlans((prev) => [localRecord, ...prev]);
        showNotice('Crop & soil plan saved to your account.');
      } catch (err) {
        setSavedPlans((prev) => [localRecord, ...prev]);
        showNotice(`Kept locally for now — ${formatFriendlyDbError(err)}`);
      }
    } else {
      setSavedPlans((prev) => [localRecord, ...prev]);
      showNotice('Saved for this preview session. Sign in as a Farmer to keep plans permanently.');
    }

    setSaving(false);
  };

  const handleDeleteSaved = async (item: SavedPlanRecord) => {
    setSavedPlans((prev) => prev.filter((p) => p.id !== item.id));
    if (item.isPersisted && auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'cropCarePlans', item.id));
        showNotice('Saved plan removed.');
      } catch (err) {
        showNotice(formatFriendlyDbError(err));
      }
    }
  };

  const handleLoadSaved = (item: SavedPlanRecord) => {
    setActivePlan(item.plan);
    setActiveMeta({
      season: item.season,
      acreage: item.acreage,
      language: item.language,
      usedCropImage: item.usedCropImage,
      usedSoilImage: item.usedSoilImage,
    });
    setActiveSection('overview');
    setCheckedWeeks({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const healthTone = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('healthy') || s.includes('good') || s.includes('optimal') || s.includes('ఆరోగ్య') || s.includes('स्वस्थ')) {
      return 'bg-emerald-50 border-emerald-200 text-[#1B5E20]';
    }
    if (s.includes('severe') || s.includes('critical') || s.includes('disease') || s.includes('తెగులు') || s.includes('गंभीर')) {
      return 'bg-red-50 border-red-200 text-[#D32F2F]';
    }
    return 'bg-amber-50 border-amber-200 text-amber-800';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card-strong rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-white/95 via-[#F1F9F3]/90 to-[#DFF1E5]/85">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B5E20]">
              <Sprout className="w-4 h-4" />
              <span>Crop Care & Soil Lab</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">Seed-to-Sale Guidance</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Complete Crop & Soil Doctor
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Upload a photo of your crop and soil — or simply choose them below — to get exact sowing dates, fertilizers, pest protection, watering schedules, harvest timing, and best mandi selling strategy.
            </p>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center gap-1 p-1 bg-white/90 border border-slate-200/80 rounded-xl self-start lg:self-auto shrink-0 shadow-xs">
            {(['English', 'Telugu', 'Hindi'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  language === lang
                    ? 'bg-[#1B5E20] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'Telugu' ? 'తెలుగు' : lang === 'Hindi' ? 'हिन्दी' : 'English'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Input Form Card */}
      <form onSubmit={handleGenerate} className="glass-card rounded-3xl p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Column 1: Crop Details + Photo */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#1B5E20] flex items-center justify-center shrink-0">
                <Sprout className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  1. Your Crop
                </h2>
                <p className="text-xs text-slate-500">Pick a crop, type any name, or upload a photo</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g., Tomato, Cotton, Paddy, Mango, Chilli..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
              />
              <div className="flex flex-wrap gap-1.5">
                {['Tomato', 'Green Chilli', 'Mango (Banganapalli)', 'Onion', 'Potato', 'Okra (Bhindi)', 'Cotton', 'Paddy'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCropName(c)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      cropName.toLowerCase() === c.toLowerCase()
                        ? 'bg-[#1B5E20] text-white'
                        : 'bg-emerald-50/90 text-[#1B5E20] hover:bg-emerald-100'
                    }`}
                  >
                    {c.split(' (')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Crop Photo Upload Dropzone */}
            <input
              ref={cropInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImagePick(e, 'crop')}
              className="hidden"
            />
            {cropImage ? (
              <div className="relative rounded-2xl overflow-hidden border border-emerald-200 bg-white h-40">
                <img
                  src={cropImage.dataUrl}
                  alt="Uploaded crop preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
                  <span className="text-xs font-semibold truncate">{cropImage.name}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cropInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg bg-white/25 backdrop-blur-sm text-[11px] font-semibold hover:bg-white/35 cursor-pointer"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropImage(null)}
                      className="p-1.5 rounded-lg bg-red-600/85 hover:bg-red-600 text-white cursor-pointer"
                      aria-label="Remove crop photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => cropInputRef.current?.click()}
                className="w-full h-36 rounded-2xl border-2 border-dashed border-emerald-300/90 bg-emerald-50/40 hover:bg-emerald-50/80 transition-colors flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-white shadow-xs text-[#1B5E20] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-slate-800">
                  Upload Crop / Leaf Photo (Optional)
                </div>
                <div className="text-[11px] text-slate-500">
                  Clear daylight photo helps spot pests, leaf spots, or nutrient deficiency
                </div>
              </button>
            )}
          </div>

          {/* Column 2: Soil Type + Photo */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  2. Your Soil Type
                </h2>
                <p className="text-xs text-slate-500">Select soil type or upload a soil sample photo</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 cursor-pointer"
                aria-label="Soil Type"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.local})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 px-1">
                {SOIL_TYPES.find((s) => s.id === soilType)?.note || 'Select your closest soil texture for tailored nutrient & water plans.'}
              </p>
            </div>

            {/* Soil Photo Upload Dropzone */}
            <input
              ref={soilInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImagePick(e, 'soil')}
              className="hidden"
            />
            {soilImage ? (
              <div className="relative rounded-2xl overflow-hidden border border-amber-200 bg-white h-40">
                <img
                  src={soilImage.dataUrl}
                  alt="Uploaded soil preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
                  <span className="text-xs font-semibold truncate">{soilImage.name}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => soilInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg bg-white/25 backdrop-blur-sm text-[11px] font-semibold hover:bg-white/35 cursor-pointer"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => setSoilImage(null)}
                      className="p-1.5 rounded-lg bg-red-600/85 hover:bg-red-600 text-white cursor-pointer"
                      aria-label="Remove soil photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => soilInputRef.current?.click()}
                className="w-full h-36 rounded-2xl border-2 border-dashed border-amber-300/90 bg-amber-50/40 hover:bg-amber-50/80 transition-colors flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-white shadow-xs text-amber-800 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-slate-800">
                  Upload Soil Photo (Optional)
                </div>
                <div className="text-[11px] text-slate-500">
                  Hold a handful of slightly damp soil in daylight for best assessment
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Acreage, Season, Location Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200/70">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Farm Area (Acres)
            </label>
            <input
              type="number"
              step="0.25"
              min="0.25"
              max="500"
              value={acreage}
              onChange={(e) => setAcreage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Season
            </label>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
            >
              {FARM_SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Village / District
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30"
              />
            </div>
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Generates complete sowing, fertilizer, pesticide, watering, harvest, and mandi selling plan in{' '}
            <strong className="text-slate-700">{language}</strong>.
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-bold shadow-md transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Crop & Soil...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Complete Crop & Soil Plan
              </>
            )}
          </button>
        </div>
      </form>

      {/* Errors / Success */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-[#D32F2F]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm font-semibold text-[#1B5E20]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="glass-card rounded-3xl p-8 space-y-4 animate-pulse">
          <div className="h-6 bg-emerald-100 rounded-lg w-1/3" />
          <div className="h-4 bg-slate-200/80 rounded-lg w-2/3" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
            <div className="h-24 bg-slate-100 rounded-2xl" />
            <div className="h-24 bg-slate-100 rounded-2xl" />
            <div className="h-24 bg-slate-100 rounded-2xl" />
          </div>
        </div>
      )}

      {/* Complete Seed-to-Sale Plan Output */}
      {activePlan && !loading && (
        <div className="glass-card-strong rounded-3xl overflow-hidden">
          {/* Plan Summary Header */}
          <div className="p-6 bg-gradient-to-r from-[#1B5E20] to-[#2E7D32] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-100">
                <span>{activePlan.detectedSoilType}</span>
                <span aria-hidden="true">·</span>
                <span>{activeMeta?.acreage} acre(s)</span>
                <span aria-hidden="true">·</span>
                <span>{activeMeta?.season}</span>
                {(activeMeta?.usedCropImage || activeMeta?.usedSoilImage) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Photo analyzed
                      {activeMeta.usedCropImage && activeMeta.usedSoilImage
                        ? ' (Crop + Soil)'
                        : activeMeta.usedCropImage
                          ? ' (Crop)'
                          : ' (Soil)'}
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                {activePlan.detectedCrop}
              </h2>
              <p className="text-sm text-emerald-50 max-w-2xl leading-relaxed">
                {activePlan.healthSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <span
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold ${healthTone(activePlan.cropHealthStatus)}`}
              >
                {activePlan.cropHealthStatus}
              </span>
              <button
                type="button"
                onClick={handleSavePlan}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#1B5E20] hover:bg-emerald-50 text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <Bookmark className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-slate-200/70 bg-white/70 flex flex-wrap gap-1.5">
            {SECTION_TABS.map((tab) => {
              const isSelected = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#1B5E20] text-white shadow-xs'
                      : 'bg-slate-100/80 text-slate-700 hover:bg-emerald-50 hover:text-[#1B5E20]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Section Content */}
          <div className="p-6">
            {activeSection === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70">
                    <div className="text-xs font-semibold text-amber-800">Ideal Soil pH</div>
                    <div className="font-display text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {activePlan.soilAssessment.phRange}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70">
                    <div className="text-xs font-semibold text-sky-800">Drainage Profile</div>
                    <div className="font-display text-base font-bold text-slate-900 mt-1">
                      {activePlan.soilAssessment.drainage}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/70">
                    <div className="text-xs font-semibold text-[#1B5E20]">Days to Harvest</div>
                    <div className="font-display text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {activePlan.harvestAndCut.daysToHarvest}
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white/90 border border-slate-200/70 space-y-3">
                  <h3 className="font-display font-bold text-slate-900 text-base">
                    Soil Preparation Steps
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {activePlan.soilAssessment.preparationSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-[#1B5E20] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Quick Snapshot Strip across all lifecycle phases */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveSection('sowing')}
                    className="p-4 rounded-2xl bg-white/85 border border-slate-200/70 hover:border-[#2E7D32] text-left transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-[#1B5E20]">Best Sowing Window</div>
                    <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-2">
                      {activePlan.sowingGuidance.bestWindow}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('watering')}
                    className="p-4 rounded-2xl bg-white/85 border border-slate-200/70 hover:border-sky-500 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-sky-700">Watering Cycle</div>
                    <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-2">
                      {activePlan.wateringSchedule.dailyOrCycle}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('harvest')}
                    className="p-4 rounded-2xl bg-white/85 border border-slate-200/70 hover:border-amber-500 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-amber-700">Best Cut Time</div>
                    <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-2">
                      {activePlan.harvestAndCut.bestCutTime}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('selling')}
                    className="p-4 rounded-2xl bg-white/85 border border-slate-200/70 hover:border-[#1B5E20] text-left transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-[#1B5E20]">Target Mandi & Rate</div>
                    <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-2">
                      {activePlan.sellingGuidance.bestMandi} ({activePlan.sellingGuidance.estimatedPriceRange})
                    </div>
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'sowing' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 space-y-1">
                  <div className="text-xs font-semibold text-[#1B5E20]">Best Sowing Window</div>
                  <div className="font-display text-lg font-extrabold text-slate-900">
                    {activePlan.sowingGuidance.bestWindow}
                  </div>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-1">
                  <div className="text-xs font-semibold text-slate-500">Seed Rate per Acre</div>
                  <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums">
                    {activePlan.sowingGuidance.seedRatePerAcre}
                  </div>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-1">
                  <div className="text-xs font-semibold text-slate-500">Row & Plant Spacing</div>
                  <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums">
                    {activePlan.sowingGuidance.spacing}
                  </div>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-1">
                  <div className="text-xs font-semibold text-slate-500">Germination Time</div>
                  <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums">
                    {activePlan.sowingGuidance.germinationDays}
                  </div>
                </div>
                <div className="md:col-span-2 p-5 rounded-2xl bg-white border border-slate-200/70 space-y-1.5">
                  <div className="text-xs font-semibold text-[#1B5E20]">Recommended Sowing Method</div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activePlan.sowingGuidance.method}
                  </p>
                </div>
              </div>
            )}

            {activeSection === 'fertilizer' && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Growth Stage</th>
                      <th className="py-3 pr-4 font-semibold">Timing</th>
                      <th className="py-3 pr-4 font-semibold">Fertilizer / Nutrient</th>
                      <th className="py-3 pr-4 font-semibold">Dosage / Acre</th>
                      <th className="py-3 font-semibold">Application</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activePlan.fertilizerPlan.map((row, i) => (
                      <tr key={i} className="border-b border-slate-100 last:border-0 align-top">
                        <td className="py-3.5 pr-4 font-bold text-[#1B5E20]">{row.stage}</td>
                        <td className="py-3.5 pr-4 text-slate-600 whitespace-nowrap">{row.timing}</td>
                        <td className="py-3.5 pr-4 font-semibold text-slate-900">{row.fertilizer}</td>
                        <td className="py-3.5 pr-4 text-slate-800 tabular-nums">{row.dosagePerAcre}</td>
                        <td className="py-3.5 text-slate-600">{row.method}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeSection === 'pesticides' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activePlan.pesticideAndProtection.map((item, i) => {
                  const isOrganic =
                    item.type.toLowerCase().includes('organic') ||
                    item.type.toLowerCase().includes('bio') ||
                    item.type.toLowerCase().includes('సేంద్రీయ') ||
                    item.type.toLowerCase().includes('जैविक');
                  return (
                    <div
                      key={i}
                      className={`p-5 rounded-2xl border space-y-2.5 ${
                        isOrganic
                          ? 'bg-emerald-50/55 border-emerald-200/80'
                          : 'bg-white border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-bold text-slate-900 text-base">
                          {item.issue}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold shrink-0 ${
                            isOrganic
                              ? 'bg-emerald-100 text-[#1B5E20]'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.type}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-800">{item.product}</div>
                      <div className="text-xs text-slate-600 space-y-1">
                        <div><strong>Dosage:</strong> {item.dosage}</div>
                        <div><strong>When to Spray:</strong> {item.timing}</div>
                      </div>
                      <div className="text-[11px] font-medium text-amber-900 bg-amber-50/90 border border-amber-200/70 rounded-xl px-3 py-2">
                        <strong>Safety & PHI:</strong> {item.safetyNote}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeSection === 'watering' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-sky-50/70 border border-sky-200/70 space-y-1">
                    <div className="text-xs font-semibold text-sky-800">Watering Cycle</div>
                    <div className="font-display text-xl font-extrabold text-slate-900">
                      {activePlan.wateringSchedule.dailyOrCycle}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-1">
                    <div className="text-xs font-semibold text-slate-500">Recommended Volume / Depth</div>
                    <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums">
                      {activePlan.wateringSchedule.litersOrDepth}
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-3">
                  <h3 className="font-display font-bold text-slate-900 text-base">
                    Critical Stages Requiring Consistent Moisture
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activePlan.wateringSchedule.criticalStages.map((stage, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900"
                      >
                        {stage}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed pt-1">
                    <strong>Irrigation Tip:</strong> {activePlan.wateringSchedule.methodTip}
                  </p>
                </div>
              </div>
            )}

            {activeSection === 'harvest' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/70">
                    <div className="text-xs font-semibold text-amber-800">Days to Harvest</div>
                    <div className="font-display text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {activePlan.harvestAndCut.daysToHarvest}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/70">
                    <div className="text-xs font-semibold text-[#1B5E20]">Best Time of Day to Cut</div>
                    <div className="font-display text-lg font-extrabold text-slate-900 mt-1">
                      {activePlan.harvestAndCut.bestCutTime}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-2.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Signs It&apos;s Ready to Cut
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {activePlan.harvestAndCut.maturitySigns.map((sign, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                          <span>{sign}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-2.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      Post-Harvest Care & Handling
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {activePlan.harvestAndCut.postHarvestCare.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'selling' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-emerald-50/80 border border-emerald-200">
                    <div className="text-xs font-semibold text-[#1B5E20]">Best Mandi / Buyer</div>
                    <div className="font-display text-lg font-extrabold text-slate-900 mt-1">
                      {activePlan.sellingGuidance.bestMandi}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-white border border-slate-200/70">
                    <div className="text-xs font-semibold text-slate-500">Expected Price Range</div>
                    <div className="font-display text-xl font-extrabold text-[#1B5E20] mt-1 tabular-nums">
                      {activePlan.sellingGuidance.estimatedPriceRange}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-white border border-slate-200/70">
                    <div className="text-xs font-semibold text-slate-500">Best Selling Window</div>
                    <div className="font-display text-base font-bold text-slate-900 mt-1">
                      {activePlan.sellingGuidance.bestTiming}
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-2">
                  <div className="text-xs font-bold text-sky-800">Storage & Hold Advice</div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activePlan.sellingGuidance.storageAdvice}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200/70 space-y-2.5">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    Maximize Your Payout
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {activePlan.sellingGuidance.profitTips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('optimizer')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Profit Optimizer
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('market')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    View Mandis on Map
                    <MapPin className="w-4 h-4 text-[#2E7D32]" />
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'checklist' && (
              <div className="space-y-3">
                {activePlan.weeklyCareChecklist.map((step, i) => {
                  const key = `${i}-${step.week}`;
                  const checked = Boolean(checkedWeeks[key]);
                  return (
                    <label
                      key={key}
                      className={`p-4 rounded-2xl border flex items-start gap-3 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-emerald-50/80 border-emerald-200'
                          : 'bg-white border-slate-200/70 hover:border-emerald-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedWeeks((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="w-4 h-4 mt-1 accent-[#1B5E20] rounded shrink-0"
                      />
                      <div className={checked ? 'opacity-70 line-through' : ''}>
                        <div className="text-xs font-bold text-[#1B5E20]">
                          {step.week} · {step.focus}
                        </div>
                        <div className="text-sm text-slate-700 mt-0.5">{step.action}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Saved Crop & Soil Plans */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-lg">
              Saved Crop Care Plans
            </h2>
            <p className="text-xs text-slate-500">
              {auth.currentUser
                ? 'Private to your account — revisit your saved crop & soil guides anytime.'
                : 'Preview session plans appear here. Sign in to keep plans saved permanently.'}
            </p>
          </div>
          {loadingSaved && <Loader2 className="w-4 h-4 animate-spin text-[#1B5E20]" />}
        </div>

        {savedPlans.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50/80 border border-slate-200/60 text-center text-xs text-slate-500">
            No saved plans yet. Generate a crop &amp; soil plan above and click <strong>Save Plan</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedPlans.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-white/90 border border-slate-200/80 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      {item.cropName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item)}
                      className="p-1 text-slate-400 hover:text-[#D32F2F] cursor-pointer"
                      aria-label={`Delete ${item.cropName} plan`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-xs text-slate-600">
                    {item.soilType} · {item.acreage} ac · {item.language}
                  </div>
                  <div className="text-[11px] font-semibold text-[#1B5E20]">
                    {item.healthStatus} · {item.bestMandi}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">{item.savedAtLabel}</span>
                  <button
                    type="button"
                    onClick={() => handleLoadSaved(item)}
                    className="text-xs font-bold text-[#1B5E20] hover:underline cursor-pointer"
                  >
                    Open Plan →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
