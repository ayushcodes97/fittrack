import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  Check,
  ChefHat,
  Flame,
  Images,
  Info,
  Loader2,
  Plus,
  X,
} from 'lucide-react'
import { Button, Card, PageHeader } from '../components/ui'
import { NutritionNotice, ScanLabels, ScanMacroGrid, ServingEditor } from '../components/ScanMeta'
import { useApp } from '../store/AppContext'
import { uid } from '../store/AppContext'
import { MEAL_TYPES, type MealType, type ScanFoodResult } from '../types'
import { fmtNum } from '../utils/nutrition'
import { todayISO } from '../utils/date'
import {
  ApiError,
  combinePlateItems,
  getScanStatus,
  parsePositiveInput,
  readImageFile,
  scalePer100g,
  scanFoodImage,
  verifiedScaledMacros,
} from '../utils/scanFood'

type AiStatus = 'loading' | 'ready' | 'not-configured' | 'offline'

export default function Scan() {
  const { addMealEntry, addCustomFood, customFoods } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [pending, setPending] = useState<{ base64: string; mimeType: string } | null>(null)
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState<ScanFoodResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [meal, setMeal] = useState<MealType>('lunch')
  const [added, setAdded] = useState(false)
  const [saved, setSaved] = useState(false)
  const [aiStatus, setAiStatus] = useState<AiStatus>('loading')
  const [quantityInput, setQuantityInput] = useState('1')
  const [servingGramsInput, setServingGramsInput] = useState('')
  const [itemGramsInputs, setItemGramsInputs] = useState<string[]>([])

  const checkStatus = async () => {
    setAiStatus('loading')
    try {
      const status = await getScanStatus()
      setAiStatus(status.aiConfigured ? 'ready' : 'not-configured')
    } catch {
      setAiStatus('offline')
    }
  }

  useEffect(() => {
    let alive = true
    getScanStatus()
      .then((status) => {
        if (alive) setAiStatus(status.aiConfigured ? 'ready' : 'not-configured')
      })
      .catch(() => {
        if (alive) setAiStatus('offline')
      })
    return () => {
      alive = false
    }
  }, [])

  const thaliItems = result?.items && result.items.length > 1 ? result.items : null
  const thaliMode = Boolean(thaliItems)

  const quantity = parsePositiveInput(quantityInput)
  const servingGrams = parsePositiveInput(servingGramsInput)
  const parsedItemGrams = thaliItems
    ? thaliItems.map((_, index) => parsePositiveInput(itemGramsInputs[index] ?? ''))
    : []
  const itemGramsValid =
    !thaliMode || (parsedItemGrams.length === thaliItems?.length && parsedItemGrams.every((g) => g !== null))

  // For a thali/mixed plate, combine the verified components using the current
  // per-item gram portions; otherwise use the single result's per-100g values.
  const combined = thaliItems && itemGramsValid
    ? combinePlateItems(thaliItems, parsedItemGrams.map((g) => g ?? 0))
    : null
  const effectivePer100g = combined ? combined.per100g : result?.per100g ?? null
  const effectiveServingGrams = combined ? combined.totalGrams : servingGrams
  const effectiveNutritionAvailable = combined
    ? combined.nutritionAvailable
    : Boolean(result?.nutritionAvailable)
  const inputsValid = thaliMode
    ? itemGramsValid && quantity !== null
    : quantity !== null && servingGrams !== null
  const macros =
    result && inputsValid && effectivePer100g && effectiveServingGrams
      ? verifiedScaledMacros(effectivePer100g, quantity ?? 0, effectiveServingGrams)
      : null
  const canLog = Boolean(
    effectiveNutritionAvailable &&
      inputsValid &&
      effectivePer100g &&
      effectiveServingGrams &&
      effectiveServingGrams > 0,
  )

  const pickFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setResult(null)
    setItemGramsInputs([])
    setAdded(false)
    setSaved(false)
    try {
      const img = await readImageFile(file)
      setPreview(img.dataUrl)
      setPending({ base64: img.base64, mimeType: img.mimeType })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the photo. Please try another one.')
    }
  }

  const analyze = async () => {
    if (!pending) return
    setScanning(true)
    setError(null)
    setResult(null)
    setAdded(false)
    setSaved(false)
    try {
      const res = await scanFoodImage(pending.base64, pending.mimeType)
      setResult(res)
      setQuantityInput('1')
      setServingGramsInput(String(Math.round(res.servingGrams) || 100))
      setItemGramsInputs((res.items ?? []).map((item) => String(Math.round(item.servingGrams) || 100)))
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === 'AI_NOT_CONFIGURED') setAiStatus('not-configured')
        if (e.code === 'SERVER_UNREACHABLE') setAiStatus('offline')
      }
      setError(e instanceof Error ? e.message : 'Scan failed. Please try again.')
    } finally {
      setScanning(false)
    }
  }

  const reset = () => {
    setPreview(null)
    setPending(null)
    setResult(null)
    setAdded(false)
    setSaved(false)
    setError(null)
    setQuantityInput('1')
    setServingGramsInput('')
    setItemGramsInputs([])
    if (fileRef.current) fileRef.current.value = ''
    if (galleryRef.current) galleryRef.current.value = ''
  }

  const addScanned = () => {
    if (
      !result ||
      !effectiveNutritionAvailable ||
      quantity === null ||
      !effectivePer100g ||
      !effectiveServingGrams ||
      effectiveServingGrams <= 0
    )
      return
    const serving = Math.round(effectiveServingGrams * 10) / 10
    const perServing = scalePer100g(effectivePer100g, serving)
    const id = `scan-${uid()}`
    addCustomFood({
      id,
      name: result.name,
      category: 'Scanned',
      servingLabel: thaliMode ? `1 thali (${fmtNum(serving, 1)} g)` : `1 serving (${fmtNum(serving, 1)} g)`,
      servingGrams: serving,
      calories: Math.round(perServing.calories ?? 0),
      protein: perServing.protein ?? 0,
      carbs: perServing.carbs ?? 0,
      fat: perServing.fat ?? 0,
    })
    addMealEntry(todayISO(), meal, id, quantity)
    setAdded(true)
  }

  const saveToDatabase = () => {
    if (!result || !effectiveNutritionAvailable || !effectivePer100g) return
    const { calories, protein, carbs, fat } = effectivePer100g
    if (calories === null || protein === null || carbs === null || fat === null) return
    addCustomFood({
      id: `scan-${uid()}`,
      name: result.name,
      category: 'Scanned',
      servingLabel: thaliMode ? '100 g (thali mix)' : '100 g',
      servingGrams: 100,
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    })
    setSaved(true)
  }

  return (
    <div>
      <PageHeader title="Scan Food" />

      {/* Scan area */}
      <Card className="mb-5">
        {!preview ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-border bg-tile px-6 py-10">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-dim text-accent">
              <Camera size={28} />
            </div>
            <div className="text-center">
              <p className="font-bold text-text">Take a photo of your food</p>
            </div>
            <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full sm:w-auto"
              >
                <Camera size={16} /> Take photo
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => galleryRef.current?.click()}
                className="w-full sm:w-auto"
              >
                <Images size={16} /> Choose from gallery
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl">
              <img src={preview} alt="Food to scan" className="h-64 w-full object-cover" />
              <button
                onClick={reset}
                className="press absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-black/60 text-white transition-colors hover:bg-black/80"
                aria-label="Remove photo"
              >
                <X size={16} />
              </button>
            </div>
            <Button className="w-full" onClick={analyze} disabled={scanning || !pending || aiStatus !== 'ready'}>
              {scanning ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Identifying items &amp; portions…
                </>
              ) : (
                <>
                  <ChefHat size={16} /> Identify food &amp; portions
                </>
              )}
            </Button>
          </div>
        )}

        {aiStatus !== 'ready' && (
          <div className="mt-3 rounded-xl bg-tile px-4 py-3 text-center">
            {aiStatus === 'loading' ? (
              <p className="flex items-center justify-center gap-2 text-xs text-muted">
                <Loader2 size={13} className="animate-spin" /> Checking availability…
              </p>
            ) : aiStatus === 'not-configured' ? (
              <>
                <p className="text-xs font-semibold text-text">Photo scanning is temporarily unavailable</p>
                <p className="mt-0.5 text-xs text-muted">
                  Please try again later, or use Barcode or Food Search for now.
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-text">Can&apos;t connect right now</p>
                <p className="mt-0.5 text-xs text-muted">Check your connection and try again.</p>
                <button
                  type="button"
                  onClick={() => void checkStatus()}
                  className="press mt-1.5 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-accent"
                >
                  Retry
                </button>
              </>
            )}
          </div>
        )}

        {/* Camera capture — `capture` opens the camera directly on mobile */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />

        {/* Gallery picker — no `capture`, so the OS photo picker is shown */}
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
      </Card>

      {/* Error */}
      {error && (
        <Card className="mb-5 !border-danger/40 !bg-danger/5">
          <p className="text-sm font-medium text-danger">{error}</p>
        </Card>
      )}

      {/* Result */}
      {result && (
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-text">{result.name}</h2>
              <ScanLabels result={result} className="mt-1.5" />
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Flame size={20} />
            </div>
          </div>

          {result.note && (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-tile px-3 py-2 text-xs text-muted">
              <Info size={13} className="mt-0.5 shrink-0" />
              {result.note}
            </p>
          )}

          <NutritionNotice result={result} />

          {thaliItems && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Detected items ({thaliItems.length})
              </p>
              <div className="space-y-2">
                {thaliItems.map((item, index) => {
                  const itemGrams = parsedItemGrams[index]
                  const itemMacros =
                    item.nutritionAvailable && itemGrams
                      ? scalePer100g(item.per100g, itemGrams)
                      : null
                  return (
                    <div
                      key={`${item.name}-${index}`}
                      className="flex items-center gap-2.5 rounded-xl border border-border bg-tile px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text">{item.name}</p>
                        {itemMacros ? (
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted">
                            <span className="font-semibold text-text">
                              {fmtNum(Math.round(itemMacros.calories ?? 0))} kcal
                            </span>
                            <span>P {fmtNum(itemMacros.protein ?? 0, 1)}g</span>
                            <span>· C {fmtNum(itemMacros.carbs ?? 0, 1)}g</span>
                            <span>· F {fmtNum(itemMacros.fat ?? 0, 1)}g</span>
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[11px] font-medium text-danger">
                            No verified nutrition · excluded from totals
                          </p>
                        )}
                      </div>
                      <label className="flex shrink-0 items-center gap-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={itemGramsInputs[index] ?? ''}
                          onChange={(e) =>
                            setItemGramsInputs((prev) => {
                              const next = [...prev]
                              next[index] = e.target.value
                              return next
                            })
                          }
                          aria-label={`Grams for ${item.name}`}
                          placeholder="0"
                          className="h-10 w-[4.5rem] rounded-lg border border-border bg-surface px-2 text-center font-mono text-sm font-semibold tabular-nums text-text outline-none transition-colors focus:border-accent/60"
                        />
                        <span className="text-xs font-medium text-muted">g</span>
                      </label>
                    </div>
                  )
                })}
              </div>
              {!itemGramsValid && (
                <p className="mt-2 text-xs font-medium text-danger">
                  Enter grams greater than 0 for each item.
                </p>
              )}
            </div>
          )}

          {thaliMode ? (
            <div className="mt-4">
              <label className="flex max-w-[11rem] flex-col gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Quantity (thali / plates)
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={quantityInput}
                  onChange={(e) => setQuantityInput(e.target.value)}
                  aria-label="Quantity"
                  placeholder="1"
                  className="h-11 w-full rounded-xl border border-border bg-tile px-3.5 text-sm text-text outline-none transition-colors focus:border-accent/60"
                />
              </label>
              <p className="mt-1.5 text-[11px] text-muted">
                {combined && combined.totalGrams > 0
                  ? `Estimated plate: ${fmtNum(Math.round(combined.totalGrams), 1)} g from ${combined.verifiedCount} verified item${combined.verifiedCount === 1 ? '' : 's'}`
                  : 'Estimated plate: —'}
              </p>
            </div>
          ) : (
            <ServingEditor
              quantity={quantityInput}
              servingGrams={servingGramsInput}
              onQuantityChange={setQuantityInput}
              onServingGramsChange={setServingGramsInput}
              servingHint={
                result.estimateKind === 'portion'
                  ? `Estimated portion: ${fmtNum(Math.round(result.servingGrams))} g`
                  : `Serving: ${result.servingLabel}`
              }
            />
          )}

          {macros && (
            <ScanMacroGrid
              macros={macros}
              caption={
                inputsValid
                  ? thaliMode
                    ? `${fmtNum(quantity ?? 0, 2)} × ${fmtNum(Math.round(effectiveServingGrams ?? 0), 1)} g plate = ${fmtNum(macros.totalGrams, 1)} g total`
                    : `${fmtNum(quantity ?? 0, 2)} × ${fmtNum(servingGrams ?? 0, 1)} g = ${fmtNum(macros.totalGrams, 1)} g total`
                  : undefined
              }
            />
          )}
          {!inputsValid && (
            <p className="mt-2 text-xs font-medium text-danger">
              {thaliMode
                ? 'Enter a quantity greater than 0 and valid grams for each item.'
                : 'Enter a quantity and serving size greater than 0.'}
            </p>
          )}

          {/* meal picker */}
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Add to</p>
            <div className="grid grid-cols-4 gap-2">
              {MEAL_TYPES.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMeal(m.key)}
                  className={`press cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-semibold transition-all ${
                    meal === m.key ? 'border-accent bg-accent-dim text-accent' : 'border-border bg-tile text-muted hover:text-text'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button onClick={addScanned} disabled={!canLog || added}>
              {added ? (
                <>
                  <Check size={16} /> Added to diary!
                </>
              ) : (
                <>
                  <Plus size={16} /> Log to {MEAL_TYPES.find((m) => m.key === meal)?.label}
                </>
              )}
            </Button>
            <Button variant="outline" onClick={saveToDatabase} disabled={!effectiveNutritionAvailable || saved}>
              {saved ? <>Saved!</> : <>Save 100 g to database</>}
            </Button>
          </div>

          {added && (
            <p className="mt-3 text-center text-xs text-muted">
              Logged to diary.
            </p>
          )}
          {saved && (
            <p className="mt-3 text-center text-xs text-muted">
              Saved to your food database.
            </p>
          )}
        </Card>
      )}

      {customFoods.length > 0 && (
        <Card className="mt-5 !py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Saved scans ({customFoods.length})
          </p>
          <ul className="mt-2 divide-y divide-border/60">
            {customFoods.map((f) => (
              <li key={f.id} className="flex items-center justify-between py-2 text-sm">
                <span className="truncate font-medium text-text">{f.name}</span>
                <span className="shrink-0 text-xs text-muted">
                  {fmtNum(Math.round(f.calories))} kcal · {f.servingGrams}g
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
