import { uniformizeImage } from '../ai/openrouter.ts'
import { runWithConcurrency } from '../core/concurrency.ts'
import { DEFAULT_CROP } from '../core/crop.ts'
import { PHOTO_ASPECT_RATIO } from '../core/theme.ts'
import type { Store } from './store.ts'

const MAX_INPUT_SIDE = 1024
const CONCURRENCY = 3

export interface UniformizeConfig {
  apiKey: string
  model: string
  outputModalities: readonly string[]
  prompt: string
}

const bitmapToDataUrl = (bitmap: ImageBitmap): string => {
  const scale = Math.min(1, MAX_INPUT_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D unavailable')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.9)
}

export const uniformizeCard = async (
  store: Store,
  id: string,
  config: UniformizeConfig,
): Promise<void> => {
  const card = store.find(id)
  if (!card || card.aiStatus === 'pending') return
  store.update(id, { aiStatus: 'pending', aiError: null })
  try {
    const dataUrl = await uniformizeImage({
      ...config,
      imageDataUrl: bitmapToDataUrl(card.original),
      aspectRatio: PHOTO_ASPECT_RATIO,
    })
    const blob = await (await fetch(dataUrl)).blob()
    const bitmap = await createImageBitmap(blob)
    store.update(id, {
      aiBlob: blob,
      ai: bitmap,
      useAi: true,
      crop: DEFAULT_CROP,
      aiStatus: 'idle',
    })
    console.info('uniformize.done', { id, model: config.model })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.warn('uniformize.failed', { id, message })
    store.update(id, { aiStatus: 'error', aiError: message })
  }
}

export const uniformizeAll = async (
  store: Store,
  ids: readonly string[],
  config: UniformizeConfig,
  onProgress: (done: number, total: number) => void,
): Promise<void> => {
  let done = 0
  onProgress(0, ids.length)
  await runWithConcurrency(ids, CONCURRENCY, async (id) => {
    await uniformizeCard(store, id, config)
    onProgress(++done, ids.length)
  })
}
