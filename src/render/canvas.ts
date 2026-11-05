import '@fontsource/fredoka/700.css'
import '@fontsource/inter/800.css'
import type { QuestionMark } from '../core/pattern.ts'

export const TITLE_FONT = 'Fredoka'
export const NAME_FONT = 'Inter'

let fontsReady: Promise<void> | null = null

export const ensureFonts = (): Promise<void> => {
  fontsReady ??= Promise.all([
    document.fonts.load(`700 32px ${TITLE_FONT}`, 'Qui est-ce ?'),
    document.fonts.load(`800 32px ${NAME_FONT}`, 'ÉÈÀÇ'),
  ]).then(() => undefined)
  return fontsReady
}

export type Draw = (context: CanvasRenderingContext2D, width: number, height: number) => void

export const drawOnCanvas = (
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  draw: Draw,
  rotated = false,
): void => {
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D unavailable')
  context.save()
  if (rotated) {
    context.translate(width, height)
    context.rotate(Math.PI)
  }
  draw(context, width, height)
  context.restore()
}

export const renderToJpeg = (
  width: number,
  height: number,
  draw: Draw,
  rotated = false,
): string => {
  const canvas = document.createElement('canvas')
  drawOnCanvas(canvas, width, height, draw, rotated)
  return canvas.toDataURL('image/jpeg', 0.92)
}

export const drawQuestionMarks = (
  context: CanvasRenderingContext2D,
  marks: readonly QuestionMark[],
  color: string,
): void => {
  context.save()
  context.fillStyle = color
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  for (const mark of marks) {
    context.save()
    context.translate(mark.x, mark.y)
    context.rotate(mark.rotation)
    context.font = `700 ${mark.size}px ${TITLE_FONT}`
    context.fillText(mark.glyph, 0, 0)
    context.restore()
  }
  context.restore()
}

export const fitFontSize = (
  context: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  maxSize: number,
  maxWidth: number,
): number => {
  let size = maxSize
  context.font = font(size)
  const measured = context.measureText(text).width
  if (measured > maxWidth) size = Math.floor(size * (maxWidth / measured))
  return Math.max(4, size)
}
