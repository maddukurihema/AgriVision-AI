import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { DetectionRecord } from '../services/api';
import { downloadDetectionPdf } from '../utils/pdfReport';

export default function ReportsPage() {
  const { user, apiFetch } = useAuth();
  const [reports, setReports] = useState<DetectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Healthy' | 'Infected' | 'Uncertain'>('ALL');
  const [selectedReport, setSelectedReport] = useState<DetectionRecord | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ reports: DetectionRecord[] }>('/api/reports/detections');
      setReports(res.reports);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to fetch detection reports.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const filtered = reports.filter((r) => {
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      r.cropType.toLowerCase().includes(term) ||
      r.predictedDisease.toLowerCase().includes(term) ||
      r.imageName.toLowerCase().includes(term);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-stone-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by crop, disease, or image name..."
            className="w-full rounded-lg border border-stone-300 pl-10 pr-4 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
          {(['ALL', 'Healthy', 'Infected', 'Uncertain'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-stone-950 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {tab === 'ALL' ? 'All Scans' : tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-stone-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading inspection reports...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto h-9 w-9 text-stone-400 mb-2" />
            <p className="text-sm font-semibold text-stone-900">No matching inspection reports</p>
            <p className="mt-1 text-xs text-stone-500">
              Complete a crop leaf scan to generate downloadable PDF pathology reports.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-[#f7f9f7] text-xs text-stone-500">
                  <th className="py-3 pl-6 pr-4 font-medium">Report ID</th>
                  <th className="py-3 pr-4 font-medium">Date</th>
                  <th className="py-3 pr-4 font-medium">Crop</th>
                  <th className="py-3 pr-4 font-medium">Diagnosis</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  <th className="py-3 pr-4 text-right font-medium">Confidence</th>
                  <th className="py-3 pl-4 pr-6 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50">
                    <td className="py-3.5 pl-6 pr-4 font-mono tabular-nums text-xs text-stone-600">
                      #AGV-{r.id}
                    </td>
                    <td className="py-3.5 pr-4 font-mono tabular-nums text-xs text-stone-600">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-stone-900">{r.cropType}</td>
                    <td className="py-3.5 pr-4 text-stone-700">{r.predictedDisease}</td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          r.status === 'Healthy'
                            ? 'text-emerald-700'
                            : r.status === 'Infected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {r.status === 'Healthy' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        <span>{r.status}</span>
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-stone-800">
                      {r.confidence.toFixed(1)}%
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(r)}
                        className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadDetectionPdf(r, user)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-stone-200 bg-white p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono tabular-nums text-stone-500">
                  Report #AGV-{selectedReport.id} · {new Date(selectedReport.createdAt).toLocaleString()}
                </p>
                <h3 className="mt-1 text-xl font-bold text-stone-950">
                  {selectedReport.predictedDisease}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              <img
                src={selectedReport.imageDataUrl}
                alt={selectedReport.predictedDisease}
                className="h-full w-full object-contain"
              />
            </div>

            <p className="text-sm text-stone-700 leading-relaxed">{selectedReport.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-stone-200 pt-4">
              <div>
                <h4 className="text-xs font-semibold text-stone-900 mb-2">Observed Symptoms</h4>
                <ul className="space-y-1 text-xs text-stone-700">
                  {selectedReport.symptoms.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-stone-900 mb-2">Next Steps</h4>
                <ul className="space-y-1 text-xs text-stone-700">
                  {selectedReport.nextSteps.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-stone-200 pt-4">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => downloadDetectionPdf(selectedReport, user)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF Report</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
