export interface Location {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
  roomOrArea: string;
}

export interface TemperatureThreshold {
  min: number;
  max: number;
}

export interface HumidityThreshold {
  min: number;
  max: number;
}

export interface AlertThresholds {
  aqi: number;
  pm25: number;
  pm10: number;
  co2: number;
  temperature: TemperatureThreshold;
  humidity: HumidityThreshold;
}

export interface Device {
  _id?: string;
  deviceId: string;
  name: string;
  status: 'active' | 'inactive' | 'maintenance';
  ownerId: string;
  secretKey: string;
  location: Location;
  alertThresholds: AlertThresholds;
  lastSeen?: string;
  createdAt?: string;
  updatedAt?: string;
}
