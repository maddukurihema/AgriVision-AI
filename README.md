# AgriVision AI — Intelligent Crop Disease Detection & Smart Farming Platform

AgriVision AI is a full-stack agricultural intelligence platform built to help farmers detect crop leaf diseases early, track crop health across plots, monitor real-time meteorological disease-risk factors, and consult a bilingual (English & Telugu) RAG agronomy assistant.

## Problem Statement

Smallholder and commercial growers frequently lose 15–35% of yield when early foliar symptoms (such as *Alternaria* early blight, *Phytophthora* late blight, or rice blast) go unrecognized until outbreaks spread across irrigated blocks. Delayed field scouting, uncalibrated weather guesswork, and language barriers to extension advisories lead to either missed treatment windows or unnecessary broad-spectrum pesticide sprays.

## Features

- **AI Crop Disease Detection Studio**: Drag-and-drop leaf upload with MIME/size validation, sample botanical specimens, calibrated confidence scores, low-confidence uncertainty alerts, visible symptom extraction, non-chemical IPM next steps, and an interactive spatial attention heatmap overlay.
- **Bilingual RAG Agronomy Assistant (English & తెలుగు)**: Context-aware Q&A grounded in curated agricultural extension documents (`src/server/ragKnowledge.ts`) plus the farmer's registered crops and recent scans, clearly separating general educational guidance from verified cultural recommendations and advising local KVK/extension verification rather than inventing chemical dosages.
- **Live Weather & Moisture Risk Monitoring**: Integrated with the Open-Meteo Geocoding and Forecast APIs for real-time temperature, relative humidity, precipitation, wind speed, 24-hour curves, 7-day forecasts, and a transparent meteorological moisture heuristic.
- **Crop Management Ledger**: PostgreSQL-backed plot tracking with crop name, variety, sowing date, acreage, growth stage, health status, and linked scan history.
- **Disease Analytics & PDF Reports**: Live PostgreSQL aggregation charts (Recharts) and one-click client-side PDF pathology reports (`jsPDF`).
- **Dual Authentication**: Google Sign-In via Firebase Auth and Email/Password JWT authentication with salted `scrypt` password hashing and password reset flow.

## System Architecture

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Recharts, Lucide React, `jsPDF`.
- **Backend**: Express + TypeScript (`server.ts`), Drizzle ORM (`pg` Pool) connected to Cloud SQL PostgreSQL (`users`, `crops`, `detections`, `chat_messages`, `password_resets`).
- **AI & External Services**:
  - Server-side `@google/genai` (`gemini-4-hydrogen`) for multimodal leaf pathology analysis and bilingual RAG agronomy synthesis.
  - Open-Meteo Live Weather & Geocoding REST APIs.
  - Reference PyTorch / Grad-CAM / XGBoost training modules under `ai_engine/` for offline PlantVillage experimentation.

## Dataset & Licensing Notes

- **Reference Classification Taxonomy**: PlantVillage & New Plant Diseases Dataset conventions (CC0 / academic open-access benchmarks; verify dataset license terms before commercial redistribution).
- **Model Evaluation Transparency**: Empirical F1/accuracy scores for custom PyTorch weights are only published after evaluating trained checkpoints on held-out validation splits—never fabricated in the UI. Similarly, the weather risk panel clearly labels its score as an environmental moisture/temperature heuristic rather than a field-validated ML outbreak classifier until local labelled multi-season incidence data is trained and evaluated.

## API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/me`
- **Detection**: `POST /api/detection/analyze`, `GET /api/detection/history`, `GET /api/detection/:id`
- **Weather**: `GET /api/weather/current`, `GET /api/weather/forecast`
- **Crops**: `GET /api/crops`, `POST /api/crops`, `PUT /api/crops/:id`, `DELETE /api/crops/:id`
- **Assistant**: `POST /api/assistant/chat`, `GET /api/assistant/history`, `DELETE /api/assistant/history`
- **Analytics & Reports**: `GET /api/analytics/dashboard`, `GET /api/analytics/diseases`, `GET /api/reports/detections`, `GET /api/reports/:id/pdf`

## Local Development

```bash
npm install
npm run dev
```

Configure `GEMINI_API_KEY` and Cloud SQL environment variables (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`) on the server runtime.
