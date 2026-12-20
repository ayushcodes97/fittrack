/** Keep numeric text inputs free of leading zeroes and non-numeric characters. */
export function sanitizeNumericInput(raw: string, decimals = 0): string {
  let cleaned = raw.replace(decimals > 0 ? /[^\d.]/g : /\D/g, '')
  if (decimals > 0) {
    const [whole = '', ...rest] = cleaned.split('.')
    const fraction = rest.join('').slice(0, decimals)
    cleaned = rest.length > 0 ? `${whole}.${fraction}` : whole
  }
  cleaned = cleaned.replace(/^0+(?=\d)/, '')
  if (cleaned.startsWith('.')) cleaned = `0${cleaned}`
  return cleaned
}

export function clampNumber(value: number, min: number, max: number, decimals = 0): number {
  if (!Number.isFinite(value)) return min
  const clamped = Math.min(max, Math.max(min, value))
  if (decimals === 0) return Math.round(clamped)
  const factor = 10 ** decimals
  return Math.round(clamped * factor) / factor
}
