import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Map as MapIcon,
  TrendingUp,
  ThermometerSnowflake,
  AlertTriangle,
  Bot,
  QrCode,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Eye,
  MailWarning,
  Handshake,
  Sprout,
} from 'lucide-react';
import { onAuthStateChanged, sendEmailVerification, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { auth, db, BOOTSTRAPPED_ADMIN_EMAIL, testFirestoreConnection } from './firebase';
import {
  CropItem,
  INITIAL_SHIPMENTS,
  NavTab,
  ROLE_DEFINITIONS,
  ShipmentRecord,
  UserRole,
} from './data/agriData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MandiPulseLogo } from './components/MandiPulseLogo';
import { LoginScreen } from './components/LoginScreen';
import { DashboardView } from './components/views/DashboardView';
import { MarketMapView } from './components/views/MarketMapView';
import { OptimizerSuiteView } from './components/views/OptimizerSuiteView';
import { ColdChainSuiteView } from './components/views/ColdChainSuiteView';
import { FaultState, HarvestRescueIoTView } from './components/views/HarvestRescueIoTView';
import { GeminiAdvisorView } from './components/views/GeminiAdvisorView';
import { PassportImpactView } from './components/views/PassportImpactView';
import { AdminConsoleView } from './components/views/AdminConsoleView';
import { FarmerExchangeView } from './components/views/FarmerExchangeView';
import { CropCareSoilView } from './components/views/CropCareSoilView';
import {
  ExchangeListingItem,
  ExchangeMessage,
  INITIAL_EXCHANGE_LISTINGS,
  INITIAL_EXCHANGE_THREADS,
} from './data/exchangeData';

const AVATAR_IMG = '/src/assets/images/farmer_avatar_vasavi_1797935367370.jpg';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
  { id: 'cropcare', label: 'Crop Care & Soil', icon: <Sprout className="w-4 h-4 shrink-0" /> },
  { id: 'exchange', label: 'Farmer Exchange', icon: <Handshake className="w-4 h-4 shrink-0" /> },
  { id: 'market', label: 'Market Intelligence', icon: <MapIcon className="w-4 h-4 shrink-0" /> },
  { id: 'optimizer', label: 'Profit Optimizer', icon: <TrendingUp className="w-4 h-4 shrink-0" /> },
  { id: 'coldchain', label: 'Cold-Chain Monitor', icon: <ThermometerSnowflake className="w-4 h-4 shrink-0" /> },
  { id: 'rescue', label: 'Harvest Rescue & Lab', icon: <AlertTriangle className="w-4 h-4 shrink-0" /> },
  { id: 'advisor', label: 'Gemini AI Advisor', icon: <Bot className="w-4 h-4 shrink-0" /> },
  { id: 'passport', label: 'Passport & Impact', icon: <QrCode className="w-4 h-4 shrink-0" /> },
  { id: 'admin', label: 'Admin & Access', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
];

const INITIAL_FAULTS: FaultState = {
  tempSpike: false,
  networkFailure: false,
  mqttInterrupt: false,
  highHumidity: false,
  storageFailure: false,
  routeBlock: false,
};

export function MandiPulseApp() {
  const [entered, setEntered] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<UserRole>('farmer');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [userName, setUserName] = useState('Vasavi Patlori');
  const [userEmail, setUserEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(true);
  const [isPreviewSession, setIsPreviewSession] = useState(false);
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [verifySentMsg, setVerifySentMsg] = useState('');

  // Shared live cross-module agricultural & IoT state
  const [selectedCropId, setSelectedCropId] = useState<string>('tomato');
  const [activeLotKg, setActiveLotKg] = useState<number>(850);
  const [faults, setFaults] = useState<FaultState>(INITIAL_FAULTS);
  const [tempAlertActive, setTempAlertActive] = useState(false);
  const [truckTempC, setTruckTempC] = useState(2);
  const [truckHumidityPct, setTruckHumidityPct] = useState(78);
  const [edgeLatencyMs, setEdgeLatencyMs] = useState(45);
  const [reroutedFacility, setReroutedFacility] = useState<string | null>(null);
  const [shipments, setShipments] = useState<ShipmentRecord[]>(INITIAL_SHIPMENTS);
  const [exchangeListings, setExchangeListings] = useState<ExchangeListingItem[]>(INITIAL_EXCHANGE_LISTINGS);
  const [persistedExchangeIds, setPersistedExchangeIds] = useState<string[]>([]);
  const [exchangeThreads, setExchangeThreads] = useState<Record<string, ExchangeMessage[]>>(INITIAL_EXCHANGE_THREADS);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserName(user.displayName || user.email?.split('@')[0] || 'Vasavi');
        setUserEmail(user.email || '');
        setEmailVerified(user.emailVerified);
        setIsPreviewSession(false);
        testFirestoreConnection();

        let effectiveRole: UserRole = 'farmer';
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists() && snap.data()?.role) {
            effectiveRole = snap.data().role as UserRole;
          } else if (user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
            effectiveRole = 'admin';
          }
          setRole(effectiveRole);
          setActiveTab(ROLE_DEFINITIONS[effectiveRole].defaultTab);
        } catch {
          // Keep graceful default
        }

        // Load real Firestore community exchange listings only for farmer/admin roles
        if (effectiveRole === 'farmer' || effectiveRole === 'admin') {
          try {
            const exSnap = await getDocs(
              query(
                collection(db, 'exchangeListings'),
                where('visibility', '==', 'community'),
                limit(30)
              )
            );
            if (!exSnap.empty) {
              const dbItems: ExchangeListingItem[] = [];
              const dbIds: string[] = [];
              exSnap.forEach((d) => {
                const data = d.data();
                const id = String(data.id || d.id);
                dbIds.push(id);
                dbItems.push({
                  id,
                  ownerId: String(data.ownerId || ''),
                  ownerName: String(data.ownerName || 'Farmer'),
                  ownerRating: 4.9,
                  completedDeals: 2,
                  verified: true,
                  listingKind: data.listingKind === 'need' ? 'need' : 'offer',
                  dealType: (data.dealType as ExchangeListingItem['dealType']) || 'rent',
                  category: (data.category as ExchangeListingItem['category']) || 'Tractor',
                  title: String(data.title || 'Equipment'),
                  description: String(data.description || ''),
                  priceAmount: Number(data.priceAmount) || 0,
                  priceUnit: String(data.priceUnit || 'hr'),
                  village: String(data.village || 'Hyderabad Belt'),
                  distanceKm: 3.5,
                  availableText: 'Saved listing',
                  specs: [String(data.category || 'Equipment'), String(data.dealType || 'rent').toUpperCase()],
                  status: (data.status as ExchangeListingItem['status']) || 'active',
                  postedAgo: 'Synced',
                });
              });
              setPersistedExchangeIds(dbIds);
              setExchangeListings([
                ...dbItems,
                ...INITIAL_EXCHANGE_LISTINGS.filter((s) => !dbIds.includes(s.id)),
              ]);
            }
          } catch {
            // Keep starter listings cleanly if user profile is not yet provisioned
          }
        }

        setEntered(true);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const roleDef = ROLE_DEFINITIONS[role];
  const visibleNavItems = NAV_ITEMS.filter((item) => roleDef.allowedTabs.includes(item.id));

  const handleRoleEnter = (
    nextRole: UserRole,
    meta: { displayName: string; email: string; isPreview: boolean }
  ) => {
    setRole(nextRole);
    setUserName(meta.displayName);
    setUserEmail(meta.email);
    setIsPreviewSession(meta.isPreview);
    if (meta.isPreview) setEmailVerified(true);
    setActiveTab(ROLE_DEFINITIONS[nextRole].defaultTab);
    setEntered(true);
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    if (!ROLE_DEFINITIONS[nextRole].allowedTabs.includes(activeTab)) {
      setActiveTab(ROLE_DEFINITIONS[nextRole].defaultTab);
    }
  };

  const handleSignOut = async () => {
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
    } finally {
      setEntered(false);
      setIsPreviewSession(false);
      setMobileMenuOpen(false);
    }
  };

  const handleToggleFault = (key: keyof FaultState) => {
    setFaults((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === 'tempSpike') {
        if (next.tempSpike) {
          setTempAlertActive(true);
          setTruckTempC(14);
          setReroutedFacility(null);
        } else {
          setTempAlertActive(false);
          setTruckTempC(2);
        }
      }
      if (key === 'highHumidity') {
        setTruckHumidityPct(next.highHumidity ? 93 : 78);
      }
      if (key === 'networkFailure' || key === 'mqttInterrupt') {
        setEdgeLatencyMs(next.networkFailure || next.mqttInterrupt ? 38 : 45);
      }
      return next;
    });
  };

  const handleRunSimulation = () => {
    setFaults((prev) => ({ ...prev, tempSpike: true }));
    setTempAlertActive(true);
    setTruckTempC(14);
    setReroutedFacility(null);
  };

  const handleTakeRescueAction = async () => {
    setTempAlertActive(false);
    setTruckTempC(3);
    setTruckHumidityPct(80);
    setFaults((prev) => ({ ...prev, tempSpike: false }));
    setReroutedFacility('Shamshabad Cold Storage');
    setShipments((prev) =>
      prev.map((s) =>
        s.id === 'mp-trk-20261221'
          ? {
              ...s,
              reroutedTo: 'Shamshabad Cold Storage',
              temperatureC: 3.0,
              etaText: '24 mins · Rerouted to Bay D3',
            }
          : s
      )
    );

    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        const alertId = `alert_${Date.now()}`;
        await setDoc(doc(db, 'alerts', alertId), {
          id: alertId,
          ownerId: uid,
          truckId: 'TS-09-CC-4821',
          alertType: 'Temperature Spike',
          temperatureC: 3,
          recommendedAction: 'Switch to Shamshabad Cold Storage',
          resolved: true,
          resolvedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking audit record
      }
    }
  };

  const handleResetLab = () => {
    setFaults(INITIAL_FAULTS);
    setTempAlertActive(false);
    setTruckTempC(2);
    setTruckHumidityPct(78);
    setEdgeLatencyMs(45);
    setReroutedFacility(null);
  };

  const handleAdvanceShipment = (shipmentId: string) => {
    const order: Array<ShipmentRecord['status']> = ['Harvest', 'Dispatch', 'In Transit', 'Delivered'];
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id !== shipmentId) return s;
        const idx = order.indexOf(s.status);
        const nextStatus = order[Math.min(order.length - 1, idx + 1)];
        return {
          ...s,
          status: nextStatus,
          etaText: nextStatus === 'Delivered' ? 'Delivered · Verified at Gate' : s.etaText,
        };
      })
    );
  };

  const handleAddQuickLot = (crop: CropItem, qty: number) => {
    setSelectedCropId(crop.id);
    setActiveLotKg((k) => k + qty);
  };

  const handleCreateListing = (item: ExchangeListingItem, persisted = false) => {
    setExchangeListings((prev) => [item, ...prev]);
    if (persisted) {
      setPersistedExchangeIds((prev) => (prev.includes(item.id) ? prev : [item.id, ...prev]));
    }
  };

  const handleSendExchangeMessage = (listingId: string, msg: ExchangeMessage) => {
    setExchangeThreads((prev) => ({
      ...prev,
      [listingId]: [...(prev[listingId] || []), msg],
    }));
  };

  const handleToggleListingBooked = (listingId: string) => {
    setExchangeListings((prev) =>
      prev.map((item) =>
        item.id === listingId
          ? { ...item, status: item.status === 'booked' ? 'active' : 'booked' }
          : item
      )
    );
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      setVerifySentMsg('Verification email sent. Check your inbox.');
    } catch {
      setVerifySentMsg('Could not resend email right now. Try again shortly.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen botanical-canvas flex items-center justify-center">
        <MandiPulseLogo />
      </div>
    );
  }

  if (!entered) {
    return <LoginScreen onRoleEnter={handleRoleEnter} />;
  }

  return (
    <div className="min-h-screen botanical-canvas flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between p-5 border-r border-white/60 bg-white/65 backdrop-blur-xl sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-1 pt-1">
            <MandiPulseLogo />
          </div>

          <nav className="space-y-1">
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              const isRescueAlert = item.id === 'rescue' && tempAlertActive;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1B5E20] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white/80 hover:text-[#1B5E20]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isRescueAlert && (
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-200/70">
          <button
            type="button"
            onClick={() => setShowAccessModal(true)}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200/70 text-xs font-semibold text-[#1B5E20] transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Access Scope: {roleDef.label}</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-red-50 hover:text-[#D32F2F] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-72 max-w-[82vw] bg-white p-5 flex flex-col justify-between shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <MandiPulseLogo />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {visibleNavItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                        active ? 'bg-[#1B5E20] text-white' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-white/60 bg-white/70 backdrop-blur-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/80 border border-slate-200 text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block truncate text-sm font-semibold text-slate-700">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </div>
            <div className="sm:hidden">
              <MandiPulseLogo compact />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Role Preview Switcher */}
            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-xs font-medium text-slate-500 whitespace-nowrap">
                Role View:
              </span>
              <select
                value={role}
                onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
                aria-label="Switch Role View"
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white/95 text-xs font-bold text-[#1B5E20] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 cursor-pointer"
              >
                <option value="farmer">Farmer</option>
                <option value="transporter">Transporter</option>
                <option value="cold_storage">Cold Storage</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200/80">
              <img
                src={AVATAR_IMG}
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
              />
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-bold text-slate-900 max-w-[130px] truncate">{userName}</div>
                <div className="text-[11px] text-slate-500 max-w-[130px] truncate">
                  {isPreviewSession ? `${roleDef.label} Preview` : roleDef.label}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Unverified Email Banner (Real Auth Flow) */}
        {!isPreviewSession && !emailVerified && auth.currentUser && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <MailWarning className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Please verify <strong>{userEmail}</strong> to unlock full role persistence. {verifySentMsg}
              </span>
            </div>
            <button
              type="button"
              onClick={handleResendVerification}
              className="font-bold text-amber-900 underline cursor-pointer whitespace-nowrap"
            >
              Resend Email
            </button>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              userName={userName}
              role={role}
              selectedCropId={selectedCropId}
              onSelectCrop={setSelectedCropId}
              onNavigate={setActiveTab}
              activeLotKg={activeLotKg}
              onAddQuickLot={handleAddQuickLot}
            />
          )}
          {activeTab === 'cropcare' && (
            <CropCareSoilView
              role={role}
              selectedCropId={selectedCropId}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'market' && (
            <MarketMapView
              role={role}
              selectedCropId={selectedCropId}
              onSelectCrop={setSelectedCropId}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'optimizer' && (
            <OptimizerSuiteView
              selectedCropId={selectedCropId}
              onSelectCrop={setSelectedCropId}
            />
          )}
          {activeTab === 'coldchain' && (
            <ColdChainSuiteView
              role={role}
              tempAlertActive={tempAlertActive}
              truckTempC={truckTempC}
              truckHumidityPct={truckHumidityPct}
              edgeLatencyMs={edgeLatencyMs}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'rescue' && (
            <HarvestRescueIoTView
              faults={faults}
              onToggleFault={handleToggleFault}
              tempAlertActive={tempAlertActive}
              truckTempC={truckTempC}
              reroutedFacility={reroutedFacility}
              onRunSimulation={handleRunSimulation}
              onTakeRescueAction={handleTakeRescueAction}
              onResetAll={handleResetLab}
            />
          )}
          {activeTab === 'advisor' && (
            <GeminiAdvisorView
              role={role}
              selectedCropId={selectedCropId}
              truckTempC={truckTempC}
              tempAlertActive={tempAlertActive}
            />
          )}
          {activeTab === 'passport' && (
            <PassportImpactView
              role={role}
              shipments={shipments}
              onAdvanceStatus={handleAdvanceShipment}
            />
          )}
          {activeTab === 'exchange' && (
            <FarmerExchangeView
              userName={userName}
              listings={exchangeListings}
              persistedListingIds={persistedExchangeIds}
              threads={exchangeThreads}
              onCreateListing={handleCreateListing}
              onSendMessage={handleSendExchangeMessage}
              onToggleBooked={handleToggleListingBooked}
            />
          )}
          {activeTab === 'admin' && <AdminConsoleView />}
        </main>
      </div>

      {/* Role Need-to-Know Scope Modal */}
      {showAccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="glass-card-strong rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-900">
                {roleDef.label} · Need-to-Know Access
              </h3>
              <button
                type="button"
                onClick={() => setShowAccessModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">{roleDef.description}</p>
            <div className="space-y-2 text-xs">
              <div className="font-bold text-[#1B5E20]">Visible to this role:</div>
              <ul className="space-y-1 text-slate-700">
                {roleDef.visibleData.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2 text-xs pt-2 border-t border-slate-200/70">
              <div className="font-bold text-slate-500">Hidden from this role:</div>
              <ul className="space-y-1 text-slate-500">
                {roleDef.hiddenData.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setShowAccessModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#1B5E20] text-white text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MandiPulseApp />
    </ErrorBoundary>
  );
}
