import { Router, Response } from 'express';
import multer from 'multer';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { chatMessages, crops, detections } from '../db/schema.ts';
import { AuthRequest, requireAuth } from './auth.ts';
import { analyzeCropLeafImage, generateAgronomyAssistantReply } from './gemini.ts';
import { retrieveAgriculturalDocs } from './ragKnowledge.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

export const detectionRouter = Router();
export const cropsRouter = Router();
export const assistantRouter = Router();
export const analyticsRouter = Router();
export const reportsRouter = Router();

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// ---------------- DISEASE DETECTION ----------------

detectionRouter.post(
  '/analyze',
  requireAuth,
  upload.single('image'),
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.authUser!.id;
      const cropType =
        typeof req.body?.cropType === 'string' && req.body.cropType.trim()
          ? req.body.cropType.trim().slice(0, 80)
          : 'Tomato';
      const cropIdRaw = req.body?.cropId;
      const cropId = cropIdRaw ? Number(cropIdRaw) : null;

      let base64Data = '';
      let mimeType = 'image/jpeg';
      let imageName = 'leaf_sample.jpg';

      if (req.file) {
        if (!ALLOWED_IMAGE_MIMES.has(req.file.mimetype)) {
          return res.status(400).json({
            error: 'Unsupported file type. Please upload a JPEG, PNG, or WebP crop leaf photograph.',
          });
        }
        mimeType = req.file.mimetype;
        base64Data = req.file.buffer.toString('base64');
        imageName = req.file.originalname.slice(0, 120) || 'uploaded_leaf.jpg';
      } else if (typeof req.body?.imageDataUrl === 'string') {
        const match = req.body.imageDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!match) {
          return res.status(400).json({
            error: 'Invalid image payload. Please upload a valid JPEG, PNG, or WebP image.',
          });
        }
        mimeType = match[1];
        base64Data = match[2];
        imageName =
          typeof req.body.imageName === 'string' && req.body.imageName.trim()
            ? req.body.imageName.trim().slice(0, 120)
            : 'leaf_scan.jpg';
      } else {
        return res.status(400).json({ error: 'Please select or drop a crop leaf image to analyze.' });
      }

      if (base64Data.length > 8 * 1024 * 1024) {
        return res.status(400).json({ error: 'Image file is too large. Please keep uploads under 6 MB.' });
      }

      // Verify ownership of linked cropId if provided
      let verifiedCropId: number | null = null;
      if (cropId && !Number.isNaN(cropId)) {
        const ownedCrop = await db
          .select()
          .from(crops)
          .where(and(eq(crops.id, cropId), eq(crops.userId, userId)))
          .limit(1);
        if (ownedCrop.length) {
          verifiedCropId = ownedCrop[0].id;
        }
      }

      const analysis = await analyzeCropLeafImage({
        base64Data,
        mimeType,
        cropType,
      });

      const imageDataUrl = `data:${mimeType};base64,${base64Data}`;

      const inserted = await db
        .insert(detections)
        .values({
          userId,
          cropId: verifiedCropId,
          cropType,
          imageName,
          imageDataUrl,
          predictedDisease: analysis.predictedDisease,
          status: analysis.status,
          confidence: analysis.confidence,
          uncertaintyWarning: analysis.uncertaintyWarning,
          severity: analysis.severity,
          description: analysis.description,
          symptoms: analysis.symptoms,
          nextSteps: analysis.nextSteps,
          attentionRegions: analysis.attentionRegions,
          modelUsed: analysis.modelUsed,
        })
        .returning();

      if (verifiedCropId) {
        const nextHealth =
          analysis.status === 'Healthy'
            ? 'Healthy'
            : analysis.status === 'Infected'
            ? 'Infected'
            : 'Watch';
        await db
          .update(crops)
          .set({ healthStatus: nextHealth, updatedAt: new Date() })
          .where(and(eq(crops.id, verifiedCropId), eq(crops.userId, userId)));
      }

      return res.status(201).json({ detection: inserted[0] });
    } catch (error: unknown) {
      console.error('Detection analyze error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to analyze leaf image with AI service.';
      return res.status(502).json({ error: message });
    }
  }
);

detectionRouter.get('/history', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(detections)
      .where(eq(detections.userId, req.authUser!.id))
      .orderBy(desc(detections.createdAt))
      .limit(50);

    return res.json({ detections: rows });
  } catch (error) {
    console.error('Detection history error:', error);
    return res.status(500).json({ error: 'Failed to retrieve detection history.' });
  }
});

detectionRouter.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid detection ID.' });
    }
    const rows = await db
      .select()
      .from(detections)
      .where(and(eq(detections.id, id), eq(detections.userId, req.authUser!.id)))
      .limit(1);

    if (!rows.length) {
      return res.status(404).json({ error: 'Detection record not found.' });
    }
    return res.json({ detection: rows[0] });
  } catch (error) {
    console.error('Detection get error:', error);
    return res.status(500).json({ error: 'Failed to retrieve detection record.' });
  }
});

// ---------------- CROP MANAGEMENT ----------------

cropsRouter.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const cropRows = await db
      .select()
      .from(crops)
      .where(eq(crops.userId, userId))
      .orderBy(desc(crops.updatedAt));

    const detectionRows = await db
      .select({
        id: detections.id,
        cropId: detections.cropId,
        predictedDisease: detections.predictedDisease,
        status: detections.status,
        confidence: detections.confidence,
        createdAt: detections.createdAt,
      })
      .from(detections)
      .where(eq(detections.userId, userId))
      .orderBy(desc(detections.createdAt));

    const enriched = cropRows.map((c) => {
      const related = detectionRows.filter((d) => d.cropId === c.id);
      return {
        ...c,
        scanCount: related.length,
        recentDetections: related.slice(0, 3),
      };
    });

    return res.json({ crops: enriched });
  } catch (error) {
    console.error('Get crops error:', error);
    return res.status(500).json({ error: 'Failed to fetch crops.' });
  }
});

cropsRouter.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { cropName, variety, sowingDate, farmLocation, growthStage, healthStatus, acreage, notes } =
      req.body ?? {};
    if (typeof cropName !== 'string' || cropName.trim().length < 2) {
      return res.status(400).json({ error: 'Crop name is required.' });
    }
    if (typeof sowingDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(sowingDate)) {
      return res.status(400).json({ error: 'Valid sowing date (YYYY-MM-DD) is required.' });
    }
    if (typeof farmLocation !== 'string' || farmLocation.trim().length < 2) {
      return res.status(400).json({ error: 'Farm location is required.' });
    }

    const inserted = await db
      .insert(crops)
      .values({
        userId: req.authUser!.id,
        cropName: cropName.trim().slice(0, 80),
        variety: typeof variety === 'string' && variety.trim() ? variety.trim().slice(0, 80) : 'Standard',
        sowingDate,
        farmLocation: farmLocation.trim().slice(0, 120),
        growthStage: typeof growthStage === 'string' && growthStage.trim() ? growthStage.trim() : 'Vegetative',
        healthStatus: typeof healthStatus === 'string' && healthStatus.trim() ? healthStatus.trim() : 'Healthy',
        acreage: Number(acreage) > 0 ? Number(acreage) : 1.0,
        notes: typeof notes === 'string' ? notes.trim().slice(0, 500) : '',
      })
      .returning();

    return res.status(201).json({ crop: inserted[0] });
  } catch (error) {
    console.error('Create crop error:', error);
    return res.status(500).json({ error: 'Failed to save crop.' });
  }
});

cropsRouter.put('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid crop ID.' });
    }

    const { cropName, variety, sowingDate, farmLocation, growthStage, healthStatus, acreage, notes } =
      req.body ?? {};

    const updated = await db
      .update(crops)
      .set({
        ...(typeof cropName === 'string' && cropName.trim() ? { cropName: cropName.trim().slice(0, 80) } : {}),
        ...(typeof variety === 'string' ? { variety: variety.trim().slice(0, 80) || 'Standard' } : {}),
        ...(typeof sowingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sowingDate) ? { sowingDate } : {}),
        ...(typeof farmLocation === 'string' && farmLocation.trim()
          ? { farmLocation: farmLocation.trim().slice(0, 120) }
          : {}),
        ...(typeof growthStage === 'string' && growthStage.trim() ? { growthStage: growthStage.trim() } : {}),
        ...(typeof healthStatus === 'string' && healthStatus.trim() ? { healthStatus: healthStatus.trim() } : {}),
        ...(Number(acreage) > 0 ? { acreage: Number(acreage) } : {}),
        ...(typeof notes === 'string' ? { notes: notes.trim().slice(0, 500) } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(crops.id, id), eq(crops.userId, req.authUser!.id)))
      .returning();

    if (!updated.length) {
      return res.status(404).json({ error: 'Crop not found.' });
    }
    return res.json({ crop: updated[0] });
  } catch (error) {
    console.error('Update crop error:', error);
    return res.status(500).json({ error: 'Failed to update crop.' });
  }
});

cropsRouter.delete('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid crop ID.' });
    }

    const deleted = await db
      .delete(crops)
      .where(and(eq(crops.id, id), eq(crops.userId, req.authUser!.id)))
      .returning();

    if (!deleted.length) {
      return res.status(404).json({ error: 'Crop not found.' });
    }
    return res.json({ deletedId: id });
  } catch (error) {
    console.error('Delete crop error:', error);
    return res.status(500).json({ error: 'Failed to delete crop.' });
  }
});

// ---------------- AI FARMING ASSISTANT (RAG + LLM) ----------------

assistantRouter.get('/history', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, req.authUser!.id))
      .orderBy(chatMessages.createdAt)
      .limit(80);
    return res.json({ messages: rows });
  } catch (error) {
    console.error('Assistant history error:', error);
    return res.status(500).json({ error: 'Failed to load conversation history.' });
  }
});

assistantRouter.delete('/history', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await db.delete(chatMessages).where(eq(chatMessages.userId, req.authUser!.id));
    return res.json({ cleared: true });
  } catch (error) {
    console.error('Clear assistant history error:', error);
    return res.status(500).json({ error: 'Failed to clear conversation history.' });
  }
});

assistantRouter.post('/chat', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const { message, language } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length < 2) {
      return res.status(400).json({ error: 'Please enter a farming question.' });
    }
    const lang: 'en' | 'te' = language === 'te' ? 'te' : 'en';
    const cleanQuestion = message.trim().slice(0, 1200);

    // Fetch farmer's active crops and latest scans for context-aware replies
    const userCrops = await db
      .select({ cropName: crops.cropName, growthStage: crops.growthStage, healthStatus: crops.healthStatus })
      .from(crops)
      .where(eq(crops.userId, userId))
      .limit(6);

    const recentScans = await db
      .select({ cropType: detections.cropType, predictedDisease: detections.predictedDisease, status: detections.status })
      .from(detections)
      .where(eq(detections.userId, userId))
      .orderBy(desc(detections.createdAt))
      .limit(3);

    const historyRows = await db
      .select({ role: chatMessages.role, content: chatMessages.content })
      .from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(desc(chatMessages.createdAt))
      .limit(8);

    const farmContext = [
      `Location: ${req.authUser!.farmLocation || 'Not specified'}`,
      userCrops.length
        ? `Tracked crops: ${userCrops.map((c) => `${c.cropName} (${c.growthStage}, ${c.healthStatus})`).join('; ')}`
        : 'Tracked crops: None registered yet',
      recentScans.length
        ? `Recent leaf scans: ${recentScans.map((d) => `${d.cropType}: ${d.predictedDisease} (${d.status})`).join('; ')}`
        : 'Recent leaf scans: None yet',
    ].join('\n');

    const retrievedDocs = retrieveAgriculturalDocs(
      cleanQuestion,
      `${userCrops.map((c) => c.cropName).join(' ')} ${recentScans.map((s) => s.predictedDisease).join(' ')}`
    );

    const aiResult = await generateAgronomyAssistantReply({
      question: cleanQuestion,
      language: lang,
      retrievedDocs,
      farmContext,
      history: historyRows.reverse(),
    });

    const sourceRefs = retrievedDocs.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      publisher: d.publisher,
    }));

    const [savedUser] = await db
      .insert(chatMessages)
      .values({
        userId,
        role: 'user',
        language: lang,
        content: cleanQuestion,
        sources: [],
        guidanceTier: 'educational',
      })
      .returning();

    const [savedAssistant] = await db
      .insert(chatMessages)
      .values({
        userId,
        role: 'assistant',
        language: lang,
        content: aiResult.reply,
        sources: sourceRefs,
        guidanceTier: aiResult.guidanceTier,
      })
      .returning();

    return res.status(201).json({
      userMessage: savedUser,
      assistantMessage: savedAssistant,
    });
  } catch (error: unknown) {
    console.error('Assistant chat error:', error);
    const msg = error instanceof Error ? error.message : 'Unable to reach AI agronomy assistant.';
    return res.status(502).json({ error: msg });
  }
});

// ---------------- ANALYTICS & REPORTS ----------------

analyticsRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const allDetections = await db
      .select()
      .from(detections)
      .where(eq(detections.userId, userId))
      .orderBy(desc(detections.createdAt));

    const allCrops = await db
      .select()
      .from(crops)
      .where(eq(crops.userId, userId))
      .orderBy(desc(crops.updatedAt));

    const totalScans = allDetections.length;
    const healthyCount = allDetections.filter((d) => d.status === 'Healthy').length;
    const infectedCount = allDetections.filter((d) => d.status === 'Infected').length;
    const highRiskCount = allDetections.filter((d) => d.severity === 'High' || d.uncertaintyWarning).length;
    const healthyPct = totalScans > 0 ? Math.round((healthyCount / totalScans) * 1000) / 10 : 0;

    // Group last 7 days trend
    const dayBuckets = new Map<string, { day: string; healthy: number; infected: number; total: number }>();
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400000);
      const key = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
      dayBuckets.set(key, { day: label, healthy: 0, infected: 0, total: 0 });
    }
    for (const d of allDetections) {
      const key = new Date(d.createdAt).toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.total += 1;
        if (d.status === 'Healthy') bucket.healthy += 1;
        else bucket.infected += 1;
      }
    }

    return res.json({
      hasLiveData: totalScans > 0 || allCrops.length > 0,
      summary: {
        totalScans,
        healthyPct,
        infectedCount,
        highRiskCount,
        trackedCropsCount: allCrops.length,
      },
      recentDetections: allDetections.slice(0, 5),
      cropsOverview: allCrops.slice(0, 5),
      weeklyTrend: Array.from(dayBuckets.values()),
    });
  } catch (error) {
    console.error('Analytics dashboard error:', error);
    return res.status(500).json({ error: 'Failed to load dashboard analytics.' });
  }
});

analyticsRouter.get('/diseases', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const allDetections = await db
      .select()
      .from(detections)
      .where(eq(detections.userId, userId))
      .orderBy(desc(detections.createdAt));

    const diseaseMap = new Map<string, number>();
    const cropMap = new Map<string, { crop: string; healthy: number; infected: number; uncertain: number }>();
    const monthlyMap = new Map<string, { period: string; healthy: number; infected: number }>();

    for (const d of allDetections) {
      diseaseMap.set(d.predictedDisease, (diseaseMap.get(d.predictedDisease) ?? 0) + 1);

      const cropEntry = cropMap.get(d.cropType) ?? {
        crop: d.cropType,
        healthy: 0,
        infected: 0,
        uncertain: 0,
      };
      if (d.status === 'Healthy') cropEntry.healthy += 1;
      else if (d.status === 'Infected') cropEntry.infected += 1;
      else cropEntry.uncertain += 1;
      cropMap.set(d.cropType, cropEntry);

      const monthKey = new Date(d.createdAt).toISOString().slice(0, 7);
      const mEntry = monthlyMap.get(monthKey) ?? { period: monthKey, healthy: 0, infected: 0 };
      if (d.status === 'Healthy') mEntry.healthy += 1;
      else mEntry.infected += 1;
      monthlyMap.set(monthKey, mEntry);
    }

    const avgConfidence =
      allDetections.length > 0
        ? Math.round((allDetections.reduce((s, d) => s + d.confidence, 0) / allDetections.length) * 10) / 10
        : null;

    return res.json({
      totalRecords: allDetections.length,
      diseaseDistribution: Array.from(diseaseMap.entries()).map(([name, count]) => ({ name, count })),
      cropStats: Array.from(cropMap.values()),
      monthlyTrends: Array.from(monthlyMap.values()).sort((a, b) => a.period.localeCompare(b.period)),
      telemetry: {
        activeVisionModel: 'gemini-4-hydrogen (Multimodal Leaf Inspector)',
        averageConfidencePct: avgConfidence,
        uncertainCount: allDetections.filter((d) => d.uncertaintyWarning).length,
        evaluationNotice:
          'Benchmark accuracy for the reference EfficientNet-B0 PyTorch module is not fabricated here; run evaluation on held-out PlantVillage validation splits to publish empirical F1/accuracy metrics.',
      },
    });
  } catch (error) {
    console.error('Analytics diseases error:', error);
    return res.status(500).json({ error: 'Failed to load disease analytics.' });
  }
});

reportsRouter.get('/detections', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(detections)
      .where(eq(detections.userId, req.authUser!.id))
      .orderBy(desc(detections.createdAt))
      .limit(100);

    return res.json({ reports: rows });
  } catch (error) {
    console.error('Reports list error:', error);
    return res.status(500).json({ error: 'Failed to fetch reports.' });
  }
});

reportsRouter.get('/:id/pdf', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid report ID.' });
    }
    const rows = await db
      .select()
      .from(detections)
      .where(and(eq(detections.id, id), eq(detections.userId, req.authUser!.id)))
      .limit(1);

    if (!rows.length) {
      return res.status(404).json({ error: 'Report not found.' });
    }

    const r = rows[0];
    // Return structured report metadata for client jsPDF generation or plain-text export
    if (req.query.format === 'txt') {
      const content = [
        'AGRIVISION AI — CROP PATHOLOGY INSPECTION REPORT',
        `Report ID: #AGV-${r.id}`,
        `Date: ${new Date(r.createdAt).toISOString()}`,
        `Farmer: ${req.authUser!.fullName} (${req.authUser!.farmLocation || 'N/A'})`,
        `Crop Type: ${r.cropType}`,
        `Classification: ${r.predictedDisease}`,
        `Status: ${r.status} | Confidence: ${r.confidence}% | Severity: ${r.severity}`,
        '',
        'Summary:',
        r.description,
        '',
        'Observed Symptoms:',
        ...r.symptoms.map((s) => `- ${s}`),
        '',
        'Recommended Next Steps:',
        ...r.nextSteps.map((s) => `- ${s}`),
      ].join('\n');

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="agrivision-report-${r.id}.txt"`);
      return res.send(content);
    }

    return res.json({ report: r, farmer: req.authUser });
  } catch (error) {
    console.error('Report export error:', error);
    return res.status(500).json({ error: 'Failed to prepare report.' });
  }
});
