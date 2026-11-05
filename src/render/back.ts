import { questionMarks } from '../core/pattern.ts'
import type { Palette } from '../core/theme.ts'
import { drawQuestionMarks, fitFontSize, TITLE_FONT } from './canvas.ts'

const TITLE_LINES = ['Qui', 'est-ce ?'] as const

const drawTitleLine = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  palette: Palette,
): void => {
  context.font = `700 ${size}px ${TITLE_FONT}`
  context.lineJoin = 'round'
  context.lineWidth = size * 0.16
  context.strokeStyle = palette.dark
  context.shadowColor = 'rgba(0, 0, 0, 0.3)'
  context.shadowBlur = size * 0.08
  context.shadowOffsetY = size * 0.05
  context.strokeText(text, x, y)
  context.shadowColor = 'transparent'
  context.fillStyle = '#ffffff'
  context.fillText(text, x, y)
}

export const drawBack = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: Palette,
): void => {
  context.fillStyle = palette.main
  context.fillRect(0, 0, width, height)

  const glow = context.createRadialGradient(
    width / 2,
    height / 2,
    0,
    width / 2,
    height / 2,
    height * 0.6,
  )
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.16)')
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, width, height)

  drawQuestionMarks(
    context,
    questionMarks(width, height, width * 0.19, 42),
    'rgba(255, 255, 255, 0.13)',
  )

  context.save()
  context.translate(width / 2, height / 2)
  context.rotate(-0.1)
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  const font = (size: number) => `700 ${size}px ${TITLE_FONT}`
  const secondSize = fitFontSize(context, TITLE_LINES[1], font, width * 0.3, width * 0.78)
  const firstSize = secondSize * 1.2
  drawTitleLine(context, TITLE_LINES[0], 0, -firstSize * 0.5, firstSize, palette)
  drawTitleLine(context, TITLE_LINES[1], 0, secondSize * 0.55, secondSize, palette)
  context.restore()
}
