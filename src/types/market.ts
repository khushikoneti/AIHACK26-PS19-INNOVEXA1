export type LanguageCode =
  | 'en'
  | 'te'
  | 'hi'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'mr'
  | 'bn'
  | 'pa'
  | 'gu'
  | 'or';

export type CropName =
  | 'Tomato'
  | 'Onion'
  | 'Potato'
  | 'Brinjal'
  | 'Banana'
  | 'Mango'
  | 'Rice'
  | 'Wheat'
  | 'Cotton'
  | 'Groundnut'
  | 'Chilli'
  | 'Maize'
  | 'Turmeric';

export const SHORT_TERM_CROPS: CropName[] = [
  'Tomato',
  'Onion',
  'Potato',
  'Brinjal',
  'Banana',
  'Mango',
];

export const LONG_TERM_CROPS: CropName[] = [
  'Rice',
  'Wheat',
  'Cotton',
  'Groundnut',
  'Chilli',
  'Maize',
  'Turmeric',
];

export interface FarmerProfile {
  farmerId: string;
  name: string;
  mobile: string;
  aadhaarLast4?: string;
  hasFaceEnrolled?: boolean;
  state: string;
  preferredLanguage: string;
  createdAt: string;
}

export interface MandiOption {
  state: string;
  district: string;
  mandi: string;
  distanceKm: number;
  transportCost: number;
}

export interface MetaCatalog {
  crops: CropName[];
  mandisByCrop: Record<string, MandiOption[]>;
  totalRecords: number;
  latestDate: string;
  lastLoadedAt: string;
}

export interface MandiComparisonItem {
  state: string;
  district: string;
  mandi: string;
  distanceKm: number;
  transportCostPerQuintal: number;
  latestDate: string;
  modalPrice: number;
  predictedPrice?: number;
  netPrice: number;
  predictedNetPrice?: number;
  totalNetRevenue: number;
  isSelected: boolean;
  isBest: boolean;
  dataSource: string;
}

export interface UrgentAlert {
  type: 'price_surge' | 'price_drop' | 'arrival_glut' | 'rain_disruption';
  severity: 'warning' | 'urgent';
  params: Record<string, string | number>;
}

export interface EmergencyAdvisory {
  crop: CropName;
  state: string;
  district: string;
  mandi: string;
  quantityQuintals: number;
  latestPrice: {
    date: string;
    minPrice: number;
    maxPrice: number;
    modalPrice: number;
    arrivalsTonnes: number;
    rainfallMm: number;
    dataSource: string;
  };
  transportCostPerQuintal: number;
  distanceKm: number;
  netSellingPrice: number;
  totalNetRevenue: number;
  weeklyChangePct: number;
  avg30Price: number;
  recommendation: 'SELL_NOW' | 'WAIT_IF_POSSIBLE' | 'CONSIDER_OTHER_MANDI';
  bestMandi: MandiComparisonItem;
  comparisons: MandiComparisonItem[];
  alerts: UrgentAlert[];
  recentHistory: Array<{
    date: string;
    modalPrice: number;
    minPrice: number;
    maxPrice: number;
  }>;
  preprocessing: {
    missingDaysFilled: number;
    outliersSmoothed: number;
  };
}

export interface LongTermAdvisory {
  crop: CropName;
  state: string;
  district: string;
  mandi: string;
  horizonDays: number;
  quantityQuintals: number;
  latestDate: string;
  currentModalPrice: number;
  weekAheadPrice: number;
  weekAheadDate: string;
  horizonEndPrice: number;
  horizonEndDate: string;
  predictedChangePct: number;
  transportCostPerQuintal: number;
  currentNetPrice: number;
  predictedNetPrice: number;
  recommendation: 'SELL_NOW' | 'WAIT' | 'CONSIDER_OTHER_MANDI';
  bestMandi: MandiComparisonItem;
  comparisons: MandiComparisonItem[];
  metrics: {
    modelName: string;
    mape: number;
    baselineMape: number;
    directionAccuracy: number;
    confidence: 'high' | 'moderate' | 'low';
    trainDays: number;
    testDays: number;
    missingDaysFilled: number;
    outliersSmoothed: number;
  };
  exogenous: {
    avgRecentArrivals: number;
    arrivalChangePct: number;
    recentRainMmTotal: number;
    avgDailyRainMm: number;
  };
  historical: Array<{
    date: string;
    modalPrice: number;
    isInterpolated: boolean;
  }>;
  forecast: Array<{
    date: string;
    predictedPrice: number;
    lowerBound: number;
    upperBound: number;
  }>;
}
