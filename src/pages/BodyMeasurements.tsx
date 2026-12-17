import { useMemo, useState } from 'react'
import { Ruler, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useApp } from '../store/AppContext'
import { fmtDateLabel, todayISO } from '../utils/date'
import { fmtNum } from '../utils/nutrition'
import { tapSoft } from '../utils/haptics'
import { axisTick, chartTooltipStyle, gridStroke } from '../components/chartTheme'
import { Button, Card, PageHeader, StatCard } from '../components/ui'
import type { BodyMeasurement } from '../types'

const FIELDS = [
  { key: 'chestCm', label: 'Chest', color: 'var(--color-accent)' },
  { key: 'waistCm', label: 'Waist', color: 'var(--color-protein)' },
  { key: 'hipsCm', label: 'Hips', color: 'var(--color-carbs)' },
  { key: 'bicepsCm', label: 'Biceps', color: 'var(--color-fat)' },
  { key: 'thighsCm', label: 'Thighs', color: 'var(--color-water)' },
] as const

type FieldKey = (typeof FIELDS)[number]['key']

const inputCls =
  'h-10 w-full rounded-xl border border-border bg-tile px-3 text-sm text-text outline-none transition-colors focus:border-accent/60'

export default function BodyMeasurements() {
  const { measurements, addMeasurement, deleteMeasurement } = useApp()
  const [form, setForm] = useState<Record<FieldKey, string>>({
    chestCm: '',
    waistCm: '',
    hipsCm: '',
    bicepsCm: '',
    thighsCm: '',
  })

  const sorted = useMemo(
    () => [...measurements].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
    [measurements],
  )
  const latest: BodyMeasurement | undefined = sorted[sorted.length - 1]
  const previous: BodyMeasurement | undefined = sorted[sorted.length - 2]

  const hasInput = FIELDS.some((f) => Number(form[f.key]) > 0)

  const save = () => {
    if (!hasInput) return
    tapSoft()
    const entry: Omit<BodyMeasurement, 'id'> = { date: todayISO() }
    for (const f of FIELDS) {
      const v = Number(form[f.key])
      if (Number.isFinite(v) && v > 0) entry[f.key] = Math.round(v * 10) / 10
    }
    addMeasurement(entry)
    setForm({ chestCm: '', waistCm: '', hipsCm: '', bicepsCm: '', thighsCm: '' })
  }

  const chartData = sorted.map((m) => ({
    label: fmtDateLabel(m.date),
    ...Object.fromEntries(FIELDS.map((f) => [f.key, m[f.key] ?? null])),
  }))

  // Only show chart lines for measurements that have at least one value
  const activeFields = FIELDS.filter((f) => sorted.some((m) => (m[f.key] ?? 0) > 0))

  const history = [...sorted].reverse()

  return (
    <div>
      <PageHeader
        title="Body Measurements"
        subtitle="Track your body transformation over time"
      />

      {/* Log form */}
      <Card className="mb-5">
        <h2 className="mb-4 font-bold text-text">Log Today&apos;s Measurements</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {FIELDS.map((f) => (
            <div key={f.key} className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted" htmlFor={`m-${f.key}`}>
                {f.label} (cm)
              </label>
              <input
                id={`m-${f.key}`}
                type="number"
                inputMode="decimal"
                min={0}
                step="0.1"
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                placeholder="cm"
                className={inputCls}
              />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={save} disabled={!hasInput}>
            Save measurement
          </Button>
        </div>
      </Card>

      {/* Latest snapshot */}
      {latest && (
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {FIELDS.map((f) => {
            const value = latest[f.key]
            const prevValue = previous?.[f.key]
            const diff = value != null && prevValue != null ? value - prevValue : 0
            const sub =
              value == null
                ? `Not logged ${fmtDateLabel(latest.date)}`
                : diff === 0
                  ? `No change · ${fmtDateLabel(latest.date)}`
                  : `${diff < 0 ? '−' : '+'}${fmtNum(Math.abs(diff), 1)} cm since last`
            return (
              <StatCard
                key={f.key}
                icon={
                  value == null ? (
                    <Ruler size={20} />
                  ) : diff < 0 ? (
                    <TrendingDown size={20} />
                  ) : diff > 0 ? (
                    <TrendingUp size={20} />
                  ) : (
                    <Ruler size={20} />
                  )
                }
                label={f.label}
                value={value != null ? `${fmtNum(value, 1)} cm` : '—'}
                sub={sub}
              />
            )
          })}
        </div>
      )}

      {/* Trend chart */}
      <Card className="mb-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-text">Measurement Trend</h3>
            <p className="text-xs text-muted">
              All measurements in cm — hover a point to see exact values
            </p>
          </div>
          <span className="text-xs text-muted">
            {sorted.length} {sorted.length === 1 ? 'record' : 'records'}
          </span>
        </div>
        {chartData.length === 0 || activeFields.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-muted">
            No measurements logged yet. Add your first entry above to see the trend.
          </div>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  domain={['dataMin - 2', 'dataMax + 2']}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value, name) => {
                    const field = FIELDS.find((f) => f.key === name)
                    return value == null ? ['—', field?.label ?? name] : [`${fmtNum(Number(value), 1)} cm`, field?.label ?? name]
                  }}
                />
                {activeFields.map((f) => (
                  <Line
                    key={f.key}
                    type="monotone"
                    dataKey={f.key}
                    name={f.key}
                    stroke={f.color}
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: f.color, strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        {activeFields.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
            {activeFields.map((f) => (
              <span key={f.key} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                {f.label}
              </span>
            ))}
          </div>
        )}
      </Card>

      {/* History */}
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-text">History</h3>
          <span className="text-xs text-muted">
            {measurements.length} {measurements.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        {history.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No measurements logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                  <th className="pb-3 pr-4 font-semibold">Date</th>
                  {FIELDS.map((f) => (
                    <th key={f.key} className="pb-3 pr-4 font-semibold">
                      {f.label}
                    </th>
                  ))}
                  <th className="pb-3 font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {history.map((m) => (
                  <tr key={m.id} className="group hover:bg-tile/60">
                    <td className="whitespace-nowrap py-3 pr-4 text-xs text-muted">
                      {fmtDateLabel(m.date)}
                    </td>
                    {FIELDS.map((f) => (
                      <td key={f.key} className="py-3 pr-4 font-semibold text-text">
                        {m[f.key] != null ? `${fmtNum(m[f.key]!, 1)} cm` : '—'}
                      </td>
                    ))}
                    <td className="py-3 text-right">
                      <button
                        onClick={() => {
                          tapSoft()
                          deleteMeasurement(m.id)
                        }}
                        aria-label={`Delete measurement from ${m.date}`}
                        className="press inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
