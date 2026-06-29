import React, { useState, useEffect, useReducer, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { Cpu, Thermometer, Droplets, Wind, RefreshCw, Activity, Bell, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { Device } from '../types/device';
import type { Reading, Alert } from '../types/reading';

// Reducer for real-time telemetry buffer
interface DashboardState {
  readings: Reading[];
  latestReading: Reading | null;
}

type DashboardAction =
  | { type: 'SET_INITIAL_READINGS'; payload: Reading[] }
  | { type: 'ADD_NEW_READING'; payload: Reading };

const dashboardReducer = (state: DashboardState, action: DashboardAction): DashboardState => {
  switch (action.type) {
    case 'SET_INITIAL_READINGS': {
      const sorted = [...action.payload].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      return {
        readings: sorted.slice(-50), // Cap live chart data to last 50 entries
        latestReading: sorted[sorted.length - 1] || null
      };
    }
    case 'ADD_NEW_READING': {
      const exists = state.readings.some(
        (r) => new Date(r.timestamp).getTime() === new Date(action.payload.timestamp).getTime()
      );
      if (exists) return state;

      const newReadings = [...state.readings, action.payload].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );

      if (newReadings.length > 50) {
        newReadings.shift();
      }

      return {
        readings: newReadings,
        latestReading: action.payload
      };
    }
    default:
      return state;
  }
};

const Dashboard: React.FC = () => {
  const { token } = useAuth();
  const { socket, isConnected, subscribeToDevice, unsubscribeFromDevice } = useSocket();

  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [liveState, dispatch] = useReducer(dashboardReducer, { readings: [], latestReading: null });
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [isAlertsLoading, setIsAlertsLoading] = useState(false);

  // Ref to track subscriptions to prevent double sub
  const currentSubbedId = useRef<string>('');

  // 1. Fetch User Devices
  const { data: devicesData, isLoading: isDevicesLoading } = useQuery<{ devices: Device[] }>({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await fetch('/api/v1/devices', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch devices');
      return res.json();
    },
    enabled: !!token
  });

  const devices = devicesData?.devices || [];

  // Set default selected device once loaded
  useEffect(() => {
    if (devices.length > 0 && !selectedDeviceId) {
      setSelectedDeviceId(devices[0].deviceId);
    }
  }, [devices, selectedDeviceId]);

  // Find currently active device config
  const activeDevice = devices.find((d) => d.deviceId === selectedDeviceId);

  // 2. Fetch Initial History for selected device
  const fetchHistory = async (deviceId: string) => {
    try {
      const res = await fetch(`/api/v1/metrics/${deviceId}?range=24h`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        dispatch({ type: 'SET_INITIAL_READINGS', payload: data.readings || [] });
      }
    } catch (err) {
      console.error('Error fetching metrics history:', err);
    }
  };

  // 3. Fetch Active Alerts for selected device
  const fetchActiveAlerts = async (deviceId: string) => {
    setIsAlertsLoading(true);
    try {
      const res = await fetch(`/api/v1/alerts?resolved=false&deviceId=${deviceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveAlerts(data.alerts || []);
      }
    } catch (err) {
      console.error('Error fetching alerts:', err);
    } finally {
      setIsAlertsLoading(false);
    }
  };

  // 4. WebSocket integration for real-time readings & alerts
  useEffect(() => {
    if (!selectedDeviceId || !socket) return;

    // Fetch initial state
    fetchHistory(selectedDeviceId);
    fetchActiveAlerts(selectedDeviceId);

    // Unsubscribe from previous and subscribe to new
    if (currentSubbedId.current) {
      unsubscribeFromDevice(currentSubbedId.current);
    }
    subscribeToDevice(selectedDeviceId);
    currentSubbedId.current = selectedDeviceId;

    // Listen for live readings
    const handleNewReading = (reading: Reading) => {
      if (reading.deviceId === selectedDeviceId) {
        dispatch({ type: 'ADD_NEW_READING', payload: reading });
      }
    };

    // Listen for live alerts
    const handleNewAlert = (alert: Alert) => {
      if (alert.deviceId === selectedDeviceId) {
        setActiveAlerts((prev) => {
          // Avoid duplicate alerts in list
          if (prev.some((a) => a._id === alert._id)) return prev;
          return [alert, ...prev];
        });
      }
    };

    socket.on('reading:latest', handleNewReading);
    socket.on('alert:triggered', handleNewAlert);

    return () => {
      socket.off('reading:latest', handleNewReading);
      socket.off('alert:triggered', handleNewAlert);
    };
  }, [selectedDeviceId, socket, isConnected]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (currentSubbedId.current && socket) {
        unsubscribeFromDevice(currentSubbedId.current);
      }
    };
  }, [socket]);

  // Helper to determine AQI severity details
  const getAqiConfig = (aqi: number) => {
    if (aqi <= 50) return { color: '#10B981', textColor: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Good', textClass: 'text-emerald-500' };
    if (aqi <= 100) return { color: '#FBBF24', textColor: 'text-amber-500', bg: 'bg-amber-400/10', label: 'Moderate', textClass: 'text-amber-500' };
    if (aqi <= 150) return { color: '#F97316', textColor: 'text-orange-500', bg: 'bg-orange-500/10', label: 'Unhealthy for Sensitive', textClass: 'text-orange-500' };
    if (aqi <= 200) return { color: '#EF4444', textColor: 'text-rose-500', bg: 'bg-rose-500/10', label: 'Unhealthy', textClass: 'text-rose-500' };
    if (aqi <= 300) return { color: '#8B5CF6', textColor: 'text-violet-500', bg: 'bg-violet-500/10', label: 'Very Unhealthy', textClass: 'text-violet-500' };
    return { color: '#7F1D1D', textColor: 'text-red-950', bg: 'bg-red-950/10', label: 'Hazardous', textClass: 'text-rose-900 font-bold dark:text-rose-700' };
  };

  const currentReading = liveState.latestReading;
  const currentAqi = currentReading?.metrics.aqi ?? 0;
  const aqiInfo = getAqiConfig(currentAqi);

  // Dash calculations for Circular Gauge
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  // Map AQI 0-500 to percentage
  const aqiPercentage = Math.min(100, Math.max(0, (currentAqi / 500) * 100));
  const strokeDashoffset = circumference - (aqiPercentage / 100) * circumference;

  // Threshold breach check functions
  const isThresholdBreached = (metric: keyof Reading['metrics'], value: number) => {
    if (!activeDevice) return false;
    const thresholds = activeDevice.alertThresholds;

    if (metric === 'aqi') return value > thresholds.aqi;
    if (metric === 'pm25') return value > thresholds.pm25;
    if (metric === 'pm10') return value > thresholds.pm10;
    if (metric === 'co2') return value > thresholds.co2;
    if (metric === 'temperature') {
      return value < thresholds.temperature.min || value > thresholds.temperature.max;
    }
    if (metric === 'humidity') {
      return value < thresholds.humidity.min || value > thresholds.humidity.max;
    }
    return false;
  };

  const formatChartTime = (timeStr: string) => {
    try {
      const d = new Date(timeStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return timeStr;
    }
  };

  if (isDevicesLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground font-medium text-sm">Synchronizing dashboard widgets...</p>
      </div>
    );
  }

  if (devices.length === 0) {
    return (
      <div className="glass-card text-center py-20 max-w-2xl mx-auto mt-10">
        <Cpu className="w-16 h-16 text-muted-foreground/30 mx-auto mb-6" />
        <h3 className="text-xl font-bold text-foreground">No Registered IoT Nodes</h3>
        <p className="text-muted-foreground text-sm max-w-md mt-3 mx-auto">
          You need at least one registered sensor device to populate the telemetry dashboard. Go to the Device Manager page to register a device.
        </p>
        <a
          href="/devices"
          className="inline-flex items-center gap-2 px-5 py-3 mt-6 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/95 shadow-lg shadow-primary/20 transition-all text-sm"
        >
          Go to Device Manager
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Device Selector & Subtitle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground m-0">Live Environmental Stream</h2>
          <p className="text-muted-foreground text-sm mt-1">Real-time telemetries from local sensor nodes.</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Select Node:
          </label>
          <select
            value={selectedDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="bg-card border border-border rounded-xl px-4 py-2.5 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-sm hover:bg-muted/40 transition-colors"
          >
            {devices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.name} ({device.deviceId})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid: Gauge + Secondary Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: AQI Circular Gauge */}
        <div className="glass-card flex flex-col items-center justify-center text-center p-8 bg-gradient-to-b from-card to-card/90">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Air Quality Index (AQI)</h3>
          
          <div className="relative w-44 h-44 flex items-center justify-center my-2">
            {/* SVG Arc Ring */}
            <svg className="w-full h-full transform -rotate-90">
              {/* Background Circle */}
              <circle
                cx="88"
                cy="88"
                r={radius}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="12"
                fill="transparent"
              />
              {/* Progress Circle */}
              <circle
                cx="88"
                cy="88"
                r={radius}
                stroke={aqiInfo.color}
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>

            {/* Centered Numbers */}
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-5xl font-extrabold text-foreground tracking-tighter leading-none">
                {currentReading ? currentAqi : '--'}
              </span>
              <span className={`text-xs font-bold uppercase tracking-wider mt-2.5 px-2.5 py-0.5 rounded-full ${aqiInfo.bg} ${aqiInfo.textColor}`}>
                {currentReading ? aqiInfo.label : 'Waiting...'}
              </span>
            </div>
          </div>

          <div className="w-full mt-4 border-t border-border/50 pt-4 flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Scale: 0 - 500</span>
            <span className="flex items-center gap-1">
              <Info className="w-3.5 h-3.5" />
              US EPA standard AQI
            </span>
          </div>
        </div>

        {/* Right 2/3: Metrics Cards Grid */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          
          {/* Card: PM2.5 */}
          <div className={`glass-card p-5 flex flex-col justify-between transition-all duration-300 ${
            currentReading && isThresholdBreached('pm25', currentReading.metrics.pm25)
              ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-500/10 shadow-lg shadow-rose-500/5'
              : ''
          }`}>
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-3">
                <span className="text-xs font-bold uppercase tracking-wider">PM2.5 Fine Dust</span>
                <Wind className="w-4 h-4 text-sky-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight">
                  {currentReading ? currentReading.metrics.pm25.toFixed(1) : '--'}
                </span>
                <span className="text-xs text-muted-foreground font-semibold">µg/m³</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-medium border-t border-border/50 pt-3">
              <span className="text-muted-foreground">Threshold</span>
              <span className="text-foreground">{activeDevice?.alertThresholds.pm25} µg/m³</span>
            </div>
          </div>

          {/* Card: PM10 */}
          <div className={`glass-card p-5 flex flex-col justify-between transition-all duration-300 ${
            currentReading && isThresholdBreached('pm10', currentReading.metrics.pm10)
              ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-500/10 shadow-lg shadow-rose-500/5'
              : ''
          }`}>
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-3">
                <span className="text-xs font-bold uppercase tracking-wider">PM10 Coarse Dust</span>
                <Wind className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight">
                  {currentReading ? currentReading.metrics.pm10.toFixed(1) : '--'}
                </span>
                <span className="text-xs text-muted-foreground font-semibold">µg/m³</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-medium border-t border-border/50 pt-3">
              <span className="text-muted-foreground">Threshold</span>
              <span className="text-foreground">{activeDevice?.alertThresholds.pm10} µg/m³</span>
            </div>
          </div>

          {/* Card: CO2 */}
          <div className={`glass-card p-5 flex flex-col justify-between transition-all duration-300 ${
            currentReading && isThresholdBreached('co2', currentReading.metrics.co2)
              ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-500/10 shadow-lg shadow-rose-500/5'
              : ''
          }`}>
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-3">
                <span className="text-xs font-bold uppercase tracking-wider">Carbon Dioxide</span>
                <Activity className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight">
                  {currentReading ? currentReading.metrics.co2.toFixed(0) : '--'}
                </span>
                <span className="text-xs text-muted-foreground font-semibold">ppm</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-medium border-t border-border/50 pt-3">
              <span className="text-muted-foreground">Threshold</span>
              <span className="text-foreground">{activeDevice?.alertThresholds.co2} ppm</span>
            </div>
          </div>

          {/* Card: Temperature */}
          <div className={`glass-card p-5 flex flex-col justify-between transition-all duration-300 ${
            currentReading && isThresholdBreached('temperature', currentReading.metrics.temperature)
              ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-500/10 shadow-lg shadow-rose-500/5'
              : ''
          }`}>
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-3">
                <span className="text-xs font-bold uppercase tracking-wider">Temperature</span>
                <Thermometer className="w-4 h-4 text-rose-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight">
                  {currentReading ? currentReading.metrics.temperature.toFixed(1) : '--'}
                </span>
                <span className="text-xs text-muted-foreground font-semibold">°C</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-[11px] font-medium border-t border-border/50 pt-3">
              <span className="text-muted-foreground">Normal Range</span>
              <span className="text-foreground">{activeDevice?.alertThresholds.temperature.min} - {activeDevice?.alertThresholds.temperature.max} °C</span>
            </div>
          </div>

          {/* Card: Humidity */}
          <div className={`glass-card p-5 flex flex-col justify-between transition-all duration-300 ${
            currentReading && isThresholdBreached('humidity', currentReading.metrics.humidity)
              ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-500/10 shadow-lg shadow-rose-500/5'
              : ''
          }`}>
            <div>
              <div className="flex items-center justify-between text-muted-foreground mb-3">
                <span className="text-xs font-bold uppercase tracking-wider">Relative Humidity</span>
                <Droplets className="w-4 h-4 text-blue-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight">
                  {currentReading ? currentReading.metrics.humidity.toFixed(1) : '--'}
                </span>
                <span className="text-xs text-muted-foreground font-semibold">%</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-[11px] font-medium border-t border-border/50 pt-3">
              <span className="text-muted-foreground">Normal Range</span>
              <span className="text-foreground">{activeDevice?.alertThresholds.humidity.min} - {activeDevice?.alertThresholds.humidity.max} %</span>
            </div>
          </div>

          {/* Card: Live Connection details */}
          <div className="glass-card p-5 flex flex-col justify-between border-dashed border-border">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">Sync Status</span>
              <div className="flex items-center gap-2 mt-2">
                <span className={`w-3 h-3 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse-green' : 'bg-rose-500 animate-pulse-ring'}`}></span>
                <span className="font-bold text-sm text-foreground">{isConnected ? 'ONLINE' : 'OFFLINE'}</span>
              </div>
            </div>
            <div className="text-[10px] text-muted-foreground font-medium border-t border-border/50 pt-3">
              Last ingestion packet:<br />
              <span className="font-mono text-foreground">{currentReading ? new Date(currentReading.timestamp).toLocaleTimeString() : 'N/A'}</span>
            </div>
          </div>

        </div>
      </div>

      {/* Second Row: Chart & Alerts Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Live Chart Widget (2/3 width) */}
        <div className="xl:col-span-2 glass-card p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-lg text-foreground m-0">Real-Time Ingestion Analytics</h3>
              <p className="text-muted-foreground text-xs mt-0.5">High-frequency buffer streaming live environmental readings.</p>
            </div>
            <span className="flex items-center gap-1.5 text-xs font-bold text-primary font-mono uppercase bg-primary/5 dark:bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-full">
              <Activity className="w-3.5 h-3.5 text-primary animate-pulse" />
              Live Buffer: {liveState.readings.length} pts
            </span>
          </div>

          <div className="h-72 w-full">
            {liveState.readings.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={liveState.readings} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAqi" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorCo2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={formatChartTime}
                    stroke="#94a3b8"
                    fontSize={10}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    stroke="#94a3b8"
                    fontSize={10}
                    tickLine={false}
                    label={{ value: 'AQI', angle: -90, position: 'insideLeft', style: { fill: '#94a3b8', fontSize: 10 } }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#94a3b8"
                    fontSize={10}
                    tickLine={false}
                    label={{ value: 'CO2 (ppm)', angle: 90, position: 'insideRight', style: { fill: '#94a3b8', fontSize: 10 } }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderColor: 'rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                    labelFormatter={(label) => new Date(label).toLocaleString()}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="metrics.aqi"
                    name="AQI"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorAqi)"
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="metrics.co2"
                    name="CO2 (ppm)"
                    stroke="#10b981"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#colorCo2)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground/50" />
                <span className="text-xs font-semibold">Streaming buffer empty. Waiting for device ingestion packet...</span>
              </div>
            )}
          </div>
        </div>

        {/* Live Device Alerts Drawer (1/3 width) */}
        <div className="glass-card p-6 flex flex-col h-[384px]">
          <div className="flex items-center justify-between border-b border-border/50 pb-4 mb-4">
            <h3 className="font-bold text-lg text-foreground flex items-center gap-2 m-0">
              <Bell className="w-5 h-5 text-rose-500" />
              Node Incident Center
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-500">
              {activeAlerts.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {isAlertsLoading ? (
              <div className="flex items-center justify-center h-full gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Checking log history...</span>
              </div>
            ) : activeAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center py-6">
                <Info className="w-8 h-8 text-emerald-500/40 mb-2" />
                <span className="text-xs font-bold text-foreground">Zero Active Anomalies</span>
                <span className="text-[11px] text-muted-foreground mt-1 block">Sensor metrics are safely within registered threshold ranges.</span>
              </div>
            ) : (
              activeAlerts.map((alert) => (
                <div
                  key={alert._id}
                  className={`p-3 rounded-xl border text-xs relative flex flex-col gap-1.5 transition-all ${
                    alert.severity === 'critical'
                      ? 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                      : 'bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="uppercase tracking-wide">{alert.metric} Violation</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase ${
                      alert.severity === 'critical' ? 'bg-rose-500/15' : 'bg-amber-500/15'
                    }`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-foreground/90 font-medium text-[11px]">{alert.message}</p>
                  <div className="flex justify-between items-center text-[10px] text-muted-foreground mt-1 border-t border-border/20 pt-1.5">
                    <span>Val: {alert.value} (Limit: {alert.thresholdLimit})</span>
                    <span>{new Date(alert.createdAt).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
