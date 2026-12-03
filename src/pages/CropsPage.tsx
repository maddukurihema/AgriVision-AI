import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Loader2, Plus, ScanSearch, Sprout, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { CropRecord } from '../services/api';

const GROWTH_STAGES = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Harvest-Ready'];
const HEALTH_STATUSES = ['Healthy', 'Watch', 'Infected'];

export default function CropsPage() {
  const { user, apiFetch } = useAuth();
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<CropRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [cropName, setCropName] = useState('');
  const [variety, setVariety] = useState('');
  const [sowingDate, setSowingDate] = useState(new Date().toISOString().slice(0, 10));
  const [farmLocation, setFarmLocation] = useState(user?.farmLocation || '');
  const [growthStage, setGrowthStage] = useState('Vegetative');
  const [healthStatus, setHealthStatus] = useState('Healthy');
  const [acreage, setAcreage] = useState('1.5');
  const [notes, setNotes] = useState('');

  const loadCrops = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ crops: CropRecord[] }>('/api/crops');
      setCrops(res.crops);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to fetch crops.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadCrops();
  }, [loadCrops]);

  const openAddModal = () => {
    setEditingCrop(null);
    setCropName('');
    setVariety('Standard');
    setSowingDate(new Date().toISOString().slice(0, 10));
    setFarmLocation(user?.farmLocation || 'Guntur, Andhra Pradesh');
    setGrowthStage('Vegetative');
    setHealthStatus('Healthy');
    setAcreage('1.5');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (crop: CropRecord) => {
    setEditingCrop(crop);
    setCropName(crop.cropName);
    setVariety(crop.variety || 'Standard');
    setSowingDate(crop.sowingDate);
    setFarmLocation(crop.farmLocation);
    setGrowthStage(crop.growthStage);
    setHealthStatus(crop.healthStatus);
    setAcreage(String(crop.acreage || 1));
    setNotes(crop.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        cropName: cropName.trim(),
        variety: variety.trim() || 'Standard',
        sowingDate,
        farmLocation: farmLocation.trim(),
        growthStage,
        healthStatus,
        acreage: Number(acreage) || 1,
        notes: notes.trim(),
      };

      if (editingCrop) {
        await apiFetch(`/api/crops/${editingCrop.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/crops', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setModalOpen(false);
      await loadCrops();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save crop.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/crops/${id}`, { method: 'DELETE' });
      setCrops((prev) => prev.filter((c) => c.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete crop.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-6">
        <div>
          <h2 className="text-lg font-semibold text-stone-950">Registered Crop Plots</h2>
          <p className="mt-1 text-xs text-stone-500">
            Track sowing dates, growth stages, plot locations, and linked disease inspections.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add Crop Plot</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-stone-500 p-4">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading crop ledger...</span>
        </div>
      ) : crops.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center">
          <Sprout className="mx-auto h-9 w-9 text-emerald-800 mb-3" />
          <h3 className="text-base font-semibold text-stone-950">No crop plots registered yet</h3>
          <p className="mt-1 text-sm text-stone-600 max-w-md mx-auto">
            Add your active crops with sowing dates and locations to monitor health changes across scans.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Crop Plot</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {crops.map((crop) => (
            <div
              key={crop.id}
              className="rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-stone-950">{crop.cropName}</h3>
                    <p className="text-xs text-stone-500">
                      {crop.variety} · <span className="font-mono tabular-nums">{crop.acreage} acres</span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      crop.healthStatus === 'Healthy'
                        ? 'text-emerald-700'
                        : crop.healthStatus === 'Infected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {crop.healthStatus}
                  </span>
                </div>

                <dl className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-stone-500">Location</dt>
                    <dd className="font-medium text-stone-800">{crop.farmLocation}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500">Sowing Date</dt>
                    <dd className="font-mono tabular-nums text-stone-800">{crop.sowingDate}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500">Growth Stage</dt>
                    <dd className="font-medium text-stone-800">{crop.growthStage}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500">Linked Scans</dt>
                    <dd className="font-mono tabular-nums text-stone-800">{crop.scanCount ?? 0}</dd>
                  </div>
                </dl>

                {crop.recentDetections && crop.recentDetections.length > 0 && (
                  <div className="mt-4 border-t border-stone-100 pt-3">
                    <p className="text-[11px] font-semibold text-stone-700 mb-1.5">Recent Scans</p>
                    <ul className="space-y-1 text-xs text-stone-600">
                      {crop.recentDetections.map((d) => (
                        <li key={d.id} className="flex justify-between gap-2">
                          <span className="truncate">{d.predictedDisease}</span>
                          <span className="font-mono tabular-nums shrink-0">{d.confidence.toFixed(0)}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between gap-2">
                <Link
                  to="/detect"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:underline"
                >
                  <ScanSearch className="h-3.5 w-3.5" />
                  <span>Scan Leaf</span>
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(crop)}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50"
                    aria-label={`Edit ${crop.cropName}`}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(crop.id)}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-red-50 hover:text-red-700"
                    aria-label={`Delete ${crop.cropName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-stone-200 bg-white p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-stone-950">
                {editingCrop ? 'Edit Crop Plot' : 'Add Crop Plot'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Crop Name</label>
                  <input
                    type="text"
                    required
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    placeholder="Tomato"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Variety</label>
                  <input
                    type="text"
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    placeholder="Arka Rakshak"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Sowing Date</label>
                  <input
                    type="date"
                    required
                    value={sowingDate}
                    onChange={(e) => setSowingDate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Acreage</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={acreage}
                    onChange={(e) => setAcreage(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Farm Location</label>
                <input
                  type="text"
                  required
                  value={farmLocation}
                  onChange={(e) => setFarmLocation(e.target.value)}
                  placeholder="Block B, Guntur"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Growth Stage</label>
                  <select
                    value={growthStage}
                    onChange={(e) => setGrowthStage(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                  >
                    {GROWTH_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Health Status</label>
                  <select
                    value={healthStatus}
                    onChange={(e) => setHealthStatus(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                  >
                    {HEALTH_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Field Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Irrigation schedule, soil condition, or scouting observations"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Save Crop</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
