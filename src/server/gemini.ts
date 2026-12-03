import { GoogleGenAI, Type } from '@google/genai';
import type { AttentionRegion } from '../db/schema.ts';
import type { RagDocument } from './ragKnowledge.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface LeafDetectionAnalysis {
  predictedDisease: string;
  status: 'Healthy' | 'Infected' | 'Uncertain';
  confidence: number;
  uncertaintyWarning: boolean;
  severity: 'None' | 'Low' | 'Moderate' | 'High';
  description: string;
  symptoms: string[];
  nextSteps: string[];
  attentionRegions: AttentionRegion[];
  modelUsed: string;
}

export async function analyzeCropLeafImage(params: {
  base64Data: string;
  mimeType: string;
  cropType: string;
}): Promise<LeafDetectionAnalysis> {
  const ai = getGeminiClient();
  const modelName = 'gemini-4-hydrogen';

  const systemInstruction = `You are a senior agricultural plant pathologist analyzing crop leaf photographs using PlantVillage and New Plant Diseases taxonomic conventions.
Analyze the supplied image carefully for ${params.cropType}.
Rules:
1. If the image is NOT a plant/leaf, is heavily blurred, or shows inconclusive features, set status to "Uncertain", confidence below 55, and clearly explain why.
2. Provide realistic calibrated confidence (0-100). If symptoms are subtle or ambiguous, keep confidence below 70 so uncertainty warnings trigger appropriately.
3. For "symptoms", list concrete visual indicators actually visible in the photograph (lesion shape, concentric rings, chlorotic halo, powdery coating, necrosis, or healthy uniform chlorophyll).
4. For "nextSteps", provide practical, farmer-friendly integrated pest management (IPM), field sanitation, irrigation hygiene, and scouting actions. NEVER invent specific chemical pesticide dosages or brand mixing ratios—instead advise consulting a local agricultural extension officer or Krishi Vigyan Kendra (KVK) for approved treatment rates.
5. For "attentionRegions", identify 1 to 4 spatial coordinates (x and y as 0-100 image percentages, radius 8-28, intensity 0.35-0.95, and a short 2-4 word label) highlighting the primary lesions, discoloration zones, or healthy leaf lamina regions driving your assessment.`;

  const response = await ai.models.generateContent({
    model: modelName,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.base64Data,
          },
        },
        {
          text: `Inspect this ${params.cropType} leaf image for diseases, nutritional stress, or healthy status. Return structured JSON.`,
        },
      ],
    },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          predictedDisease: {
            type: Type.STRING,
            description: 'Disease name and pathogen if applicable, or Healthy <Crop> Leaf.',
          },
          status: {
            type: Type.STRING,
            description: 'Must be exactly one of: Healthy, Infected, Uncertain.',
          },
          confidence: {
            type: Type.NUMBER,
            description: 'Calibrated confidence percentage between 0 and 100.',
          },
          severity: {
            type: Type.STRING,
            description: 'Must be exactly one of: None, Low, Moderate, High.',
          },
          description: {
            type: Type.STRING,
            description: 'Concise, plain-language pathology explanation (2-3 sentences).',
          },
          symptoms: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 5 visible leaf symptoms observed in the photo.',
          },
          nextSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4 to 6 actionable IPM, cultural, and extension verification steps without invented pesticide dosages.',
          },
          attentionRegions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER },
                radius: { type: Type.NUMBER },
                intensity: { type: Type.NUMBER },
                label: { type: Type.STRING },
              },
              required: ['x', 'y', 'radius', 'intensity', 'label'],
            },
            description: '1 to 4 spatial attention coordinates in 0-100 percentage space.',
          },
        },
        required: [
          'predictedDisease',
          'status',
          'confidence',
          'severity',
          'description',
          'symptoms',
          'nextSteps',
          'attentionRegions',
        ],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('AI analysis returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as Omit<LeafDetectionAnalysis, 'uncertaintyWarning' | 'modelUsed'>;
  const clampedConfidence = Math.max(0, Math.min(100, Number(parsed.confidence) || 0));
  const normalizedStatus: 'Healthy' | 'Infected' | 'Uncertain' =
    parsed.status === 'Healthy' || parsed.status === 'Infected' ? parsed.status : 'Uncertain';
  const normalizedSeverity: 'None' | 'Low' | 'Moderate' | 'High' =
    parsed.severity === 'None' ||
    parsed.severity === 'Low' ||
    parsed.severity === 'Moderate' ||
    parsed.severity === 'High'
      ? parsed.severity
      : normalizedStatus === 'Healthy'
      ? 'None'
      : 'Moderate';

  const safeRegions: AttentionRegion[] = Array.isArray(parsed.attentionRegions)
    ? parsed.attentionRegions.slice(0, 5).map((r) => ({
        x: Math.max(5, Math.min(95, Number(r.x) || 50)),
        y: Math.max(5, Math.min(95, Number(r.y) || 50)),
        radius: Math.max(8, Math.min(35, Number(r.radius) || 18)),
        intensity: Math.max(0.2, Math.min(1, Number(r.intensity) || 0.7)),
        label: String(r.label || 'Region of interest').slice(0, 48),
      }))
    : [];

  return {
    predictedDisease: String(parsed.predictedDisease || 'Inconclusive Assessment'),
    status: normalizedStatus,
    confidence: Math.round(clampedConfidence * 10) / 10,
    uncertaintyWarning: clampedConfidence < 70 || normalizedStatus === 'Uncertain',
    severity: normalizedSeverity,
    description: String(parsed.description || ''),
    symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms.map(String).slice(0, 6) : [],
    nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps.map(String).slice(0, 6) : [],
    attentionRegions: safeRegions,
    modelUsed: modelName,
  };
}

export interface AssistantReplyResult {
  reply: string;
  guidanceTier: 'educational' | 'verified_extension' | 'expert_consult_advised';
}

export async function generateAgronomyAssistantReply(params: {
  question: string;
  language: 'en' | 'te';
  retrievedDocs: RagDocument[];
  farmContext: string;
  history: Array<{ role: string; content: string }>;
}): Promise<AssistantReplyResult> {
  const ai = getGeminiClient();
  const modelName = 'gemini-4-hydrogen';

  const docsBlock = params.retrievedDocs
    .map(
      (doc, idx) =>
        `[Source ${idx + 1}: ${doc.title} | ${doc.publisher}]\n${doc.content}`
    )
    .join('\n\n');

  const languageDirective =
    params.language === 'te'
      ? 'Respond completely in clear, simple, everyday Telugu script (తెలుగు) suitable for farmers, keeping scientific pathogen names in parentheses in English if helpful.'
      : 'Respond in clear, simple, everyday English suitable for practical farmers.';

  const systemInstruction = `You are AgriVision AI Agronomy Assistant.
${languageDirective}

Grounding & Safety Rules:
1. Base your explanation on the retrieved agricultural knowledge documents below whenever relevant, and explicitly distinguish:
   - General Educational Guidance (how conditions/pathogens work)
   - Verified Cultural & Extension Recommendations (sanitation, spacing, drainage, resistant varieties, scouting)
2. NEVER invent pesticide brand names, chemical dosages, or mixing ratios (ml/L or g/acre). If chemical control may be needed, instruct the farmer to consult a certified local agronomist, agricultural extension officer, or Krishi Vigyan Kendra (KVK) and follow the product's registered label.
3. For severe, rapidly spreading, or uncertain crop symptoms, explicitly recommend in-person field verification with a local plant clinic or extension expert.
4. Keep responses concise, structured with clear short bullets, and empathetic to farmer realities.

Farmer Context:
${params.farmContext}

Retrieved Agricultural Knowledge Base:
${docsBlock || 'No specific extension document matched; provide general educational agronomy principles and advise local extension verification.'}`;

  const historyContext = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Farmer' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const prompt = historyContext
    ? `Recent conversation:\n${historyContext}\n\nCurrent farmer question: ${params.question}`
    : `Current farmer question: ${params.question}`;

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Farmer-friendly response in the requested language.',
          },
          guidanceTier: {
            type: Type.STRING,
            description: 'One of: educational, verified_extension, expert_consult_advised',
          },
        },
        required: ['reply', 'guidanceTier'],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('AI assistant returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as { reply: string; guidanceTier: string };
  const tier: AssistantReplyResult['guidanceTier'] =
    parsed.guidanceTier === 'verified_extension' || parsed.guidanceTier === 'expert_consult_advised'
      ? parsed.guidanceTier
      : 'educational';

  return {
    reply: String(parsed.reply || ''),
    guidanceTier: tier,
  };
}
