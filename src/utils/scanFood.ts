import type { NutritionDataLabel, NutritionPer100g, ScanFoodItem, ScanFoodResult } from '../types'

/**
 * Food scanning client.
 *
 * AI + nutrition requests go through the FITTRACK API. Service keys are kept
 * server-side and are never stored or used in the browser.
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

const REQUEST_TIMEOUT_MS = 55_000

/** API origin for split frontend/API deployments (Vercel frontend + hosted API). */
const API_BASE = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

function apiUrl(path: string): string {
  if (!API_BASE) return path
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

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
    throw new ApiError("Couldn't connect right now. Check your connection and try again.", 'SERVER_UNREACHABLE')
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
    if (res.status === 413 && !(body && typeof body.error === 'string' && body.error.trim())) {
      throw new ApiError('That photo is too large. Try a smaller one.', 'IMAGE_TOO_LARGE', 413)
    }
    const message =
      typeof body?.error === 'string' && body.error.trim()
        ? body.error
        : res.status >= 500
          ? 'Something went wrong on our side. Please try again shortly.'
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
  return normalizeScanResult(raw, true)
}

function normalizeScanResult(raw: unknown, includeItems: boolean): ScanFoodResult {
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
  const confidenceRaw = typeof data.confidence === 'number' && Number.isFinite(data.confidence) ? data.confidence : 0
  const estimateKind =
    data.estimateKind === 'portion' || data.estimateKind === 'serving' ? data.estimateKind : undefined

  let items: ScanFoodItem[] | undefined
  if (includeItems && Array.isArray(data.items)) {
    const parsedItems: ScanFoodItem[] = []
    for (const entry of data.items.slice(0, 12)) {
      try {
        parsedItems.push(normalizeScanResult(entry, false))
      } catch {
        // Skip malformed components instead of failing the whole scan.
      }
    }
    if (parsedItems.length > 0) items = parsedItems
  }

  // A multi-item meal is only fully verified when every detected component is.
  const itemsAllVerified = !items || items.every((item) => item.nutritionAvailable)
  const nutritionAvailable = coreComplete && itemsAllVerified
  const anyValueAnywhere = anyValue || Boolean(items?.some((item) => item.dataLabel !== 'unavailable'))
  const dataLabel: NutritionDataLabel = nutritionAvailable
    ? 'verified'
    : anyValueAnywhere
      ? 'incomplete'
      : 'unavailable'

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
    confidence: Math.max(0, Math.min(1, Math.round(confidenceRaw * 100) / 100)),
    estimateKind,
    estimatedGrams: positiveNumber(data.estimatedGrams) ?? undefined,
    note: typeof data.note === 'string' && data.note.trim() ? data.note.trim() : undefined,
    ...(items ? { items } : {}),
  }
}

export interface CombinedPlateNutrition {
  per100g: NutritionPer100g
  /** Total grams of verified items currently included in the totals. */
  totalGrams: number
  verifiedCount: number
  allVerified: boolean
  nutritionAvailable: boolean
  dataLabel: NutritionDataLabel
}

/**
 * Combine the verified per-100g nutrition of thali components using their
 * current gram portions, then convert back to a per-100g "plate mix".
 * Unverified components are excluded and force the result to incomplete.
 */
export function combinePlateItems(
  items: ScanFoodItem[],
  grams: number[],
): CombinedPlateNutrition {
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 }
  const extras = { fiber: 0, sugar: 0 }
  const extrasComplete = { fiber: true, sugar: true }
  let totalGrams = 0
  let verifiedCount = 0
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    const g = grams[i]
    if (!item.nutritionAvailable || !Number.isFinite(g) || g <= 0) continue
    const factor = g / 100
    verifiedCount += 1
    totalGrams += g
    totals.calories += (item.per100g.calories ?? 0) * factor
    totals.protein += (item.per100g.protein ?? 0) * factor
    totals.carbs += (item.per100g.carbs ?? 0) * factor
    totals.fat += (item.per100g.fat ?? 0) * factor
    for (const key of ['fiber', 'sugar'] as const) {
      if (item.per100g[key] === null) extrasComplete[key] = false
      else extras[key] += item.per100g[key]! * factor
    }
  }
  const round2 = (n: number) => Math.round(n * 100) / 100
  const per100g: NutritionPer100g = {
    calories: null,
    protein: null,
    carbs: null,
    fat: null,
    fiber: null,
    sugar: null,
  }
  if (totalGrams > 0) {
    const per100Factor = 100 / totalGrams
    per100g.calories = round2(totals.calories * per100Factor)
    per100g.protein = round2(totals.protein * per100Factor)
    per100g.carbs = round2(totals.carbs * per100Factor)
    per100g.fat = round2(totals.fat * per100Factor)
    per100g.fiber = extrasComplete.fiber ? round2(extras.fiber * per100Factor) : null
    per100g.sugar = extrasComplete.sugar ? round2(extras.sugar * per100Factor) : null
  }
  const allVerified = items.length > 0 && verifiedCount === items.length
  const nutritionAvailable = allVerified && totalGrams > 0
  const dataLabel: NutritionDataLabel = nutritionAvailable
    ? 'verified'
    : verifiedCount > 0
      ? 'incomplete'
      : 'unavailable'
  return { per100g, totalGrams, verifiedCount, allVerified, nutritionAvailable, dataLabel }
}

/** True when AI identification is available. */
export async function getScanStatus(): Promise<{ aiConfigured: boolean }> {
  const data = await requestJson<{ aiConfigured?: unknown }>(apiUrl('/api/scan/status'))
  return { aiConfigured: data.aiConfigured === true }
}

/** Identify a food photo + portion, then return nutrition information. */
export async function scanFoodImage(base64: string, mimeType: string): Promise<ScanFoodResult> {
  const data = await requestJson<unknown>(apiUrl('/api/scan'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64, mimeType }),
  })
  return normalizeResult(data)
}

/** Identify a typed dish name and return nutrition information. */
export async function getMacrosByName(name: string): Promise<ScanFoodResult> {
  const data = await requestJson<unknown>(apiUrl('/api/scan'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: name.trim() }),
  })
  return normalizeResult(data)
}

/** Look up a packaged product's nutrition by barcode. */
export async function lookupBarcode(code: string): Promise<ScanFoodResult> {
  const data = await requestJson<unknown>(apiUrl(`/api/barcode/${encodeURIComponent(code.trim())}`))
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

/** Scale per-100g values to an arbitrary gram amount. Null stays null. */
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

/** Scale per-100g values for `quantity` servings of `servingGrams`. */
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

/** Max accepted source photo before browser-side resizing */
export const MAX_IMAGE_MB = 6

/**
 * Keep the base64 JSON body safely under host request limits (Vercel
 * Functions reject bodies above ~4.5 MB, and base64 adds ~33% overhead).
 */
const MAX_UPLOAD_BODY_CHARS = 3.5 * 1024 * 1024
const MAX_UPLOAD_EDGE = 1600
const JPEG_QUALITY = 0.8
const PHOTO_TOO_LARGE_MESSAGE = 'That photo is too large. Try a smaller one.'

type PreparedImage = { base64: string; mimeType: string; dataUrl: string }

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode that photo.'))
    img.src = src
  })
}

async function loadImageSource(
  file: File,
  dataUrl: string,
): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      // Apply the EXIF orientation while decoding so the resized JPEG stays upright.
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      if (bitmap.width && bitmap.height) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          release: () => bitmap.close(),
        }
      }
      bitmap.close()
    } catch {
      // fall back to <img> decoding below
    }
  }
  const img = await loadImageElement(dataUrl)
  const width = img.naturalWidth || img.width
  const height = img.naturalHeight || img.height
  if (!width || !height) throw new Error('Could not decode that photo.')
  return { source: img, width, height, release: () => {} }
}

/** Resize to max 1600px and re-encode as JPEG (quality 0.8) so uploads fit host limits. */
async function compressImageForUpload(file: File, dataUrl: string): Promise<PreparedImage | null> {
  if (typeof document === 'undefined') return null
  let image: Awaited<ReturnType<typeof loadImageSource>>
  try {
    image = await loadImageSource(file, dataUrl)
  } catch {
    return null
  }
  try {
    const longest = Math.max(image.width, image.height)
    let scale = Math.min(1, MAX_UPLOAD_EDGE / longest)
    for (let attempt = 0; attempt < 5; attempt++) {
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) return null
      // JPEG has no alpha channel; flatten transparent images onto white.
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image.source, 0, 0, canvas.width, canvas.height)
      const quality = Math.max(0.5, JPEG_QUALITY - attempt * 0.1)
      const out = canvas.toDataURL('image/jpeg', quality)
      const comma = out.indexOf(',')
      if (comma < 0) return null
      const body = out.slice(comma + 1)
      if (body.length <= MAX_UPLOAD_BODY_CHARS) {
        return { base64: body, mimeType: 'image/jpeg', dataUrl: out }
      }
      scale *= 0.75
    }
    return null
  } finally {
    image.release()
  }
}

/** Read a File as base64 (without the data: prefix) + its mime type */
export function readImageFile(file: File): Promise<PreparedImage> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('That file is not an image. Please choose a photo (JPG or PNG).'))
      return
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      reject(new Error(PHOTO_TOO_LARGE_MESSAGE))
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
      compressImageForUpload(file, dataUrl)
        .then((compressed) => {
          if (compressed) {
            resolve(compressed)
          } else if (body.length <= MAX_UPLOAD_BODY_CHARS) {
            // Fall back to the original only when it already fits the upload limit.
            resolve({ base64: body, mimeType, dataUrl })
          } else {
            reject(new Error(PHOTO_TOO_LARGE_MESSAGE))
          }
        })
        .catch(() => reject(new Error('Could not prepare that photo. Please try another one.')))
    }
    reader.readAsDataURL(file)
  })
}
