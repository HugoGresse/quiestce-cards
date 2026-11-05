import { type Crop, coverSourceRect } from '../core/crop.ts'
import { displayName, splitName } from '../core/names.ts'
import { questionMarks } from '../core/pattern.ts'
import type { Palette } from '../core/theme.ts'
import { drawQuestionMarks, fitFontSize, NAME_FONT } from './canvas.ts'

export interface FrontContent {
  name: string
  photo: ImageBitmap | null
  crop: Crop
  palette: Palette
}

export interface FrontGeometry {
  border: number
  panel: { x: number; y: number; width: number; height: number; radius: number }
  photoHeight: number
  bandHeight: number
}

export const frontGeometry = (width: number, height: number): FrontGeometry => {
  const border = width * 0.057
  const panelWidth = width - 2 * border
  const panelHeight = height - 2 * border
  const bandHeight = panelHeight * 0.21
  return {
    border,
    panel: { x: border, y: border, width: panelWidth, height: panelHeight, radius: width * 0.05 },
    photoHeight: panelHeight - bandHeight,
    bandHeight,
  }
}

const drawPlaceholder = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void => {
  const gradient = context.createRadialGradient(
    x + width / 2,
    y + height * 0.4,
    0,
    x + width / 2,
    y + height * 0.4,
    width,
  )
  gradient.addColorStop(0, '#f2f7ff')
  gradient.addColorStop(1, '#b9d3f5')
  context.fillStyle = gradient
  context.fillRect(x, y, width, height)
  context.fillStyle = 'rgba(70, 110, 170, 0.35)'
  context.beginPath()
  context.ellipse(x + width / 2, y + height * 0.42, width * 0.18, width * 0.22, 0, 0, Math.PI * 2)
  context.fill()
  context.beginPath()
  context.ellipse(x + width / 2, y + height * 1.05, width * 0.42, height * 0.38, 0, 0, Math.PI * 2)
  context.fill()
}

export const drawFront = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  content: FrontContent,
): void => {
  const { panel, photoHeight, bandHeight } = frontGeometry(width, height)
  context.fillStyle = content.palette.main
  context.fillRect(0, 0, width, height)

  context.save()
  context.beginPath()
  context.roundRect(panel.x, panel.y, panel.width, panel.height, panel.radius)
  context.clip()
  context.fillStyle = '#ffffff'
  context.fillRect(panel.x, panel.y, panel.width, panel.height)

  if (content.photo) {
    const source = coverSourceRect(
      content.photo.width,
      content.photo.height,
      panel.width / photoHeight,
      content.crop,
    )
    context.imageSmoothingQuality = 'high'
    context.drawImage(
      content.photo,
      source.x,
      source.y,
      source.width,
      source.height,
      panel.x,
      panel.y,
      panel.width,
      photoHeight,
    )
  } else {
    drawPlaceholder(context, panel.x, panel.y, panel.width, photoHeight)
  }

  const bandTop = panel.y + photoHeight
  context.beginPath()
  context.rect(panel.x, bandTop, panel.width, bandHeight)
  context.clip()
  context.fillStyle = '#ffffff'
  context.fillRect(panel.x, bandTop, panel.width, bandHeight)
  context.translate(panel.x, bandTop)
  drawQuestionMarks(
    context,
    questionMarks(panel.width, bandHeight, bandHeight * 0.5, 7),
    'rgba(110, 140, 190, 0.13)',
  )
  context.restore()

  const label = displayName(content.name)
  if (!label) return
  const font = (size: number) => `800 ${size}px ${NAME_FONT}`
  const maxWidth = panel.width * 0.88
  const singleMax = bandHeight * 0.52
  const singleSize = fitFontSize(context, label, font, singleMax, maxWidth)
  const lines = singleSize < singleMax * 0.62 ? splitName(label) : null
  context.fillStyle = content.palette.main
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  const centerY = bandTop + bandHeight * 0.53
  if (!lines) {
    context.font = font(singleSize)
    context.fillText(label, width / 2, centerY)
    return
  }
  const size = Math.min(
    ...lines.map((line) => fitFontSize(context, line, font, bandHeight * 0.38, maxWidth)),
  )
  context.font = font(size)
  context.fillText(lines[0], width / 2, centerY - size * 0.55)
  context.fillText(lines[1], width / 2, centerY + size * 0.55)
}
