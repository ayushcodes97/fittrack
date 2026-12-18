import type { NutritionPer100g, ScanFoodResult } from '../types'

/**
 * Server-backed food scanning client.
 *
 * All AI + nutrition requests go through the FITTRACK API server (`/api/...`).
 * The Gemini key stays in `server/.env` — it is never stored or used in the
 * browser. The server uses Gemini only to identify a dish/portion, then
 * resolves nutrition from verified databases (IFCT/NIN, Open Food Facts).
 */

/** Stable error shape matching the server's `{ error, code }` responses. */
export class ApiError extends Error {
  code: string
  status: number

  constructor(message: string, code = 'API_ERROR', status = 0) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

/** Remove a legacy Gemini key that older builds stored in localStorage. */
function clearLegacyLocalKey(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem('fittrack-gemini-key')
  } catch {
    // storage unavailable — nothing to clean up
  }
}
clearLegacyLocalKey()

const REQUEST_TIMEOUT_MS = 90_000

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  let res: Response
  try {
    res = await fetch(url, { ...init, signal: controller.signal })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new ApiError('That took too long to respond. Please try again.', 'TIMEOUT', 504)
    }
    throw new ApiError(
      'Could not reach the FITTRACK API server. Start it (cd server && npm start) and try again.',
      'SERVER_UNREACHABLE',
    )
  } finally {
    clearTimeout(timer)
  }

  let text = ''
  try {
    text = await res.text()
  } catch {
    // keep empty body — handled below
  }
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const body = data && typeof data === 'object' ? (data as { error?: unknown; code?: unknown }) : null
    const message =
      typeof body?.error === 'string' && body.error.trim()
        ? body.error
        : res.status >= 500
          ? 'The FITTRACK API server could not be reached. Make sure it is running and try again.'
          : `The request failed (${res.status}). Please try again.`
    const code = typeof body?.code === 'string' ? body.code : 'API_ERROR'
    throw new ApiError(message, code, res.status)
  }

  if (!data || typeof data !== 'object') {
    throw new ApiError('The server returned an unexpected response. Please try again.', 'BAD_RESPONSE', res.status)
  }
  return data as T
}

const nullableNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null

const positiveNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null

/** Defensive normalization of server scan responses (no invented values). */
export function normalizeResult(raw: unknown): ScanFoodResult {
  if (!raw || typeof raw !== 'object') {
    throw new ApiError('The server returned an incomplete scan result. Please try again.', 'BAD_RESPONSE')
  }
  const data = raw as Record<string, unknown>
  if (typeof data.name !== 'string' || !data.name.trim()) {
    throw new ApiError('The server returned an incomplete scan result. Please try again.', 'BAD_RESPONSE')
  }
  const rawPer100g =
    data.per100g && typeof data.per100g === 'object' ? (data.per100g as Record<string, unknown>) : {}
  const per100g: NutritionPer100g = {
    calories: nullableNumber(rawPer100g.calories),
    protein: nullableNumber(rawPer100g.protein),
    carbs: nullableNumber(rawPer100g.carbs),
    fat: nullableNumber(rawPer100g.fat),
    fiber: nullableNumber(rawPer100g.fiber),
    sugar: nullableNumber(rawPer100g.sugar),
  }
  const coreComplete =
    per100g.calories !== null && per100g.protein !== null && per100g.carbs !== null && per100g.fat !== null
  const anyValue = Object.values(per100g).some((value) => value !== null)
  const nutritionAvailable = coreComplete
  const dataLabel: ScanFoodResult['dataLabel'] = nutritionAvailable
    ? 'verified'
    : anyValue
      ? 'incomplete'
      : 'unavailable'

  const confidenceRaw = typeof data.confidence === 'number' && Number.isFinite(data.confidence) ? data.confidence : 0
  const estimateKind =
    data.estimateKind === 'portion' || data.estimateKind === 'serving' ? data.estimateKind : undefined

  return {
    name: data.name.trim(),
    brand: typeof data.brand === 'string' && data.brand.trim() ? data.brand.trim() : undefined,
    barcode: typeof data.barcode === 'string' && data.barcode.trim() ? data.barcode.trim() : undefined,
    servingLabel:
      typeof data.servingLabel === 'string' && data.servingLabel.trim() ? data.servingLabel.trim() : '100 g',
    servingGrams: positiveNumber(data.servingGrams) ?? 100,
    per100g,
    nutritionAvailable,
    dataLabel,
    source: typeof data.source === 'string' && data.source.trim() ? data.source.trim() : 'Verified food database',
    sourceUrl: typeof data.sourceUrl === 'string' && data.sourceUrl.trim() ? data.sourceUrl : null,
    confidence: Math.max(0, Math.min(1, Math.round(confidenceRaw * 100) / 100)),
    estimateKind,
    estimatedGrams: positiveNumber(data.estimatedGrams) ?? undefined,
    note: typeof data.note === 'string' && data.note.trim() ? data.note.trim() : undefined,
    sourceName: typeof data.sourceName === 'string' && data.sourceName.trim() ? data.sourceName.trim() : undefined,
  }
}

/** True when the server has a Gemini key configured for AI identification. */
export async function getScanStatus(): Promise<{ aiConfigured: boolean }> {
  const data = await requestJson<{ aiConfigured?: unknown }>('/api/scan/status')
  return { aiConfigured: data.aiConfigured === true }
}

/** Identify a food photo + portion on the server, then resolve verified nutrition. */
export async function scanFoodImage(base64: string, mimeType: string): Promise<ScanFoodResult> {
  const data = await requestJson<unknown>('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64, mimeType }),
  })
  return normalizeResult(data)
}

/** Identify a typed dish name on the server, then resolve verified nutrition. */
export async function getMacrosByName(name: string): Promise<ScanFoodResult> {
  const data = await requestJson<unknown>('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: name.trim() }),
  })
  return normalizeResult(data)
}

/** Look up a packaged product's verified nutrition by barcode via the server. */
export async function lookupBarcode(code: string): Promise<ScanFoodResult> {
  const data = await requestJson<unknown>(`/api/barcode/${encodeURIComponent(code.trim())}`)
  return normalizeResult(data)
}

/** Alias kept for existing imports */
export type AiFoodResult = ScanFoodResult

export interface ScaledMacros {
  /** Total weight the values are scaled to */
  totalGrams: number
  calories: number | null
  protein: number | null
  carbs: number | null
  fat: number | null
  fiber: number | null
  sugar: number | null
  /** True only when the four core macros are all known */
  available: boolean
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** Scale verified per-100g values to an arbitrary gram amount. Null stays null. */
export function scalePer100g(per100g: NutritionPer100g, grams: number): ScaledMacros {
  const validGrams = Number.isFinite(grams) && grams > 0 ? grams : 0
  const factor = validGrams / 100
  const available =
    per100g.calories !== null && per100g.protein !== null && per100g.carbs !== null && per100g.fat !== null
  return {
    totalGrams: validGrams,
    calories: per100g.calories === null ? null : Math.round(per100g.calories * factor),
    protein: per100g.protein === null ? null : round1(per100g.protein * factor),
    carbs: per100g.carbs === null ? null : round1(per100g.carbs * factor),
    fat: per100g.fat === null ? null : round1(per100g.fat * factor),
    fiber: per100g.fiber === null ? null : round1(per100g.fiber * factor),
    sugar: per100g.sugar === null ? null : round1(per100g.sugar * factor),
    available,
  }
}

/** Scale verified per-100g values for `quantity` servings of `servingGrams`. */
export function verifiedScaledMacros(
  per100g: NutritionPer100g,
  quantity: number,
  servingGrams: number,
): ScaledMacros {
  const q = Number.isFinite(quantity) && quantity > 0 ? quantity : 0
  const g = Number.isFinite(servingGrams) && servingGrams > 0 ? servingGrams : 0
  return scalePer100g(per100g, q * g)
}

/** Parse a user-entered quantity/serving size; returns null unless > 0. */
export function parsePositiveInput(value: string): number | null {
  const trimmed = value.trim().replace(',', '.')
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Max photo size sent to the AI (inline data limit, keeps uploads snappy) */
export const MAX_IMAGE_MB = 6

/** Read a File as base64 (without the data: prefix) + its mime type */
export function readImageFile(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('That file is not an image. Please choose a photo (JPG or PNG).'))
      return
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      reject(new Error(`That photo is too large (max ${MAX_IMAGE_MB} MB). Take a new photo or pick a smaller one.`))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that photo. Please try another one.'))
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '')
      const comma = dataUrl.indexOf(',')
      if (!dataUrl.startsWith('data:image/') || comma < 0) {
        reject(new Error('Could not read that photo. Please try another one.'))
        return
      }
      const head = dataUrl.slice(0, comma)
      const body = dataUrl.slice(comma + 1)
      const mimeType = head.slice(head.indexOf(':') + 1, head.indexOf(';')) || 'image/jpeg'
      resolve({ base64: body, mimeType, dataUrl })
    }
    reader.readAsDataURL(file)
  })
}
