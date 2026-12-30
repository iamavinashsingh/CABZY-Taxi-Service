const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const MAX_RAW_BYTES = 8 * 1024 * 1024 // 8 MB raw file before resizing

/**
 * Reads an image file selected by the user, center-crops it to a square,
 * resizes it to 360x360, and returns a compact JPEG data URL (~20-50 KB).
 */
export function processAvatarFile(file, targetSize = 360, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image selected.'))
      return
    }
    if (!ACCEPTED_TYPES.has(file.type)) {
      reject(new Error('Please select a JPEG, PNG, or WebP image.'))
      return
    }
    if (file.size > MAX_RAW_BYTES) {
      reject(new Error('Please choose an image smaller than 8 MB.'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Selected file is not a valid image.'))
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          canvas.width = targetSize
          canvas.height = targetSize
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Canvas is unavailable in this browser.'))
            return
          }

          const minSide = Math.min(img.width, img.height)
          const sx = Math.max(0, (img.width - minSide) / 2)
          const sy = Math.max(0, (img.height - minSide) / 2)

          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, targetSize, targetSize)
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize)

          const dataUrl = canvas.toDataURL('image/jpeg', quality)
          resolve(dataUrl)
        } catch {
          reject(new Error('Could not process this image.'))
        }
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Preserves aspect ratio for KYC document scans (DL, RC, Insurance, PUC, Permit),
 * resizing the longest side to maxEdge and exporting compact JPEG data URL.
 */
export function processDocumentFile(file, maxEdge = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image selected.'))
      return
    }
    if (!ACCEPTED_TYPES.has(file.type)) {
      reject(new Error('Please select a JPEG, PNG, or WebP image.'))
      return
    }
    if (file.size > MAX_RAW_BYTES) {
      reject(new Error('Please choose an image smaller than 8 MB.'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Selected file is not a valid image.'))
      img.onload = () => {
        try {
          const longest = Math.max(img.width, img.height, 1)
          const scale = longest > maxEdge ? maxEdge / longest : 1
          const width = Math.max(1, Math.round(img.width * scale))
          const height = Math.max(1, Math.round(img.height * scale))

          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Canvas is unavailable in this browser.'))
            return
          }
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, width, height)
          ctx.drawImage(img, 0, 0, width, height)
          resolve(canvas.toDataURL('image/jpeg', quality))
        } catch {
          reject(new Error('Could not process this document image.'))
        }
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}
