import { useEffect, useRef, useState } from 'react'
import type { IScannerControls } from '@zxing/browser'
import type { DecodeHintType } from '@zxing/library'
import { Camera, Check, Loader2, Plus, ScanBarcode, Search } from 'lucide-react'
import { Button, Card, Input, PageHeader } from '../components/ui'
import { NutritionNotice, ScanLabels, ScanMacroGrid, ServingEditor } from '../components/ScanMeta'
import { useApp, uid } from '../store/AppContext'
import { MEAL_TYPES, type MealType, type ScanFoodResult } from '../types'
import { fmtNum } from '../utils/nutrition'
import { todayISO } from '../utils/date'
import { lookupBarcode, parsePositiveInput, scalePer100g, verifiedScaledMacros } from '../utils/scanFood'

function cameraErrorMessage(e: unknown): string {
  const name =
    e && typeof e === 'object' && 'name' in e && typeof (e as { name?: unknown }).name === 'string'
      ? (e as { name: string }).name
      : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'Camera permission was denied. Allow camera access in your browser settings, or enter the barcode number below.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'No usable camera was found on this device. Enter the barcode number below.'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'The camera is busy or unavailable. Close other camera apps and try again, or enter the barcode number below.'
  }
  return 'Could not start the camera. Check camera permissions, or enter the barcode number below.'
}

export default function Barcode() {
  const { addMealEntry, addCustomFood } = useApp()
  const [barcode, setBarcode] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [result, setResult] = useState<ScanFoodResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [meal, setMeal] = useState<MealType>('lunch')
  const [added, setAdded] = useState(false)
  const [saved, setSaved] = useState(false)
  const [quantityInput, setQuantityInput] = useState('1')
  const [servingGramsInput, setServingGramsInput] = useState('')

  // Camera state
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const startIdRef = useRef(0)
  const lookupIdRef = useRef(0)
  const [starting, setStarting] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)

  const quantity = parsePositiveInput(quantityInput)
  const servingGrams = parsePositiveInput(servingGramsInput)
  const inputsValid = quantity !== null && servingGrams !== null
  const macros = result && inputsValid ? verifiedScaledMacros(result.per100g, quantity, servingGrams) : null
  const canLog = Boolean(result?.nutritionAvailable && inputsValid)

  const releaseVideo = () => {
    const video = videoRef.current
    if (!video) return
    try {
      video.pause()
    } catch {
      // ignore
    }
    const stream = video.srcObject as MediaStream | null
    if (stream) stream.getTracks().forEach((track) => track.stop())
    video.srcObject = null
  }

  const stopCamera = () => {
    // bump token so an in-flight startCamera()/decode setup is ignored
    startIdRef.current++
    const controls = controlsRef.current
    controlsRef.current = null
    try {
      controls?.stop()
    } catch {
      // ignore
    }
    releaseVideo()
    setStarting(false)
    setCameraOn(false)
  }

  const runLookup = async (rawCode: string) => {
    stopCamera()
    const code = rawCode.replace(/\D/g, '')
    const lookupId = ++lookupIdRef.current
    setError(null)
    setResult(null)
    setAdded(false)
    setSaved(false)
    setQuantityInput('1')
    setServingGramsInput('')
    if (!/^\d{6,14}$/.test(code)) {
      setLookingUp(false)
      setError('Enter a valid barcode (6–14 digits).')
      return
    }
    setBarcode(code)
    setLookingUp(true)
    try {
      const res = await lookupBarcode(code)
      if (lookupIdRef.current !== lookupId) return
      setResult(res)
      setQuantityInput('1')
      setServingGramsInput(String(Math.round(res.servingGrams) || 100))
    } catch (e) {
      if (lookupIdRef.current !== lookupId) return
      setError(e instanceof Error ? e.message : 'Barcode lookup failed. Please try again.')
    } finally {
      if (lookupIdRef.current === lookupId) setLookingUp(false)
    }
  }

  const startCamera = async () => {
    if (starting) return
    setCameraError(null)
    stopCamera()
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not available here. Enter the barcode number below instead.')
      return
    }
    const startId = ++startIdRef.current
    setStarting(true)
    try {
      const [{ BrowserMultiFormatReader, BarcodeFormat }, { DecodeHintType: Hint }] = await Promise.all([
        import('@zxing/browser'),
        import('@zxing/library'),
      ])
      if (startIdRef.current !== startId) return

      const hints = new Map<DecodeHintType, unknown>()
      hints.set(Hint.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
        BarcodeFormat.ITF,
      ])
      hints.set(Hint.TRY_HARDER, true)

      const reader = new BrowserMultiFormatReader(hints, {
        delayBetweenScanAttempts: 150,
        delayBetweenScanSuccess: 700,
        tryPlayVideoTimeout: 8000,
      })

      const controls = await reader.decodeFromConstraints(
        {
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        videoRef.current ?? undefined,
        (decoded, _decodeError, callbackControls) => {
          if (!decoded || startIdRef.current !== startId) return
          const code = decoded.getText().replace(/\D/g, '')
          if (code.length < 6) return
          callbackControls.stop()
          controlsRef.current = null
          releaseVideo()
          setStarting(false)
          setCameraOn(false)
          setBarcode(code)
          void runLookup(code)
        },
      )

      // Stopped/replaced while the camera was starting — release the stream we just got.
      if (startIdRef.current !== startId) {
        try {
          controls.stop()
        } catch {
          // ignore
        }
        releaseVideo()
        return
      }
      controlsRef.current = controls
      setCameraOn(true)
    } catch (e) {
      if (startIdRef.current !== startId) return
      controlsRef.current = null
      releaseVideo()
      setCameraOn(false)
      setCameraError(cameraErrorMessage(e))
    } finally {
      if (startIdRef.current === startId) setStarting(false)
    }
  }

  useEffect(
    () => () => {
      startIdRef.current++
      lookupIdRef.current++
      const controls = controlsRef.current
      controlsRef.current = null
      try {
        controls?.stop()
      } catch {
        // ignore
      }
      releaseVideo()
    },
    [],
  )

  const logBarcode = () => {
    if (!result || !result.nutritionAvailable || quantity === null || servingGrams === null) return
    const serving = Math.round(servingGrams * 10) / 10
    const perServing = scalePer100g(result.per100g, serving)
    const id = `barcode-${uid()}`
    addCustomFood({
      id,
      name: result.brand ? `${result.brand} ${result.name}` : result.name,
      category: 'Barcode',
      servingLabel: `1 serving (${fmtNum(serving, 1)} g)`,
      servingGrams: serving,
      calories: Math.round(perServing.calories ?? 0),
      protein: perServing.protein ?? 0,
      carbs: perServing.carbs ?? 0,
      fat: perServing.fat ?? 0,
    })
    addMealEntry(todayISO(), meal, id, quantity)
    setAdded(true)
  }

  const saveBarcode = () => {
    if (!result || !result.nutritionAvailable) return
    const { calories, protein, carbs, fat } = result.per100g
    if (calories === null || protein === null || carbs === null || fat === null) return
    addCustomFood({
      id: `barcode-${uid()}`,
      name: result.brand ? `${result.brand} ${result.name}` : result.name,
      category: 'Barcode',
      servingLabel: '100 g',
      servingGrams: 100,
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    })
    setSaved(true)
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Barcode Scanner" />

      <Card>
        {/* Camera preview (always mounted so the camera stream can attach) */}
        <div
          className={`relative mb-4 overflow-hidden rounded-2xl bg-black ${
            cameraOn || starting ? 'block' : 'hidden'
          }`}
        >
          <video ref={videoRef} className="h-56 w-full object-cover sm:h-64" muted playsInline />
          {cameraOn && (
            <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
          )}
          {cameraOn && (
            <p className="absolute inset-x-0 bottom-3 text-center text-[11px] font-semibold text-white drop-shadow">
              Point the camera at the barcode
            </p>
          )}
        </div>

        {!cameraOn && !starting && (
          <div className="relative isolate mb-4 flex min-h-[200px] flex-col justify-end overflow-hidden rounded-2xl border border-border bg-black p-5 sm:min-h-[220px] sm:p-6">
            <img
              src="/images/scan/barcode-scan.jpg"
              alt=""
              loading="eager"
              decoding="async"
              className="absolute inset-0 -z-20 h-full w-full object-cover object-[42%_45%] sm:object-[60%_42%]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/55 to-black/15 sm:hidden"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-black/95 via-black/70 to-black/10 sm:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-5 top-5 h-16 w-16 opacity-90 sm:right-12 sm:top-1/2 sm:h-20 sm:w-20 sm:-translate-y-1/2"
            >
              <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-white/90" />
              <span className="absolute right-0 top-0 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-white/90" />
              <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-white/90" />
              <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-white/90" />
              <span className="animate-pulse absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-emerald-300 shadow-[0_0_14px_2px_rgba(52,211,153,0.85)]" />
            </div>
            <div className="relative max-w-md">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white ring-1 ring-white/25">
                <ScanBarcode size={13} /> Barcode scanner
              </span>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">Scan a barcode</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/80 sm:text-sm">
                Point your camera at a packaged food barcode for instant nutrition facts.
              </p>
            </div>
          </div>
        )}

        <div className={`grid gap-2 ${cameraOn ? 'sm:grid-cols-2' : ''}`}>
          <Button
            type="button"
            className="w-full"
            onClick={() => void startCamera()}
            disabled={starting || cameraOn}
          >
            {starting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Starting camera…
              </>
            ) : (
              <>
                <Camera size={16} /> Scan with camera
              </>
            )}
          </Button>
          {cameraOn && (
            <Button type="button" variant="outline" className="w-full" onClick={stopCamera}>
              Stop camera
            </Button>
          )}
        </div>

        {cameraError && (
          <p className="mt-3 rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
            {cameraError}
          </p>
        )}

        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            if (!lookingUp) void runLookup(barcode)
          }}
        >
          <div className="min-w-0 flex-1">
            <Input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value.replace(/\D/g, '').slice(0, 14))}
              placeholder="Enter barcode number (6–14 digits)"
              inputMode="numeric"
              autoComplete="off"
              aria-label="Barcode number"
            />
          </div>
          <Button type="submit" disabled={lookingUp || barcode.trim().length < 6}>
            {lookingUp ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Looking up…
              </>
            ) : (
              <>
                <Search size={16} /> Look up
              </>
            )}
          </Button>
        </form>

        {!result && !lookingUp && !error && !cameraError && (
          <p className="mt-3 text-center text-xs text-muted">
            Scan or enter a barcode.
          </p>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-danger/30 bg-danger/5 px-3 py-2.5">
            <p className="text-sm font-medium text-danger">{error}</p>
          </div>
        )}
      </Card>

      {result && (
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-text">{result.name}</h2>
              <p className="mt-0.5 text-xs text-muted">
                {result.brand ? `${result.brand} · ` : ''}Barcode {result.barcode ?? barcode}
              </p>
              <ScanLabels result={result} className="mt-1.5" />
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Search size={20} />
            </div>
          </div>

          <NutritionNotice result={result} />

          <ServingEditor
            quantity={quantityInput}
            servingGrams={servingGramsInput}
            onQuantityChange={setQuantityInput}
            onServingGramsChange={setServingGramsInput}
            servingHint={`Serving: ${result.servingLabel}`}
          />

          {macros && (
            <ScanMacroGrid
              macros={macros}
              caption={
                inputsValid
                  ? `${fmtNum(quantity ?? 0, 2)} × ${fmtNum(servingGrams ?? 0, 1)} g = ${fmtNum(macros.totalGrams, 1)} g total`
                  : undefined
              }
            />
          )}
          {!inputsValid && (
            <p className="mt-2 text-xs font-medium text-danger">Enter a quantity and serving size greater than 0.</p>
          )}

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Add to</p>
            <div className="grid grid-cols-4 gap-2">
              {MEAL_TYPES.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMeal(m.key)}
                  className={`press cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-semibold transition-all ${
                    meal === m.key
                      ? 'border-accent bg-accent-dim text-accent'
                      : 'border-border bg-tile text-muted hover:text-text'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button onClick={logBarcode} disabled={!canLog || added}>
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
            <Button variant="outline" onClick={saveBarcode} disabled={!result.nutritionAvailable || saved}>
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
    </div>
  )
}
