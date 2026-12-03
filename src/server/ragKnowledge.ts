import type { RagSourceRef } from '../db/schema.ts';

export interface RagDocument extends RagSourceRef {
  keywords: string[];
  content: string;
}

export const AGRICULTURAL_KNOWLEDGE_BASE: RagDocument[] = [
  {
    id: 'doc-tomato-yellowing',
    title: 'Diagnosing Yellowing (Chlorosis) in Tomato Leaves',
    category: 'Tomato Pathology & Nutrition',
    publisher: 'FAO & ICAR Vegetable Extension Reference',
    keywords: [
      'tomato',
      'yellow',
      'yellowing',
      'chlorosis',
      'leaves',
      'nitrogen',
      'wilt',
      'టమాటా',
      'పసుపు',
      'ఆకులు',
    ],
    content:
      'Yellowing of lower tomato leaves often begins with nitrogen deficiency (uniform pale yellowing starting on oldest leaves), overwatering/poor root aeration, or early stages of fungal and vascular diseases. If yellowing forms a V-shape or one-sided wilting on lower branches, suspect Fusarium or Verticillium wilt. If yellowing surrounds dark brown target-like concentric rings, suspect Early Blight (Alternaria solani). Upward leaf curling with yellowing margins on new shoots may indicate Tomato Yellow Leaf Curl Virus transmitted by whiteflies. Recommended cultural steps: check soil drainage before fertilizing, prune heavily yellowed lower leaves touching soil, inspect undersides for whiteflies, and confirm nutrient deficiency via soil testing or a local agricultural extension officer before applying corrective fertilizers.',
  },
  {
    id: 'doc-early-late-blight',
    title: 'Managing Leaf Blight in Solanaceous Crops (Tomato & Potato)',
    category: 'Fungal & Oomycete Management',
    publisher: 'ICAR-IIVR Crop Protection Advisory',
    keywords: [
      'blight',
      'early',
      'late',
      'leaf',
      'spots',
      'concentric',
      'potato',
      'tomato',
      'phytophthora',
      'alternaria',
      'ఎండు తెగులు',
      'మచ్చలు',
    ],
    content:
      'Early blight (Alternaria solani) causes dark concentric bullseye lesions bordered by yellow halos on older foliage. Late blight (Phytophthora infestans) spreads rapidly in cool, wet, high-humidity weather, producing water-soaked dark patches and pale downy growth under leaves. Immediate non-chemical actions after detecting leaf blight: (1) Remove and destroy severely infected lower leaves away from the field—do not compost them. (2) Switch from overhead sprinklers to drip or furrow irrigation at the base during morning hours so foliage dries quickly. (3) Increase canopy airflow by staking and pruning excess suckers. (4) Rotate out of tomato/potato families for 2-3 seasons. For active outbreaks, consult your local Krishi Vigyan Kendra (KVK) or agricultural officer to select locally registered protectant or systemic fungicides with proper label rates.',
  },
  {
    id: 'doc-humidity-fungal',
    title: 'How Humidity, Dew, and Leaf Wetness Drive Crop Disease Risk',
    category: 'Agricultural Meteorology & Prevention',
    publisher: 'WMO & Agro-Meteorological Field Guide',
    keywords: [
      'humidity',
      'prevent',
      'fungal',
      'fungi',
      'moisture',
      'rain',
      'wetness',
      'dew',
      'వ్యాధులు',
      'తేమ',
      'నివారణ',
    ],
    content:
      'Most fungal and oomycete pathogens (such as leaf blights, powdery mildew, downy mildew, and rice blast) require prolonged leaf wetness and relative humidity above 80% to germinate spores and penetrate leaf tissue. Dense plant canopies trap humid air overnight and prolong morning dew. Practical preventive measures: maintain recommended row and plant spacing for wind circulation, irrigate early in the morning rather than late evening, mulch soil beds to prevent rain-splash of soil-borne spores onto lower leaves, sanitize pruning tools between plots, and scout vulnerable lower canopies after 48+ hours of humid or rainy weather.',
  },
  {
    id: 'doc-rice-blast-blb',
    title: 'Rice Blast and Bacterial Leaf Blight Field Recognition',
    category: 'Cereal Crop Protection',
    publisher: 'IRRI Rice Knowledge Bank Summary',
    keywords: [
      'rice',
      'paddy',
      'blast',
      'bacterial',
      'leaf',
      'వరి',
      'అగ్గి తెగులు',
      'ఎండు',
    ],
    content:
      'Rice blast (Magnaporthe oryzae) produces diamond- or spindle-shaped lesions with gray-white centers and brown borders, aggravated by high nitrogen fertilization, cool nights, and prolonged dew. Bacterial Leaf Blight (Xanthomonas oryzae) causes water-soaked stripes along leaf margins that turn yellow-white and dry out. Management relies on balanced split nitrogen application (avoiding excessive urea), maintaining shallow intermittent drainage rather than stagnant flooding during outbreaks, clearing weed hosts on bunds, and choosing locally blast-tolerant varieties. Seek local agricultural officer verification before applying bactericides or fungicides.',
  },
  {
    id: 'doc-maize-chilli',
    title: 'Common Foliar Diseases in Maize and Chilli Crops',
    category: 'Row & Horticultural Crops',
    publisher: 'State Agricultural University Extension Bulletin',
    keywords: [
      'maize',
      'corn',
      'chilli',
      'pepper',
      'rust',
      'curl',
      'anthracnose',
      'మిరప',
      'మొక్కజొన్న',
    ],
    content:
      'In maize, Northern Corn Leaf Blight causes long cigar-shaped gray-green lesions, while Common Rust produces brick-red pustules on both leaf surfaces. In chilli, leaf curl complex is commonly linked to thrips and mites or viral vectors, while Anthracnose causes sunken circular spots on fruits and dieback. Integrated management includes yellow/blue sticky traps for vector monitoring, removing virus-symptomatic plants early, crop rotation, and field-border sanitation.',
  },
  {
    id: 'doc-ipm-safety',
    title: 'Integrated Pest Management (IPM) & Safe Treatment Verification',
    category: 'Extension Advisory Standards',
    publisher: 'National IPM Extension Protocol',
    keywords: [
      'pesticide',
      'spray',
      'chemical',
      'dosage',
      'cure',
      'medicine',
      'treatment',
      'మందు',
      'పిచికారీ',
    ],
    content:
      'Verified agronomic practice follows a stepped Integrated Pest Management (IPM) hierarchy: cultural prevention first (resistant cultivars, clean seed, spacing, irrigation timing), mechanical and biological control second, and targeted chemical intervention only when scouting confirms economic thresholds. Because approved active ingredients, pre-harvest intervals, and exact dilution rates vary by crop, growth stage, and regional regulation, farmers should verify exact spray dosages directly on the registered product label and with a certified local agricultural extension officer or Krishi Vigyan Kendra (KVK).',
  },
];

export function retrieveAgriculturalDocs(query: string, cropContext?: string): RagDocument[] {
  const combined = `${query} ${cropContext ?? ''}`.toLowerCase();
  const tokens = combined
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scored = AGRICULTURAL_KNOWLEDGE_BASE.map((doc) => {
    let score = 0;
    for (const kw of doc.keywords) {
      if (combined.includes(kw.toLowerCase())) {
        score += 4;
      }
    }
    const haystack = `${doc.title} ${doc.category} ${doc.content}`.toLowerCase();
    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += 1;
      }
    }
    return { doc, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((item) => item.score > 0).slice(0, 3).map((item) => item.doc);
  if (top.length === 0) {
    return [AGRICULTURAL_KNOWLEDGE_BASE[2], AGRICULTURAL_KNOWLEDGE_BASE[5]];
  }
  return top;
}
