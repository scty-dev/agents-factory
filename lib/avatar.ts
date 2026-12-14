'use client'

/** Crop square and compress an image file to a data URL for localStorage. */
export async function compressAvatar(file: File, size = 160): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const min = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - min) / 2
  const sy = (bitmap.height - min) / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, sx, sy, min, min, 0, 0, size, size)
  return canvas.toDataURL('image/jpeg', 0.82)
}
