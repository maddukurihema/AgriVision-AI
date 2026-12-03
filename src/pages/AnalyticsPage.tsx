import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, Loader2, ScanSearch } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import type { DiseaseAnalyticsResponse } from '../services/api';

const PIE_COLORS = ['#059669', '#d97706', '#dc2626', '#0f766e', '#65a30d'];

export default function AnalyticsPage() {
  const { apiFetch } = useAuth();
  const [data, setData] = useState<DiseaseAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await apiFetch<DiseaseAnalyticsResponse>('/api/analytics/diseases');
        if (active) setData(res);
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load analytics.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [apiFetch]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-stone-500 p-6">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading disease analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {error}
      </div>
    );
  }

  const isEmpty = !data || data.totalRecords === 0;

  return (
    <div className="space-y-6">
      {/* Honest Model & Evaluation Summary */}
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-emerald-800 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-stone-950">
              AI Pipeline &amp; Model Evaluation Transparency
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
              <div>
                <p className="text-stone-500">Active Vision Engine</p>
                <p className="mt-0.5 font-semibold text-stone-900">
                  {data?.telemetry.activeVisionModel}
                </p>
              </div>
              <div>
                <p className="text-stone-500">Observed Scan Confidence Mean</p>
                <p className="mt-0.5 font-semibold font-mono tabular-nums text-stone-900">
                  {data?.telemetry.averageConfidencePct !== null && data?.telemetry.averageConfidencePct !== undefined
                    ? `${data.telemetry.averageConfidencePct}% across ${data.totalRecords} scans`
                    : 'No user scans recorded yet'}
                </p>
              </div>
              <div>
                <p className="text-stone-500">Uncertain / Low-Confidence Flagged</p>
                <p className="mt-0.5 font-semibold font-mono tabular-nums text-stone-900">
                  {data?.telemetry.uncertainCount ?? 0}
                </p>
              </div>
            </div>
            <p className="text-xs text-stone-600 pt-1 leading-relaxed">
              {data?.telemetry.evaluationNotice}
            </p>
          </div>
        </div>
      </div>

      {isEmpty ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center">
          <h3 className="text-base font-semibold text-stone-950">No analytics data recorded yet</h3>
          <p className="mt-1 text-sm text-stone-600 max-w-md mx-auto">
            Analytics charts populate automatically from your real PostgreSQL leaf scan history. Run at least one crop leaf inspection to generate distributions and trends.
          </p>
          <Link
            to="/detect"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <ScanSearch className="h-4 w-4" />
            <span>Analyze First Leaf</span>
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-6">
              <h3 className="text-base font-semibold text-stone-950 mb-4">
                Crop-Wise Health vs Infection Statistics
              </h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.cropStats} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="crop" tick={{ fontSize: 12, fill: '#57534e' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#57534e' }} />
                    <Tooltip />
                    <Bar dataKey="healthy" name="Healthy" fill="#059669" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="infected" name="Infected" fill="#dc2626" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="uncertain" name="Uncertain" fill="#d97706" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-6">
              <h3 className="text-base font-semibold text-stone-950 mb-4">
                Disease Class Distribution
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.diseaseDistribution}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {data.diseaseDistribution.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-stone-700">
                {data.diseaseDistribution.slice(0, 5).map((item, idx) => (
                  <li key={item.name} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {idx + 1}. {item.name}
                    </span>
                    <span className="font-mono tabular-nums font-semibold">{item.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <h3 className="text-base font-semibold text-stone-950 mb-4">Monthly Detection Volume</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyTrends} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#57534e' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#57534e' }} />
                  <Tooltip />
                  <Bar dataKey="healthy" name="Healthy" stackId="a" fill="#059669" />
                  <Bar dataKey="infected" name="Infected / Uncertain" stackId="a" fill="#d97706" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
