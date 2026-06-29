import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { Cpu, Download, RefreshCw, AlertTriangle, Calendar, Info, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Device } from '../types/device';

interface TrendItem {
  bucket: string;
  avgAqi: number;
  avgPm25: number;
  avgPm10: number;
  avgCo2: number;
  avgTemperature: number;
  avgHumidity: number;
}

const Analytics: React.FC = () => {
  const { token } = useAuth();
  
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [range, setRange] = useState<string>('24h');
  const [interval, setInterval] = useState<string>('1h');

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
  React.useEffect(() => {
    if (devices.length > 0 && !selectedDeviceId) {
      setSelectedDeviceId(devices[0].deviceId);
    }
  }, [devices, selectedDeviceId]);

  // Determine standard intervals when range changes to keep it sensible
  React.useEffect(() => {
    if (range === '24h') {
      setInterval('15m');
    } else if (range === '7d') {
      setInterval('1h');
    } else if (range === '30d') {
      setInterval('1d');
    }
  }, [range]);

  // 2. Fetch Historical Trends Data using Mongoose Downsampling
  const { data: trendsData, isLoading: isTrendsLoading, isError, error, refetch } = useQuery<{ trends: TrendItem[] }>({
    queryKey: ['analytics', selectedDeviceId, range, interval],
    queryFn: async () => {
      const res = await fetch(`/api/v1/analytics/${selectedDeviceId}/trends?range=${range}&interval=${interval}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load trends data');
      return res.json();
    },
    enabled: !!selectedDeviceId && !!token
  });

  const trends = trendsData?.trends || [];

  // Export to CSV client-side
  const handleCSVExport = () => {
    if (trends.length === 0) return;

    const headers = [
      'Timestamp Bucket',
      'Avg AQI',
      'Avg PM2.5 (ug/m3)',
      'Avg PM10 (ug/m3)',
      'Avg CO2 (ppm)',
      'Avg Temp (C)',
      'Avg Humidity (%)'
    ];

    const rows = trends.map((item) => [
      new Date(item.bucket).toLocaleString(),
      item.avgAqi.toFixed(1),
      item.avgPm25.toFixed(2),
      item.avgPm10.toFixed(2),
      item.avgCo2.toFixed(1),
      item.avgTemperature.toFixed(1),
      item.avgHumidity.toFixed(1)
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    
    const dateStr = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `Aeroguard_trends_${selectedDeviceId}_${range}_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatBucketTime = (bucketStr: string) => {
    try {
      const d = new Date(bucketStr);
      if (range === '24h') {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit' });
    } catch {
      return bucketStr;
    }
  };

  if (isDevicesLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground font-medium text-sm">Querying historical databases...</p>
      </div>
    );
  }

  if (devices.length === 0) {
    return (
      <div className="glass-card text-center py-20 max-w-2xl mx-auto mt-10">
        <Cpu className="w-16 h-16 text-muted-foreground/30 mx-auto mb-6" />
        <h3 className="text-xl font-bold text-foreground">No Registered IoT Nodes</h3>
        <p className="text-muted-foreground text-sm max-w-md mt-3 mx-auto">
          Go to the Device Manager page to register a device.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top filter section */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Node dropdown */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Sensor Node</label>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
            >
              {devices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.name} ({device.deviceId})
                </option>
              ))}
            </select>
          </div>

          {/* Time range */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Historical Window</label>
            <div className="flex border border-border rounded-xl overflow-hidden bg-background">
              {['24h', '7d', '30d'].map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`flex-1 py-2 text-sm font-semibold border-none cursor-pointer transition-colors ${
                    range === r ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted/40'
                  }`}
                >
                  {r === '24h' ? '24 Hours' : r === '7d' ? '7 Days' : '30 Days'}
                </button>
              ))}
            </div>
          </div>

          {/* Bucketing interval */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Sampling Interval</label>
            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
            >
              {range === '24h' && (
                <>
                  <option value="15m">15 Minutes</option>
                  <option value="1h">1 Hour</option>
                </>
              )}
              {range === '7d' && (
                <>
                  <option value="1h">1 Hour</option>
                  <option value="6h">6 Hours</option>
                  <option value="1d">1 Day</option>
                </>
              )}
              {range === '30d' && (
                <>
                  <option value="1d">1 Day</option>
                  <option value="1w">1 Week</option>
                </>
              )}
            </select>
          </div>

        </div>

        {/* CSV Export Action */}
        <div className="flex items-end self-start md:self-end">
          <button
            onClick={handleCSVExport}
            disabled={trends.length === 0 || isTrendsLoading}
            className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-secondary hover:bg-secondary/80 disabled:opacity-50 text-foreground font-semibold rounded-xl border border-border active:scale-[0.98] transition-all cursor-pointer text-sm shadow-sm"
          >
            <Download className="w-4 h-4 text-sky-500" />
            Export to CSV
          </button>
        </div>
      </div>

      {/* Main trends graph */}
      <div className="glass-card p-6 flex flex-col justify-between min-h-[420px]">
        <div className="flex items-center justify-between mb-8 border-b border-border/50 pb-4">
          <h3 className="font-bold text-lg text-foreground flex items-center gap-2 m-0">
            <BarChart2 className="w-5 h-5 text-primary" />
            Double-Axis Co-relationship Curve
          </h3>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            Sample Size: {trends.length} data buckets
          </span>
        </div>

        {/* Loading state */}
        {isTrendsLoading && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16">
            <RefreshCw className="w-8 h-8 text-primary animate-spin" />
            <p className="text-muted-foreground font-semibold text-xs">Aggregating historical metrics...</p>
          </div>
        )}

        {/* Error state */}
        {isError && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-rose-500/5 rounded-xl border border-rose-500/20 text-rose-500 text-center gap-3 py-16">
            <AlertTriangle className="w-8 h-8" />
            <p className="font-bold text-sm">Failed to generate trends</p>
            <p className="text-rose-500/80 text-xs">{(error as any)?.message || 'Endpoint connection failed'}</p>
            <button onClick={() => refetch()} className="px-4 py-1.5 bg-rose-500 text-white rounded-lg text-xs font-semibold hover:bg-rose-600 transition-colors">
              Retry Query
            </button>
          </div>
        )}

        {/* Chart View */}
        {!isTrendsLoading && !isError && trends.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12 text-muted-foreground gap-2 py-16">
            <Info className="w-10 h-10 text-muted-foreground/40" />
            <span className="text-sm font-bold text-foreground">No History Data Available</span>
            <span className="text-xs max-w-sm mt-1">Make sure the simulated sensor is active and posting telemetry for device "{selectedDeviceId}".</span>
          </div>
        )}

        {!isTrendsLoading && !isError && trends.length > 0 && (
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trends} margin={{ top: 10, right: -5, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorAqiArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.1)" vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tickFormatter={formatBucketTime}
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  dy={10}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#2563eb"
                  fontSize={10}
                  tickLine={false}
                  label={{ value: 'Air Quality Index (AQI)', angle: -90, position: 'insideLeft', style: { fill: '#2563eb', fontSize: 10, fontWeight: 600 } }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#10b981"
                  fontSize={10}
                  tickLine={false}
                  label={{ value: 'CO₂ Content (ppm)', angle: 90, position: 'insideRight', style: { fill: '#10b981', fontSize: 10, fontWeight: 600 } }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                  labelFormatter={(label) => new Date(label).toLocaleString()}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 500 }} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="avgAqi"
                  name="AQI Average"
                  stroke="#2563eb"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorAqiArea)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgCo2"
                  name="CO₂ Average (ppm)"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgTemperature"
                  name="Temp Average (°C)"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
