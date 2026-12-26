export type UserRole = 'farmer' | 'transporter' | 'cold_storage' | 'admin';

export type NavTab =
  | 'dashboard'
  | 'cropcare'
  | 'market'
  | 'optimizer'
  | 'coldchain'
  | 'rescue'
  | 'advisor'
  | 'passport'
  | 'exchange'
  | 'admin';

export interface RoleDefinition {
  id: UserRole;
  label: string;
  tagline: string;
  description: string;
  defaultTab: NavTab;
  allowedTabs: NavTab[];
  visibleData: string[];
  hiddenData: string[];
  accentBg: string;
  accentText: string;
}

export const SOIL_TYPES = [
  { id: 'Red Sandy Loam (Erra Nela)', label: 'Red Sandy Loam', local: 'ఎర్ర నేల', note: 'Most common around Hyderabad & Rangareddy · good drainage' },
  { id: 'Black Cotton Soil (Nalla Regadi)', label: 'Black Cotton Soil', local: 'నల్ల రేగడి', note: 'High moisture retention · ideal for chilli, onion & cotton' },
  { id: 'Alluvial Loam', label: 'Alluvial Loam', local: 'ఒండ్రు నేల', note: 'Fertile river-belt soil · balanced nutrients for vegetables' },
  { id: 'Clay Loam', label: 'Clay Loam', local: 'బంక మట్టి', note: 'Holds water well · needs organic matter for root aeration' },
  { id: 'Laterite Soil', label: 'Laterite Soil', local: 'లాటరైట్ నేల', note: 'Slightly acidic · well suited to mango & horticulture' },
  { id: 'Chalky / Alkaline Soil', label: 'Chalky / Alkaline', local: 'క్షార నేల', note: 'Higher pH · benefits from gypsum & FYM conditioning' },
  { id: 'Sandy Soil', label: 'Sandy Soil', local: 'ఇసుక నేల', note: 'Fast-draining · needs frequent drip watering & compost' },
  { id: 'Detect from Soil Photo', label: 'Not sure — detect from photo', local: 'ఫోటో నుండి గుర్తించండి', note: 'Upload a clear daylight soil photo for AI assessment' },
] as const;

export const FARM_SEASONS = [
  'Current Season (Auto)',
  'Kharif (Jun – Oct)',
  'Rabi (Nov – Mar)',
  'Zaid / Summer (Mar – Jun)',
] as const;

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  farmer: {
    id: 'farmer',
    label: 'Farmer',
    tagline: 'Grow, protect & profit',
    description: 'Everything a farmer needs: crop & soil care, tractor/equipment sharing, mandi pricing, profit optimization, and shipment tracking.',
    defaultTab: 'dashboard',
    allowedTabs: ['dashboard', 'cropcare', 'exchange', 'market', 'optimizer', 'advisor', 'passport'],
    visibleData: [
      'Own farm profits, crop inventory & health score',
      'Crop Care & Soil Lab (sowing, fertilizers, pesticides, watering, harvest & selling)',
      'Farmer-to-farmer tractor & equipment sharing hub',
      'Mandi buying prices & best destination payouts',
      'Sell vs Store vs Wait recommendations',
      'Digital shipment status & delivery ETA',
    ],
    hiddenData: [
      'Fleet driver fuel/routing telemetry internals',
      'IoT fault injection & edge hardware labs',
      'Cold storage bay capacity & compressor controls',
      'System user directory & role administration',
    ],
    accentBg: 'bg-emerald-50 border-emerald-200',
    accentText: 'text-emerald-800',
  },
  transporter: {
    id: 'transporter',
    label: 'Transporter',
    tagline: 'Track & optimize routes',
    description: 'Strictly dispatch corridors, live truck temperature safety, emergency rerouting, and delivery handoffs.',
    defaultTab: 'coldchain',
    allowedTabs: ['market', 'coldchain', 'rescue', 'passport', 'advisor'],
    visibleData: [
      'Pickup/drop coordinates, highway corridors & road blocks',
      'Live truck temp, humidity & sensor latency telemetry',
      'Harvest Rescue rerouting alerts & dispatch checkpoints',
      'Shipment QR verification & cargo temperature logs',
    ],
    hiddenData: [
      'Farmer net profit margins & mandi payout financials',
      'Farmer Crop Care & Soil Guide plans',
      'Farmer tractor/equipment exchange & negotiations',
      'Crop pricing forecasts & What-If profit simulator',
      'System user directory & role administration',
    ],
    accentBg: 'bg-sky-50 border-sky-200',
    accentText: 'text-sky-800',
  },
  cold_storage: {
    id: 'cold_storage',
    label: 'Cold Storage',
    tagline: 'Monitor storage & alerts',
    description: 'Strictly chamber conditions, incoming rescue loads, thermal verification, and edge latency stability.',
    defaultTab: 'coldchain',
    allowedTabs: ['coldchain', 'rescue', 'passport', 'advisor'],
    visibleData: [
      'Cold chamber temperature, humidity & capacity bays',
      'Fog & Edge vs Cloud processing latency benchmarks',
      'Incoming rerouted loads & emergency intake alerts',
      'Shipment intake verification & thermal handoff logs',
    ],
    hiddenData: [
      'Farmer net profit calculations & mandi selling prices',
      'Farmer Crop Care & Soil Guide plans',
      'Farmer equipment exchange listings & chats',
      'Route cost economics & market trend pricing charts',
      'System user directory & role administration',
    ],
    accentBg: 'bg-indigo-50 border-indigo-200',
    accentText: 'text-indigo-800',
  },
  admin: {
    id: 'admin',
    label: 'Administrator',
    tagline: 'Manage system & users',
    description: 'Full cross-chain visibility, user role approval, and regional sustainability oversight.',
    defaultTab: 'admin',
    allowedTabs: ['dashboard', 'cropcare', 'exchange', 'market', 'optimizer', 'coldchain', 'rescue', 'advisor', 'passport', 'admin'],
    visibleData: [
      'All MandiPulse modules including Crop Care & Farmer Exchange',
      'User directory, role requests & RBAC audit controls',
      'Regional impact totals & waste reduction analytics',
      'Full IoT fault lab & edge-vs-cloud governance',
    ],
    hiddenData: ['Private user passwords (managed strictly by Auth)'],
    accentBg: 'bg-amber-50 border-amber-200',
    accentText: 'text-amber-800',
  },
};

export interface CropItem {
  id: string;
  name: string;
  category: 'Vegetable' | 'Fruit' | 'Leafy Green';
  teluguName: string;
  hindiName: string;
  defaultLotKg: number;
  basePricePerKg: number;
  trendPct: number;
  bestMandiId: string;
  spoilageBasePct: number;
  shelfLifeDays: number;
  idealTempC: string;
  color: string;
  accentHex: string;
  marketPrices: Record<string, number>;
  priceHistory7D: Array<{ label: string; price: number }>;
  priceHistory30D: Array<{ label: string; price: number }>;
  priceHistory1M: Array<{ label: string; price: number }>;
  insightLine1: string;
  insightLine2: string;
  // Optional showcase override to align flagship Tomato card cleanly with storyboard
  showcaseProfitOverride?: {
    kothapet: number;
    bowenpally: number;
    gudimalkapur: number;
    enumamula: number;
    storeAfter7Days: number;
    waitMarketRise: number;
  };
}

export interface MapLocation {
  id: string;
  name: string;
  shortName: string;
  type: 'farm' | 'mandi' | 'cold_storage';
  lat: number;
  lng: number;
  svgX: number;
  svgY: number;
  distanceKm: number;
  transportCost: number;
  capacityMT?: number;
  availableMT?: number;
  tempSetC?: string;
  address: string;
  openHours: string;
}

export const MAP_LOCATIONS: MapLocation[] = [
  {
    id: 'farm',
    name: 'Your Farm (Rajendranagar Belt)',
    shortName: 'Your Farm',
    type: 'farm',
    lat: 17.326,
    lng: 78.382,
    svgX: 22,
    svgY: 54,
    distanceKm: 0,
    transportCost: 0,
    address: 'Rajendranagar Agri Cluster, Hyderabad, Telangana',
    openHours: 'Harvest active · 05:30 – 19:00',
  },
  {
    id: 'bowenpally',
    name: 'Bowenpally Mandi',
    shortName: 'Bowenpally',
    type: 'mandi',
    lat: 17.4694,
    lng: 78.4864,
    svgX: 46,
    svgY: 25,
    distanceKm: 29,
    transportCost: 580,
    address: 'Dr. B.R. Ambedkar Agricultural Market, Bowenpally',
    openHours: '04:00 – 14:00',
  },
  {
    id: 'gudimalkapur',
    name: 'Gudimalkapur Mandi',
    shortName: 'Gudimalkapur',
    type: 'mandi',
    lat: 17.3831,
    lng: 78.4366,
    svgX: 54,
    svgY: 45,
    distanceKm: 16,
    transportCost: 340,
    address: 'Gudimalkapur Vegetable Market Yard, Mehdipatnam',
    openHours: '04:30 – 13:30',
  },
  {
    id: 'kothapet',
    name: 'Kothapet Mandi',
    shortName: 'Kothapet',
    type: 'mandi',
    lat: 17.3688,
    lng: 78.5413,
    svgX: 66,
    svgY: 62,
    distanceKm: 24,
    transportCost: 480,
    address: 'Gaddiannaram Fruit & Vegetable Market, Kothapet',
    openHours: '03:30 – 15:00',
  },
  {
    id: 'lbnagar',
    name: 'L.B. Nagar Rythu Bazaar',
    shortName: 'L.B. Nagar',
    type: 'mandi',
    lat: 17.3457,
    lng: 78.5522,
    svgX: 78,
    svgY: 70,
    distanceKm: 26,
    transportCost: 520,
    address: 'L.B. Nagar Direct Farmer Market, Hyderabad',
    openHours: '05:30 – 20:00',
  },
  {
    id: 'enumamula',
    name: 'Enumamula Market Yard',
    shortName: 'Enumamula',
    type: 'mandi',
    lat: 17.485,
    lng: 78.645,
    svgX: 84,
    svgY: 22,
    distanceKm: 42,
    transportCost: 840,
    address: 'Warangal Corridor Express Yard, East Hyderabad',
    openHours: '04:00 – 14:30',
  },
  {
    id: 'shamshabad_cs',
    name: 'Shamshabad Cold Storage',
    shortName: 'Shamshabad Cold Storage',
    type: 'cold_storage',
    lat: 17.2403,
    lng: 78.4294,
    svgX: 38,
    svgY: 82,
    distanceKm: 18,
    transportCost: 360,
    capacityMT: 1200,
    availableMT: 410,
    tempSetC: '2°C – 4°C',
    address: 'Shamshabad Logistics Park, NH-44, Telangana',
    openHours: '24×7 Automated Intake',
  },
  {
    id: 'medchal_cs',
    name: 'Medchal Cold Hub',
    shortName: 'Medchal Cold Hub',
    type: 'cold_storage',
    lat: 17.565,
    lng: 78.4814,
    svgX: 32,
    svgY: 16,
    distanceKm: 36,
    transportCost: 690,
    capacityMT: 950,
    availableMT: 280,
    tempSetC: '1°C – 3°C',
    address: 'Medchal Agro-Cold Corridor, Outer Ring Road',
    openHours: '24×7 Monitored Storage',
  },
  {
    id: 'uppal_cs',
    name: 'Uppal Agro Cold Vault',
    shortName: 'Uppal Cold Vault',
    type: 'cold_storage',
    lat: 17.405,
    lng: 78.565,
    svgX: 76,
    svgY: 42,
    distanceKm: 28,
    transportCost: 540,
    capacityMT: 700,
    availableMT: 195,
    tempSetC: '2°C – 6°C',
    address: 'Uppal IDA Cold-Chain Zone, Hyderabad',
    openHours: '24×7 Bay Access',
  },
];

function makeTrend(base: number, delta: number, labels: string[]): Array<{ label: string; price: number }> {
  const n = labels.length;
  return labels.map((label, i) => {
    const wave = Math.sin(i * 1.15) * (base * 0.045) + (i / (n - 1)) * (base * (delta / 100));
    const value = Math.max(8, Math.round((base - base * (delta / 180) + wave) * 10) / 10);
    return { label, price: i === n - 1 ? base : value };
  });
}

export const CROPS: CropItem[] = [
  {
    id: 'tomato',
    name: 'Tomato',
    category: 'Vegetable',
    teluguName: 'టమాటా',
    hindiName: 'टमाटर',
    defaultLotKg: 500,
    basePricePerKg: 19,
    trendPct: 8,
    bestMandiId: 'kothapet',
    spoilageBasePct: 2,
    shelfLifeDays: 10,
    idealTempC: '10°C – 12°C',
    color: 'from-red-50 to-orange-50',
    accentHex: '#DC2626',
    marketPrices: { kothapet: 19, bowenpally: 18, gudimalkapur: 17, enumamula: 16.5, lbnagar: 17.5 },
    priceHistory7D: [
      { label: '12:00', price: 13.5 },
      { label: '12:05', price: 15.8 },
      { label: '12:10', price: 14.9 },
      { label: '12:15', price: 16.1 },
      { label: '12:20', price: 18.4 },
      { label: '12:25', price: 17.6 },
      { label: '12:30', price: 19.0 },
    ],
    priceHistory30D: makeTrend(19, 12, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(19, 9, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Prices rising at Kothapet',
    insightLine2: 'Best selling period: Next 3 days',
    showcaseProfitOverride: {
      kothapet: 15920,
      bowenpally: 14860,
      gudimalkapur: 14200,
      enumamula: 13950,
      storeAfter7Days: 16720,
      waitMarketRise: 16480,
    },
  },
  {
    id: 'mango',
    name: 'Mango (Banganapalli)',
    category: 'Fruit',
    teluguName: 'మామిడి',
    hindiName: 'आम',
    defaultLotKg: 400,
    basePricePerKg: 68,
    trendPct: 11,
    bestMandiId: 'bowenpally',
    spoilageBasePct: 3,
    shelfLifeDays: 14,
    idealTempC: '12°C – 14°C',
    color: 'from-amber-50 to-yellow-50',
    accentHex: '#D97706',
    marketPrices: { kothapet: 65, bowenpally: 68, gudimalkapur: 63, enumamula: 62, lbnagar: 64 },
    priceHistory7D: makeTrend(68, 11, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(68, 16, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(68, 13, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Peak Grade-A demand at Bowenpally',
    insightLine2: 'Pre-cool to 12°C to lock sweetness',
  },
  {
    id: 'onion',
    name: 'Onion',
    category: 'Vegetable',
    teluguName: 'ఉల్లిపాయ',
    hindiName: 'प्याज',
    defaultLotKg: 800,
    basePricePerKg: 24,
    trendPct: 5,
    bestMandiId: 'gudimalkapur',
    spoilageBasePct: 1,
    shelfLifeDays: 45,
    idealTempC: '18°C – 22°C (Dry)',
    color: 'from-purple-50 to-rose-50',
    accentHex: '#9333EA',
    marketPrices: { kothapet: 23, bowenpally: 22.5, gudimalkapur: 24, enumamula: 22, lbnagar: 23.2 },
    priceHistory7D: makeTrend(24, 5, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(24, 9, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(24, 7, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Steady wholesale lift at Gudimalkapur',
    insightLine2: 'Ventilated storage adds ₹3/kg in 14 days',
  },
  {
    id: 'potato',
    name: 'Potato',
    category: 'Vegetable',
    teluguName: 'బంగాళాదుంప',
    hindiName: 'आलू',
    defaultLotKg: 1000,
    basePricePerKg: 21,
    trendPct: 3,
    bestMandiId: 'bowenpally',
    spoilageBasePct: 1,
    shelfLifeDays: 60,
    idealTempC: '4°C – 8°C',
    color: 'from-amber-50 to-stone-50',
    accentHex: '#A16207',
    marketPrices: { kothapet: 20, bowenpally: 21, gudimalkapur: 19.5, enumamula: 19, lbnagar: 20.5 },
    priceHistory7D: makeTrend(21, 3, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(21, 6, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(21, 4, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Hotel-tier orders strong at Bowenpally',
    insightLine2: 'Low spoilage risk — safe to hold 10 days',
  },
  {
    id: 'chilli',
    name: 'Green Chilli',
    category: 'Vegetable',
    teluguName: 'పచ్చిమిర్చి',
    hindiName: 'हरी मिर्च',
    defaultLotKg: 350,
    basePricePerKg: 46,
    trendPct: 14,
    bestMandiId: 'enumamula',
    spoilageBasePct: 4,
    shelfLifeDays: 8,
    idealTempC: '7°C – 10°C',
    color: 'from-emerald-50 to-lime-50',
    accentHex: '#15803D',
    marketPrices: { kothapet: 43, bowenpally: 44, gudimalkapur: 42, enumamula: 46, lbnagar: 41.5 },
    priceHistory7D: makeTrend(46, 14, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(46, 18, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(46, 15, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Export buyers active at Enumamula Yard',
    insightLine2: 'Dispatch early morning to retain crispness',
  },
  {
    id: 'brinjal',
    name: 'Brinjal (Eggplant)',
    category: 'Vegetable',
    teluguName: 'వంకాయ',
    hindiName: 'बैंगन',
    defaultLotKg: 450,
    basePricePerKg: 28,
    trendPct: 6,
    bestMandiId: 'kothapet',
    spoilageBasePct: 3,
    shelfLifeDays: 7,
    idealTempC: '10°C – 12°C',
    color: 'from-violet-50 to-fuchsia-50',
    accentHex: '#7E22CE',
    marketPrices: { kothapet: 28, bowenpally: 26, gudimalkapur: 27, enumamula: 25, lbnagar: 26.5 },
    priceHistory7D: makeTrend(28, 6, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(28, 10, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(28, 8, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Tighter supply lifting Kothapet bids',
    insightLine2: 'Sell within 48 hrs for glossy Grade-A bonus',
  },
  {
    id: 'okra',
    name: 'Okra (Bhindi)',
    category: 'Vegetable',
    teluguName: 'బెండకాయ',
    hindiName: 'भिंडी',
    defaultLotKg: 300,
    basePricePerKg: 34,
    trendPct: 9,
    bestMandiId: 'gudimalkapur',
    spoilageBasePct: 5,
    shelfLifeDays: 5,
    idealTempC: '7°C – 10°C',
    color: 'from-green-50 to-emerald-50',
    accentHex: '#16A34A',
    marketPrices: { kothapet: 32, bowenpally: 31, gudimalkapur: 34, enumamula: 30, lbnagar: 32.5 },
    priceHistory7D: makeTrend(34, 9, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(34, 12, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(34, 10, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Retail demand peaking at Gudimalkapur',
    insightLine2: 'Avoid heat above 18°C to prevent wilting',
  },
  {
    id: 'cauliflower',
    name: 'Cauliflower',
    category: 'Vegetable',
    teluguName: 'కాలీఫ్లవర్',
    hindiName: 'फूलगोभी',
    defaultLotKg: 500,
    basePricePerKg: 32,
    trendPct: 4,
    bestMandiId: 'lbnagar',
    spoilageBasePct: 4,
    shelfLifeDays: 9,
    idealTempC: '2°C – 4°C',
    color: 'from-slate-50 to-emerald-50',
    accentHex: '#475569',
    marketPrices: { kothapet: 30.5, bowenpally: 30, gudimalkapur: 29.5, enumamula: 28, lbnagar: 32 },
    priceHistory7D: makeTrend(32, 4, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(32, 8, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(32, 6, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'L.B. Nagar direct-buyer auction leads',
    insightLine2: 'Store at 2°C with 90% RH for 7 extra days',
  },
  {
    id: 'cabbage',
    name: 'Cabbage',
    category: 'Vegetable',
    teluguName: 'క్యాబేజీ',
    hindiName: 'पत्ता गोभी',
    defaultLotKg: 700,
    basePricePerKg: 18,
    trendPct: -2,
    bestMandiId: 'bowenpally',
    spoilageBasePct: 2,
    shelfLifeDays: 21,
    idealTempC: '1°C – 3°C',
    color: 'from-teal-50 to-green-50',
    accentHex: '#0F766E',
    marketPrices: { kothapet: 17, bowenpally: 18, gudimalkapur: 16.5, enumamula: 16, lbnagar: 17.2 },
    priceHistory7D: makeTrend(18, -2, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(18, 2, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(18, -1, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'High inflows softening spot rates slightly',
    insightLine2: 'Cold-store 7 days to ride out surplus dip',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    category: 'Vegetable',
    teluguName: 'క్యారెట్',
    hindiName: 'गाजर',
    defaultLotKg: 450,
    basePricePerKg: 38,
    trendPct: 7,
    bestMandiId: 'kothapet',
    spoilageBasePct: 2,
    shelfLifeDays: 24,
    idealTempC: '0°C – 2°C',
    color: 'from-orange-50 to-amber-50',
    accentHex: '#EA580C',
    marketPrices: { kothapet: 38, bowenpally: 36.5, gudimalkapur: 35, enumamula: 34, lbnagar: 36 },
    priceHistory7D: makeTrend(38, 7, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(38, 11, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(38, 8, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Supermarket contracts lifting Kothapet',
    insightLine2: 'Washed crates earn +₹4/kg grade uplift',
  },
  {
    id: 'spinach',
    name: 'Spinach (Palak)',
    category: 'Leafy Green',
    teluguName: 'పాలకూర',
    hindiName: 'पालक',
    defaultLotKg: 180,
    basePricePerKg: 26,
    trendPct: 12,
    bestMandiId: 'gudimalkapur',
    spoilageBasePct: 7,
    shelfLifeDays: 3,
    idealTempC: '1°C – 2°C',
    color: 'from-emerald-50 to-green-50',
    accentHex: '#047857',
    marketPrices: { kothapet: 24, bowenpally: 25, gudimalkapur: 26, enumamula: 22, lbnagar: 24.5 },
    priceHistory7D: makeTrend(26, 12, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(26, 14, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(26, 11, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Morning urban greens demand up 12%',
    insightLine2: 'Must dispatch chilled before 06:00 AM',
  },
  {
    id: 'banana',
    name: 'Banana (Yelakki)',
    category: 'Fruit',
    teluguName: 'అరటి',
    hindiName: 'केला',
    defaultLotKg: 600,
    basePricePerKg: 42,
    trendPct: 5,
    bestMandiId: 'kothapet',
    spoilageBasePct: 3,
    shelfLifeDays: 10,
    idealTempC: '13°C – 15°C',
    color: 'from-yellow-50 to-amber-50',
    accentHex: '#CA8A04',
    marketPrices: { kothapet: 42, bowenpally: 40, gudimalkapur: 39.5, enumamula: 38, lbnagar: 41 },
    priceHistory7D: makeTrend(42, 5, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
    priceHistory30D: makeTrend(42, 9, ['D1', 'D5', 'D10', 'D15', 'D20', 'D25', 'D30']),
    priceHistory1M: makeTrend(42, 6, ['W1', 'W2', 'W3', 'W4', 'Now']),
    insightLine1: 'Festival demand steady at Kothapet',
    insightLine2: 'Keep above 13°C to avoid chilling injury',
  },
];

export interface ShipmentRecord {
  id: string;
  trackingId: string;
  cropName: string;
  quantityKg: number;
  fromLocation: string;
  toLocation: string;
  status: 'Harvest' | 'Dispatch' | 'In Transit' | 'Delivered';
  temperatureC: number;
  humidityPct: number;
  reroutedTo?: string;
  truckId: string;
  etaText: string;
  farmerName: string;
  driverName: string;
}

export const INITIAL_SHIPMENTS: ShipmentRecord[] = [
  {
    id: 'mp-trk-20261221',
    trackingId: 'MP-TRK-20261221',
    cropName: 'Mango',
    quantityKg: 400,
    fromLocation: 'Hyderabad',
    toLocation: 'Kothapet Mandi',
    status: 'In Transit',
    temperatureC: 2.0,
    humidityPct: 78,
    truckId: 'TS-09-CC-4821',
    etaText: '38 mins · NH-65 Corridor',
    farmerName: 'Vasavi Patlori',
    driverName: 'Ramesh Naik',
  },
  {
    id: 'mp-trk-20261222',
    trackingId: 'MP-TRK-20261222',
    cropName: 'Tomato',
    quantityKg: 500,
    fromLocation: 'Rajendranagar Belt',
    toLocation: 'Bowenpally Mandi',
    status: 'Dispatch',
    temperatureC: 11.2,
    humidityPct: 82,
    truckId: 'TS-07-FR-1904',
    etaText: '52 mins · ORR Exit 14',
    farmerName: 'Vasavi Patlori',
    driverName: 'Suresh Yadav',
  },
  {
    id: 'mp-trk-20261219',
    trackingId: 'MP-TRK-20261219',
    cropName: 'Green Chilli',
    quantityKg: 350,
    fromLocation: 'Chevella',
    toLocation: 'Enumamula Yard',
    status: 'Delivered',
    temperatureC: 8.4,
    humidityPct: 74,
    truckId: 'TS-09-CC-3107',
    etaText: 'Delivered · Gate 4 Verified',
    farmerName: 'Lakshmi Devi',
    driverName: 'Kiran Reddy',
  },
];

export const COLD_STORAGE_BAYS = [
  { id: 'CS-SHM-01', facility: 'Shamshabad Cold Storage', bay: 'Bay A1 (Leafy & Tomato)', tempC: 2.4, humidityPct: 84, usedPct: 64, capacityMT: 400, status: 'Optimal' },
  { id: 'CS-SHM-02', facility: 'Shamshabad Cold Storage', bay: 'Bay B2 (Mango & Banana)', tempC: 12.6, humidityPct: 78, usedPct: 71, capacityMT: 450, status: 'Optimal' },
  { id: 'CS-MED-01', facility: 'Medchal Cold Hub', bay: 'Bay C1 (Potato & Carrot)', tempC: 3.1, humidityPct: 88, usedPct: 58, capacityMT: 500, status: 'Optimal' },
  { id: 'CS-UPP-01', facility: 'Uppal Agro Cold Vault', bay: 'Bay D3 (Emergency Rescue)', tempC: 1.9, humidityPct: 81, usedPct: 32, capacityMT: 300, status: 'Standby Ready' },
];

export const INITIAL_ADVISOR_PROMPTS: Record<'English' | 'Telugu' | 'Hindi', Record<UserRole, string[]>> = {
  English: {
    farmer: [
      'Where should I sell my tomatoes?',
      'Should I store my green chilli or sell today?',
      'Compare Kothapet vs Bowenpally for 600 kg carrot.',
    ],
    transporter: [
      'Fastest low-congestion route to Kothapet Mandi?',
      'Truck hit 14°C — which cold storage is closest?',
      'Safe humidity target for mango in transit?',
    ],
    cold_storage: [
      'Can Bay D3 accept an emergency 400 kg mango load?',
      'Optimal chamber setpoint for cauliflower vs okra?',
      'How does fog-edge processing protect SLA latency?',
    ],
    admin: [
      'Summarize today’s Telangana spoilage risk hotspots.',
      'Which role access checks need attention right now?',
      'Estimate monthly waste savings if 20% more lots pre-cool.',
    ],
  },
  Telugu: {
    farmer: [
      'నా టమాటాలను ఎక్కడ విక్రయించాలి?',
      'పచ్చిమిర్చిని నిల్వ చేయాలా లేక ఈరోజే అమ్మాలా?',
      '600 కిలోల క్యారెట్‌కు కొత్తపేట మరియు బోయిన్‌పల్లి పోలిక చెప్పండి.',
    ],
    transporter: [
      'కొత్తపేట మండికి వేగవంతమైన రూట్ ఏది?',
      'ట్రక్ ఉష్ణోగ్రత 14°C కి పెరిగింది — దగ్గరలో కోల్డ్ స్టోరేజ్ ఏది?',
      'మామిడి రవాణాకు సరైన తేమ శాతం ఎంత?',
    ],
    cold_storage: [
      'బే D3 అత్యవసర మామిడి లోడ్‌ను తీసుకోగలదా?',
      'కాలీఫ్లవర్ మరియు బెండకాయకు సరైన ఉష్ణోగ్రత ఎంత?',
      'ఫాగ్-ఎడ్జ్ ప్రాసెసింగ్ అలర్ట్ వేగాన్ని ఎలా పెంచుతుంది?',
    ],
    admin: [
      'ఈరోజు తెలంగాణలో నష్టపోయే ప్రమాదం ఉన్న పంటలు ఏవి?',
      'ఏ రోల్ అనుమతులను ఇప్పుడు సమీక్షించాలి?',
      '20% ఎక్కువ పంటలను ప్రీ-కూల్ చేస్తే ఎంత ఆదా అవుతుంది?',
    ],
  },
  Hindi: {
    farmer: [
      'मुझे अपने टमाटर कहाँ बेचने चाहिए?',
      'क्या मुझे हरी मिर्च स्टोर करनी चाहिए या आज ही बेच देनी चाहिए?',
      '600 किग्रा गाजर के लिए कोथापेट और बोवेनपल्ली की तुलना करें।',
    ],
    transporter: [
      'कोथापेट मंडी के लिए सबसे तेज़ रूट कौन सा है?',
      'ट्रक का तापमान 14°C हो गया — नज़दीकी कोल्ड स्टोरेज कौन सा है?',
      'आम परिवहन के लिए सही नमी स्तर क्या है?',
    ],
    cold_storage: [
      'क्या बे D3 आपातकालीन आम लोड ले सकता है?',
      'फूलगोभी बनाम भिंडी के लिए आदर्श तापमान क्या है?',
      'फॉग-एज प्रोसेसिंग अलर्ट लेटेंसी को कैसे घटाती है?',
    ],
    admin: [
      'आज तेलंगाना में खराब होने के जोखिम वाले क्षेत्र बताएं।',
      'अभी किन रोल अनुमतियों की समीक्षा जरूरी है?',
      '20% अधिक प्री-कूलिंग से कितनी बचत होगी?',
    ],
  },
};

export function computeCropDestinationProfits(crop: CropItem, quantityKg: number) {
  const mandis = MAP_LOCATIONS.filter((l) => l.type === 'mandi' && crop.marketPrices[l.id] !== undefined);

  if (crop.id === 'tomato' && quantityKg === 500 && crop.showcaseProfitOverride) {
    return [
      { id: 'kothapet', name: 'Kothapet Mandi', shortName: 'Kothapet', pricePerKg: 19, distanceKm: 24, transportCost: 480, netProfit: crop.showcaseProfitOverride.kothapet, spoilagePct: 2 },
      { id: 'bowenpally', name: 'Bowenpally Mandi', shortName: 'Bowenpally', pricePerKg: 18, distanceKm: 29, transportCost: 580, netProfit: crop.showcaseProfitOverride.bowenpally, spoilagePct: 3 },
      { id: 'gudimalkapur', name: 'Gudimalkapur Mandi', shortName: 'Gudimalkapur', pricePerKg: 17, distanceKm: 16, transportCost: 340, netProfit: crop.showcaseProfitOverride.gudimalkapur, spoilagePct: 2 },
      { id: 'enumamula', name: 'Enumamula Yard', shortName: 'Enumamula', pricePerKg: 16.5, distanceKm: 42, transportCost: 840, netProfit: crop.showcaseProfitOverride.enumamula, spoilagePct: 4 },
    ];
  }

  return mandis
    .map((m) => {
      const pricePerKg = crop.marketPrices[m.id] ?? crop.basePricePerKg;
      const distanceFactor = m.distanceKm / 24;
      const spoilagePct = Math.min(18, Math.max(1, Math.round(crop.spoilageBasePct * (0.7 + distanceFactor * 0.45))));
      const gross = pricePerKg * quantityKg;
      const spoilageLoss = Math.round(gross * (spoilagePct / 100));
      const transportCost = Math.round(m.transportCost * Math.max(0.65, quantityKg / 500));
      const netProfit = Math.round(gross - spoilageLoss - transportCost);
      return {
        id: m.id,
        name: m.name,
        shortName: m.shortName,
        pricePerKg,
        distanceKm: m.distanceKm,
        transportCost,
        netProfit,
        spoilagePct,
      };
    })
    .sort((a, b) => b.netProfit - a.netProfit);
}

export function formatINR(amount: number): string {
  return `₹ ${Math.round(amount).toLocaleString('en-IN')}`;
}
