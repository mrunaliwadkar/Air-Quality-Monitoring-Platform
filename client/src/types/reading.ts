export interface Metrics {
  aqi: number;
  pm25: number;
  pm10: number;
  co2: number;
  temperature: number;
  humidity: number;
}

export interface Reading {
  _id?: string;
  deviceId: string;
  timestamp: string;
  metrics: Metrics;
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  createdAt?: string;
}

export interface Alert {
  _id: string;
  deviceId: string;
  readingId: string;
  metric: 'aqi' | 'pm25' | 'pm10' | 'co2' | 'temperature' | 'humidity';
  value: number;
  thresholdLimit: number;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  resolved: boolean;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}
