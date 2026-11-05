export interface PageSpec {
  widthMm: number
  heightMm: number
  marginMm: number
  bleedMm: number
}

export const A4: PageSpec = { widthMm: 210, heightMm: 297, marginMm: 8, bleedMm: 1.5 }

export interface CardSize {
  widthMm: number
  heightMm: number
}

export interface GridLayout {
  columns: number
  rows: number
  perPage: number
  originX: number
  originY: number
  cardWidth: number
  cardHeight: number
}

export type DuplexFlip = 'long' | 'short'
export type Side = 'front' | 'back'

export interface CellPosition {
  x: number
  y: number
  rotated: boolean
}

export interface Line {
  x1: number
  y1: number
  x2: number
  y2: number
}

export const computeGrid = (page: PageSpec, card: CardSize): GridLayout => {
  const inset = page.marginMm + page.bleedMm
  const columns = Math.floor((page.widthMm - 2 * inset) / card.widthMm)
  const rows = Math.floor((page.heightMm - 2 * inset) / card.heightMm)
  if (columns < 1 || rows < 1) throw new Error('Card does not fit on the page')
  return {
    columns,
    rows,
    perPage: columns * rows,
    originX: (page.widthMm - columns * card.widthMm) / 2,
    originY: (page.heightMm - rows * card.heightMm) / 2,
    cardWidth: card.widthMm,
    cardHeight: card.heightMm,
  }
}

export const cellPosition = (
  grid: GridLayout,
  page: PageSpec,
  indexOnPage: number,
  side: Side,
  flip: DuplexFlip,
): CellPosition => {
  const column = indexOnPage % grid.columns
  const row = Math.floor(indexOnPage / grid.columns)
  const x = grid.originX + column * grid.cardWidth
  const y = grid.originY + row * grid.cardHeight
  if (side === 'front') return { x, y, rotated: false }
  if (flip === 'long') return { x: page.widthMm - x - grid.cardWidth, y, rotated: false }
  return { x, y: page.heightMm - y - grid.cardHeight, rotated: true }
}

export const paginate = <T>(items: readonly T[], perPage: number): T[][] => {
  const pages: T[][] = []
  for (let start = 0; start < items.length; start += perPage) {
    pages.push(items.slice(start, start + perPage))
  }
  return pages
}

export const usedBounds = (grid: GridLayout, count: number) => {
  const columns = Math.min(count, grid.columns)
  const rows = Math.ceil(count / grid.columns)
  return {
    left: grid.originX,
    top: grid.originY,
    right: grid.originX + columns * grid.cardWidth,
    bottom: grid.originY + rows * grid.cardHeight,
    columns,
    rows,
  }
}

export const cropMarks = (grid: GridLayout, page: PageSpec, count: number): Line[] => {
  const bounds = usedBounds(grid, count)
  const gap = page.bleedMm + 1
  const length = Math.max(2, page.marginMm - 3)
  const lines: Line[] = []
  for (let column = 0; column <= bounds.columns; column++) {
    const x = bounds.left + column * grid.cardWidth
    lines.push({ x1: x, y1: bounds.top - gap, x2: x, y2: bounds.top - gap - length })
    lines.push({ x1: x, y1: bounds.bottom + gap, x2: x, y2: bounds.bottom + gap + length })
  }
  for (let row = 0; row <= bounds.rows; row++) {
    const y = bounds.top + row * grid.cardHeight
    lines.push({ x1: bounds.left - gap, y1: y, x2: bounds.left - gap - length, y2: y })
    lines.push({ x1: bounds.right + gap, y1: y, x2: bounds.right + gap + length, y2: y })
  }
  return lines
}

export const cutLines = (grid: GridLayout, count: number): Line[] => {
  const lines: Line[] = []
  const rows = Math.ceil(count / grid.columns)
  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(grid.columns, count - row * grid.columns)
    const top = grid.originY + row * grid.cardHeight
    const bottom = top + grid.cardHeight
    const right = grid.originX + inRow * grid.cardWidth
    lines.push({ x1: grid.originX, y1: top, x2: right, y2: top })
    lines.push({ x1: grid.originX, y1: bottom, x2: right, y2: bottom })
    for (let column = 0; column <= inRow; column++) {
      const x = grid.originX + column * grid.cardWidth
      lines.push({ x1: x, y1: top, x2: x, y2: bottom })
    }
  }
  return lines
}
