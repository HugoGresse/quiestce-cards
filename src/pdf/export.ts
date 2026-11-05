import { jsPDF } from 'jspdf'
import type { Crop } from '../core/crop.ts'
import {
  A4,
  cellPosition,
  computeGrid,
  cropMarks,
  cutLines,
  type DuplexFlip,
  type GridLayout,
  type Line,
  type PageSpec,
  paginate,
} from '../core/layout.ts'
import { type CardFormat, mmToPx, type Palette } from '../core/theme.ts'
import { drawBack } from '../render/back.ts'
import { ensureFonts, renderToJpeg } from '../render/canvas.ts'
import { drawFront } from '../render/front.ts'

export interface PrintableCard {
  id: string
  name: string
  photo: ImageBitmap | null
  crop: Crop
}

export interface ExportOptions {
  format: CardFormat
  palette: Palette
  flip: DuplexFlip
  showCutLines: boolean
  page?: PageSpec
}

const drawLines = (doc: jsPDF, lines: readonly Line[], color: string, width: number): void => {
  doc.setDrawColor(color)
  doc.setLineWidth(width)
  for (const line of lines) doc.line(line.x1, line.y1, line.x2, line.y2)
}

const fillBleed = (
  doc: jsPDF,
  grid: GridLayout,
  page: PageSpec,
  positions: readonly { x: number; y: number }[],
  color: string,
): void => {
  doc.setFillColor(color)
  for (const { x, y } of positions) {
    doc.rect(
      x - page.bleedMm,
      y - page.bleedMm,
      grid.cardWidth + 2 * page.bleedMm,
      grid.cardHeight + 2 * page.bleedMm,
      'F',
    )
  }
}

const yieldToBrowser = () => new Promise((resolve) => setTimeout(resolve, 0))

export const buildPdf = async (
  cards: readonly PrintableCard[],
  options: ExportOptions,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> => {
  await ensureFonts()
  const page = options.page ?? A4
  const grid = computeGrid(page, options.format)
  const widthPx = mmToPx(options.format.widthMm)
  const heightPx = mmToPx(options.format.heightMm)
  const doc = new jsPDF({ unit: 'mm', format: [page.widthMm, page.heightMm], compress: true })
  doc.setProperties({ title: `Qui est-ce ? — ${options.format.label} — ${options.palette.label}` })

  const backImage = renderToJpeg(
    widthPx,
    heightPx,
    (context, width, height) => drawBack(context, width, height, options.palette),
    options.flip === 'short',
  )

  const pages = paginate(cards, grid.perPage)
  let done = 0
  for (const [pageIndex, pageCards] of pages.entries()) {
    if (pageIndex > 0) doc.addPage()
    const fronts = pageCards.map((_, index) => cellPosition(grid, page, index, 'front', 'long'))
    fillBleed(doc, grid, page, fronts, options.palette.main)
    for (const [index, card] of pageCards.entries()) {
      const position = fronts[index]
      if (!position) continue
      const image = renderToJpeg(widthPx, heightPx, (context, width, height) =>
        drawFront(context, width, height, { ...card, palette: options.palette }),
      )
      doc.addImage(image, 'JPEG', position.x, position.y, grid.cardWidth, grid.cardHeight)
      onProgress?.(++done, cards.length)
      await yieldToBrowser()
    }
    if (options.showCutLines)
      drawLines(doc, cutLines(grid, pageCards.length), options.palette.dark, 0.08)
    drawLines(doc, cropMarks(grid, page, pageCards.length), '#000000', 0.15)

    doc.addPage()
    const backs = pageCards.map((_, index) => cellPosition(grid, page, index, 'back', options.flip))
    fillBleed(doc, grid, page, backs, options.palette.main)
    for (const position of backs) {
      doc.addImage(
        backImage,
        'JPEG',
        position.x,
        position.y,
        grid.cardWidth,
        grid.cardHeight,
        'card-back',
      )
    }
  }
  console.info('pdf.built', {
    format: options.format.id,
    color: options.palette.id,
    cards: cards.length,
    pages: doc.getNumberOfPages(),
  })
  return doc.output('blob')
}

export const downloadBlob = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
