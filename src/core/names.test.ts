import { describe, expect, test } from 'bun:test'
import { displayName, nameFromFileName, splitName } from './names.ts'

describe('nameFromFileName', () => {
  test('drops the extension', () => {
    expect(nameFromFileName('Yohann.jpg')).toBe('Yohann')
    expect(nameFromFileName('photo.de.Léa.HEIC')).toBe('photo.de.Léa')
  })

  test('turns underscores into spaces and trims', () => {
    expect(nameFromFileName('  Jean_Pierre__Dupont .png')).toBe('Jean Pierre Dupont')
  })

  test('keeps hyphens and files without extension', () => {
    expect(nameFromFileName('Marie-Claire')).toBe('Marie-Claire')
  })
})

describe('displayName', () => {
  test('uppercases with French accents', () => {
    expect(displayName(' Hélène ')).toBe('HÉLÈNE')
  })
})

describe('splitName', () => {
  test('splits at the separator closest to the middle', () => {
    expect(splitName('MAXIMILIEN-ALEXANDRE')).toEqual(['MAXIMILIEN-', 'ALEXANDRE'])
    expect(splitName('JEAN PIERRE DUPONTEL')).toEqual(['JEAN PIERRE', 'DUPONTEL'])
  })

  test('returns null for a single word', () => {
    expect(splitName('YOHANN')).toBeNull()
  })
})
