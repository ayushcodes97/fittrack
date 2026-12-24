import { HttpError } from './errors.js'

/**
 * Server-side Gemini client. The API key stays in process.env.GEMINI_API_KEY
 * and is never sent to the browser. Gemini only identifies foods and estimates
 * portions — it is never asked to invent calories or macros.
 */

const MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.5-flash',
]
const REQUEST_TIMEOUT_MS = 12_000
const TOTAL_BUDGET_MS = 50_000

const VISION_PROMPT = `You are a food recognition assistant for a nutrition tracking app.
Look at the food photo and identify every distinct food or drink item visible.
- For a thali, combo plate or meal with separate dishes (e.g. roti/chapati, dal, rice, sabzi/curry, curd/raita, salad, papad, pickle, sweet), list each distinct component as a separate entry in "items" with its own English name, estimated visible portion weight in grams, and confidence from 0 to 1.
- Do not split a single mixed dish into its ingredients: one curry or sabzi is one item. Only separate foods that are clearly distinct dishes/components on the plate.
- Keep dish names short and specific in English, using common Indian dish names where appropriate (e.g. "Roti", "Dal Tadka", "Steamed Rice", "Mixed Veg Sabzi", "Curd", "Cucumber Salad", "Papad", "Gulab Jamun").
- Return at most 8 items, ordered from largest to smallest portion. A single dish should return one item.
- "name" and "portionGrams" must describe the main/primary food (for a multi-item thali, use the dish name such as "Veg Thali" and the total plate weight). "items" must contain the full breakdown including the main item.
Do NOT provide calories, protein, carbs, fat or any nutrition values — nutrition is resolved later from verified databases.
If the image does not contain food or drink, return name "Unknown food", portionGrams 0, confidence 0 and an empty items list.
Respond strictly as JSON matching the provided schema.`

const NAME_PROMPT = `You are a food recognition assistant for a nutrition tracking app.
The user typed a food or dish name (it may be Hinglish or Hindi, e.g. "chole", "samosa", "dal makhani").
1. Identify the dish in English.
2. Give a typical serving description and its weight in grams.
3. Give an identification confidence score from 0 to 1.
Do NOT provide calories, protein, carbs, fat or any nutrition values — nutrition is resolved later from verified databases.
If the text is not a real food or drink, return name "Unknown food", servingGrams 0 and confidence 0.
Respond strictly as JSON matching the provided schema.`

const VISION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'Primary food, dish or meal name in English' },
    portionGrams: { type: 'NUMBER', description: 'Estimated visible portion weight in grams (total plate weight for a multi-item meal)' },
    confidence: { type: 'NUMBER', description: '0 to 1 identification confidence' },
    items: {
      type: 'ARRAY',
      description: 'Each distinct food component visible, largest portion first (max 8). Single dish = one item.',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING', description: 'Component food/dish name in English' },
          portionGrams: { type: 'NUMBER', description: 'Estimated visible portion weight of this component in grams' },
          confidence: { type: 'NUMBER', description: '0 to 1 identification confidence for this component' },
        },
        required: ['name', 'portionGrams', 'confidence'],
      },
    },
    note: { type: 'STRING', description: 'Optional one-line clarification' },
  },
  required: ['name', 'portionGrams', 'confidence', 'items'],
}

const NAME_SCHEMA = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'Dish name in English' },
    servingLabel: { type: 'STRING', description: 'Typical serving description, e.g. "1 katori (130g)"' },
    servingGrams: { type: 'NUMBER', description: 'Typical serving weight in grams' },
    confidence: { type: 'NUMBER', description: '0 to 1 identification confidence' },
    note: { type: 'STRING', description: 'Optional one-line clarification' },
  },
  required: ['name', 'servingLabel', 'servingGrams', 'confidence'],
}

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim())
}

function requireApiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    throw new HttpError(
      503,
      'AI_NOT_CONFIGURED',
      'AI food scanning is temporarily unavailable. Please try again later.',
    )
  }
  return apiKey
}

async function requestModel(model, apiKey, parts, schema) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    let res
    try {
      res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
            responseSchema: schema,
          },
        }),
      })
    } catch (e) {
      if (e?.name === 'AbortError') {
        throw new HttpError(504, 'AI_TIMEOUT', 'The AI service took too long to respond. Please try again.')
      }
      throw new HttpError(
        504,
        'AI_UNAVAILABLE',
        'The AI service is temporarily unavailable. Check your connection and try again.',
      )
    }

    let raw = ''
    try {
      raw = await res.text()
    } catch (e) {
      if (e?.name === 'AbortError') {
        throw new HttpError(504, 'AI_TIMEOUT', 'The AI service took too long to respond. Please try again.')
      }
      throw new HttpError(504, 'AI_UNAVAILABLE', 'The AI response was interrupted. Please try again.')
    }

    if (!res.ok) {
      let detail = `HTTP ${res.status}`
      try {
        const err = JSON.parse(raw)
        if (err?.error?.message) detail = String(err.error.message)
      } catch {
        // keep status-only detail
      }
      if (res.status === 401 || res.status === 403 || /api key|credential|permission denied/i.test(detail)) {
        throw new HttpError(
          502,
          'AI_AUTH_FAILED',
          'AI food scanning is temporarily unavailable. Please try again later.',
        )
      }
      if (res.status === 429) {
        throw new HttpError(503, 'AI_RATE_LIMITED', 'The AI service is getting too many requests right now. Wait a minute and try again.')
      }
      if (res.status === 400) {
        throw new HttpError(
          422,
          'AI_BAD_REQUEST',
          'The AI could not process that request. Try a clearer photo or a simpler dish name.',
        )
      }
      // 404 (model unavailable) / 5xx (overloaded): let the caller try the next model.
      const retryable = new Error(detail)
      retryable.retryNextModel = true
      retryable.status = res.status
      throw retryable
    }

    let data
    try {
      data = JSON.parse(raw)
    } catch {
      throw new HttpError(502, 'AI_BAD_RESPONSE', 'The AI service returned an unexpected response. Please try again.')
    }
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => (typeof part?.text === 'string' ? part.text : ''))
        .join('') ?? ''
    if (!text.trim()) {
      const retryable = new Error('The AI returned an empty response')
      retryable.retryNextModel = true
      throw retryable
    }
    return text
  } finally {
    clearTimeout(timer)
  }
}

async function callGemini(apiKey, parts, schema) {
  const deadline = Date.now() + TOTAL_BUDGET_MS
  for (const model of MODELS) {
    // Don't start a model call that can't finish within the total budget.
    if (deadline - Date.now() < REQUEST_TIMEOUT_MS) break
    try {
      return await requestModel(model, apiKey, parts, schema)
    } catch (e) {
      if (!e?.retryNextModel) throw e
    }
  }
  throw new HttpError(503, 'AI_BUSY', 'The AI is busy right now. Please try again shortly.')
}

function parseJsonText(text) {
  const cleaned = String(text)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
  try {
    return JSON.parse(cleaned)
  } catch {
    throw new HttpError(502, 'AI_BAD_RESPONSE', 'The AI returned an unreadable response. Please try again.')
  }
}

function clampConfidence(value) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(0, Math.min(1, Math.round(n * 100) / 100)) : 0
}

function cleanNote(value) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, 240) : undefined
}

function unknownFood(name) {
  return !name || /^unknown(\s+food)?$/i.test(name)
}

const MAX_VISION_ITEMS = 8

function clampGrams(value) {
  const grams = Number(value)
  if (!Number.isFinite(grams) || grams <= 0) return null
  return Math.round(Math.max(5, Math.min(5000, grams)))
}

/** Normalize the per-component breakdown from the vision model (max 8, deduped). */
function normalizeVisionItems(rawItems) {
  if (!Array.isArray(rawItems)) return []
  const seen = new Set()
  const items = []
  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue
    const itemName = String(raw.name ?? '').trim()
    const confidence = clampConfidence(raw.confidence)
    const grams = clampGrams(raw.portionGrams)
    if (unknownFood(itemName) || confidence <= 0.05 || grams === null) continue
    const key = itemName.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    if (!key || seen.has(key)) continue
    seen.add(key)
    items.push({ name: itemName.slice(0, 120), portionGrams: grams, confidence })
    if (items.length >= MAX_VISION_ITEMS) break
  }
  return items
}

export async function identifyFoodFromImage(base64, mimeType) {
  const apiKey = requireApiKey()
  const text = await callGemini(
    apiKey,
    [{ text: VISION_PROMPT }, { inline_data: { mime_type: mimeType, data: base64 } }],
    VISION_SCHEMA,
  )
  const parsed = parseJsonText(text)
  const name = String(parsed?.name ?? '').trim()
  const confidence = clampConfidence(parsed?.confidence)
  const items = normalizeVisionItems(parsed?.items)

  if (items.length === 0) {
    if (unknownFood(name) || confidence <= 0.05) {
      throw new HttpError(
        422,
        'FOOD_NOT_RECOGNIZED',
        'Could not recognize a food in that photo. Try a brighter, closer photo of the dish.',
      )
    }
    const grams = clampGrams(parsed?.portionGrams)
    if (grams === null) {
      throw new HttpError(422, 'PORTION_NOT_ESTIMATED', 'Could not estimate the portion size in that photo. Try a clearer photo.')
    }
    items.push({ name: name.slice(0, 120), portionGrams: grams, confidence })
  }

  // Older/mock responses may omit `items`; keep a single primary entry either way.
  const primaryName =
    !unknownFood(name) && confidence > 0.05 ? name.slice(0, 120) : items[0].name
  const primaryConfidence =
    !unknownFood(name) && confidence > 0.05
      ? confidence
      : Math.round((items.reduce((sum, item) => sum + item.confidence, 0) / items.length) * 100) / 100
  const totalGrams = Math.min(
    10000,
    items.reduce((sum, item) => sum + item.portionGrams, 0),
  )

  return {
    name: primaryName,
    portionGrams: totalGrams,
    confidence: primaryConfidence,
    note: cleanNote(parsed?.note),
    items,
  }
}

export async function identifyFoodByName(rawName) {
  const apiKey = requireApiKey()
  const name = String(rawName ?? '').trim()
  if (!name) throw new HttpError(400, 'INVALID_NAME', 'Enter a food name to look up.')
  const text = await callGemini(apiKey, [{ text: `${NAME_PROMPT}\n\nFood: "${name}"` }], NAME_SCHEMA)
  const parsed = parseJsonText(text)
  const identifiedName = String(parsed?.name ?? '').trim()
  const confidence = clampConfidence(parsed?.confidence)
  if (unknownFood(identifiedName) || confidence <= 0.05) {
    throw new HttpError(
      422,
      'FOOD_NOT_RECOGNIZED',
      `Couldn't recognize "${name}". Try a simpler dish name, like "paneer" or "chicken curry".`,
    )
  }
  const grams = Number(parsed?.servingGrams)
  if (!Number.isFinite(grams) || grams <= 0) {
    throw new HttpError(422, 'SERVING_NOT_ESTIMATED', `Couldn't estimate a serving size for "${name}". Try a different dish name.`)
  }
  const servingGrams = Math.round(Math.max(1, Math.min(5000, grams)))
  const servingLabel = String(parsed?.servingLabel ?? '').trim() || `${servingGrams}g`
  return {
    name: identifiedName.slice(0, 120),
    servingLabel: servingLabel.slice(0, 100),
    servingGrams,
    confidence,
    note: cleanNote(parsed?.note),
  }
}
