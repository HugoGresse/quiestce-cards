export interface Crop {
  zoom: number
  offsetX: number
  offsetY: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export const DEFAULT_CROP: Crop = { zoom: 1, offsetX: 0, offsetY: 0 }

export const MAX_ZOOM = 3

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

export const normalizeCrop = (crop: Crop): Crop => ({
  zoom: clamp(crop.zoom, 1, MAX_ZOOM),
  offsetX: clamp(crop.offsetX, -1, 1),
  offsetY: clamp(crop.offsetY, -1, 1),
})

export const coverSourceRect = (
  imageWidth: number,
  imageHeight: number,
  targetAspect: number,
  crop: Crop,
): Rect => {
  const { zoom, offsetX, offsetY } = normalizeCrop(crop)
  let width = imageWidth
  let height = imageWidth / targetAspect
  if (height > imageHeight) {
    height = imageHeight
    width = imageHeight * targetAspect
  }
  width /= zoom
  height /= zoom
  const centerX = imageWidth / 2 + offsetX * ((imageWidth - width) / 2)
  const centerY = imageHeight / 2 + offsetY * ((imageHeight - height) / 2)
  return { x: centerX - width / 2, y: centerY - height / 2, width, height }
}

export interface PanInput {
  imageWidth: number
  imageHeight: number
  targetAspect: number
  displayWidth: number
  deltaX: number
  deltaY: number
}

export const panCropByPixels = (crop: Crop, input: PanInput): Crop => {
  const source = coverSourceRect(input.imageWidth, input.imageHeight, input.targetAspect, crop)
  const sourcePerDisplayPixel = source.width / input.displayWidth
  const slackX = (input.imageWidth - source.width) / 2
  const slackY = (input.imageHeight - source.height) / 2
  return normalizeCrop({
    ...crop,
    offsetX: slackX > 0 ? crop.offsetX - (input.deltaX * sourcePerDisplayPixel) / slackX : 0,
    offsetY: slackY > 0 ? crop.offsetY - (input.deltaY * sourcePerDisplayPixel) / slackY : 0,
  })
}
