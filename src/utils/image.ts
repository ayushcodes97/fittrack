/**
 * Client-side image helpers for user-picked photos (e.g. the profile avatar).
 *
 * Photos are downscaled and cropped to a small square JPEG data URL so they
 * stay lightweight enough to persist in localStorage.
 */

/** Maximum stored avatar edge in pixels — keeps the saved data URL small. */
export const AVATAR_MAX_EDGE = 256

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that photo. Please try another one.'))
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '')
      if (!dataUrl.startsWith('data:image/')) {
        reject(new Error('That file is not an image. Please choose a photo (JPG or PNG).'))
        return
      }
      resolve(dataUrl)
    }
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode that photo.'))
    img.src = src
  })
}

/**
 * Read a picked image and return a centre-cropped square JPEG data URL.
 * Rejects with a user-friendly message for non-images or unreadable files.
 */
export async function readAvatarFile(file: File, maxEdge: number = AVATAR_MAX_EDGE): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not an image. Please choose a photo (JPG or PNG).')
  }
  const dataUrl = await readFileAsDataUrl(file)
  const img = await loadImage(dataUrl)
  const width = img.naturalWidth || img.width
  const height = img.naturalHeight || img.height
  if (!width || !height) throw new Error('Could not decode that photo.')
  const side = Math.min(width, height)
  const sx = (width - side) / 2
  const sy = (height - side) / 2
  const edge = Math.max(1, Math.min(maxEdge, side))
  const canvas = document.createElement('canvas')
  canvas.width = edge
  canvas.height = edge
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not prepare that photo.')
  // JPEG has no alpha channel — flatten transparent pixels onto white.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, edge, edge)
  ctx.drawImage(img, sx, sy, side, side, 0, 0, edge, edge)
  return canvas.toDataURL('image/jpeg', 0.85)
}
