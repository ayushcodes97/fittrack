import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import cors from 'cors';
import { HttpError } from './errors.js';
import { createNutritionService } from './nutrition.js';
import { identifyFoodByName, identifyFoodFromImage, isGeminiConfigured } from './gemini.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Comma-separated browser origins allowed to call this API in production.
// Empty preserves permissive local development behavior.
const configuredOrigins = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const nativeOrigins = new Set(['https://localhost', 'http://localhost', 'capacitor://localhost']);
const localOriginPattern = /^https?:\/\/localhost(?::\d+)?$/;
const allowedOrigins = new Set([...configuredOrigins, ...nativeOrigins]);

if (configuredOrigins.length === 0 && process.env.NODE_ENV === 'production') {
  console.warn('CORS_ORIGIN is empty in production; /api/scan origin checks are disabled.');
}

function isOriginAllowed(origin) {
  if (!origin || configuredOrigins.length === 0) return true;
  const normalized = origin.trim().replace(/\/+$/, '');
  return allowedOrigins.has(normalized) || localOriginPattern.test(normalized);
}

function originFromReferer(referer) {
  if (!referer) return '';
  try {
    const parsed = new URL(referer);
    if (parsed.protocol === 'capacitor:') return `${parsed.protocol}//${parsed.host}`;
    return parsed.origin;
  } catch {
    return '';
  }
}

function isScanOriginAllowed(req) {
  if (configuredOrigins.length === 0) return true;
  const origin = (req.get('origin') || '').trim();
  if (origin) return isOriginAllowed(origin);
  const refererOrigin = originFromReferer((req.get('referer') || '').trim());
  return Boolean(refererOrigin) && isOriginAllowed(refererOrigin);
}

// Local food database for nutrition data
const localFoods = [
  {
    "id": "paneer",
    "name": "Paneer (raw cubes)",
    "category": "Dairy & Eggs",
    "calories": 265,
    "protein": 18.0,
    "carbs": 3.5,
    "fats": 20.5,
    "fiber": 0,
    "sugar": 3.1,
    "servingGrams": 100,
    "keywords": ["cottage cheese", "Indian cheese", "chhena"]
  },
  {
    "id": "roti",
    "name": "Roti (Whole Wheat)",
    "category": "Grains & Breads",
    "calories": 265,
    "protein": 9.9,
    "carbs": 48.6,
    "fats": 2.5,
    "fiber": 5.3,
    "sugar": 0.2,
    "servingGrams": 40,
    "keywords": ["chapati", "flatbread", "atta"]
  },
  {
    "id": "rice",
    "name": "Steamed Rice",
    "category": "Grains & Breads",
    "calories": 130,
    "protein": 2.7,
    "carbs": 28.2,
    "fats": 0.3,
    "fiber": 0.6,
    "sugar": 0.1,
    "servingGrams": 150,
    "keywords": ["basmati", "white rice"]
  },
  {
    "id": "dal-toor",
    "name": "Toor Dal",
    "category": "Dals & Legumes",
    "calories": 90,
    "protein": 5.5,
    "carbs": 13.5,
    "fats": 1.3,
    "fiber": 4.0,
    "sugar": 0.7,
    "servingGrams": 130,
    "keywords": ["arhar", "tur dal", "split pigeon peas"]
  },
  {
    "id": "dal-tadka",
    "name": "Dal Tadka",
    "category": "Dals & Legumes",
    "calories": 130,
    "protein": 5.2,
    "carbs": 14.0,
    "fats": 5.5,
    "fiber": 3.5,
    "sugar": 1.0,
    "servingGrams": 130,
    "keywords": ["dal tadka", "moong dal", "tempered dal", "yellow dal"]
  },
  {
    "id": "chicken",
    "name": "Grilled Chicken Breast",
    "category": "Non-Veg",
    "calories": 165,
    "protein": 31.0,
    "carbs": 0.0,
    "fats": 3.6,
    "fiber": 0,
    "sugar": 0,
    "servingGrams": 100,
    "keywords": ["chicken breast", "pollo", "murgh"]
  },
  {
    "id": "egg",
    "name": "Boiled Egg",
    "category": "Dairy & Eggs",
    "calories": 155,
    "protein": 13.0,
    "carbs": 1.1,
    "fats": 11.0,
    "fiber": 0,
    "sugar": 1.1,
    "servingGrams": 50,
    "keywords": ["egg", "anday"]
  },
  {
    "id": "banana",
    "name": "Banana",
    "category": "Fruits",
    "calories": 89,
    "protein": 1.1,
    "carbs": 22.8,
    "fats": 0.3,
    "fiber": 2.6,
    "sugar": 12.2,
    "servingGrams": 118,
    "keywords": ["kela", "plantain", "fruit"]
  },
  {
    "id": "milk",
    "name": "Full Cream Milk",
    "category": "Dairy & Eggs",
    "calories": 62,
    "protein": 3.2,
    "carbs": 4.9,
    "fats": 3.5,
    "fiber": 0,
    "sugar": 4.9,
    "servingGrams": 250,
    "keywords": ["doodh", "dairy milk"]
  },
  {
    "id": "chicken-curry",
    "name": "Chicken Curry",
    "category": "Non-Veg",
    "calories": 163,
    "protein": 14.7,
    "carbs": 5.3,
    "fats": 9.3,
    "fiber": 0.5,
    "sugar": 2.0,
    "servingGrams": 150,
    "keywords": ["chicken masala", "hot curry"]
  },
  {
    "id": "paneer-bhurji",
    "name": "Paneer Bhurji",
    "category": "Dairy & Eggs",
    "calories": 208,
    "protein": 13.3,
    "carbs": 6.7,
    "fats": 14.2,
    "fiber": 0,
    "sugar": 2.0,
    "servingGrams": 120,
    "keywords": ["scrambled paneer", "paneer scramble"]
  },
  {
    "id": "palak-paneer",
    "name": "Palak Paneer",
    "category": "Curries & Sabzi",
    "calories": 153,
    "protein": 8.0,
    "carbs": 6.7,
    "fats": 10.7,
    "fiber": 3.0,
    "sugar": 2.0,
    "servingGrams": 150,
    "keywords": ["spinach paneer", "saag paneer"]
  },
  {
    "id": "chana-masala",
    "name": "Chana Masala",
    "category": "Dals & Legumes",
    "calories": 145,
    "protein": 6.5,
    "carbs": 20.0,
    "fats": 4.5,
    "fiber": 5.0,
    "sugar": 3.0,
    "servingGrams": 140,
    "keywords": ["chole", "chickpea curry", "chana"]
  },
  {
    "id": "rajma",
    "name": "Rajma Masala",
    "category": "Dals & Legumes",
    "calories": 105,
    "protein": 5.7,
    "carbs": 15.5,
    "fats": 2.6,
    "fiber": 4.0,
    "sugar": 1.5,
    "servingGrams": 140,
    "keywords": ["kidney beans", "red beans curry"]
  },
  {
    "id": "poha",
    "name": "Poha (cooked)",
    "category": "Breakfast",
    "calories": 125,
    "protein": 2.6,
    "carbs": 22.5,
    "fats": 3.0,
    "fiber": 2.0,
    "sugar": 1.0,
    "servingGrams": 200,
    "keywords": ["flattened rice", "beaten rice", "chivda"]
  },
  {
    "id": "idli",
    "name": "Idli",
    "category": "Breakfast",
    "calories": 145,
    "protein": 5.0,
    "carbs": 24.0,
    "fats": 0.4,
    "fiber": 1.0,
    "sugar": 0.5,
    "servingGrams": 80,
    "keywords": ["steamed rice cake", "south indian breakfast"]
  },
  {
    "id": "dosa",
    "name": "Plain Dosa",
    "category": "Breakfast",
    "calories": 187,
    "protein": 4.4,
    "carbs": 31.0,
    "fats": 4.4,
    "fiber": 1.5,
    "sugar": 0.8,
    "servingGrams": 90,
    "keywords": ["rice crepe", "fermented crepe", "south indian"]
  },
  {
    "id": "upma",
    "name": "Upma (semolina)",
    "category": "Breakfast",
    "calories": 115,
    "protein": 3.1,
    "carbs": 20.4,
    "fats": 3.2,
    "fiber": 2.0,
    "sugar": 0.8,
    "servingGrams": 200,
    "keywords": ["rava upma", "semolina upma"]
  },
  {
    "id": "khichdi",
    "name": "Vegetable Khichdi",
    "category": "Curries & Sabzi",
    "calories": 100,
    "protein": 3.5,
    "carbs": 16.0,
    "fats": 2.0,
    "fiber": 2.0,
    "sugar": 0.5,
    "servingGrams": 200,
    "keywords": ["rice lentil khichdi", "comfort food"]
  },
  {
    "id": "sambar",
    "name": "Sambar",
    "category": "Dals & Legumes",
    "calories": 65,
    "protein": 3.0,
    "carbs": 8.5,
    "fats": 2.0,
    "fiber": 2.0,
    "sugar": 2.0,
    "servingGrams": 150,
    "keywords": ["lentil vegetable stew", "south indian sambar"]
  },
  {
    "id": "curd",
    "name": "Curd (Dahi)",
    "category": "Dairy & Eggs",
    "calories": 60,
    "protein": 3.5,
    "carbs": 4.7,
    "fats": 3.3,
    "fiber": 0,
    "sugar": 4.7,
    "servingGrams": 150,
    "keywords": ["dahi", "yogurt", "Indian yogurt", "raita", "cucumber raita", "onion raita"]
  },
  {
    "id": "butter-milk",
    "name": "Chaas (Buttermilk)",
    "category": "Beverages",
    "calories": 40,
    "protein": 2.0,
    "carbs": 4.0,
    "fats": 1.0,
    "fiber": 0,
    "sugar": 4.0,
    "servingGrams": 250,
    "keywords": ["chaas", "buttermilk", "chhaas", "mattha"]
  },
  {
    "id": "masala-chai",
    "name": "Masala Chai",
    "category": "Beverages",
    "calories": 40,
    "protein": 1.3,
    "carbs": 4.0,
    "fats": 1.3,
    "fiber": 0,
    "sugar": 4.0,
    "servingGrams": 150,
    "keywords": ["chai", "tea", "spiced tea", "masala tea"]
  },
  {
    "id": "apple",
    "name": "Apple",
    "category": "Fruits",
    "calories": 52,
    "protein": 0.3,
    "carbs": 13.8,
    "fats": 0.2,
    "fiber": 2.4,
    "sugar": 10.4,
    "servingGrams": 182,
    "keywords": ["seb", "fruit"]
  },
  {
    "id": "mango",
    "name": "Mango",
    "category": "Fruits",
    "calories": 60,
    "protein": 0.8,
    "carbs": 15.0,
    "fats": 0.4,
    "fiber": 1.6,
    "sugar": 13.7,
    "servingGrams": 165,
    "keywords": ["aam", "king of fruits", "fruit"]
  },
  {
    "id": "egg-boiled",
    "name": "Boiled Egg",
    "category": "Dairy & Eggs",
    "calories": 155,
    "protein": 13.0,
    "carbs": 1.1,
    "fats": 11.0,
    "fiber": 0,
    "sugar": 1.1,
    "servingGrams": 50,
    "keywords": ["anday", "hard boiled egg", "egg"]
  },
  {
    "id": "almonds",
    "name": "Almonds",
    "category": "Nuts & Seeds",
    "calories": 579,
    "protein": 21.2,
    "carbs": 21.6,
    "fats": 49.9,
    "fiber": 10.6,
    "sugar": 0.9,
    "servingGrams": 12,
    "keywords": ["badam", "nuts"]
  },
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesLegacyFoodQuery(food, rawQuery) {
  const query = String(rawQuery ?? '').trim().toLowerCase();
  if (query.length < 3) return false;
  const wholeWord = new RegExp(`(^|[^a-z0-9])${escapeRegExp(query)}([^a-z0-9]|$)`);
  const matchesText = (text) => {
    const value = String(text ?? '').toLowerCase();
    return value === query || wholeWord.test(value);
  };
  return matchesText(food.name) || (food.keywords ?? []).some(matchesText);
}

app.disable('x-powered-by');
app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        callback(null, true);
        return;
      }
      callback(new HttpError(403, 'CORS_NOT_ALLOWED', 'This origin is not allowed to use the FITTRACK API.'));
    },
  }),
);
app.post('/api/scan', (req, res, next) => {
  if (isScanOriginAllowed(req)) {
    next();
    return;
  }
  sendError(res, new HttpError(403, 'CORS_NOT_ALLOWED', 'This origin is not allowed to use the FITTRACK API.'));
});
app.use(express.json({ limit: '4mb' }));

const nutritionService = createNutritionService({ localFoods });

/** Send every error as a consistent `{ error, code }` response. */
function sendError(res, err) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, code: err.code });
  }
  // Body parser errors (e.g. payload too large, bad JSON)
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'That photo is too large. Try a smaller one.', code: 'IMAGE_TOO_LARGE' });
  }
  if (
    err?.type === 'entity.parse.failed' ||
    (err?.statusCode === 400 && /invalid json/i.test(String(err?.message ?? '')))
  ) {
    return res.status(400).json({ error: 'The request body was not valid JSON.', code: 'VALIDATION_ERROR' });
  }
  console.error('Unexpected API error:', err);
  return res.status(500).json({
    error: 'Something went wrong on the server. Please try again.',
    code: 'INTERNAL_ERROR',
  });
}

// Health check endpoint (no API key required)
app.get('/health', (req, res) => {
  res.json({ ok: true, message: 'Server is running' });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ message: 'FitTrack API Server', status: 'running' });
});

// Scan status — lets the UI show setup hints when the server key is missing
app.get('/api/scan/status', (req, res) => {
  res.json({ ok: true, aiConfigured: isGeminiConfigured() });
});

// Barcode lookup — ZXing scans in the browser, server resolves verified nutrition
app.get('/api/barcode/:barcode', async (req, res) => {
  try {
    const result = await nutritionService.lookupBarcode(req.params.barcode);
    res.json(result);
  } catch (err) {
    sendError(res, err);
  }
});

// Macros endpoint - nutrition data for foods (legacy, kept for compatibility)
app.post('/api/macros', async (req, res) => {
  const { name, quantity = 100 } = req.body ?? {};

  if (!name) {
    return sendError(res, new HttpError(400, 'VALIDATION_ERROR', 'Food name is required'));
  }

  // First, try to find in local database
  try {
    const food = localFoods.find(f =>
      f.name.toLowerCase() === name.toLowerCase() ||
      f.name.toLowerCase().includes(name.toLowerCase()) ||
      (f.keywords && f.keywords.some(k => k.toLowerCase().includes(name.toLowerCase())))
    );

    if (food) {
      const scale = quantity / (food.servingGrams || 100);
      return res.json({
        name: food.name,
        quantity,
        calories: Math.round(food.calories * scale),
        protein: Math.round(food.protein * scale * 100) / 100,
        carbs: Math.round(food.carbs * scale * 100) / 100,
        fats: Math.round(food.fats * scale * 100) / 100,
        fiber: food.fiber ? Math.round(food.fiber * scale * 100) / 100 : 0,
        sugar: food.sugar ? Math.round(food.sugar * scale * 100) / 100 : 0,
        confidence: 85,
        source: 'local-database'
      });
    }
  } catch (e) {
    console.warn('Local database lookup failed:', e.message);
  }

  return sendError(res, new HttpError(404, 'FOOD_NOT_FOUND', 'Food not found in database'));
});

// Scan endpoint — AI identification (server-side Gemini) + verified nutrition lookup
app.post('/api/scan', async (req, res) => {
  try {
    const body = req.body ?? {};

    // ---- Photo mode: imageBase64 + mimeType ----
    if (body.imageBase64 || body.mimeType) {
      let base64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      let mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      // Accept a full data URL as a convenience and split it apart.
      const dataUrl = /^data:([^;,]+);base64,([\s\S]+)$/i.exec(base64);
      if (dataUrl) {
        mimeType = mimeType || dataUrl[1].toLowerCase();
        base64 = dataUrl[2].replace(/\s+/g, '');
      }
      if (!base64) {
        return sendError(res, new HttpError(400, 'VALIDATION_ERROR', 'Upload a food photo to scan.'));
      }
      if (!/^image\/(jpeg|jpg|png|webp|heic|heif)$/i.test(mimeType)) {
        mimeType = 'image/jpeg';
      }
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
        return sendError(res, new HttpError(400, 'VALIDATION_ERROR', 'The photo data was invalid. Choose the photo again.'));
      }
      if (Math.floor((base64.length * 3) / 4) > 3 * 1024 * 1024) {
        return sendError(res, new HttpError(413, 'IMAGE_TOO_LARGE', 'That photo is too large. Try a smaller one.'));
      }

      const identified = await identifyFoodFromImage(base64, mimeType);
      const result =
        Array.isArray(identified.items) && identified.items.length > 1
          ? await nutritionService.resolveIdentifiedFoods(identified.items, {
              name: identified.name,
              note: identified.note,
            })
          : await nutritionService.resolveIdentifiedFood(identified, 'portion');
      return res.json(result);
    }

    // ---- Typed name mode: name ----
    if (typeof body.name === 'string' && body.name.trim()) {
      const name = body.name.trim();
      if (name.length > 120) {
        return sendError(res, new HttpError(400, 'VALIDATION_ERROR', 'Food name is too long.'));
      }
      const identified = await identifyFoodByName(name);
      const result = await nutritionService.resolveIdentifiedFood(identified, 'serving', { queryName: name });
      return res.json(result);
    }

    // ---- Legacy items mode: { items: [...] | { name } | "a, b" } ----
    const { items } = body;
    if (!items || (!Array.isArray(items) && !items.name && typeof items !== 'string')) {
      return sendError(res, new HttpError(400, 'VALIDATION_ERROR', 'Provide a food name, a photo, or a list of items to look up.'));
    }

    // Extract food names from items array or single item
    let foodList;
    if (Array.isArray(items)) {
      foodList = items.map(i => i.name || i).filter(Boolean);
    } else if (items.name) {
      foodList = [items.name];
    } else if (typeof items === 'string') {
      foodList = items.split(',').map(f => f.trim()).filter(Boolean);
    } else {
      foodList = [];
    }

    // Look up each food in local database
    const results = [];
    for (const foodName of foodList) {
      try {
        const food = localFoods.find(f => matchesLegacyFoodQuery(f, foodName));

        if (food) {
          results.push({
            name: food.name,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fats: food.fats,
            fiber: food.fiber || 0,
            sugar: food.sugar || 0,
            confidence: 85,
            source: 'local-database'
          });
        } else {
          results.push({
            name: foodName,
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
            fiber: 0,
            sugar: 0,
            confidence: 0,
            message: 'Food not found in database'
          });
        }
      } catch {
        results.push({
          name: foodName,
          calories: 0,
          protein: 0,
          carbs: 0,
          fats: 0,
          fiber: 0,
          sugar: 0,
          confidence: 0,
          message: 'Error processing food'
        });
      }
    }

    return res.json({ items: results, confidence: 85 });
  } catch (err) {
    return sendError(res, err);
  }
});

// Food search endpoint
app.get('/api/foods', (req, res) => {
  const { q } = req.query;

  if (!q) {
    return sendError(res, new HttpError(400, 'VALIDATION_ERROR', 'Search query required'));
  }

  try {
    const query = String(q).toLowerCase();
    const results = localFoods.filter(f =>
      f.name.toLowerCase().includes(query) ||
      (f.keywords && f.keywords.some(k => k.toLowerCase().includes(query)))
    ).slice(0, 20);

    res.json(results);
  } catch (error) {
    sendError(res, error);
  }
});

// Unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' });
});

// Central error handler (also catches body-parser errors like malformed JSON / too-large photos)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  return sendError(res, err);
});

// Only bind a port when this file is run directly (`npm start` / `node index.js`).
// When imported by the Vercel function, the platform manages the HTTP lifecycle.
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
  });
  process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err);
  });
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
  });
}

export default app;