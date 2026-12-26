export type ExchangeKind = 'offer' | 'need';
export type DealType = 'rent' | 'share' | 'buy' | 'sell';
export type EquipmentCategory =
  | 'Tractor'
  | 'Harvester'
  | 'Sprayer & Drone'
  | 'Implements'
  | 'Irrigation'
  | 'Crates & Storage';

export interface ExchangeMessage {
  id: string;
  senderName: string;
  isMe: boolean;
  text: string;
  offerAmount?: number;
  time: string;
}

export interface ExchangeListingItem {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerRating: number;
  completedDeals: number;
  verified: boolean;
  listingKind: ExchangeKind;
  dealType: DealType;
  category: EquipmentCategory;
  title: string;
  description: string;
  priceAmount: number;
  priceUnit: string;
  village: string;
  distanceKm: number;
  availableText: string;
  specs: string[];
  imageUrl?: string;
  status: 'active' | 'booked' | 'closed';
  postedAgo: string;
  withOperator?: boolean;
  condition?: string;
}

export const EXCHANGE_IMAGES: Record<string, string> = {
  tractor: '/src/assets/images/exchange_tractor_mahindra_1798026474189.jpg',
  harvester: '/src/assets/images/exchange_harvester_combine_1798026472856.jpg',
  drone: '/src/assets/images/exchange_drone_sprayer_1798026471801.jpg',
  rotavator: '/src/assets/images/exchange_rotavator_tiller_1798026473725.jpg',
  solarPump: '/src/assets/images/exchange_solar_pump_1798026475608.jpg',
};

export const INITIAL_EXCHANGE_LISTINGS: ExchangeListingItem[] = [
  {
    id: 'ex-tractor-mahindra-1',
    ownerId: 'farmer-ramesh',
    ownerName: 'Ramesh Naik',
    ownerRating: 4.9,
    completedDeals: 34,
    verified: true,
    listingKind: 'offer',
    dealType: 'rent',
    category: 'Tractor',
    title: 'Mahindra 575 DI 4WD Tractor (With Driver)',
    description:
      'Well-maintained 45 HP tractor available for ploughing, trolley hauling to mandi, or sowing. Fuel-efficient and ready for immediate dispatch across Rajendranagar and Chevella.',
    priceAmount: 650,
    priceUnit: 'hr',
    village: 'Chevella',
    distanceKm: 4.2,
    availableText: 'Available today · 06:00 – 19:00',
    specs: ['45 HP 4WD', 'Hydraulic Trolley', 'Experienced Driver'],
    imageUrl: EXCHANGE_IMAGES.tractor,
    status: 'active',
    postedAgo: '18 mins ago',
    withOperator: true,
    condition: 'Excellent',
  },
  {
    id: 'ex-need-tractor-2',
    ownerId: 'farmer-lakshmi',
    ownerName: 'Lakshmi Devi',
    ownerRating: 4.8,
    completedDeals: 12,
    verified: true,
    listingKind: 'need',
    dealType: 'rent',
    category: 'Tractor',
    title: 'Need 45 HP Tractor for 2 Days (Tomato Haul)',
    description:
      'Looking to rent a tractor with trolley for harvesting and moving 1.4 tons of tomato crates from my Chevella plot to Kothapet collection point this Thursday & Friday.',
    priceAmount: 1400,
    priceUnit: 'day',
    village: 'Chevella East',
    distanceKm: 5.1,
    availableText: 'Needed: Thu – Fri morning',
    specs: ['Trolley required', '2 days work', '1.4 t load'],
    status: 'active',
    postedAgo: '32 mins ago',
    withOperator: true,
  },
  {
    id: 'ex-drone-sprayer-3',
    ownerId: 'farmer-srinivas',
    ownerName: 'Srinivas Goud',
    ownerRating: 4.9,
    completedDeals: 21,
    verified: true,
    listingKind: 'offer',
    dealType: 'share',
    category: 'Sprayer & Drone',
    title: '10L Agri-Spray Drone (Precision Mist)',
    description:
      'Cover 1 acre in 8 minutes with minimal chemical waste. Ideal for chilli, tomato, and leafy greens. Co-op group discount available when 2+ neighboring farms book together.',
    priceAmount: 420,
    priceUnit: 'acre',
    village: 'Moinabad',
    distanceKm: 9.4,
    availableText: 'Slots open tomorrow',
    specs: ['10L Tank', 'GPS Mapping', 'Operator Included'],
    imageUrl: EXCHANGE_IMAGES.drone,
    status: 'active',
    postedAgo: '1 hr ago',
    withOperator: true,
    condition: 'Like New',
  },
  {
    id: 'ex-rotavator-4',
    ownerId: 'farmer-venkat',
    ownerName: 'Venkat Reddy',
    ownerRating: 4.7,
    completedDeals: 19,
    verified: true,
    listingKind: 'offer',
    dealType: 'rent',
    category: 'Implements',
    title: '6-Foot Heavy Rotavator Tiller Attachment',
    description:
      'Orange multi-speed steel rotavator compatible with any 35–55 HP tractor. Freshly sharpened blades for deep soil preparation before onion and carrot beds.',
    priceAmount: 350,
    priceUnit: 'hr',
    village: 'Shankarpally',
    distanceKm: 11.8,
    availableText: 'Available all week',
    specs: ['42 Blades', '6 ft Width', '3-Point Hitch'],
    imageUrl: EXCHANGE_IMAGES.rotavator,
    status: 'active',
    postedAgo: '2 hrs ago',
    withOperator: false,
    condition: 'Very Good',
  },
  {
    id: 'ex-harvester-5',
    ownerId: 'farmer-prakash',
    ownerName: 'Prakash Rao',
    ownerRating: 4.8,
    completedDeals: 28,
    verified: true,
    listingKind: 'offer',
    dealType: 'rent',
    category: 'Harvester',
    title: 'Compact Multi-Crop Combine Harvester',
    description:
      'High-efficiency harvester ready for paddy, maize, and pulse plots. Zero grain-loss sieve calibration completed last week.',
    priceAmount: 2200,
    priceUnit: 'acre',
    village: 'Shadnagar Belt',
    distanceKm: 18.5,
    availableText: 'Next open: Sat – Mon',
    specs: ['Multi-Crop', 'Grain Tank', '2-Person Crew'],
    imageUrl: EXCHANGE_IMAGES.harvester,
    status: 'active',
    postedAgo: '3 hrs ago',
    withOperator: true,
    condition: 'Serviced',
  },
  {
    id: 'ex-solar-pump-6',
    ownerId: 'farmer-anitha',
    ownerName: 'Kavitha M.',
    ownerRating: 5.0,
    completedDeals: 9,
    verified: true,
    listingKind: 'offer',
    dealType: 'sell',
    category: 'Irrigation',
    title: '5 HP Solar Irrigation Pump Set (Complete)',
    description:
      'Upgrading to a 10 HP borewell unit. Selling my reliable 2-year-old 5 HP solar panel + submersible pump kit with controller. Clean output for up to 5 acres.',
    priceAmount: 68500,
    priceUnit: 'fixed',
    village: 'Rajendranagar',
    distanceKm: 6.3,
    availableText: 'Inspect anytime at farm',
    specs: ['5 HP DC Pump', '6 Solar Panels', '2 yrs Used'],
    imageUrl: EXCHANGE_IMAGES.solarPump,
    status: 'active',
    postedAgo: '5 hrs ago',
    condition: 'Good',
  },
  {
    id: 'ex-need-drone-7',
    ownerId: 'farmer-mahesh',
    ownerName: 'Maheshwari B.',
    ownerRating: 4.9,
    completedDeals: 7,
    verified: true,
    listingKind: 'need',
    dealType: 'share',
    category: 'Sprayer & Drone',
    title: 'Looking to Share Spraying Drone (3 Acres Chilli)',
    description:
      'Need organic neem spray across 3 acres of green chilli before weekend rains. Happy to split mobilization fee with nearby Moinabad farmers.',
    priceAmount: 450,
    priceUnit: 'acre',
    village: 'Moinabad South',
    distanceKm: 8.7,
    availableText: 'Urgent · Next 48 hours',
    specs: ['3 Acres', 'Neem Spray', 'Cost-share OK'],
    status: 'active',
    postedAgo: '4 hrs ago',
  },
  {
    id: 'ex-need-crates-8',
    ownerId: 'farmer-naresh',
    ownerName: 'Naresh Kumar',
    ownerRating: 4.6,
    completedDeals: 15,
    verified: false,
    listingKind: 'need',
    dealType: 'buy',
    category: 'Crates & Storage',
    title: 'Want 80 Used Ventilated Tomato Crates',
    description:
      'Expanding harvest dispatch volume. Willing to buy stackable 25 kg HDPE vegetable crates in good condition near Hyderabad or Bowenpally.',
    priceAmount: 190,
    priceUnit: 'crate',
    village: 'Medchal',
    distanceKm: 15.2,
    availableText: 'Can pick up this week',
    specs: ['25 kg size', 'HDPE Ventilated', '80 units'],
    status: 'active',
    postedAgo: '6 hrs ago',
  },
];

export const INITIAL_EXCHANGE_THREADS: Record<string, ExchangeMessage[]> = {
  'ex-tractor-mahindra-1': [
    {
      id: 'm1',
      senderName: 'Ramesh Naik',
      isMe: false,
      text: 'Namaste! Tractor is freshly serviced and available with trolley starting 6 AM tomorrow.',
      time: '09:12 AM',
    },
  ],
  'ex-need-tractor-2': [
    {
      id: 'm2',
      senderName: 'Lakshmi Devi',
      isMe: false,
      text: 'Hi, I need it mainly for crate loading and transport to Kothapet by 8 AM. Can pay advance via UPI after confirming slot.',
      time: '09:28 AM',
    },
  ],
};

export const CATEGORY_OPTIONS: Array<'All' | EquipmentCategory> = [
  'All',
  'Tractor',
  'Harvester',
  'Sprayer & Drone',
  'Implements',
  'Irrigation',
  'Crates & Storage',
];
