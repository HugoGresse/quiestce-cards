import { describe, expect, test } from 'bun:test'
import {
  A4,
  cellPosition,
  computeGrid,
  cropMarks,
  cutLines,
  paginate,
  usedBounds,
} from './layout.ts'
import { FORMATS } from './theme.ts'

describe('computeGrid', () => {
  test('fits 42 board inserts of 30×38 mm on A4', () => {
    const grid = computeGrid(A4, FORMATS.insert)
    expect(grid).toMatchObject({ columns: 6, rows: 7, perPage: 42 })
    expect(grid.originX).toBeCloseTo(15)
    expect(grid.originY).toBeCloseTo(15.5)
  })

  test('fits 9 deck cards of 63×88 mm on A4', () => {
    expect(computeGrid(A4, FORMATS.deck)).toMatchObject({ columns: 3, rows: 3, perPage: 9 })
  })

  test('rejects a card larger than the page', () => {
    expect(() => computeGrid(A4, { widthMm: 300, heightMm: 10 })).toThrow()
  })
})

describe('cellPosition', () => {
  const grid = computeGrid(A4, FORMATS.insert)

  test('mirrors columns for a long-edge flip', () => {
    const front = cellPosition(grid, A4, 0, 'front', 'long')
    const back = cellPosition(grid, A4, 0, 'back', 'long')
    expect(back.y).toBe(front.y)
    expect(back.x + grid.cardWidth).toBeCloseTo(A4.widthMm - front.x)
    expect(back.rotated).toBe(false)
  })

  test('mirrors rows and rotates for a short-edge flip', () => {
    const front = cellPosition(grid, A4, 7, 'front', 'short')
    const back = cellPosition(grid, A4, 7, 'back', 'short')
    expect(back.x).toBe(front.x)
    expect(back.y + grid.cardHeight).toBeCloseTo(A4.heightMm - front.y)
    expect(back.rotated).toBe(true)
  })

  test('the last front column lands on the first back column', () => {
    const lastFront = cellPosition(grid, A4, grid.columns - 1, 'back', 'long')
    expect(lastFront.x).toBeCloseTo(grid.originX)
  })
})

describe('paginate', () => {
  test('splits into full pages and a remainder', () => {
    expect(paginate([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(paginate([], 2)).toEqual([])
  })
})

describe('marks', () => {
  const grid = computeGrid(A4, FORMATS.insert)

  test('bounds cover only the used rows', () => {
    const bounds = usedBounds(grid, 8)
    expect(bounds).toMatchObject({ columns: 6, rows: 2 })
    expect(bounds.bottom).toBeCloseTo(grid.originY + 2 * grid.cardHeight)
  })

  test('crop marks stay inside the page and outside the bleed', () => {
    const lines = cropMarks(grid, A4, 42)
    expect(lines).toHaveLength(2 * (6 + 1) + 2 * (7 + 1))
    for (const line of lines) {
      for (const value of [line.x1, line.x2]) expect(value).toBeGreaterThanOrEqual(0)
      for (const value of [line.y1, line.y2]) expect(value).toBeGreaterThanOrEqual(0)
      expect(Math.max(line.x1, line.x2)).toBeLessThanOrEqual(A4.widthMm)
      expect(Math.max(line.y1, line.y2)).toBeLessThanOrEqual(A4.heightMm)
    }
  })

  test('cut lines follow a partial last row', () => {
    const lines = cutLines(grid, 7)
    const lastRowRight = grid.originX + grid.cardWidth
    expect(lines.some((line) => line.x2 === lastRowRight && line.y1 > grid.originY)).toBe(true)
  })
})
