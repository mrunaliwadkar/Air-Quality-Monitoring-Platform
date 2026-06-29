import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Copy, Check, Settings, MapPin, Key, Wifi, RefreshCw, X, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Device, AlertThresholds } from '../types/device';

const DEFAULT_THRESHOLDS: AlertThresholds = {
  aqi: 100,
  pm25: 35.4,
  pm10: 150.0,
  co2: 1000.0,
  temperature: { min: 15.0, max: 35.0 },
  humidity: { min: 20.0, max: 80.0 }
};

const DeviceManager: React.FC = () => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);

  // Form states
  const [newDeviceId, setNewDeviceId] = useState('');
  const [newName, setNewName] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [newLat, setNewLat] = useState('0');
  const [newLng, setNewLng] = useState('0');
  const [formError, setFormError] = useState<string | null>(null);

  // Edit threshold states
  const [editAqi, setEditAqi] = useState<number>(100);
  const [editPm25, setEditPm25] = useState<number>(35.4);
  const [editPm10, setEditPm10] = useState<number>(150);
  const [editCo2, setEditCo2] = useState<number>(1000);
  const [editTempMin, setEditTempMin] = useState<number>(15);
  const [editTempMax, setEditTempMax] = useState<number>(35);
  const [editHumMin, setEditHumMin] = useState<number>(20);
  const [editHumMax, setEditHumMax] = useState<number>(80);

  // Fetch Devices Query
  const { data: devicesData, isLoading, isError, error, refetch } = useQuery<{ devices: Device[] }>({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await fetch('/api/v1/devices', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Failed to fetch devices');
      }
      return res.json();
    },
    enabled: !!token
  });

  const devices = devicesData?.devices || [];

  // Create Device Mutation
  const createDeviceMutation = useMutation({
    mutationFn: async (newDevice: Partial<Device>) => {
      const res = await fetch('/api/v1/devices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newDevice)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create device');
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      setIsCreateOpen(false);
      resetCreateForm();
    },
    onError: (err: any) => {
      setFormError(err.message);
    }
  });

  // Edit Device thresholds Mutation
  const updateDeviceMutation = useMutation({
    mutationFn: async ({ deviceId, payload }: { deviceId: string; payload: Partial<Device> }) => {
      const res = await fetch(`/api/v1/devices/${deviceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update device thresholds');
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      setEditingDevice(null);
    },
    onError: (err: any) => {
      alert(err.message);
    }
  });

  // Delete Device Mutation
  const deleteDeviceMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const res = await fetch(`/api/v1/devices/${deviceId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to delete device');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
    },
    onError: (err: any) => {
      alert(err.message);
    }
  });

  const resetCreateForm = () => {
    setNewDeviceId('');
    setNewName('');
    setNewRoom('');
    setNewLat('0');
    setNewLng('0');
    setFormError(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!newDeviceId.trim() || !newName.trim() || !newRoom.trim()) {
      setFormError('Please fill in all required fields.');
      return;
    }

    const coordinates: [number, number] = [parseFloat(newLng), parseFloat(newLat)];
    if (isNaN(coordinates[0]) || isNaN(coordinates[1])) {
      setFormError('Coordinates must be valid numbers.');
      return;
    }

    createDeviceMutation.mutate({
      deviceId: newDeviceId.trim(),
      name: newName.trim(),
      location: {
        type: 'Point',
        coordinates,
        roomOrArea: newRoom.trim()
      },
      alertThresholds: DEFAULT_THRESHOLDS
    });
  };

  const startEditing = (device: Device) => {
    setEditingDevice(device);
    setEditAqi(device.alertThresholds.aqi);
    setEditPm25(device.alertThresholds.pm25);
    setEditPm10(device.alertThresholds.pm10);
    setEditCo2(device.alertThresholds.co2);
    setEditTempMin(device.alertThresholds.temperature.min);
    setEditTempMax(device.alertThresholds.temperature.max);
    setEditHumMin(device.alertThresholds.humidity.min);
    setEditHumMax(device.alertThresholds.humidity.max);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDevice) return;

    updateDeviceMutation.mutate({
      deviceId: editingDevice.deviceId,
      payload: {
        name: editingDevice.name,
        status: editingDevice.status,
        alertThresholds: {
          aqi: editAqi,
          pm25: editPm25,
          pm10: editPm10,
          co2: editCo2,
          temperature: { min: editTempMin, max: editTempMax },
          humidity: { min: editHumMin, max: editHumMax }
        }
      }
    });
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStatusBadge = (status: Device['status']) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            Active
          </span>
        );
      case 'inactive':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">
            Inactive
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
            Maintenance
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground m-0">Registered IoT Devices</h2>
          <p className="text-muted-foreground mt-1">Manage air quality sensor nodes, set alerts thresholds, and copy ingestion keys.</p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/95 transition-all shadow-md shadow-primary/20 active:scale-[0.98] cursor-pointer text-sm"
        >
          <Plus className="w-4 h-4" />
          Register Device
        </button>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <RefreshCw className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted-foreground font-medium text-sm">Loading devices list...</p>
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-500 flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-base m-0">Failed to load devices</h4>
            <p className="text-rose-500/80 text-sm mt-1">{(error as any)?.message || 'An error occurred.'}</p>
            <button
              onClick={() => refetch()}
              className="mt-3 px-4 py-2 bg-rose-500 text-white font-semibold rounded-lg hover:bg-rose-600 transition-colors text-xs"
            >
              Retry Connection
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !isError && devices.length === 0 && (
        <div className="glass-card text-center py-16 flex flex-col items-center justify-center">
          <Wifi className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <h3 className="font-bold text-lg text-foreground">No Registered Devices</h3>
          <p className="text-muted-foreground text-sm max-w-sm mt-2 mx-auto">
            You don't have any sensor nodes registered yet. Register your first device to start streaming live air telemetry.
          </p>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="mt-6 px-5 py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-colors text-sm shadow-md shadow-primary/10"
          >
            Register Device Now
          </button>
        </div>
      )}

      {/* Device grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {devices.map((device) => (
          <div key={device.deviceId} className="glass-card hover:border-primary/20 dark:hover:border-primary/30 flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-bold text-lg text-foreground m-0">{device.name}</h3>
                  <code className="text-xs text-primary font-mono font-semibold bg-primary/5 dark:bg-primary/10 px-2 py-0.5 rounded mt-1.5 block w-fit">
                    {device.deviceId}
                  </code>
                </div>
                {getStatusBadge(device.status)}
              </div>

              {/* Info Details */}
              <div className="space-y-3.5 border-t border-border/60 pt-4 text-sm">
                <div className="flex items-center gap-3.5 text-muted-foreground">
                  <MapPin className="w-4 h-4 shrink-0 text-sky-500" />
                  <span className="text-foreground/90 font-medium">
                    {device.location.roomOrArea}
                    <span className="text-xs text-muted-foreground block mt-0.5">
                      Lat: {device.location.coordinates[1]}, Lng: {device.location.coordinates[0]}
                    </span>
                  </span>
                </div>

                {/* API Token Key */}
                <div className="bg-muted/50 rounded-xl p-3 border border-border/40">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Key className="w-3.5 h-3.5 text-indigo-400" />
                      X-Device-Token (Secret Key)
                    </span>
                    <button
                      onClick={() => copyToClipboard(device.secretKey, device.deviceId)}
                      className="text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                      title="Copy Key to Clipboard"
                    >
                      {copiedId === device.deviceId ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-500 font-bold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <code className="text-[11px] font-mono select-all text-foreground break-all bg-card border border-border/30 rounded px-2 py-1 block mt-1">
                    {device.secretKey}
                  </code>
                </div>

                {/* Threshold limits grid preview */}
                <div className="pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                    <Settings className="w-3.5 h-3.5" />
                    Alert Thresholds
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-[11px] text-center font-medium">
                    <div className="bg-card border border-border/40 p-1.5 rounded-lg">
                      <div className="text-muted-foreground">AQI</div>
                      <div className="font-bold text-foreground mt-0.5">{device.alertThresholds.aqi}</div>
                    </div>
                    <div className="bg-card border border-border/40 p-1.5 rounded-lg">
                      <div className="text-muted-foreground">PM2.5</div>
                      <div className="font-bold text-foreground mt-0.5">{device.alertThresholds.pm25}</div>
                    </div>
                    <div className="bg-card border border-border/40 p-1.5 rounded-lg">
                      <div className="text-muted-foreground">CO2</div>
                      <div className="font-bold text-foreground mt-0.5">{device.alertThresholds.co2} ppm</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 border-t border-border/60 pt-4 mt-5">
              <button
                onClick={() => startEditing(device)}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground font-semibold rounded-lg hover:bg-secondary/80 hover:text-foreground transition-all cursor-pointer text-xs"
              >
                <Settings className="w-3.5 h-3.5" />
                Configure Thresholds
              </button>
              <button
                onClick={() => {
                  if (confirm(`Are you sure you want to delete ${device.name}? This will delete all registered reading logs.`)) {
                    deleteDeviceMutation.mutate(device.deviceId);
                  }
                }}
                className="p-2 border border-border hover:bg-rose-500/10 hover:border-rose-500/30 text-muted-foreground hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
                title="Delete Device"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* REGISTER MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card rounded-2xl max-w-lg w-full border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <h3 className="font-bold text-lg text-foreground m-0">Register New Node</h3>
              <button onClick={() => setIsCreateOpen(false)} className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Device Identifier (deviceId) *
                  </label>
                  <input
                    type="text"
                    value={newDeviceId}
                    onChange={(e) => setNewDeviceId(e.target.value)}
                    placeholder="e.g. SN-ENV-301X"
                    className="w-full glass-input"
                    required
                  />
                  <span className="text-[10px] text-muted-foreground mt-1 block font-medium">Alphanumeric name that corresponds to sensor telemetry payloads</span>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Display Name *
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Conference Room East"
                    className="w-full glass-input"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Room / Area Name *
                  </label>
                  <input
                    type="text"
                    value={newRoom}
                    onChange={(e) => setNewRoom(e.target.value)}
                    placeholder="e.g. Floor 3, Meeting space B"
                    className="w-full glass-input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={newLat}
                    onChange={(e) => setNewLat(e.target.value)}
                    className="w-full glass-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={newLng}
                    onChange={(e) => setNewLng(e.target.value)}
                    className="w-full glass-input"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-6">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-secondary text-secondary-foreground font-semibold rounded-xl hover:bg-secondary/80 transition-colors text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createDeviceMutation.isPending}
                  className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/95 shadow-md shadow-primary/10 transition-colors text-sm cursor-pointer"
                >
                  {createDeviceMutation.isPending ? (
                    <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    'Register'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* THRESHOLD EDIT MODAL */}
      {editingDevice && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card rounded-2xl max-w-xl w-full border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <h3 className="font-bold text-lg text-foreground m-0">Threshold Settings: {editingDevice.name}</h3>
              <button onClick={() => setEditingDevice(null)} className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    AQI Warning Limit
                  </label>
                  <input
                    type="number"
                    value={editAqi}
                    onChange={(e) => setEditAqi(parseFloat(e.target.value))}
                    className="w-full glass-input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    PM2.5 ug/m³ Threshold
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editPm25}
                    onChange={(e) => setEditPm25(parseFloat(e.target.value))}
                    className="w-full glass-input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    PM10 ug/m³ Threshold
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editPm10}
                    onChange={(e) => setEditPm10(parseFloat(e.target.value))}
                    className="w-full glass-input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    CO2 ppm Threshold
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editCo2}
                    onChange={(e) => setEditCo2(parseFloat(e.target.value))}
                    className="w-full glass-input"
                    required
                  />
                </div>

                <div className="col-span-2 border-t border-border/60 pt-3">
                  <h4 className="text-xs font-bold uppercase text-muted-foreground mb-3">Temperature Warning Range (°C)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Min Temp</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editTempMin}
                        onChange={(e) => setEditTempMin(parseFloat(e.target.value))}
                        className="w-full glass-input"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Max Temp</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editTempMax}
                        onChange={(e) => setEditTempMax(parseFloat(e.target.value))}
                        className="w-full glass-input"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="col-span-2 border-t border-border/60 pt-3">
                  <h4 className="text-xs font-bold uppercase text-muted-foreground mb-3">Humidity Warning Range (%)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Min Hum</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editHumMin}
                        onChange={(e) => setEditHumMin(parseFloat(e.target.value))}
                        className="w-full glass-input"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Max Hum</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editHumMax}
                        onChange={(e) => setEditHumMax(parseFloat(e.target.value))}
                        className="w-full glass-input"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-6">
                <button
                  type="button"
                  onClick={() => setEditingDevice(null)}
                  className="px-4 py-2 bg-secondary text-secondary-foreground font-semibold rounded-xl hover:bg-secondary/80 transition-colors text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateDeviceMutation.isPending}
                  className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/95 shadow-md shadow-primary/10 transition-colors text-sm cursor-pointer"
                >
                  {updateDeviceMutation.isPending ? (
                    <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    'Save Thresholds'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeviceManager;
