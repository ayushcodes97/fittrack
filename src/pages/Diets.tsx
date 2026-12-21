import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChefHat,
  Coffee,
  ListChecks,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Sunrise,
  Target,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { Button, Card, Modal, PageHeader } from '../components/ui'
import { MacroRing } from '../components/MacroRing'
import { DIET_PLANS } from '../data/diets'
import { useApp } from '../store/AppContext'
import { fmtNum } from '../utils/nutrition'
import { tapSoft } from '../utils/haptics'
import type { DietPlan, Profile } from '../types'

/**
 * Diets page — "menu card" collection.
 *
 * Plans are presented like collectible recipe cards: each has its own
 * gradient cover, a match score tuned to the user's targets, a macro
 * spectrum bar, and a full-screen detail sheet with a sample day.
 */

/** Energy share (%) of each macro from kcal + grams */
function macroPercents(d: DietPlan) {
  const p = d.protein * 4
  const c = d.carbs * 4
  const f = d.fat * 9
  const total = p + c + f || 1
  return {
    protein: Math.round((p / total) * 100),
    carbs: Math.round((c / total) * 100),
    fat: Math.round((f / total) * 100),
  }
}

/** How well a plan fits the user's goal & targets (35-99) */
function matchScore(d: DietPlan, profile: Profile): number {
  const kcalDiff = Math.abs(d.kcal - profile.calorieTarget) / profile.calorieTarget
  const pDiff = Math.abs(d.protein - profile.proteinTarget) / Math.max(1, profile.proteinTarget)
  let score = Math.round((1 - Math.min(1, kcalDiff)) * 60 + (1 - Math.min(1, pDiff)) * 40)
  const goal = d.goal.toLowerCase()
  if (profile.goal === 'lose' && /fat loss|weight/.test(goal)) score += 8
  if (profile.goal === 'gain' && /muscle|gain|strength/.test(goal)) score += 8
  if (profile.goal === 'maintain' && /maintenance|everyday|health/.test(goal)) score += 8
  return Math.max(35, Math.min(99, score))
}

function goalParts(d: DietPlan): string[] {
  return d.goal
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

const MEAL_META: Record<string, { icon: LucideIcon; tint: string }> = {
  Breakfast: { icon: Sunrise, tint: 'bg-fat/15 text-fat-ink' },
  Lunch: { icon: Sun, tint: 'bg-accent-dim text-accent' },
  Snack: { icon: Coffee, tint: 'bg-carbs/10 text-carbs' },
  Dinner: { icon: Moon, tint: 'bg-protein/10 text-protein' },
}

/** Soft dotted texture laid over gradient covers */
const DOT_TEXTURE = {
  backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.85) 1px, transparent 1px)',
  backgroundSize: '16px 16px',
} as const

function MacroSpectrum({ p, c, f, className = '' }: { p: number; c: number; f: number; className?: string }) {
  return (
    <div className={`flex w-full gap-1 ${className}`} aria-hidden="true">
      <span
        className="h-full rounded-full"
        style={{ flexGrow: Math.max(0.01, p), flexBasis: 0, backgroundColor: 'var(--color-protein)' }}
      />
      <span
        className="h-full rounded-full"
        style={{ flexGrow: Math.max(0.01, c), flexBasis: 0, backgroundColor: 'var(--color-carbs)' }}
      />
      <span
        className="h-full rounded-full"
        style={{ flexGrow: Math.max(0.01, f), flexBasis: 0, backgroundColor: 'var(--color-fat)' }}
      />
    </div>
  )
}

function MacroLegend({ p, c, f }: { p: number; c: number; f: number }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-semibold text-muted">
      <span className="flex shrink-0 items-center gap-1">
        <span className="h-2 w-2 rounded-full bg-protein" /> Protein {p}%
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <span className="h-2 w-2 rounded-full bg-carbs" /> Carbs {c}%
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <span className="h-2 w-2 rounded-full bg-fat" /> Fat {f}%
      </span>
    </div>
  )
}

function MatchPill({
  match,
  hasTargets,
  tone = 'cover',
}: {
  match: number
  hasTargets: boolean
  tone?: 'cover' | 'card'
}) {
  const base = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold'
  const style =
    tone === 'cover'
      ? 'bg-black/35 text-white ring-1 ring-white/20 backdrop-blur-md'
      : hasTargets
        ? 'bg-accent-dim text-accent'
        : 'bg-tile text-muted ring-1 ring-border'
  return (
    <span
      className={`${base} ${style}`}
      title={
        hasTargets
          ? `${match}% match with your daily targets`
          : 'Set your calorie & protein targets in Profile to see a match score'
      }
    >
      <Target size={10} /> {hasTargets ? `${match}% match` : 'Set targets'}
    </span>
  )
}

function DietHeroCard({
  diet,
  match,
  hasTargets,
  inMyDiets,
  onOpen,
  onToggle,
}: {
  diet: DietPlan
  match: number
  hasTargets: boolean
  inMyDiets: boolean
  onOpen: (d: DietPlan) => void
  onToggle: (id: string) => void
}) {
  const pct = macroPercents(diet)
  const stats = [
    { label: 'Protein', value: `${diet.protein}g`, pct: pct.protein, color: 'var(--color-protein)' },
    { label: 'Carbs', value: `${diet.carbs}g`, pct: pct.carbs, color: 'var(--color-carbs)' },
    { label: 'Fat', value: `${diet.fat}g`, pct: pct.fat, color: 'var(--color-fat)' },
  ]

  return (
    <section
      className="relative isolate mb-7 overflow-hidden rounded-[30px] p-5 text-white shadow-[0_24px_50px_-30px_rgba(0,0,0,0.55)] sm:p-7"
      style={{ background: diet.gradient }}
    >
      {/* cover photo + scrims keep the copy readable over any dish */}
      <img
        src={diet.image}
        alt=""
        decoding="async"
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/65 to-black/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/10 to-black/25"
      />

      {/* decorative layers */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-10" style={DOT_TEXTURE} />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full border-[28px] border-white/10" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 right-3 select-none font-sans text-[150px] font-extrabold leading-none text-white/10 sm:text-[180px]"
      >
        01
      </span>

      <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/90 ring-1 ring-white/20 backdrop-blur-md">
            <Sparkles size={12} /> {hasTargets ? `Your best match · ${match}%` : 'Featured plan'}
          </span>

          <h2 className="mt-3 font-sans text-[30px] font-extrabold leading-tight tracking-tight sm:text-4xl">
            {diet.name}
          </h2>

          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-white/85 line-clamp-3">
            {diet.description}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {goalParts(diet).map((goal) => (
              <span
                key={goal}
                className="rounded-full bg-black/25 px-2.5 py-1 text-[10px] font-semibold text-white/95 ring-1 ring-white/20 backdrop-blur-sm"
              >
                {goal}
              </span>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                void tapSoft()
                onOpen(diet)
              }}
              className="press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#10231c] shadow-lg shadow-black/10 transition-colors hover:bg-white/90"
            >
              View full plan <ArrowRight size={15} />
            </button>
            <button
              onClick={() => {
                void tapSoft()
                onToggle(diet.id)
              }}
              className="press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-black/15 px-4 text-xs font-bold text-white ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-black/25"
            >
              {inMyDiets ? (
                <>
                  <Check size={14} /> In My Diets
                </>
              ) : (
                <>
                  <Plus size={14} /> Add to My Diets
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <div className="rounded-[26px] bg-black/30 p-4 ring-1 ring-white/15 backdrop-blur-md">
            <MacroRing p={pct.protein} c={pct.carbs} f={pct.fat} size={158} stroke={14} trackColor="rgba(255,255,255,0.22)">
              <p className="font-sans text-3xl font-extrabold leading-none text-white">{fmtNum(diet.kcal)}</p>
              <p className="mt-1 text-[10px] font-medium text-white/70">kcal / day</p>
            </MacroRing>
          </div>
        </div>
      </div>

      <div className="relative mt-6 grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-black/30 px-3 py-2.5 ring-1 ring-white/15 backdrop-blur-md"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-white/75">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </div>
            <p className="mt-1 font-sans text-lg font-extrabold leading-none text-white">{s.value}</p>
            <p className="mt-1 text-[9px] font-medium text-white/65">{s.pct}% of energy</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function DietCard({
  diet,
  index,
  match,
  hasTargets,
  inMyDiets,
  onOpen,
}: {
  diet: DietPlan
  index: number
  match: number
  hasTargets: boolean
  inMyDiets: boolean
  onOpen: (d: DietPlan) => void
}) {
  const pct = macroPercents(diet)
  const primaryGoal = goalParts(diet)[0] ?? diet.goal

  return (
    <button
      onClick={() => {
        void tapSoft()
        onOpen(diet)
      }}
      className="press glass group flex w-full cursor-pointer flex-col overflow-hidden rounded-[26px] border border-border text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 active:scale-[0.98]"
    >
      <div className="relative h-[150px] shrink-0 overflow-hidden px-4 py-3.5 text-white" style={{ background: diet.gradient }}>
        <img
          src={diet.image}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-5 right-3 select-none font-sans text-[86px] font-extrabold leading-none text-white/15"
        >
          {String(index).padStart(2, '0')}
        </span>

        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="max-w-[62%] truncate rounded-full bg-black/40 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-white/95 ring-1 ring-white/15 backdrop-blur-md">
              {primaryGoal}
            </span>
            {inMyDiets && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 text-[9px] font-bold text-white ring-1 ring-white/20 backdrop-blur-md">
                <Bookmark size={9} fill="currentColor" /> Saved
              </span>
            )}
          </div>
          <div className="flex items-end justify-between gap-2">
            <p className="flex items-baseline gap-1 drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]">
              <span className="font-sans text-2xl font-extrabold leading-none">{fmtNum(diet.kcal)}</span>
              <span className="text-[10px] font-medium text-white/80">kcal / day</span>
            </p>
            <MatchPill match={match} hasTargets={hasTargets} />
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="text-[17px] font-extrabold leading-snug text-text">{diet.name}</h3>
          <p className="mt-1 text-[11px] font-medium leading-snug text-muted">{diet.goal}</p>
        </div>

        <div>
          <MacroSpectrum p={pct.protein} c={pct.carbs} f={pct.fat} className="h-2" />
          <div className="mt-2">
            <MacroLegend p={pct.protein} c={pct.carbs} f={pct.fat} />
          </div>
        </div>

        <div className="mt-auto flex items-center gap-3 text-[10px] font-semibold text-muted">
          <span className="flex items-center gap-1">
            <UtensilsCrossed size={11} /> {diet.meals.length} meals
          </span>
          <span className="flex items-center gap-1">
            <ListChecks size={11} /> {diet.prep.length} rules
          </span>
          <span className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-tile text-text ring-1 ring-border transition-colors group-hover:bg-accent group-hover:text-accent-ink group-hover:ring-accent">
            <ArrowUpRight size={15} />
          </span>
        </div>
      </div>
    </button>
  )
}

export default function Diets() {
  const { profile, myDietIds, toggleDiet } = useApp()
  const [tab, setTab] = useState<'all' | 'mine'>('all')
  const [open, setOpen] = useState<DietPlan | null>(null)

  const scored = useMemo(() => {
    const withScore = DIET_PLANS.map((d) => ({ diet: d, match: matchScore(d, profile) }))
    return withScore.sort((a, b) => b.match - a.match)
  }, [profile])

  const list = tab === 'all' ? scored : scored.filter((s) => myDietIds.includes(s.diet.id))
  const hasTargets = profile.calorieTarget > 0 && profile.proteinTarget > 0
  const hero = tab === 'all' ? list[0] : undefined
  const cards = hero ? list.slice(1) : list

  const openPct = open ? macroPercents(open) : null
  const openMatch = open ? matchScore(open, profile) : 0
  const openTotals = open
    ? open.meals.reduce(
        (a, m) => ({
          kcal: a.kcal + m.kcal,
          protein: a.protein + m.protein,
          carbs: a.carbs + m.carbs,
          fat: a.fat + m.fat,
        }),
        { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      )
    : null

  const savedCount = myDietIds.length

  return (
    <div>
      <PageHeader
        title="Diets"
        subtitle="Curated meal blueprints, tuned to your goals."
        right={
          savedCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-dim px-3 py-1.5 text-[11px] font-bold text-accent ring-1 ring-accent/20">
              <Bookmark size={12} fill="currentColor" /> {savedCount} saved
            </span>
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-full border border-border bg-tile p-1">
          {(
            [
              { key: 'all', label: 'All Diets', icon: Sparkles, count: DIET_PLANS.length },
              { key: 'mine', label: 'My Diets', icon: Bookmark, count: savedCount },
            ] as const
          ).map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                onClick={() => {
                  void tapSoft()
                  setTab(t.key)
                }}
                className={`press flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                  active ? 'bg-accent text-accent-ink shadow-sm' : 'text-muted hover:text-text'
                }`}
              >
                <Icon size={13} fill={t.key === 'mine' && active ? 'currentColor' : 'none'} />
                {t.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none ${
                    active ? 'bg-black/10 text-accent-ink' : 'bg-card text-muted ring-1 ring-border'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            )
          })}
        </div>

        {tab === 'all' && hasTargets && (
          <p className="text-[11px] font-medium text-muted">Ranked by your calorie & protein targets</p>
        )}
      </div>

      {hero && (
        <DietHeroCard
          diet={hero.diet}
          match={hero.match}
          hasTargets={hasTargets}
          inMyDiets={myDietIds.includes(hero.diet.id)}
          onOpen={setOpen}
          onToggle={toggleDiet}
        />
      )}

      {list.length === 0 ? (
        <Card className="relative overflow-hidden p-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-accent/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-carbs/10 blur-2xl"
          />
          <div className="relative flex flex-col items-center gap-3 px-6 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-accent-dim text-accent ring-1 ring-accent/20">
              <Bookmark size={26} />
            </div>
            <div>
              <h3 className="font-sans text-xl font-bold text-text">Your diet shelf is empty</h3>
              <p className="mx-auto mt-1 max-w-xs text-[13px] leading-relaxed text-muted">
                Tap the bookmark on any plan you like and it will stay here for quick access.
              </p>
            </div>
            <Button size="sm" onClick={() => setTab('all')}>
              <Sparkles size={14} /> Explore all diets
            </Button>
          </div>
        </Card>
      ) : cards.length > 0 ? (
        <>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                {tab === 'all' ? 'The collection' : 'Saved by you'}
              </p>
              <h2 className="mt-0.5 font-sans text-2xl font-extrabold leading-tight text-text">
                {tab === 'all' ? 'More ways to eat well' : 'Your saved plans'}
              </h2>
            </div>
            <span className="shrink-0 rounded-full bg-tile px-2.5 py-1 text-[10px] font-bold text-muted ring-1 ring-border">
              {cards.length} {cards.length === 1 ? 'plan' : 'plans'}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map(({ diet, match }) => (
              <DietCard
                key={diet.id}
                diet={diet}
                index={DIET_PLANS.findIndex((d) => d.id === diet.id) + 1}
                match={match}
                hasTargets={hasTargets}
                inMyDiets={myDietIds.includes(diet.id)}
                onOpen={setOpen}
              />
            ))}
          </div>
        </>
      ) : null}

      {/* Detail modal */}
      <Modal open={open !== null} onClose={() => setOpen(null)} title={open?.name ?? ''} subtitle={open?.goal} wide>
        {open && openPct && (
          <div className="space-y-5">
            {/* Photo summary */}
            <div
              className="relative isolate overflow-hidden rounded-[24px] p-4 text-white sm:p-5"
              style={{ background: open.gradient }}
            >
              <img
                src={open.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-black/90 via-black/70 to-black/35"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/55 via-transparent to-black/15"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-10" style={DOT_TEXTURE} />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 right-1 select-none font-sans text-[120px] font-extrabold leading-none text-white/10"
              >
                {String(DIET_PLANS.findIndex((d) => d.id === open.id) + 1).padStart(2, '0')}
              </span>

              <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                <div className="rounded-[22px] bg-black/30 p-3 ring-1 ring-white/15 backdrop-blur-md">
                  <MacroRing
                    p={openPct.protein}
                    c={openPct.carbs}
                    f={openPct.fat}
                    size={136}
                    stroke={13}
                    trackColor="rgba(255,255,255,0.22)"
                  >
                    <p className="font-sans text-2xl font-extrabold leading-none text-white">{fmtNum(open.kcal)}</p>
                    <p className="mt-1 text-[9px] font-medium text-white/70">kcal / day</p>
                  </MacroRing>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-center text-[10px] font-bold uppercase tracking-[0.16em] text-white/70 sm:text-left">
                    Daily macro split
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {[
                      { label: 'Protein', grams: open.protein, pct: openPct.protein, color: 'var(--color-protein)' },
                      { label: 'Carbs', grams: open.carbs, pct: openPct.carbs, color: 'var(--color-carbs)' },
                      { label: 'Fat', grams: open.fat, pct: openPct.fat, color: 'var(--color-fat)' },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center gap-2 text-[11px]">
                        <span className="w-12 shrink-0 font-semibold text-white/85">{row.label}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                          />
                        </div>
                        <span className="w-[4.5rem] shrink-0 text-right font-bold tabular-nums text-white">
                          {row.grams}g · {row.pct}%
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex justify-center sm:justify-start">
                    {hasTargets ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#10231c]">
                        <Target size={12} /> {openMatch}% match with your goal
                      </span>
                    ) : (
                      <Link
                        to="/profile"
                        onClick={() => setOpen(null)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/90 ring-1 ring-white/20 transition-colors hover:bg-white/20"
                      >
                        <Target size={12} /> Set daily targets in Profile to see your match
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-muted">{open.description}</p>

            {/* How to follow */}
            <div>
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent ring-1 ring-accent/20">
                  <ChefHat size={17} />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-text">How to prepare & follow</h4>
                  <p className="text-[11px] text-muted">Small habits that make the plan stick</p>
                </div>
              </div>
              <ol className="space-y-2">
                {open.prep.map((tip, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-2xl bg-tile px-3.5 py-3 ring-1 ring-border/60"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-extrabold text-accent-ink">
                      {i + 1}
                    </span>
                    <span className="text-[13px] leading-snug text-muted">{tip}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Sample day */}
            <div>
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent ring-1 ring-accent/20">
                  <UtensilsCrossed size={17} />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-text">Sample day</h4>
                  <p className="text-[11px] text-muted">Dishes & macros from breakfast to dinner</p>
                </div>
              </div>

              <div className="space-y-2">
                {open.meals.map((m) => {
                  const meta = MEAL_META[m.meal] ?? {
                    icon: UtensilsCrossed,
                    tint: 'bg-accent-dim text-accent',
                  }
                  const Icon = meta.icon
                  return (
                    <div key={m.meal} className="flex gap-3 rounded-2xl border border-border bg-card p-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tint}`}
                      >
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">{m.meal}</p>
                            <p className="mt-0.5 text-[13px] font-semibold leading-snug text-text">{m.dish}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-tile px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-text ring-1 ring-border">
                            {m.kcal}
                            <span className="text-[9px] font-medium text-muted"> kcal</span>
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
                          <span className="rounded-md bg-protein/10 px-1.5 py-0.5 text-protein">P {m.protein}g</span>
                          <span className="rounded-md bg-carbs/10 px-1.5 py-0.5 text-carbs">C {m.carbs}g</span>
                          <span className="rounded-md bg-fat/15 px-1.5 py-0.5 text-fat-ink">F {m.fat}g</span>
                        </div>
                      </div>
                    </div>
                  )
                })}

                {openTotals && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-accent-dim px-3.5 py-3 ring-1 ring-accent/20">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent">Day total</span>
                    <span className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold tabular-nums">
                      <span className="text-text">{openTotals.kcal} kcal</span>
                      <span className="text-protein">P {openTotals.protein}g</span>
                      <span className="text-carbs">C {openTotals.carbs}g</span>
                      <span className="text-fat-ink">F {openTotals.fat}g</span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <Button
              variant={myDietIds.includes(open.id) ? 'outline' : 'primary'}
              className="w-full"
              onClick={() => toggleDiet(open.id)}
            >
              {myDietIds.includes(open.id) ? (
                <>
                  <Check size={16} /> In My Diets — tap to remove
                </>
              ) : (
                <>
                  <Plus size={16} /> Add to My Diet
                </>
              )}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
