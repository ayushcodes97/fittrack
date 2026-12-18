import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react'
import type { ScanFoodResult } from '../types'
import type { ScaledMacros } from '../utils/scanFood'
import { fmtNum } from '../utils/nutrition'

/** Badges separating estimated AI identification/portion from verified nutrition. */
export function ScanLabels({ result, className = '' }: { result: ScanFoodResult; className?: string }) {
  const pct = Math.round(result.confidence * 100)
  const estimatedLabel =
    result.estimateKind === 'portion'
      ? 'Estimated portion'
      : result.estimateKind === 'serving'
        ? 'Estimated serving'
        : null
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {estimatedLabel && (
        <span className="inline-flex items-center gap-1 rounded-full bg-fat/15 px-2 py-0.5 text-[10px] font-bold text-fat-ink ring-1 ring-fat/30">
          <Sparkles size={10} /> {estimatedLabel}
        </span>
      )}
      <span className="inline-flex items-center gap-1 rounded-full bg-tile px-2 py-0.5 text-[10px] font-bold text-muted">
        {pct}% confidence
      </span>
      {result.dataLabel === 'verified' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-accent-dim px-2 py-0.5 text-[10px] font-bold text-accent">
          <CheckCircle2 size={10} /> Verified nutrition
        </span>
      ) : result.dataLabel === 'incomplete' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-bold text-danger ring-1 ring-danger/20">
          <AlertTriangle size={10} /> Incomplete nutrition
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-bold text-danger ring-1 ring-danger/20">
          <AlertTriangle size={10} /> No nutrition data
        </span>
      )}
    </div>
  )
}

/** Nutrition source attribution (with link when available). */
export function ScanSource({ result }: { result: ScanFoodResult }) {
  return (
    <p className="mt-2 text-[11px] text-muted">
      Nutrition source:{' '}
      {result.sourceUrl ? (
        <a
          href={result.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-accent underline-offset-2 hover:underline"
        >
          {result.source}
        </a>
      ) : (
        <span className="font-semibold text-text">{result.source}</span>
      )}
      {result.sourceName && <span> · Matched to {result.sourceName}</span>}
      {result.barcode && <span> · Barcode {result.barcode}</span>}
    </p>
  )
}

/** Explains missing nutrition and why logging/saving is disabled. */
export function NutritionNotice({ result }: { result: ScanFoodResult }) {
  if (result.nutritionAvailable) return null
  const missing = (
    [
      ['calories', 'calories'],
      ['protein', 'protein'],
      ['carbs', 'carbs'],
      ['fat', 'fat'],
    ] as const
  )
    .filter(([key]) => result.per100g[key] === null)
    .map(([, label]) => label)

  return (
    <div className="mt-3 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 px-3 py-2.5">
      <AlertTriangle size={15} className="mt-0.5 shrink-0 text-danger" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-danger">
          {result.dataLabel === 'unavailable' ? 'No verified nutrition available' : 'Verified nutrition is incomplete'}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          {result.dataLabel === 'unavailable'
            ? 'This source has no calorie or macro values for this item.'
            : `Missing ${missing.join(', ')} per 100 g.`}{' '}
          Missing values are never guessed, so this item can&apos;t be logged or saved.
        </p>
      </div>
    </div>
  )
}

interface ServingEditorProps {
  quantity: string
  servingGrams: string
  onQuantityChange: (value: string) => void
  onServingGramsChange: (value: string) => void
  /** Optional descriptor for what the serving size means (e.g. "Estimated portion") */
  servingHint?: string
  disabled?: boolean
}

/** Editable quantity + serving size (grams) for a verified per-100g food. */
export function ServingEditor({
  quantity,
  servingGrams,
  onQuantityChange,
  onServingGramsChange,
  servingHint,
  disabled = false,
}: ServingEditorProps) {
  const inputCls =
    'h-11 w-full rounded-xl border border-border bg-tile px-3.5 text-sm text-text outline-none transition-colors focus:border-accent/60 disabled:opacity-60'
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Quantity</span>
          <input
            type="text"
            inputMode="decimal"
            value={quantity}
            onChange={(e) => onQuantityChange(e.target.value)}
            disabled={disabled}
            aria-label="Quantity"
            placeholder="1"
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Serving size (g)</span>
          <input
            type="text"
            inputMode="decimal"
            value={servingGrams}
            onChange={(e) => onServingGramsChange(e.target.value)}
            disabled={disabled}
            aria-label="Serving size in grams"
            placeholder="100"
            className={inputCls}
          />
        </label>
      </div>
      {servingHint && <p className="mt-1.5 text-[11px] text-muted">{servingHint}</p>}
    </div>
  )
}

/** Macro tiles for the scaled values; missing values show an em dash, never 0. */
export function ScanMacroGrid({ macros, caption }: { macros: ScaledMacros; caption?: string }) {
  const tiles = [
    {
      label: 'kcal',
      value: macros.calories === null ? '—' : fmtNum(Math.round(macros.calories)),
    },
    {
      label: 'Protein',
      value: macros.protein === null ? '—' : `${fmtNum(macros.protein, 1)}g`,
    },
    {
      label: 'Carbs',
      value: macros.carbs === null ? '—' : `${fmtNum(macros.carbs, 1)}g`,
    },
    {
      label: 'Fats',
      value: macros.fat === null ? '—' : `${fmtNum(macros.fat, 1)}g`,
    },
  ]
  const hasExtras = macros.fiber !== null || macros.sugar !== null
  return (
    <div className="mt-4">
      {caption && <p className="mb-2 text-xs font-medium text-muted">{caption}</p>}
      <div className="grid grid-cols-4 gap-2 text-center">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-xl bg-tile px-2 py-3">
            <p className="text-base font-bold text-text">{tile.value}</p>
            <p className="text-[11px] text-muted">{tile.label}</p>
          </div>
        ))}
      </div>
      {hasExtras && (
        <p className="mt-2 text-center text-[11px] text-muted">
          {macros.fiber !== null && <>Fiber {fmtNum(macros.fiber, 1)}g</>}
          {macros.fiber !== null && macros.sugar !== null && ' · '}
          {macros.sugar !== null && <>Sugar {fmtNum(macros.sugar, 1)}g</>}
        </p>
      )}
    </div>
  )
}
