import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CloudRain,
  FileCheck2,
  Leaf,
  Menu,
  MessageSquare,
  ScanSearch,
  Sprout,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HERO_IMG = '/src/assets/images/hero_smart_farming_1796304134610.jpg';
const CROP_TOMATO_IMG = '/src/assets/images/crop_tomato_blight_1796304135103.jpg';
const CROP_RICE_IMG = '/src/assets/images/crop_healthy_rice_1796304134374.jpg';
const CROP_POTATO_IMG = '/src/assets/images/crop_potato_foliage_1796304134470.jpg';
const FARMER_1_IMG = '/src/assets/images/farmer_testimonial_1_1796304134790.jpg';
const FARMER_2_IMG = '/src/assets/images/farmer_testimonial_2_1796304136228.jpg';

const SAMPLE_METRICS = [
  { label: 'Leaf Disease Classes Covered (Sample Scope)', value: '38 Classes', note: 'PlantVillage & Field Taxonomy' },
  { label: 'Average Image Inspection Turnaround', value: '< 4 sec', note: 'Multimodal Cloud Inference' },
  { label: 'Live Microclimate Coverage', value: 'Global', note: 'Open-Meteo Hourly Grid' },
  { label: 'Supported Assistant Languages', value: 'EN + తెలుగు', note: 'Bilingual Agronomy RAG' },
];

const CROP_CATEGORIES = [
  {
    name: 'Tomato & Solanaceous',
    conditions: 'Early Blight · Late Blight · Leaf Mold · Bacterial Spot',
    image: CROP_TOMATO_IMG,
  },
  {
    name: 'Rice & Cereal Grains',
    conditions: 'Rice Blast · Brown Spot · Bacterial Leaf Blight · Healthy Foliage',
    image: CROP_RICE_IMG,
  },
  {
    name: 'Potato & Row Crops',
    conditions: 'Late Blight · Early Blight · Maize Northern Leaf Blight · Rust',
    image: CROP_POTATO_IMG,
  },
];

const TESTIMONIALS = [
  {
    name: 'Ramesh Naidu',
    role: 'Horticulture Grower, 14 Acres',
    org: 'Guntur Farmers Collective (Illustrative Story)',
    quote:
      'Before using AgriVision AI, early blight on lower tomato leaves went unnoticed until half a block turned yellow. Now our scouts photograph suspicious spots in the morning, review the highlighted lesion areas, and isolate infected rows before irrigation.',
    image: FARMER_1_IMG,
  },
  {
    name: 'Dr. Kavitha Rao',
    role: 'Protected Cultivation Agronomist',
    org: 'Deccan Greenhouse Extension Network (Illustrative Story)',
    quote:
      'Pairing leaf photography with live humidity alerts changed how we advise growers. Asking follow-up questions in Telugu lets field workers understand why evening overhead watering accelerates fungal spores without waiting days for a lab visit.',
    image: FARMER_2_IMG,
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f7f9f7] text-stone-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-8 px-6 py-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-900 text-white">
              <Leaf className="h-4 w-4" />
            </span>
            <span>AgriVision AI</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600">
            <a href="#how-it-works" className="hover:text-emerald-950 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-emerald-950 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#crops" className="hover:text-emerald-950 transition-colors whitespace-nowrap shrink-0">
              Supported Crops
            </a>
            <a href="#impact" className="hover:text-emerald-950 transition-colors whitespace-nowrap shrink-0">
              Farmer Impact
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? '/dashboard' : '/auth?mode=register'}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{user ? 'Open Dashboard' : 'Get Started'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden rounded-lg border border-stone-200 p-2 text-stone-700"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200 bg-white px-6 py-4 space-y-3">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-stone-700"
            >
              How It Works
            </a>
            <a
              href="#capabilities"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-stone-700"
            >
              Capabilities
            </a>
            <a
              href="#crops"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-stone-700"
            >
              Supported Crops
            </a>
            <a
              href="#impact"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-stone-700"
            >
              Farmer Impact
            </a>
            <Link
              to={user ? '/dashboard' : '/auth?mode=register'}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2 text-sm font-medium text-white"
            >
              <span>{user ? 'Open Dashboard' : 'Get Started'}</span>
            </Link>
          </div>
        )}
      </header>

      {/* Split Hero Section */}
      <section className="mx-auto max-w-[1240px] px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-emerald-800 tracking-wide mb-3">
              Precision Agronomy · Computer Vision · Real-Time Weather
            </p>
            <h1
              className="font-bold tracking-tight text-stone-950 leading-[1.08] mb-5"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
            >
              Smarter Farming Starts with AI.
            </h1>
            <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl mb-8">
              Detect leaf diseases early from field photographs, inspect spatial lesion heatmaps,
              monitor local humidity risk through live meteorological feeds, and consult an
              agronomy assistant in English or Telugu.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/detect' : '/auth?mode=register'}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={user ? '/dashboard' : '/auth'}
                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap"
              >
                <span>Explore Platform</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-xl overflow-hidden border border-stone-200 bg-gradient-to-br from-emerald-950/10 to-stone-200">
              <img
                src={HERO_IMG}
                alt="Precision agricultural greenhouse and sunlit terraced crop fields monitored with AgriVision AI"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:h-full"
              />
            </div>
          </div>
        </div>

        {/* 4-column Sample Benchmark Metrics Strip */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-stone-200 pt-8">
          {SAMPLE_METRICS.map((item) => (
            <div key={item.label} className="rounded-xl border border-stone-200 bg-white p-5">
              <p className="text-xs text-stone-500 mb-1.5">{item.label}</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-emerald-950">{item.value}</p>
              <p className="text-xs text-stone-500 mt-1">{item.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-xs text-stone-500">
          Note: Scope figures above describe platform design targets and sample dataset coverage; live diagnostic metrics update dynamically from your farm scans.
        </p>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-emerald-800 mb-2">Workflow</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-950">
              From leaf photograph to field action in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-stone-200 bg-[#f7f9f7] p-6">
              <h3 className="text-lg font-semibold text-stone-950 mb-2">
                01. Capture &amp; Upload Leaf Image
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Photograph an affected leaf in natural daylight, select the crop species or registered plot, and upload via drag-and-drop.
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-[#f7f9f7] p-6">
              <h3 className="text-lg font-semibold text-stone-950 mb-2">
                02. Explainable AI Assessment
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Receive disease classification, calibrated confidence, uncertainty alerts on ambiguous photos, and visual attention overlays marking lesion zones.
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-[#f7f9f7] p-6">
              <h3 className="text-lg font-semibold text-stone-950 mb-2">
                03. Weather-Informed Advisory &amp; PDF Log
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Cross-check Open-Meteo humidity forecasts, ask follow-up questions in English or Telugu, and export timestamped PDF inspection reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Capabilities Asymmetric Bento Grid */}
      <section id="capabilities" className="mx-auto max-w-[1240px] px-6 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-emerald-800 mb-2">Platform Modules</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-950">
            Built for practical field scouting and agronomy decisions
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-emerald-900 mb-3">
                <ScanSearch className="h-5 w-5" />
                <h3 className="text-xl font-semibold text-stone-950">
                  Computer Vision Leaf Pathology &amp; Attention Maps
                </h3>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed max-w-2xl">
                Analyzes leaf spots, concentric blight rings, chlorosis halos, and healthy tissue against PlantVillage taxonomic categories. Flags low-confidence captures automatically and overlays spatial attention heatmaps directly on the uploaded photo.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-stone-100 flex flex-wrap items-center gap-4 text-xs text-stone-500">
              <span>Multimodal Vision Screening</span>
              <span aria-hidden="true">·</span>
              <span>Interactive Grad-CAM Style Heatmap</span>
              <span aria-hidden="true">·</span>
              <span>Calibrated Uncertainty Warnings</span>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-emerald-900 mb-3">
                <CloudRain className="h-5 w-5" />
                <h3 className="text-xl font-semibold text-stone-950">
                  Live Open-Meteo Monitoring
                </h3>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed">
                Tracks real-time temperature, relative humidity, rainfall, and wind speed for any farming district with 7-day forecasts and transparent moisture-risk heuristics.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-stone-100 text-xs text-stone-500">
              Hourly &amp; 7-Day Forecast · Real API Feed
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-emerald-900 mb-3">
                <MessageSquare className="h-5 w-5" />
                <h3 className="text-xl font-semibold text-stone-950">
                  Bilingual RAG Agronomy Assistant
                </h3>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed">
                Retrieves verified extension documents before answering in English or Telugu, separating general educational advice from local specialist consultation guidance.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-stone-100 text-xs text-stone-500">
              English &amp; తెలుగు · Cited Extension Sources
            </div>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-emerald-900 mb-3">
                <BarChart3 className="h-5 w-5" />
                <h3 className="text-xl font-semibold text-stone-950">
                  Crop Ledger, Disease Analytics &amp; PDF Reports
                </h3>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed max-w-2xl">
                Register plots with sowing dates and growth stages, monitor weekly infection trends in PostgreSQL-backed charts, and generate clean PDF inspection summaries for agronomists or farm records.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-stone-100 flex flex-wrap items-center gap-4 text-xs text-stone-500">
              <span>PostgreSQL Persistent Ledger</span>
              <span aria-hidden="true">·</span>
              <span>Plot-Level Scan History</span>
              <span aria-hidden="true">·</span>
              <span>One-Click PDF Export</span>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Crop Categories */}
      <section id="crops" className="border-t border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-emerald-800 mb-2">Botanical Coverage</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-950">
                Supported crop families and sample field specimens
              </h2>
            </div>
            <Link
              to={user ? '/detect' : '/auth?mode=register'}
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
            >
              <span>Test with sample leaves</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CROP_CATEGORIES.map((crop) => (
              <div
                key={crop.name}
                className="rounded-xl border border-stone-200 bg-[#f7f9f7] overflow-hidden"
              >
                <div className="aspect-[4/3] bg-emerald-950/5 overflow-hidden">
                  <img
                    src={crop.image}
                    alt={crop.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="text-base font-semibold text-stone-950 mb-1.5">{crop.name}</h3>
                  <p className="text-xs text-stone-600 leading-relaxed">{crop.conditions}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-stone-200 text-sm text-stone-700">
            <div className="flex items-center gap-2.5">
              <Sprout className="h-4 w-4 text-emerald-800 shrink-0" />
              <span>Chilli &amp; Pepper · Leaf Curl &amp; Anthracnose</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Sprout className="h-4 w-4 text-emerald-800 shrink-0" />
              <span>Cotton &amp; Maize · Foliar Blight &amp; Rust</span>
            </div>
            <div className="flex items-center gap-2.5">
              <FileCheck2 className="h-4 w-4 text-emerald-800 shrink-0" />
              <span>Healthy Canopy Baseline Verification</span>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits & Testimonials */}
      <section id="impact" className="mx-auto max-w-[1240px] px-6 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-emerald-800 mb-2">
            Benefits for Farmers · Illustrative Stories
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-950">
            Designed around faster scouting and fewer blind sprays
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="rounded-xl border border-stone-200 bg-white p-6 flex flex-col sm:flex-row gap-5 items-start"
            >
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-emerald-950/5 shrink-0 border border-stone-200">
                <img
                  src={t.image}
                  alt={t.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="text-sm text-stone-700 leading-relaxed mb-4">“{t.quote}”</p>
                <p className="text-sm font-semibold text-stone-950">{t.name}</p>
                <p className="text-xs text-stone-500">
                  {t.role} · {t.org}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="border-t border-stone-200 bg-emerald-950 text-white py-14">
        <div className="mx-auto max-w-[1240px] px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              Inspect your first crop leaf today
            </h2>
            <p className="text-sm text-emerald-100/80 max-w-xl">
              Create a free grower account or sign in with Google to run AI leaf diagnostics, track crop health in PostgreSQL, and download inspection reports.
            </p>
          </div>
          <Link
            to={user ? '/dashboard' : '/auth?mode=register'}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-emerald-950 hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{user ? 'Go to Dashboard' : 'Create Farmer Account'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-stone-200 bg-white py-10">
        <div className="mx-auto max-w-[1240px] px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-stone-500">
          <div>
            <p className="text-sm font-semibold text-stone-900">AgriVision AI</p>
            <p className="mt-1">Intelligent Crop Disease Detection &amp; Smart Farming Platform</p>
            <p className="mt-1">Contact: agronomy-support@agrivision-platform.example</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#how-it-works" className="hover:text-stone-900">How It Works</a>
            <a href="#capabilities" className="hover:text-stone-900">Capabilities</a>
            <a href="#crops" className="hover:text-stone-900">Crops</a>
            <Link to="/auth" className="hover:text-stone-900">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
