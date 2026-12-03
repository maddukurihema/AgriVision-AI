import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Loader2,
  ScanSearch,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { CropRecord, DetectionRecord } from '../services/api';
import { downloadDetectionPdf } from '../utils/pdfReport';

const CROP_OPTIONS = [
  'Tomato',
  'Potato',
  'Rice (Paddy)',
  'Maize (Corn)',
  'Chilli / Pepper',
  'Cotton',
  'Wheat',
  'Apple / Orchard',
  'Grape',
  'Other Crop',
];

const SAMPLE_LEAVES = [
  {
    label: 'Tomato Blight Specimen',
    cropType: 'Tomato',
    url: '/src/assets/images/crop_tomato_blight_1796304135103.jpg',
    fileName: 'sample_tomato_blight.jpg',
  },
  {
    label: 'Healthy Rice Specimen',
    cropType: 'Rice (Paddy)',
    url: '/src/assets/images/crop_healthy_rice_1796304134374.jpg',
    fileName: 'sample_healthy_rice.jpg',
  },
];

export default function DiseaseDetectionPage() {
  const { user, apiFetch } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [history, setHistory] = useState<DetectionRecord[]>([]);

  const [selectedCropType, setSelectedCropType] = useState('Tomato');
  const [selectedCropId, setSelectedCropId] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>('leaf_sample.jpg');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<DetectionRecord | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [cropsRes, histRes] = await Promise.all([
        apiFetch<{ crops: CropRecord[] }>('/api/crops'),
        apiFetch<{ detections: DetectionRecord[] }>('/api/detection/history'),
      ]);
      setCrops(cropsRes.crops);
      setHistory(histRes.detections);
    } catch (err) {
      console.error('Failed to load detection workspace data:', err);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFileSelected = (file: File) => {
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a valid JPEG, PNG, or WebP leaf photograph.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Image size must be under 6 MB.');
      return;
    }
    setSelectedFile(file);
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(String(reader.result));
      setActiveResult(null);
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSample = async (sample: (typeof SAMPLE_LEAVES)[number]) => {
    setError(null);
    setSelectedCropType(sample.cropType);
    setImageName(sample.fileName);
    setSelectedFile(null);
    setActiveResult(null);
    try {
      const resp = await fetch(sample.url);
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = () => {
        setPreviewUrl(String(reader.result));
      };
      reader.readAsDataURL(blob);
    } catch {
      setError('Unable to load sample leaf image.');
    }
  };

  const handleAnalyze = async () => {
    if (!previewUrl && !selectedFile) {
      setError('Please select or drop a crop leaf image first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      let result: { detection: DetectionRecord };
      if (selectedFile) {
        const formData = new FormData();
        formData.append('image', selectedFile);
        formData.append('cropType', selectedCropType);
        if (selectedCropId) formData.append('cropId', selectedCropId);
        result = await apiFetch<{ detection: DetectionRecord }>('/api/detection/analyze', {
          method: 'POST',
          body: formData,
        });
      } else {
        result = await apiFetch<{ detection: DetectionRecord }>('/api/detection/analyze', {
          method: 'POST',
          body: JSON.stringify({
            imageDataUrl: previewUrl,
            imageName,
            cropType: selectedCropType,
            cropId: selectedCropId ? Number(selectedCropId) : undefined,
          }),
        });
      }
      setActiveResult(result.detection);
      setShowHeatmap(true);
      setHistory((prev) => [result.detection, ...prev]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'AI analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const displayedImage = activeResult?.imageDataUrl || previewUrl;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload & Controls */}
        <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-stone-950">Upload Crop Leaf Image</h2>
            <p className="mt-1 text-xs text-stone-500">
              JPEG, PNG, or WebP up to 6 MB. Clear single-leaf photos in natural daylight yield the highest confidence.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cropTypeSelect" className="block text-xs font-semibold text-stone-700 mb-1.5">
                Crop Species
              </label>
              <select
                id="cropTypeSelect"
                value={selectedCropType}
                onChange={(e) => setSelectedCropType(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
              >
                {CROP_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="linkedPlotSelect" className="block text-xs font-semibold text-stone-700 mb-1.5">
                Link Registered Plot (Optional)
              </label>
              <select
                id="linkedPlotSelect"
                value={selectedCropId}
                onChange={(e) => {
                  setSelectedCropId(e.target.value);
                  const found = crops.find((c) => String(c.id) === e.target.value);
                  if (found) setSelectedCropType(found.cropName);
                }}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
              >
                <option value="">Standalone Scan</option>
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.cropName} ({c.farmLocation})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileSelected(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              dragActive
                ? 'border-emerald-600 bg-emerald-50/70'
                : 'border-stone-300 bg-[#f7f9f7] hover:border-emerald-700'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelected(file);
              }}
            />
            <Upload className="mx-auto h-7 w-7 text-emerald-800 mb-2" />
            <p className="text-sm font-semibold text-stone-900">
              Drop leaf photograph here, or click to browse
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Selected: <span className="font-medium text-stone-700">{previewUrl ? imageName : 'None'}</span>
            </p>
          </div>

          {/* Sample Leaf Specimens */}
          <div>
            <p className="text-xs font-medium text-stone-500 mb-2">
              Quick test with botanical specimen images:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_LEAVES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => handleLoadSample(sample)}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-emerald-50 hover:text-emerald-950 transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={analyzing || !previewUrl}
            onClick={handleAnalyze}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Leaf Pathology...</span>
              </>
            ) : (
              <>
                <ScanSearch className="h-4 w-4" />
                <span>Analyze Image</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Preview + Explainability Heatmap + Diagnostic Results */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-semibold text-stone-950">
                  {activeResult ? 'Diagnostic Assessment' : 'Specimen Preview'}
                </h2>
                <p className="text-xs text-stone-500">
                  {activeResult
                    ? `Model: ${activeResult.modelUsed} · Scanned ${new Date(activeResult.createdAt).toLocaleString()}`
                    : 'Upload or select a sample specimen to inspect lesions and AI attention regions.'}
                </p>
              </div>

              {activeResult && activeResult.attentionRegions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHeatmap((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  {showHeatmap ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showHeatmap ? 'Hide Attention Overlay' : 'Show Attention Overlay'}</span>
                </button>
              )}
            </div>

            {displayedImage ? (
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                <img
                  src={displayedImage}
                  alt={activeResult ? activeResult.predictedDisease : 'Crop leaf preview'}
                  className="h-full w-full object-contain bg-stone-950/5"
                />

                {/* Explainable AI Spatial Attention Heatmap Overlay */}
                {activeResult && showHeatmap && activeResult.attentionRegions.length > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-label="Explainable AI visual attention heatmap overlay"
                  >
                    <defs>
                      {activeResult.attentionRegions.map((reg, idx) => (
                        <radialGradient id={`attn-grad-${idx}`} key={idx}>
                          <stop
                            offset="0%"
                            stopColor={activeResult.status === 'Healthy' ? '#10b981' : '#ef4444'}
                            stopOpacity={Math.min(0.65, reg.intensity * 0.7)}
                          />
                          <stop
                            offset="55%"
                            stopColor={activeResult.status === 'Healthy' ? '#34d399' : '#f59e0b'}
                            stopOpacity={0.28}
                          />
                          <stop offset="100%" stopColor="transparent" stopOpacity={0} />
                        </radialGradient>
                      ))}
                    </defs>
                    {activeResult.attentionRegions.map((reg, idx) => (
                      <g key={idx}>
                        <circle
                          cx={reg.x}
                          cy={reg.y}
                          r={reg.radius}
                          fill={`url(#attn-grad-${idx})`}
                        />
                        <circle
                          cx={reg.x}
                          cy={reg.y}
                          r={Math.max(2.5, reg.radius * 0.35)}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="0.5"
                          strokeDasharray="1.5 1"
                        />
                      </g>
                    ))}
                  </svg>
                )}
              </div>
            ) : (
              <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-stone-200 bg-[#f7f9f7] text-center p-6">
                <ScanSearch className="h-9 w-9 text-stone-400 mb-2" />
                <p className="text-sm font-medium text-stone-600">No leaf specimen loaded yet</p>
                <p className="mt-1 text-xs text-stone-500">
                  Use the upload panel or choose a sample specimen to inspect.
                </p>
              </div>
            )}

            {/* Attention region labels */}
            {activeResult && showHeatmap && activeResult.attentionRegions.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                <span className="font-semibold text-stone-800">AI Attention Regions:</span>
                {activeResult.attentionRegions.map((reg, idx) => (
                  <span key={idx}>
                    {idx > 0 && <span aria-hidden="true" className="mr-2">·</span>}
                    {reg.label} ({Math.round(reg.intensity * 100)}%)
                  </span>
                ))}
              </div>
            )}

            {/* Structured Result Body */}
            {activeResult && (
              <div className="mt-6 space-y-5 border-t border-stone-200 pt-5">
                {activeResult.uncertaintyWarning && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                    <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Low-Confidence / Uncertainty Notice</p>
                      <p className="mt-0.5 leading-relaxed">
                        Confidence is {activeResult.confidence.toFixed(1)}%. Retake the photo closer to a single symptomatic leaf in clear daylight or consult a local agricultural extension officer before applying treatments.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-stone-500">Predicted Classification</p>
                    <h3 className="text-xl font-bold text-stone-950 mt-0.5">
                      {activeResult.predictedDisease}
                    </h3>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-xs text-stone-500">Confidence</p>
                      <p className="text-lg font-bold font-mono tabular-nums text-stone-950">
                        {activeResult.confidence.toFixed(1)}%
                      </p>
                    </div>
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        activeResult.status === 'Healthy'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : activeResult.status === 'Infected'
                          ? 'bg-red-50 text-red-800 border border-red-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {activeResult.status === 'Healthy' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <AlertTriangle className="h-4 w-4" />
                      )}
                      <span>
                        {activeResult.status} · {activeResult.severity} Severity
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-stone-700 leading-relaxed">{activeResult.description}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  <div>
                    <h4 className="text-xs font-semibold text-stone-900 mb-2">
                      Observed Leaf Symptoms
                    </h4>
                    <ul className="space-y-1.5 text-xs text-stone-700 leading-relaxed">
                      {activeResult.symptoms.map((sym, i) => (
                        <li key={i}>• {sym}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-stone-900 mb-2">
                      Suggested Next Steps (IPM &amp; Extension)
                    </h4>
                    <ul className="space-y-1.5 text-xs text-stone-700 leading-relaxed">
                      {activeResult.nextSteps.map((step, i) => (
                        <li key={i}>• {step}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200">
                  <p className="text-xs text-stone-500">
                    Screening guidance only — confirm chemical interventions with your local KVK or agronomist.
                  </p>
                  <button
                    type="button"
                    onClick={() => downloadDetectionPdf(activeResult, user)}
                    className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PDF Report</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detection History Strip */}
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <h3 className="text-base font-semibold text-stone-950 mb-4">
          Detection History ({history.length})
        </h3>
        {history.length === 0 ? (
          <p className="text-sm text-stone-500">
            Completed scans will appear here so you can reopen results, heatmaps, and PDFs anytime.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {history.slice(0, 8).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveResult(item);
                  setPreviewUrl(item.imageDataUrl);
                  setShowHeatmap(true);
                }}
                className={`text-left rounded-xl border p-3 transition-colors ${
                  activeResult?.id === item.id
                    ? 'border-emerald-700 bg-emerald-50/40'
                    : 'border-stone-200 bg-white hover:bg-stone-50'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-stone-100 mb-2.5">
                  <img
                    src={item.imageDataUrl}
                    alt={item.predictedDisease}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="text-xs font-semibold text-stone-900 truncate">{item.predictedDisease}</p>
                <p className="mt-1 text-xs text-stone-500 font-mono tabular-nums">
                  {item.cropType} · {item.confidence.toFixed(1)}%
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
