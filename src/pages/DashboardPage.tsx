import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CloudSun,
  Droplets,
  MessageSquare,
  ScanSearch,
  Sprout,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import type { CurrentWeatherResponse, DashboardAnalyticsResponse } from '../services/api';

const DEMO_WEEKLY_PREVIEW = [
  { day: 'Mon', healthy: 4, infected: 1, total: 5 },
  { day: 'Tue', healthy: 3, infected: 2, total: 5 },
  { day: 'Wed', healthy: 5, infected: 0, total: 5 },
  { day: 'Thu', healthy: 4, infected: 1, total: 5 },
  { day: 'Fri', healthy: 6, infected: 1, total: 7 },
  { day: 'Sat', healthy: 3, infected: 0, total: 3 },
  { day: 'Sun', healthy: 5, infected: 1, total: 6 },
];

export default function DashboardPage() {
  const { user, apiFetch } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardAnalyticsResponse | null>(null);
  const [weather, setWeather] = useState<CurrentWeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const loc = encodeURIComponent(user?.farmLocation || 'Guntur');
        const [dashRes, weatherRes] = await Promise.allSettled([
          apiFetch<DashboardAnalyticsResponse>('/api/analytics/dashboard'),
          fetch(`/api/weather/current?location=${loc}`).then((r) => (r.ok ? r.json() : null)),
        ]);

        if (!active) return;
        if (dashRes.status === 'fulfilled') {
          setDashboard(dashRes.value);
        } else {
          setError(dashRes.reason?.message || 'Unable to load dashboard metrics.');
        }

        if (weatherRes.status === 'fulfilled' && weatherRes.value) {
          setWeather(weatherRes.value);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [apiFetch, user?.farmLocation]);

  const hasLiveScans = (dashboard?.summary.totalScans ?? 0) > 0;
  const chartData = hasLiveScans ? dashboard!.weeklyTrend : DEMO_WEEKLY_PREVIEW;

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-6">
        <div>
          <h2 className="text-xl font-bold text-stone-950">
            Welcome back, {user?.fullName || 'Grower'}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            {user?.farmLocation || 'Farm location unset'} · Primary crops: {user?.primaryCrops || 'Not specified'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/detect"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
          >
            <ScanSearch className="h-4 w-4" />
            <span>Scan Crop Leaf</span>
          </Link>
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Ask AI Agronomist</span>
          </Link>
          <Link
            to="/crops"
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap"
          >
            <Sprout className="h-4 w-4" />
            <span>Manage Crops</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">Total Crop Scans</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-stone-950">
            {loading ? '—' : dashboard?.summary.totalScans ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {hasLiveScans ? 'Saved in PostgreSQL ledger' : 'Run your first leaf scan'}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">Healthy Crop Percentage</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {loading ? '—' : hasLiveScans ? `${dashboard!.summary.healthyPct}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {hasLiveScans ? 'Across completed inspections' : 'Awaiting first scan'}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">Detected Diseases</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-amber-700">
            {loading ? '—' : dashboard?.summary.infectedCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">Flagged symptomatic samples</p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">High-Risk &amp; Uncertain Alerts</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-red-700">
            {loading ? '—' : dashboard?.summary.highRiskCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">Needs scouting or expert review</p>
        </div>
      </div>

      {/* Main Grid: Trend Chart + Weather Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-semibold text-stone-950">
                7-Day Leaf Inspection Trend
              </h3>
              <p className="text-xs text-stone-500">
                {hasLiveScans
                  ? 'Live healthy vs symptomatic counts from your account'
                  : 'Sample demo trend shown until you record your first scan'}
              </p>
            </div>
            {!hasLiveScans && (
              <span className="text-xs font-medium text-amber-800">Demo Preview Data</span>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#57534e' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#57534e' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="healthy"
                  name="Healthy"
                  stroke="#059669"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="infected"
                  name="Infected / Flagged"
                  stroke="#d97706"
                  fill="#fef3c7"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weather Summary Card */}
        <div className="lg:col-span-4 rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-emerald-900">
                <CloudSun className="h-5 w-5" />
                <h3 className="text-base font-semibold text-stone-950">Live Field Weather</h3>
              </div>
              <Link to="/weather" className="text-xs font-medium text-emerald-800 hover:underline">
                Full Forecast
              </Link>
            </div>

            {weather ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-semibold text-stone-900">
                    {weather.location.name}
                    {weather.location.region ? `, ${weather.location.region}` : ''}
                  </p>
                  <p className="text-xs text-stone-500">{weather.current.condition} · Open-Meteo</p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-2">
                    <Thermometer className="h-4 w-4 text-stone-500" />
                    <div>
                      <p className="text-xs text-stone-500">Temp</p>
                      <p className="text-sm font-semibold font-mono tabular-nums">
                        {weather.current.temperatureC}°C
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-stone-500" />
                    <div>
                      <p className="text-xs text-stone-500">Humidity</p>
                      <p className="text-sm font-semibold font-mono tabular-nums">
                        {weather.current.humidityPct}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CloudSun className="h-4 w-4 text-stone-500" />
                    <div>
                      <p className="text-xs text-stone-500">Rainfall</p>
                      <p className="text-sm font-semibold font-mono tabular-nums">
                        {weather.current.rainfallMm} mm
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wind className="h-4 w-4 text-stone-500" />
                    <div>
                      <p className="text-xs text-stone-500">Wind</p>
                      <p className="text-sm font-semibold font-mono tabular-nums">
                        {weather.current.windSpeedKmh} km/h
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100">
                  <p className="text-xs font-semibold text-stone-800">
                    Moisture Indicator: {weather.environmentalIndicator.category} (
                    <span className="font-mono tabular-nums">
                      {weather.environmentalIndicator.heuristicScore}/100
                    </span>
                    )
                  </p>
                  <p className="mt-1 text-xs text-stone-500 leading-relaxed">
                    {weather.environmentalIndicator.factors[0]}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-stone-500">
                Weather summary unavailable for your current location string. Update location in Weather Monitoring.
              </p>
            )}
          </div>

          <Link
            to="/weather"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:underline"
          >
            <span>Inspect 7-day forecast &amp; risk heuristic</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Bottom Row: Recent Detections + Crop Health Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-stone-950">Recent Disease Detections</h3>
            <Link to="/reports" className="text-xs font-medium text-emerald-800 hover:underline">
              View All Reports
            </Link>
          </div>

          {dashboard?.recentDetections && dashboard.recentDetections.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs text-stone-500">
                    <th className="py-2.5 pr-4 font-medium">Crop</th>
                    <th className="py-2.5 pr-4 font-medium">Diagnosis</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {dashboard.recentDetections.map((d) => (
                    <tr key={d.id} className="hover:bg-stone-50">
                      <td className="py-3 pr-4 font-medium text-stone-900">{d.cropType}</td>
                      <td className="py-3 pr-4 text-stone-700">{d.predictedDisease}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            d.status === 'Healthy'
                              ? 'text-emerald-700'
                              : d.status === 'Infected'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {d.status === 'Healthy' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          <span>{d.status}</span>
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-stone-700">
                        {d.confidence.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-stone-600 mb-3">
                No crop leaf scans recorded yet. Upload a leaf photograph or test our sample specimen to populate live detections.
              </p>
              <Link
                to="/detect"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <ScanSearch className="h-4 w-4" />
                <span>Run First Leaf Scan</span>
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-stone-950">Crop Health Overview</h3>
            <Link to="/crops" className="text-xs font-medium text-emerald-800 hover:underline">
              Open Ledger
            </Link>
          </div>

          {dashboard?.cropsOverview && dashboard.cropsOverview.length > 0 ? (
            <div className="divide-y divide-stone-100">
              {dashboard.cropsOverview.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">
                      {c.cropName} · {c.variety}
                    </p>
                    <p className="text-xs text-stone-500 truncate">
                      {c.growthStage} · {c.farmLocation}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      c.healthStatus === 'Healthy'
                        ? 'text-emerald-700'
                        : c.healthStatus === 'Infected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {c.healthStatus}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-stone-600 mb-3">
                No crop plots added yet. Track sowing dates, stages, and plot-level disease scans in Crop Management.
              </p>
              <Link
                to="/crops"
                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
              >
                <Sprout className="h-4 w-4" />
                <span>Add First Crop Plot</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
