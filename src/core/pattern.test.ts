import { describe, expect, test } from 'bun:test'
import { runWithConcurrency } from './concurrency.ts'
import { questionMarks } from './pattern.ts'

describe('questionMarks', () => {
  test('is deterministic for a seed', () => {
    expect(questionMarks(100, 80, 20, 1)).toEqual(questionMarks(100, 80, 20, 1))
    expect(questionMarks(100, 80, 20, 1)).not.toEqual(questionMarks(100, 80, 20, 2))
  })

  test('covers the whole area', () => {
    const marks = questionMarks(100, 80, 20, 3)
    expect(marks).toHaveLength(6 * 5)
    expect(Math.max(...marks.map((mark) => mark.x))).toBeGreaterThan(100)
    expect(Math.max(...marks.map((mark) => mark.y))).toBeGreaterThan(80)
  })
})

describe('runWithConcurrency', () => {
  test('processes every item without exceeding the limit', async () => {
    let running = 0
    let peak = 0
    const seen: number[] = []
    await runWithConcurrency([1, 2, 3, 4, 5], 2, async (item) => {
      running++
      peak = Math.max(peak, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      seen.push(item)
      running--
    })
    expect(seen.sort()).toEqual([1, 2, 3, 4, 5])
    expect(peak).toBe(2)
  })
})
