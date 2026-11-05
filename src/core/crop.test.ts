import { describe, expect, test } from 'bun:test'
import { coverSourceRect, DEFAULT_CROP, normalizeCrop, panCropByPixels } from './crop.ts'

describe('coverSourceRect', () => {
  test('crops the sides of a landscape image for a square target', () => {
    expect(coverSourceRect(400, 200, 1, DEFAULT_CROP)).toEqual({
      x: 100,
      y: 0,
      width: 200,
      height: 200,
    })
  })

  test('crops top and bottom of a portrait image for a square target', () => {
    expect(coverSourceRect(200, 400, 1, DEFAULT_CROP)).toEqual({
      x: 0,
      y: 100,
      width: 200,
      height: 200,
    })
  })

  test('zoom shrinks the source around the center', () => {
    expect(coverSourceRect(200, 200, 1, { zoom: 2, offsetX: 0, offsetY: 0 })).toEqual({
      x: 50,
      y: 50,
      width: 100,
      height: 100,
    })
  })

  test('offsets reach the image edges at ±1', () => {
    expect(coverSourceRect(400, 200, 1, { zoom: 1, offsetX: -1, offsetY: 0 }).x).toBe(0)
    expect(coverSourceRect(400, 200, 1, { zoom: 1, offsetX: 1, offsetY: 0 }).x).toBe(200)
  })
})

describe('normalizeCrop', () => {
  test('clamps zoom and offsets', () => {
    expect(normalizeCrop({ zoom: 10, offsetX: -4, offsetY: 4 })).toEqual({
      zoom: 3,
      offsetX: -1,
      offsetY: 1,
    })
  })
})

describe('panCropByPixels', () => {
  test('dragging right reveals the left of the image', () => {
    const crop = panCropByPixels(DEFAULT_CROP, {
      imageWidth: 400,
      imageHeight: 200,
      targetAspect: 1,
      displayWidth: 100,
      deltaX: 25,
      deltaY: 0,
    })
    expect(crop.offsetX).toBeCloseTo(-0.5)
    expect(crop.offsetY).toBe(0)
  })

  test('no vertical slack means no vertical pan', () => {
    const crop = panCropByPixels(DEFAULT_CROP, {
      imageWidth: 400,
      imageHeight: 200,
      targetAspect: 1,
      displayWidth: 100,
      deltaX: 0,
      deltaY: 30,
    })
    expect(crop.offsetY).toBe(0)
  })
})
