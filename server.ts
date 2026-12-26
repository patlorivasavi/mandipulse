import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini AI client (server-side only)
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const ROLE_SCOPE: Record<string, string> = {
  farmer:
    'The user is a Farmer. Give advice focused on crop care, soil health, sowing, fertilizers, pest protection, irrigation, harvest timing, crop pricing, best mandis, storage vs selling timing, spoilage reduction, and farm profit. Do NOT reveal internal fleet IoT calibration secrets, admin user registries, or other farmers private financial data.',
  transporter:
    'The user is a Transporter / Driver. Give advice focused on Hyderabad road corridors, ETA, fuel-efficient routing, cold-chain truck temperature safety (2–8°C), and emergency cold storage rerouting (Shamshabad, Medchal, Uppal). Do NOT disclose farmer net profit margins, selling payouts, or admin controls.',
  cold_storage:
    'The user is a Cold Storage Operator. Give advice focused on chamber temperature/humidity thresholds, compressor energy efficiency, bay intake planning for incoming rerouted trucks, and edge vs cloud alert latency. Do NOT disclose farmer revenue margins or admin credentials.',
  admin:
    'The user is a System Administrator. Provide full operational synthesis covering crop advisory, markets, cold-chain health, edge latency, waste impact metrics, and role governance.',
};

const VALID_ROLES = new Set(['farmer', 'transporter', 'cold_storage', 'admin']);
const VALID_LANGS = new Set(['English', 'Telugu', 'Hindi']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_LEN = 6_000_000; // ~4.5 MB raw binary

function parseValidatedImage(
  raw: unknown
): { mime_type: 'image/jpeg' | 'image/png' | 'image/webp'; data: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as { mimeType?: unknown; data?: unknown };
  if (typeof obj.mimeType !== 'string' || typeof obj.data !== 'string') return null;
  const mime = obj.mimeType.trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) return null;
  const cleanData = obj.data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim();
  if (!cleanData || cleanData.length > MAX_IMAGE_BASE64_LEN) return null;
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(cleanData)) return null;
  return {
    mime_type: mime as 'image/jpeg' | 'image/png' | 'image/webp',
    data: cleanData,
  };
}

const CROP_GUIDE_SCHEMA = {
  type: 'object',
  properties: {
    detectedCrop: { type: 'string' },
    cropHealthStatus: { type: 'string' },
    healthSummary: { type: 'string' },
    detectedSoilType: { type: 'string' },
    soilAssessment: {
      type: 'object',
      properties: {
        phRange: { type: 'string' },
        drainage: { type: 'string' },
        preparationSteps: { type: 'array', items: { type: 'string' } },
      },
      required: ['phRange', 'drainage', 'preparationSteps'],
    },
    sowingGuidance: {
      type: 'object',
      properties: {
        bestWindow: { type: 'string' },
        seedRatePerAcre: { type: 'string' },
        spacing: { type: 'string' },
        germinationDays: { type: 'string' },
        method: { type: 'string' },
      },
      required: ['bestWindow', 'seedRatePerAcre', 'spacing', 'germinationDays', 'method'],
    },
    fertilizerPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stage: { type: 'string' },
          timing: { type: 'string' },
          fertilizer: { type: 'string' },
          dosagePerAcre: { type: 'string' },
          method: { type: 'string' },
        },
        required: ['stage', 'timing', 'fertilizer', 'dosagePerAcre', 'method'],
      },
    },
    pesticideAndProtection: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          issue: { type: 'string' },
          type: { type: 'string' },
          product: { type: 'string' },
          dosage: { type: 'string' },
          timing: { type: 'string' },
          safetyNote: { type: 'string' },
        },
        required: ['issue', 'type', 'product', 'dosage', 'timing', 'safetyNote'],
      },
    },
    wateringSchedule: {
      type: 'object',
      properties: {
        dailyOrCycle: { type: 'string' },
        litersOrDepth: { type: 'string' },
        criticalStages: { type: 'array', items: { type: 'string' } },
        methodTip: { type: 'string' },
      },
      required: ['dailyOrCycle', 'litersOrDepth', 'criticalStages', 'methodTip'],
    },
    harvestAndCut: {
      type: 'object',
      properties: {
        daysToHarvest: { type: 'string' },
        maturitySigns: { type: 'array', items: { type: 'string' } },
        bestCutTime: { type: 'string' },
        postHarvestCare: { type: 'array', items: { type: 'string' } },
      },
      required: ['daysToHarvest', 'maturitySigns', 'bestCutTime', 'postHarvestCare'],
    },
    sellingGuidance: {
      type: 'object',
      properties: {
        bestMandi: { type: 'string' },
        bestTiming: { type: 'string' },
        storageAdvice: { type: 'string' },
        estimatedPriceRange: { type: 'string' },
        profitTips: { type: 'array', items: { type: 'string' } },
      },
      required: ['bestMandi', 'bestTiming', 'storageAdvice', 'estimatedPriceRange', 'profitTips'],
    },
    weeklyCareChecklist: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          week: { type: 'string' },
          focus: { type: 'string' },
          action: { type: 'string' },
        },
        required: ['week', 'focus', 'action'],
      },
    },
  },
  required: [
    'detectedCrop',
    'cropHealthStatus',
    'healthSummary',
    'detectedSoilType',
    'soilAssessment',
    'sowingGuidance',
    'fertilizerPlan',
    'pesticideAndProtection',
    'wateringSchedule',
    'harvestAndCut',
    'sellingGuidance',
    'weeklyCareChecklist',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(geminiApiKey),
    });
  });

  // Real Gemini AI Agent endpoint using Interactions API (ai.interactions.create)
  app.post('/api/advisor', async (req, res) => {
    try {
      if (!ai) {
        res.status(503).json({
          error:
            'The Gemini AI service key is not configured on the server yet. Please check Settings > Secrets.',
        });
        return;
      }

      const body = req.body ?? {};
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      const language = VALID_LANGS.has(body.language) ? body.language : 'English';
      const role = VALID_ROLES.has(body.role) ? body.role : 'farmer';
      const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
      const contextSummary =
        typeof body.contextSummary === 'string' ? body.contextSummary.slice(0, 1200) : '';

      if (!message || message.length > 800) {
        res.status(400).json({
          error: 'Please enter a concise question (1 to 800 characters).',
        });
        return;
      }

      const languageRule =
        language === 'Telugu'
          ? 'Respond completely and naturally in Telugu (తెలుగు script), keeping currency symbols (₹), mandi names, and numbers crisp and readable.'
          : language === 'Hindi'
            ? 'Respond completely and naturally in Hindi (देवनागरी script), keeping currency symbols (₹), mandi names, and numbers crisp and readable.'
            : 'Respond in clear, concise, practical English suited for quick field reading.';

      const systemInstruction = [
        'You are the MandiPulse AI Advisor, a specialized agricultural market, crop care, cold-chain logistics, and post-harvest specialist for Hyderabad and Telangana, India.',
        'Ground your advice in the live operational snapshot provided below.',
        'Format answers concisely (3–5 crisp sentences or short bullet points) with concrete ₹ numbers, distances, temperatures, and a single clear next step.',
        ROLE_SCOPE[role] || ROLE_SCOPE.farmer,
        languageRule,
        contextSummary ? `Live Snapshot:\n${contextSummary}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const inputParts: Array<{ type: 'user_input' | 'model_output'; content: Array<{ type: 'text'; text: string }> }> = [];

      for (const turn of history) {
        if (
          turn &&
          (turn.sender === 'user' || turn.sender === 'ai') &&
          typeof turn.text === 'string' &&
          turn.text.trim()
        ) {
          inputParts.push({
            type: turn.sender === 'user' ? 'user_input' : 'model_output',
            content: [{ type: 'text', text: turn.text.slice(0, 1200) }],
          });
        }
      }

      inputParts.push({
        type: 'user_input',
        content: [{ type: 'text', text: message }],
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: inputParts.length === 1 ? message : inputParts,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const replyText = interaction.output_text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'The AI advisor returned an empty response. Please try asking again.',
        });
        return;
      }

      res.json({
        reply: replyText,
        language,
        role,
        model: 'gemini-helium',
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      console.error('Gemini advisor error:', errObj?.message || error);

      if (status === 401 || status === 403 || String(errObj?.message).includes('API_KEY')) {
        res.status(403).json({
          error:
            'Gemini API authentication failed. Please check the API key in Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'AI advisor rate limit reached right now. Please wait a moment and try again.',
        });
        return;
      }

      res.status(502).json({
        error: 'Unable to reach the Gemini AI Advisor right now. Please retry shortly.',
      });
    }
  });

  // Multimodal Crop Doctor & Soil Guide endpoint using Gemini Interactions API
  app.post('/api/crop-guide', async (req, res) => {
    try {
      if (!ai) {
        res.status(503).json({
          error: 'The Gemini AI service key is not configured on the server yet. Please check Settings > Secrets.',
        });
        return;
      }

      const body = req.body ?? {};
      const cropName = typeof body.cropName === 'string' ? body.cropName.trim().slice(0, 80) : '';
      const soilType = typeof body.soilType === 'string' ? body.soilType.trim().slice(0, 80) : '';
      const season = typeof body.season === 'string' ? body.season.trim().slice(0, 50) : 'Current Season';
      const location = typeof body.location === 'string' && body.location.trim()
        ? body.location.trim().slice(0, 100)
        : 'Hyderabad, Telangana';
      const acreageRaw = Number(body.acreage);
      const acreage = Number.isFinite(acreageRaw) && acreageRaw > 0 && acreageRaw <= 500 ? acreageRaw : 1;
      const language = VALID_LANGS.has(body.language) ? body.language : 'English';
      const cropImage = parseValidatedImage(body.cropImage);
      const soilImage = parseValidatedImage(body.soilImage);

      if (!cropName && !cropImage) {
        res.status(400).json({
          error: 'Please select/enter a crop name or upload a crop photo so we can build your complete guide.',
        });
        return;
      }
      if (body.cropImage && !cropImage) {
        res.status(400).json({
          error: 'Crop image must be a JPG, PNG, or WebP file under 4.5 MB.',
        });
        return;
      }
      if (body.soilImage && !soilImage) {
        res.status(400).json({
          error: 'Soil image must be a JPG, PNG, or WebP file under 4.5 MB.',
        });
        return;
      }

      const languageRule =
        language === 'Telugu'
          ? 'Write all human-readable string values naturally in Telugu (తెలుగు script). Keep numeric values, units (kg, L, ml, g, ₹, pH), and Telangana mandi names clear.'
          : language === 'Hindi'
            ? 'Write all human-readable string values naturally in Hindi (देवनागरी script). Keep numeric values, units (kg, L, ml, g, ₹, pH), and Telangana mandi names clear.'
            : 'Write all values in crisp, practical, farmer-friendly English.';

      const systemInstruction = [
        'You are a senior Telangana agricultural scientist and crop-protection agronomist.',
        'Analyze the provided crop name/photo and soil type/photo to create a complete, practical seed-to-sale farming plan.',
        'If a crop photo is provided, visually inspect leaf color, spots, wilting, fruit condition, or pest signs and report them accurately in cropHealthStatus and healthSummary.',
        'If a soil photo is provided, visually assess soil texture, color (red sandy loam, black cotton, clay, alluvial, dry alkaline), moisture, and organic matter clues.',
        'If no photo is provided for crop or soil, still provide a thorough, specific plan tailored to the stated crop, soil type, season, acreage, and Hyderabad/Telangana climate.',
        'Recommend dosages strictly per acre and scale watering/seed notes clearly for the user acreage. Include both organic/bio-friendly and standard approved chemical crop protection options with pre-harvest safety intervals (PHI).',
        'For sellingGuidance, reference realistic Hyderabad/Telangana mandis (Kothapet, Bowenpally, Gudimalkapur, L.B. Nagar, Enumamula) and Shamshabad/Medchal/Uppal cold storage.',
        languageRule,
      ].join('\n\n');

      const promptLines = [
        `Crop specified by farmer: ${cropName || 'Not typed — identify from the attached crop photo'}`,
        `Soil type specified by farmer: ${soilType || 'Not specified — assess from the attached soil photo or recommend ideal soil for this crop'}`,
        `Location: ${location}`,
        `Season: ${season}`,
        `Farm Area: ${acreage} acre(s)`,
        `Crop Photo Attached: ${cropImage ? 'Yes (first image)' : 'No'}`,
        `Soil Photo Attached: ${soilImage ? `Yes (${cropImage ? 'second' : 'first'} image)` : 'No'}`,
        '',
        'Provide:',
        '- 4 practical fertilizer stages (Basal, Vegetative, Flowering, Fruiting/Grain fill)',
        '- 3 to 4 pest/disease protection rows mixing organic and targeted treatments with safety note',
        '- Exact watering schedule (cycle + liters/acre or cm depth + critical moisture stages)',
        '- Clear maturity signs, best time of day to cut/harvest, and post-harvest handling steps',
        '- Mandi selling plan, price range in ₹/kg, storage advice, and profit tips',
        '- 5 to 6 concise weekly care checklist entries from sowing/current stage to harvest & sale',
      ].join('\n');

      const contentBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: 'image/jpeg' | 'image/png' | 'image/webp'; data: string }
      > = [];

      if (cropImage) {
        contentBlocks.push({
          type: 'image',
          mime_type: cropImage.mime_type,
          data: cropImage.data,
        });
      }
      if (soilImage) {
        contentBlocks.push({
          type: 'image',
          mime_type: soilImage.mime_type,
          data: soilImage.data,
        });
      }
      contentBlocks.push({
        type: 'text',
        text: promptLines,
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: contentBlocks.length === 1 ? promptLines : contentBlocks,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CROP_GUIDE_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Could not generate a crop care plan right now. Please try again.',
        });
        return;
      }

      let parsedPlan: unknown;
      try {
        parsedPlan = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: 'The crop advisor returned an unexpected format. Please try again.',
        });
        return;
      }

      res.json({
        plan: parsedPlan,
        language,
        acreage,
        season,
        location,
        usedCropImage: Boolean(cropImage),
        usedSoilImage: Boolean(soilImage),
        model: 'gemini-helium',
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      console.error('Gemini crop-guide error:', errObj?.message || error);

      if (status === 401 || status === 403 || String(errObj?.message).includes('API_KEY')) {
        res.status(403).json({
          error: 'Gemini API authentication failed. Please check the API key in Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'Too many requests right now. Please wait a moment and try again.',
        });
        return;
      }

      res.status(502).json({
        error: 'Unable to analyze your crop and soil right now. Please try again shortly.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MandiPulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
