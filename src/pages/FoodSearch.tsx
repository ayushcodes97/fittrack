import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Loader2, Plus, Search, Sparkles, X } from 'lucide-react'
import { Button, Card, EmptyState, Modal, PageHeader, Stepper } from '../components/ui'
import { FoodImage } from '../components/FoodImage'
import { useApp, uid } from '../store/AppContext'
import { MEAL_TYPES, type Food, type MealType } from '../types'
import { FOOD_CATEGORIES, FOODS, scaleMacros } from '../data/foods'
import { EXTENDED_FOODS } from '../data/foodsExtended'
import { EXTENDED_FOODS_MASTER, getMasterFoodCategories } from '../data/foodsMaster'
import { USDA_CATALOG_CATEGORIES, USDA_CATALOG_FOODS } from '../data/foodsCatalog'
import { fmtNum } from '../utils/nutrition'
import { todayISO } from '../utils/date'
import {
  ApiError,
  getMacrosByName,
  getScanStatus,
  parsePositiveInput,
  scalePer100g,
  verifiedScaledMacros,
  type AiFoodResult,
} from '../utils/scanFood'
import { NutritionNotice, ScanLabels, ScanMacroGrid, ServingEditor } from '../components/ScanMeta'
import { tapSoft } from '../utils/haptics'

type Mode = 'servings' | 'grams'

const PAGE_SIZE = 36

export default function FoodSearch() {
  const { addMealEntry, addCustomFood, customFoods } = useApp()
  const [params] = useSearchParams()
  const presetMeal = (params.get('meal') as MealType | null) ?? null
  const date = params.get('date') ?? todayISO()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [selected, setSelected] = useState<Food | null>(null)
  const [mode, setMode] = useState<Mode>('servings')
  const [servings, setServings] = useState(1)
  const [grams, setGrams] = useState(100)
  const [meal, setMeal] = useState<MealType>(presetMeal ?? 'breakfast')
  const [added, setAdded] = useState(false)

  // Server-backed AI lookup (for foods not in the database)
  const [aiStatus, setAiStatus] = useState<'loading' | 'ready' | 'not-configured' | 'offline'>('loading')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState<AiFoodResult | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiLogged, setAiLogged] = useState(false)
  const [aiSaved, setAiSaved] = useState(false)
  const [aiQuantityInput, setAiQuantityInput] = useState('1')
  const [aiServingGramsInput, setAiServingGramsInput] = useState('')

  const aiHasSetup = aiStatus === 'ready'
  const aiQuantity = parsePositiveInput(aiQuantityInput)
  const aiServingGrams = parsePositiveInput(aiServingGramsInput)
  const aiInputsValid = aiQuantity !== null && aiServingGrams !== null
  const aiMacros =
    aiResult && aiInputsValid ? verifiedScaledMacros(aiResult.per100g, aiQuantity, aiServingGrams) : null
  const canLogAi = Boolean(aiResult?.nutritionAvailable && aiInputsValid)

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

  const allFoods = useMemo(() => {
    const merged = [...FOODS, ...EXTENDED_FOODS, ...EXTENDED_FOODS_MASTER, ...USDA_CATALOG_FOODS, ...customFoods]
    const seenIds = new Set<string>()
    const seenNames = new Set<string>()
    return merged.filter((f) => {
      if (seenIds.has(f.id)) return false
      const nameKey = `${f.name.toLowerCase()}|${f.servingLabel.toLowerCase()}`
      if (seenNames.has(nameKey)) return false
      seenIds.add(f.id)
      seenNames.add(nameKey)
      return true
    })
  }, [customFoods])
  const categories = useMemo(() => {
    const all = [
      ...FOOD_CATEGORIES,
      ...getMasterFoodCategories(),
      ...USDA_CATALOG_CATEGORIES,
      ...customFoods.map((f) => f.category),
    ]
    const unique = Array.from(new Set(all))
    return ['All', ...unique.filter((c) => c !== 'All')]
  }, [customFoods])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allFoods.filter((f) => {
      const matchesQuery = q === '' || f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
      const matchesCategory = category === 'All' || f.category === category
      return matchesQuery && matchesCategory
    })
  }, [allFoods, query, category])
  const visibleResults = results.slice(0, visibleCount)

  const openFood = (food: Food) => {
    setSelected(food)
    setMode('servings')
    setServings(1)
    setGrams(food.servingGrams)
    setMeal(presetMeal ?? 'breakfast')
    setAdded(false)
  }

  const effectiveServings = selected
    ? mode === 'servings'
      ? servings
      : grams / Math.max(1, selected.servingGrams)
    : 0
  const previewMacros = selected ? scaleMacros(selected, effectiveServings) : null

  const handleAdd = () => {
    if (!selected) return
    addMealEntry(date, meal, selected.id, Math.max(0.25, Math.round(effectiveServings * 100) / 100))
    setAdded(true)
    setTimeout(() => {
      setSelected(null)
      setAdded(false)
    }, 650)
  }

  /* ---------------- AI macro lookup (live, under the search bar) ---------------- */

  // race guard: only the latest lookup may write results
  const askIdRef = useRef(0)

  const resetAi = () => {
    askIdRef.current++
    setAiLoading(false)
    setAiResult(null)
    setAiError(null)
    setAiLogged(false)
    setAiSaved(false)
    setAiQuantityInput('1')
    setAiServingGramsInput('')
  }

  const runLookup = async (q: string, id: number) => {
    setAiLoading(true)
    setAiResult(null)
    setAiError(null)
    setAiLogged(false)
    setAiSaved(false)
    try {
      const res = await getMacrosByName(q)
      if (askIdRef.current !== id) return // a newer lookup superseded this one
      setAiResult(res)
      setAiQuantityInput('1')
      setAiServingGramsInput(String(Math.round(res.servingGrams) || 100))
    } catch (e) {
      if (askIdRef.current !== id) return
      if (e instanceof ApiError) {
        if (e.code === 'AI_NOT_CONFIGURED') setAiStatus('not-configured')
        if (e.code === 'SERVER_UNREACHABLE') setAiStatus('offline')
      }
      setAiError(e instanceof Error ? e.message : 'AI lookup failed. Please try again.')
    } finally {
      if (askIdRef.current === id) setAiLoading(false)
    }
  }

  // live lookup: debounce ~700ms after typing stops, only when nothing matched in the DB
  useEffect(() => {
    const q = query.trim()
    if (q.length < 3 || results.length > 0 || !aiHasSetup) {
      askIdRef.current++ // invalidate any in-flight lookup
      setAiLoading(false)
      setAiResult(null)
      setAiError(null)
      return
    }
    const id = ++askIdRef.current
    const timer = setTimeout(() => {
      void runLookup(q, id)
    }, 700)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, results, aiHasSetup])

  // manual retry (used by the error state / "Ask again")
  const askAi = () => {
    const q = query.trim()
    if (!q || !aiHasSetup) return
    void runLookup(q, ++askIdRef.current)
  }

  const logAiFood = () => {
    if (!aiResult || !aiResult.nutritionAvailable || aiQuantity === null || aiServingGrams === null) return
    const serving = Math.round(aiServingGrams * 10) / 10
    const perServing = scalePer100g(aiResult.per100g, serving)
    const id = `ai-${uid()}`
    addCustomFood({
      id,
      name: aiResult.name,
      category: 'AI',
      servingLabel: `1 serving (${fmtNum(serving, 1)} g)`,
      servingGrams: serving,
      calories: Math.round(perServing.calories ?? 0),
      protein: perServing.protein ?? 0,
      carbs: perServing.carbs ?? 0,
      fat: perServing.fat ?? 0,
    })
    addMealEntry(date, presetMeal ?? meal, id, aiQuantity)
    setAiLogged(true)
  }

  const saveAiFood = () => {
    if (!aiResult || !aiResult.nutritionAvailable) return
    const { calories, protein, carbs, fat } = aiResult.per100g
    if (calories === null || protein === null || carbs === null || fat === null) return
    addCustomFood({
      id: `ai-${uid()}`,
      name: aiResult.name,
      category: 'AI',
      servingLabel: '100 g',
      servingGrams: 100,
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    })
    setAiSaved(true)
  }

  return (
    <div>
      <PageHeader
        title="Food Search"
        right={
          <Link to={`/diary?date=${date}`}>
            <Button size="sm" variant="outline">
              View diary
            </Button>
          </Link>
        }
      />

      {/* Search bar */}
      <div className="relative mb-4">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setVisibleCount(PAGE_SIZE)
          }}
          placeholder="Search roti, dal, paneer, eggs, poha…"
          className="h-12 w-full rounded-2xl border border-border bg-tile pl-11 pr-11 text-sm text-text outline-none transition-all placeholder:text-muted focus:border-accent/60 focus:shadow-[0_0_0_3px_var(--color-accent-dim)]"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('')
              setVisibleCount(PAGE_SIZE)
            }}
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-tile hover:text-text"
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Availability hint — shown when lookup can't run right now */}
      {query.trim().length >= 3 && results.length === 0 && (aiStatus === 'not-configured' || aiStatus === 'offline') && (
        <Card className="mb-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-dim text-accent">
              <Sparkles size={16} />
            </span>
            <div className="min-w-0">
              {aiStatus === 'not-configured' ? (
                <>
                  <p className="text-sm font-semibold text-text">AI food lookup is temporarily unavailable</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Try again later or browse categories below.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-text">Can&apos;t connect right now</p>
                  <p className="mt-0.5 text-xs text-muted">Check your connection and try again.</p>
                </>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Live AI suggestion — appears right under the search bar */}
      {(aiLoading || aiResult || aiError) && (
        <Card className="mb-4 !border-accent/30">
          {aiLoading && (
            <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted">
              <Loader2 size={16} className="animate-spin text-accent" />
              Looking up nutrition for &ldquo;{query.trim()}&rdquo;&hellip;
            </div>
          )}

          {aiError && (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <p className="text-xs text-danger">{aiError}</p>
              {aiHasSetup && (
                <Button size="sm" variant="outline" onClick={askAi}>
                  <Sparkles size={14} /> Try again
                </Button>
              )}
            </div>
          )}

          {aiResult && (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-extrabold text-text">{aiResult.name}</h3>
                    <span className="flex items-center gap-1 rounded-full bg-accent-dim px-2 py-0.5 text-[9px] font-bold text-accent">
                      <Sparkles size={9} /> AI identified
                    </span>
                  </div>
                  <ScanLabels result={aiResult} className="mt-1.5" />
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                  <Sparkles size={18} />
                </div>
              </div>

              {aiResult.note && (
                <p className="mt-3 rounded-xl bg-tile px-3 py-2 text-xs text-muted">{aiResult.note}</p>
              )}
              <NutritionNotice result={aiResult} />

              <ServingEditor
                quantity={aiQuantityInput}
                servingGrams={aiServingGramsInput}
                onQuantityChange={setAiQuantityInput}
                onServingGramsChange={setAiServingGramsInput}
                servingHint={`Typical serving: ${aiResult.servingLabel}`}
              />

              {aiMacros && (
                <ScanMacroGrid
                  macros={aiMacros}
                  caption={
                    aiInputsValid
                      ? `${fmtNum(aiQuantity ?? 0, 2)} × ${fmtNum(aiServingGrams ?? 0, 1)} g = ${fmtNum(aiMacros.totalGrams, 1)} g total`
                      : undefined
                  }
                />
              )}
              {!aiInputsValid && (
                <p className="mt-2 text-xs font-medium text-danger">
                  Enter a quantity and serving size greater than 0.
                </p>
              )}

              <div className="mt-4 grid grid-cols-4 gap-2">
                {MEAL_TYPES.map((m) => (
                  <button
                    key={m.key}
                    onClick={() => setMeal(m.key)}
                    className={`press cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-bold transition-all ${
                      (presetMeal ?? meal) === m.key
                        ? 'border-accent bg-accent-dim text-accent'
                        : 'border-border bg-tile text-muted hover:text-text'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <Button onClick={logAiFood} disabled={!canLogAi || aiLogged}>
                  {aiLogged ? (
                    <>
                      <Check size={16} /> Added to diary!
                    </>
                  ) : (
                    <>
                      <Plus size={16} /> Log to{' '}
                      {MEAL_TYPES.find((m) => m.key === (presetMeal ?? meal))?.label}
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={saveAiFood} disabled={!aiResult.nutritionAvailable || aiSaved}>
                  {aiSaved ? (
                    <>Saved!</>
                  ) : (
                    <>Save 100 g to database</>
                  )}
                </Button>
              </div>

              {aiSaved && (
                <p className="mt-3 text-center text-xs text-muted">
                  Saved to your food database.
                </p>
              )}
              <button
                onClick={askAi}
                className="mx-auto mt-3 block cursor-pointer text-xs font-medium text-muted transition-colors hover:text-accent"
              >
                Ask again
              </button>
            </div>
          )}
        </Card>
      )}

      {/* Category filters */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setCategory(cat)
              setVisibleCount(PAGE_SIZE)
            }}
            className={`press shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-bold transition-all duration-150 ${
              category === cat
                ? 'border-accent bg-accent-dim text-accent'
                : 'border-border bg-tile text-muted hover:text-text'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Search size={22} />}
            title="No foods found"
            desc={`Nothing matches "${query}"${category !== 'All' ? ` in ${category}` : ''}.`}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setQuery('')
                  setCategory('All')
                  setVisibleCount(PAGE_SIZE)
                  resetAi()
                }}
              >
                Clear filters
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleResults.map((food) => (
              <button
                key={food.id}
                onClick={() => {
                  void tapSoft()
                  openFood(food)
                }}
                className="press glass group cursor-pointer rounded-[20px] border border-border p-5 text-left transition-colors duration-150 hover:border-accent/50 hover:bg-tile active:scale-[0.98]"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold text-text">{food.name}</h3>
                    <p className="mt-0.5 text-xs text-muted">{food.servingLabel}</p>
                  </div>
                  <FoodImage
                    foodId={food.id}
                    alt={food.name}
                    className="h-14 w-14 shrink-0 rounded-xl transition-transform group-hover:scale-105"
                    iconSize={18}
                  />
                </div>
                <p className="mb-3 text-lg font-extrabold text-text">
                  {fmtNum(food.calories)} <span className="text-xs font-medium text-muted">kcal / serving</span>
                </p>
                <div className="flex gap-3 text-xs">
                  <span className="rounded-lg bg-surface px-2.5 py-1 font-medium text-muted">
                    P <span className="font-bold text-text">{fmtNum(food.protein)}g</span>
                  </span>
                  <span className="rounded-lg bg-surface px-2.5 py-1 font-medium text-muted">
                    C <span className="font-bold text-text">{fmtNum(food.carbs)}g</span>
                  </span>
                  <span className="rounded-lg bg-surface px-2.5 py-1 font-medium text-muted">
                    F <span className="font-bold text-text">{fmtNum(food.fat)}g</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
          {results.length > visibleResults.length && (
            <div className="mt-6 flex flex-col items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Show more foods
              </Button>
              <p className="text-xs text-muted">
                Showing {fmtNum(visibleResults.length)} of {fmtNum(results.length)} foods
              </p>
            </div>
          )}
        </>
      )}

      {/* Add-to-meal modal */}
      <Modal open={selected !== null} onClose={() => setSelected(null)} title="Add to meal" subtitle={selected?.name}>
        {selected && previewMacros && (
          <div className="space-y-5">
            {/* Food photo banner */}
            <FoodImage
              foodId={selected.id}
              alt={selected.name}
              className="h-36 w-full rounded-2xl"
              iconSize={28}
            />

            {/* Serving size selector */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Serving size</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { key: 'servings', label: selected.servingLabel },
                    { key: 'grams', label: 'By weight (grams)' },
                  ] as const
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => {
                      setMode(key)
                      if (key === 'grams') setGrams(selected.servingGrams)
                      else setServings(1)
                    }}
                    className={`press cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                      mode === key ? 'border-accent bg-accent-dim text-accent' : 'border-border bg-tile text-muted hover:text-text'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity adjustment */}
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-tile p-4">
              {mode === 'servings' ? (
                <>
                  <p className="text-xs text-muted">Quantity (servings)</p>
                  <Stepper value={servings} onChange={setServings} min={0.25} step={0.5} />
                </>
              ) : (
                <>
                  <p className="text-xs text-muted">Quantity (grams)</p>
                  <Stepper value={grams} onChange={(v) => setGrams(Math.max(10, Math.round(v)))} min={10} step={10} suffix="g" />
                </>
              )}
              <p className="text-xs text-muted">
                ≈ {fmtNum(effectiveServings, 2)} × {selected.servingLabel}
              </p>
            </div>

            {/* Macro preview */}
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'kcal', value: fmtNum(Math.round(previewMacros.calories)) },
                { label: 'Protein', value: `${fmtNum(previewMacros.protein)}g` },
                { label: 'Carbs', value: `${fmtNum(previewMacros.carbs)}g` },
                { label: 'Fats', value: `${fmtNum(previewMacros.fat)}g` },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-card px-2 py-3">
                  <p className="text-base font-bold text-text">{s.value}</p>
                  <p className="text-[11px] text-muted">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Meal selector */}
            {!presetMeal && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Add to</p>
                <div className="grid grid-cols-4 gap-2">
                  {MEAL_TYPES.map((m) => (
                    <button
                      key={m.key}
                      onClick={() => setMeal(m.key)}
                      className={`press cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-bold transition-all ${
                        meal === m.key ? 'border-accent bg-accent-dim text-accent' : 'border-border bg-tile text-muted hover:text-text'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Button className="w-full" onClick={handleAdd} disabled={added}>
              {added ? (
                <>
                  <Check size={16} /> Added to diary!
                </>
              ) : (
                <>
                  <Plus size={16} /> Add to {MEAL_TYPES.find((m) => m.key === meal)?.label}
                </>
              )}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
