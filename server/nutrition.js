import { VERIFIED_FOODS } from './verifiedFoods.js'
import { HttpError } from './errors.js'

/**
 * Server-side nutrition resolver.
 *
 * Macros always come from verified nutrition data — never from an AI model:
 *   1. Local verified catalogue (IFCT / NIN snapshot + local aliases)
 *   2. Open Food Facts for packaged products (barcode) and strict name matches
 *
 * Missing values stay null. A food is only loggable when calories, protein,
 * carbs and fat are all present (`nutritionAvailable`).
 */

const OFF_BASE = 'https://world.openfoodfacts.org'
const OFF_SEARCH_BASE = 'https://search.openfoodfacts.org'
const OFF_UA = 'FitTrack/1.0 (https://github.com/ayushcodes97/fittrack)'
const OFF_TIMEOUT_MS = 10_000
const OFF_RETRY_DELAYS_MS = [350, 800]
const CORE_KEYS = ['calories', 'protein', 'carbs', 'fat']

/* ----------------------------- helpers ----------------------------- */

function round2(n) {
  return Math.round(n * 100) / 100
}

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value.replace(',', '.'))
    return Number.isFinite(n) ? n : null
  }
  return null
}

/** Non-negative rounded number, or null when missing/invalid (never 0 by default). */
function nutritionValue(value) {
  const n = toNumber(value)
  return n !== null && n >= 0 ? round2(n) : null
}

function positiveNumber(value) {
  const n = toNumber(value)
  return n !== null && n > 0 ? n : null
}

function clamp01(value) {
  const n = toNumber(value)
  if (n === null) return 0
  return Math.round(Math.max(0, Math.min(1, n)) * 100) / 100
}

export function normalizeName(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function tokensOf(normalized) {
  return new Set(normalized.split(' ').filter((t) => t.length > 1))
}

/** Rough name similarity used for strict local / OFF search matching. */
function phraseScore(q, c) {
  if (!q || !c) return 0
  if (q === c) return 1
  if (q.length < 3 || c.length < 3) return 0
  const cStarts = c.startsWith(`${q} `)
  const cEnds = c.endsWith(` ${q}`)
  const qStarts = q.startsWith(`${c} `)
  const qEnds = q.endsWith(` ${c}`)
  if (cStarts || cEnds || qStarts || qEnds) {
    const ratio = Math.min(q.length, c.length) / Math.max(q.length, c.length)
    // A prefix/leading match is a stronger signal than a trailing variant
    // ("paneer" → "Paneer (raw cubes)" beats "Aloo Paneer").
    if (cStarts || qStarts) return 0.74 + 0.18 * ratio
    return 0.64 + 0.14 * ratio
  }
  const qTokens = tokensOf(q)
  const cTokens = tokensOf(c)
  if (!qTokens.size || !cTokens.size) return 0
  let common = 0
  for (const t of qTokens) if (cTokens.has(t)) common += 1
  if (!common) return 0
  const coverage = common / qTokens.size
  const jaccard = common / (qTokens.size + cTokens.size - common)
  if (coverage === 1) return 0.68 + 0.15 * jaccard
  if (jaccard >= 0.6) return 0.6 + 0.15 * jaccard
  return 0
}

function makePer100g(values) {
  return {
    calories: nutritionValue(values.calories),
    protein: nutritionValue(values.protein),
    carbs: nutritionValue(values.carbs),
    fat: nutritionValue(values.fat),
    fiber: nutritionValue(values.fiber),
    sugar: nutritionValue(values.sugar),
  }
}

function assess(per100g) {
  const present = CORE_KEYS.filter((key) => per100g[key] !== null).length
  const nutritionAvailable = present === CORE_KEYS.length
  const anyValue = Object.values(per100g).some((value) => value !== null)
  const dataLabel = nutritionAvailable ? 'verified' : anyValue ? 'incomplete' : 'unavailable'
  return {
    present,
    nutritionAvailable,
    dataLabel,
    /** Share of the four core fields that are present (1 when complete). */
    completeness: Math.round((present / CORE_KEYS.length) * 100) / 100,
  }
}

/* --------------------------- OFFl normalization --------------------------- */

function offPer100g(nutriments) {
  const n = nutriments && typeof nutriments === 'object' ? nutriments : {}

  // Energy: prefer explicit kcal, otherwise convert kJ (OFF `energy_*` is kJ).
  const kcalDirect = nutritionValue(n['energy-kcal_100g'])
  const kjDirect = nutritionValue(n['energy-kj_100g'])
  const energyGeneric = nutritionValue(n.energy_100g)
  let calories = kcalDirect
  if (calories === null && kjDirect !== null) calories = round2(kjDirect / 4.184)
  if (calories === null && energyGeneric !== null) {
    const unit = String(n.energy_unit ?? '').toLowerCase()
    calories = unit === 'kcal' ? round2(energyGeneric) : round2(energyGeneric / 4.184)
  }

  return makePer100g({
    calories,
    protein: n.proteins_100g ?? n.protein_100g,
    carbs: n.carbohydrates_100g ?? n.carbs_100g,
    fat: n.fat_100g,
    fiber: n.fiber_100g,
    sugar: n.sugars_100g ?? n.sugar_100g,
  })
}

function offProductName(product, fallback) {
  const candidates = [product.product_name, product.product_name_en, product.generic_name]
  for (const value of candidates) {
    const name = typeof value === 'string' ? value.trim() : ''
    if (name) return name.slice(0, 120)
  }
  return fallback
}

function offBrand(product) {
  const raw = Array.isArray(product.brands)
    ? product.brands
        .filter((brand) => typeof brand === 'string')
        .map((brand) => brand.replace(/^[a-z]{2}:/i, '').trim())
        .join(', ')
    : typeof product.brands === 'string'
      ? product.brands
      : ''
  const first = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)[0]
  return first ? first.slice(0, 80) : undefined
}

function offServing(product) {
  const grams = positiveNumber(product.serving_quantity)
  const servingGrams = grams !== null ? Math.round(grams) : 100
  const label = typeof product.serving_size === 'string' ? product.serving_size.trim() : ''
  return {
    servingGrams,
    servingLabel: label ? label.slice(0, 100) : `${servingGrams} g`,
  }
}

function buildResult({
  name,
  brand,
  barcode,
  servingLabel,
  servingGrams,
  per100g,
  confidence,
  estimateKind,
  estimatedGrams,
  note,
}) {
  const { nutritionAvailable, dataLabel } = assess(per100g)
  const result = {
    name,
    servingLabel,
    servingGrams,
    per100g,
    nutritionAvailable,
    dataLabel,
    confidence: clamp01(confidence),
  }
  if (brand) result.brand = brand
  if (barcode) result.barcode = barcode
  if (estimateKind) result.estimateKind = estimateKind
  if (estimatedGrams != null) result.estimatedGrams = estimatedGrams
  if (note) result.note = note
  return result
}

function offProductResult(product, code) {
  const barcode = String(code || product.code || '').trim()
  const fallbackName = `Product ${barcode}`.trim()
  const name = offProductName(product, fallbackName)
  const per100g = offPer100g(product.nutriments)
  const { completeness } = assess(per100g)
  const serving = offServing(product)

  return buildResult({
    name,
    brand: offBrand(product),
    barcode,
    servingLabel: serving.servingLabel,
    servingGrams: serving.servingGrams,
    per100g,
    // Barcode lookup confidence = how complete the core nutrition data is.
    confidence: completeness,
  })
}

/* ----------------------------- HTTP fetch ----------------------------- */

async function fetchWithTimeout(url, options = {}, timeoutMs = OFF_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function requestOffJson(url) {
  const maxAttempts = OFF_RETRY_DELAYS_MS.length + 1
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const lastAttempt = attempt === maxAttempts - 1
    let res
    try {
      res = await fetchWithTimeout(url, { headers: { 'User-Agent': OFF_UA, Accept: 'application/json' } })
    } catch {
      if (!lastAttempt) {
        await sleep(OFF_RETRY_DELAYS_MS[attempt])
        continue
      }
      throw new HttpError(
        502,
        'OFF_UNAVAILABLE',
        'Nutrition lookup is unavailable right now. Check your connection and try again.',
      )
    }
    if (res.status === 404) return { notFound: true }
    if (res.status === 429) {
      throw new HttpError(
        503,
        'OFF_RATE_LIMITED',
        'Too many lookups right now. Please wait a minute and try again.',
      )
    }
    if (!res.ok) {
      if (res.status >= 500 && !lastAttempt) {
        await sleep(OFF_RETRY_DELAYS_MS[attempt])
        continue
      }
      throw new HttpError(
        502,
        'OFF_UNAVAILABLE',
        'Nutrition lookup is unavailable right now. Please try again shortly.',
      )
    }
    try {
      return { data: await res.json() }
    } catch {
      if (!lastAttempt) {
        await sleep(OFF_RETRY_DELAYS_MS[attempt])
        continue
      }
      throw new HttpError(
        502,
        'OFF_UNAVAILABLE',
        'Nutrition lookup is unavailable right now. Please try again shortly.',
      )
    }
  }
  throw new HttpError(502, 'OFF_UNAVAILABLE', 'Nutrition lookup is unavailable right now. Please try again shortly.')
}

/* ------------------------- verified nutrition service ------------------------- */

export function createNutritionService({ localFoods = [] } = {}) {
  /** @type {Map<string, {id:string,name:string,normalized:string,servingLabel:string,servingGrams:number,per100g:ReturnType<typeof makePer100g>,aliases:Set<string>}>} */
  const candidates = new Map()

  const addCandidate = (food, aliases = []) => {
    if (!food?.name) return
    const key = normalizeName(food.name)
    if (!key) return
    const per100g = makePer100g({
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat ?? food.fats,
      fiber: food.fiber,
      sugar: food.sugar,
    })
    const servingGrams =
      positiveNumber(food.servingGrams) !== null ? Math.round(positiveNumber(food.servingGrams)) : 100
    const existing = candidates.get(key)
    if (existing) {
      // Merge missing optional values / aliases from the alias list entry.
      for (const k of ['fiber', 'sugar']) {
        if (existing.per100g[k] === null && per100g[k] !== null) existing.per100g[k] = per100g[k]
      }
      for (const alias of aliases) {
        const norm = normalizeName(alias)
        if (norm) existing.aliases.add(norm)
      }
      return
    }
    const aliasSet = new Set()
    for (const alias of aliases) {
      const norm = normalizeName(alias)
      if (norm && norm !== key) aliasSet.add(norm)
    }
    // "Paneer (raw cubes)" → base ingredient alias "paneer".
    const base = /^([^()]+)\(/.exec(String(food.name))
    if (base) {
      const baseNorm = normalizeName(base[1])
      if (baseNorm && baseNorm !== key) aliasSet.add(baseNorm)
    }
    candidates.set(key, {
      id: String(food.id ?? key),
      name: String(food.name),
      normalized: key,
      servingLabel: String(food.servingLabel ?? `${servingGrams} g`),
      servingGrams,
      per100g,
      aliases: aliasSet,
    })
  }

  for (const food of VERIFIED_FOODS) addCandidate(food)
  for (const food of localFoods) {
    const keywords = Array.isArray(food.keywords) ? food.keywords : []
    addCandidate(food, keywords)
  }

  function findLocal(query) {
    const q = normalizeName(query)
    if (!q) return null
    let best = null
    let bestScore = 0
    for (const candidate of candidates.values()) {
      let score = phraseScore(q, candidate.normalized)
      for (const alias of candidate.aliases) {
        score = Math.max(score, phraseScore(q, alias) * 0.99)
      }
      if (score > bestScore) {
        best = candidate
        bestScore = score
      }
    }
    return bestScore >= 0.7 ? best : null
  }

  function localResult(candidate, overrides = {}) {
    const servingGrams =
      positiveNumber(overrides.servingGrams) !== null
        ? Math.round(positiveNumber(overrides.servingGrams))
        : candidate.servingGrams
    return buildResult({
      name: overrides.name ?? candidate.name,
      servingLabel: overrides.servingLabel ?? candidate.servingLabel,
      servingGrams,
      per100g: candidate.per100g,
      confidence: overrides.confidence ?? 1,
      estimateKind: overrides.estimateKind,
      estimatedGrams: overrides.estimatedGrams,
      note: overrides.note,
    })
  }

  async function lookupBarcode(rawCode) {
    const code = String(rawCode ?? '').trim()
    if (!/^\d{6,14}$/.test(code)) {
      throw new HttpError(400, 'INVALID_BARCODE', 'Enter a valid barcode (6–14 digits).')
    }
    const fields = [
      'code',
      'product_name',
      'product_name_en',
      'generic_name',
      'brands',
      'nutriments',
      'serving_size',
      'serving_quantity',
      'url',
    ].join(',')
    const url = `${OFF_BASE}/api/v2/product/${code}.json?fields=${encodeURIComponent(fields)}`
    const { data, notFound } = await requestOffJson(url)
    if (notFound || !data || data.status !== 1 || !data.product) {
      throw new HttpError(
        404,
        'PRODUCT_NOT_FOUND',
        `No product found for barcode ${code}. Check the digits and try again, or search by name.`,
      )
    }
    return offProductResult(data.product, code)
  }

  /** Strict Open Food Facts name search — only returns complete, clearly matching products. */
  async function searchOpenFoodFactsByName(rawName) {
    const query = normalizeName(rawName)
    if (!query) return null
    const fields = [
      'code',
      'product_name',
      'product_name_en',
      'generic_name',
      'brands',
      'nutriments',
      'serving_size',
      'serving_quantity',
      'quantity',
    ].join(',')
    const params = new URLSearchParams({
      q: String(rawName).trim(),
      page_size: '10',
      fields,
    })
    const { data, notFound } = await requestOffJson(`${OFF_SEARCH_BASE}/search?${params.toString()}`)
    if (notFound || !data) return null
    const products = Array.isArray(data.hits) ? data.hits : Array.isArray(data.products) ? data.products : []
    let best = null
    let bestScore = 0
    for (const product of products) {
      const productName = offProductName(product, '')
      if (!productName) continue
      const score = phraseScore(query, normalizeName(productName))
      if (score < 0.8) continue
      const per100g = offPer100g(product.nutriments)
      if (!assess(per100g).nutritionAvailable) continue
      // Prefer stronger name matches; break ties by having a serving size defined.
      const weighted = score + (positiveNumber(product.serving_quantity) !== null ? 0.01 : 0)
      if (weighted > bestScore) {
        best = product
        bestScore = weighted
      }
    }
    if (!best) return null
    return offProductResult(best, best.code)
  }

  /**
   * Resolve a Gemini-identified food to verified per-100g nutrition.
   * `kind` is 'portion' for photo scans and 'serving' for typed names.
   * `options.queryName` is the user's original typed name, tried when the
   * AI's more descriptive name doesn't match a catalogue entry directly.
   */
  async function resolveIdentifiedFood(identified, kind = 'serving', options = {}) {
    const rawName = String(identified?.name ?? '').trim()
    if (!rawName) throw new HttpError(422, 'FOOD_NOT_RECOGNIZED', 'Could not identify that food. Please try again.')
    const queryName = String(options?.queryName ?? '').trim()
    const nameCandidates = [rawName]
    if (queryName && normalizeName(queryName) !== normalizeName(rawName)) nameCandidates.push(queryName)
    const confidence = clamp01(identified?.confidence)
    const note = typeof identified?.note === 'string' && identified.note.trim() ? identified.note.trim() : undefined

    let local = null
    for (const candidate of nameCandidates) {
      local = findLocal(candidate)
      if (local) break
    }
    if (local) {
      const grams =
        kind === 'portion' ? positiveNumber(identified?.portionGrams) : positiveNumber(identified?.servingGrams)
      const servingGrams = Math.round(grams ?? (kind === 'portion' ? 100 : local.servingGrams))
      const servingLabel =
        kind === 'portion'
          ? `Estimated portion (${servingGrams} g)`
          : String(identified?.servingLabel ?? '').trim() || local.servingLabel
      return localResult(local, {
        name: rawName,
        servingLabel,
        servingGrams,
        confidence,
        estimateKind: kind === 'portion' ? 'portion' : 'serving',
        estimatedGrams: kind === 'portion' ? servingGrams : undefined,
        note,
      })
    }

    let offMatch = null
    for (const candidate of nameCandidates) {
      offMatch = await searchOpenFoodFactsByName(candidate)
      if (offMatch) break
    }
    if (offMatch) {
      const grams =
        kind === 'portion' ? positiveNumber(identified?.portionGrams) : positiveNumber(identified?.servingGrams)
      const servingGrams = Math.round(grams ?? offMatch.servingGrams)
      const servingLabel =
        kind === 'portion'
          ? `Estimated portion (${servingGrams} g)`
          : String(identified?.servingLabel ?? '').trim() || offMatch.servingLabel
      return {
        ...offMatch,
        name: rawName,
        servingLabel,
        servingGrams,
        confidence,
        estimateKind: kind === 'portion' ? 'portion' : 'serving',
        estimatedGrams: kind === 'portion' ? servingGrams : undefined,
        note,
      }
    }

    throw new HttpError(
      404,
      'FOOD_NOT_FOUND',
      `We couldn't find nutrition information for "${rawName}". Try a more common dish name, or scan a packaged product's barcode.`,
    )
  }

  function emptyPer100g() {
    return { calories: null, protein: null, carbs: null, fat: null, fiber: null, sugar: null }
  }

  function unavailableItem(item) {
    return buildResult({
      name: item.name,
      servingLabel: `Estimated portion (${item.portionGrams} g)`,
      servingGrams: item.portionGrams,
      per100g: emptyPer100g(),
      confidence: item.confidence,
      estimateKind: 'portion',
      estimatedGrams: item.portionGrams,
    })
  }

  /**
   * Resolve a multi-component meal (e.g. an Indian thali) where the vision
   * model identified each dish and its visible portion separately.
   * Each component is matched against verified nutrition data; the combined
   * result is the gram-weighted total of the verified components. If any
   * component can't be verified the combined result is marked incomplete and
   * is not loggable, so unverified macros are never invented or silently lost.
   */
  async function resolveIdentifiedFoods(rawItems, options = {}) {
    const items = []
    const seen = new Set()
    for (const raw of Array.isArray(rawItems) ? rawItems : []) {
      if (!raw || typeof raw !== 'object') continue
      const itemName = String(raw.name ?? '').trim()
      if (!itemName) continue
      const key = normalizeName(itemName)
      if (!key || seen.has(key)) continue
      seen.add(key)
      const grams = Math.round(
        Math.max(5, Math.min(5000, positiveNumber(raw.portionGrams) ?? 100)),
      )
      items.push({
        name: itemName.slice(0, 120),
        portionGrams: grams,
        confidence: clamp01(raw.confidence),
      })
      if (items.length >= 8) break
    }
    if (items.length === 0) {
      throw new HttpError(422, 'FOOD_NOT_RECOGNIZED', 'Could not identify any food items. Please try again.')
    }

    const resolvedItems = await Promise.all(
      items.map(async (item) => {
        try {
          return await resolveIdentifiedFood(
            { name: item.name, portionGrams: item.portionGrams, confidence: item.confidence },
            'portion',
          )
        } catch {
          return unavailableItem(item)
        }
      }),
    )

    const verifiedItems = resolvedItems.filter((item) => item.nutritionAvailable)
    const totalPlateGrams = resolvedItems.reduce((sum, item) => sum + item.servingGrams, 0)
    const totalVerifiedGrams = verifiedItems.reduce((sum, item) => sum + item.servingGrams, 0)
    const allVerified = verifiedItems.length === resolvedItems.length && verifiedItems.length > 0

    // Gram-weighted totals of the verified components, then converted back to
    // a per-100g "plate mix" so the existing serving editor scales correctly.
    const combinedPer100g = emptyPer100g()
    if (totalVerifiedGrams > 0) {
      const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 }
      const extras = { fiber: 0, sugar: 0 }
      const extrasComplete = { fiber: true, sugar: true }
      for (const item of verifiedItems) {
        const factor = item.servingGrams / 100
        for (const key of CORE_KEYS) totals[key] += item.per100g[key] * factor
        for (const key of ['fiber', 'sugar']) {
          if (item.per100g[key] === null) extrasComplete[key] = false
          else extras[key] += item.per100g[key] * factor
        }
      }
      const per100Factor = 100 / totalVerifiedGrams
      for (const key of CORE_KEYS) combinedPer100g[key] = round2(totals[key] * per100Factor)
      for (const key of ['fiber', 'sugar']) {
        combinedPer100g[key] = extrasComplete[key] ? round2(extras[key] * per100Factor) : null
      }
    }

    const per100Complete = CORE_KEYS.every((key) => combinedPer100g[key] !== null)
    const nutritionAvailable = allVerified && per100Complete
    const dataLabel = nutritionAvailable ? 'verified' : verifiedItems.length > 0 ? 'incomplete' : 'unavailable'
    const servingGrams = totalVerifiedGrams > 0 ? totalVerifiedGrams : totalPlateGrams
    const totalConfidenceGrams = items.reduce((sum, item) => sum + item.portionGrams, 0)
    const confidence =
      Math.round(
        (resolvedItems.reduce((sum, item, index) => sum + item.confidence * items[index].portionGrams, 0) /
          Math.max(1, totalConfidenceGrams)) *
          100,
      ) / 100

    const rawName = String(options?.name ?? '').trim()
    const primaryIsItemName =
      rawName && resolvedItems.some((item) => normalizeName(item.name) === normalizeName(rawName))
    const name = !rawName || primaryIsItemName ? 'Thali / mixed plate' : rawName.slice(0, 120)

    const noteParts = []
    const baseNote = typeof options?.note === 'string' && options.note.trim() ? options.note.trim() : ''
    if (baseNote) noteParts.push(/[.!?]$/.test(baseNote) ? baseNote : `${baseNote}.`)
    const missingNames = resolvedItems
      .filter((item) => !item.nutritionAvailable)
      .map((item) => item.name)
    if (missingNames.length > 0) {
      noteParts.push(
        `No verified nutrition found for ${missingNames.join(', ')}; those items are not included in the totals.`,
      )
    }

    return {
      name,
      servingLabel: `Estimated thali (${servingGrams} g)`,
      servingGrams,
      per100g: combinedPer100g,
      nutritionAvailable,
      dataLabel,
      confidence: clamp01(confidence),
      estimateKind: 'portion',
      estimatedGrams: totalPlateGrams,
      ...(noteParts.length > 0 ? { note: noteParts.join(' ').slice(0, 500) } : {}),
      items: resolvedItems,
    }
  }

  return {
    lookupBarcode,
    lookupByName: async (name) => {
      const local = findLocal(name)
      if (local) return localResult(local)
      const off = await searchOpenFoodFactsByName(name)
      if (off) return off
      throw new HttpError(
        404,
        'FOOD_NOT_FOUND',
        `We couldn't find nutrition information for "${String(name ?? '').trim()}". Try a more common name or scan a barcode.`,
      )
    },
    resolveIdentifiedFood,
    resolveIdentifiedFoods,
  }
}
