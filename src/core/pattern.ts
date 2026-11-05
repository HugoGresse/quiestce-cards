export interface QuestionMark {
  x: number
  y: number
  size: number
  rotation: number
  glyph: '?' | '¿'
}

export const mulberry32 = (seed: number): (() => number) => {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const questionMarks = (
  width: number,
  height: number,
  cellSize: number,
  seed: number,
): QuestionMark[] => {
  const random = mulberry32(seed)
  const columns = Math.ceil(width / cellSize) + 1
  const rows = Math.ceil(height / cellSize) + 1
  const marks: QuestionMark[] = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const stagger = row % 2 === 0 ? 0 : cellSize / 2
      marks.push({
        x: column * cellSize + stagger + (random() - 0.5) * cellSize * 0.4,
        y: row * cellSize + (random() - 0.5) * cellSize * 0.4,
        size: cellSize * (0.55 + random() * 0.45),
        rotation: (random() - 0.5) * 0.9,
        glyph: random() < 0.2 ? '¿' : '?',
      })
    }
  }
  return marks
}
