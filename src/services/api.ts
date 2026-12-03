export interface AttentionRegion {
  x: number;
  y: number;
  radius: number;
  intensity: number;
  label: string;
}

export interface DetectionRecord {
  id: number;
  userId: number;
  cropId: number | null;
  cropType: string;
  imageName: string;
  imageDataUrl: string;
  predictedDisease: string;
  status: 'Healthy' | 'Infected' | 'Uncertain';
  confidence: number;
  uncertaintyWarning: boolean;
  severity: 'None' | 'Low' | 'Moderate' | 'High';
  description: string;
  symptoms: string[];
  nextSteps: string[];
  attentionRegions: AttentionRegion[];
  modelUsed: string;
  createdAt: string;
}

export interface CropRecord {
  id: number;
  userId: number;
  cropName: string;
  variety: string;
  sowingDate: string;
  farmLocation: string;
  growthStage: string;
  healthStatus: string;
  acreage: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  scanCount?: number;
  recentDetections?: Array<{
    id: number;
    predictedDisease: string;
    status: string;
    confidence: number;
    createdAt: string;
  }>;
}

export interface RagSourceRef {
  id: string;
  title: string;
  category: string;
  publisher: string;
}

export interface ChatMessageRecord {
  id: number;
  userId: number;
  role: 'user' | 'assistant';
  language: 'en' | 'te';
  content: string;
  sources: RagSourceRef[];
  guidanceTier: 'educational' | 'verified_extension' | 'expert_consult_advised';
  createdAt: string;
}

export interface CurrentWeatherResponse {
  location: {
    name: string;
    region: string;
    country: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    observedAt: string;
    temperatureC: number;
    humidityPct: number;
    rainfallMm: number;
    windSpeedKmh: number;
    condition: string;
    weatherCode: number;
  };
  environmentalIndicator: {
    heuristicScore: number;
    category: string;
    factors: string[];
    calibrationNotice: string;
  };
  source: string;
}

export interface ForecastWeatherResponse {
  location: {
    name: string;
    region: string;
    country: string;
  };
  daily: Array<{
    date: string;
    condition: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationMm: number;
    humidityMeanPct: number;
    windMaxKmh: number;
  }>;
  next24Hours: Array<{
    time: string;
    temperatureC: number;
    humidityPct: number;
    precipitationMm: number;
  }>;
  source: string;
}

export interface DashboardAnalyticsResponse {
  hasLiveData: boolean;
  summary: {
    totalScans: number;
    healthyPct: number;
    infectedCount: number;
    highRiskCount: number;
    trackedCropsCount: number;
  };
  recentDetections: DetectionRecord[];
  cropsOverview: CropRecord[];
  weeklyTrend: Array<{ day: string; healthy: number; infected: number; total: number }>;
}

export interface DiseaseAnalyticsResponse {
  totalRecords: number;
  diseaseDistribution: Array<{ name: string; count: number }>;
  cropStats: Array<{ crop: string; healthy: number; infected: number; uncertain: number }>;
  monthlyTrends: Array<{ period: string; healthy: number; infected: number }>;
  telemetry: {
    activeVisionModel: string;
    averageConfidencePct: number | null;
    uncertainCount: number;
    evaluationNotice: string;
  };
}
