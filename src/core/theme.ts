export type ColorId = 'red' | 'green' | 'blue'

export interface Palette {
  id: ColorId
  label: string
  main: string
  dark: string
}

export const PALETTES: Record<ColorId, Palette> = {
  red: { id: 'red', label: 'Rouge', main: '#e30613', dark: '#8f0410' },
  green: { id: 'green', label: 'Vert', main: '#1f9d3f', dark: '#0d5a22' },
  blue: { id: 'blue', label: 'Bleu', main: '#1663c7', dark: '#0a3778' },
}

export const COLOR_IDS = Object.keys(PALETTES) as ColorId[]

export type FormatId = 'insert' | 'deck'

export interface CardFormat {
  id: FormatId
  label: string
  widthMm: number
  heightMm: number
}

export const FORMATS: Record<FormatId, CardFormat> = {
  insert: { id: 'insert', label: 'Plateau (3 × 3,8 cm)', widthMm: 30, heightMm: 38 },
  deck: { id: 'deck', label: 'Cartes à piocher (6,3 × 8,8 cm)', widthMm: 63, heightMm: 88 },
}

export const PRINT_DPI = 300

export const mmToPx = (mm: number, dpi = PRINT_DPI): number => Math.round((mm / 25.4) * dpi)

export const PHOTO_ASPECT_RATIO = '4:5'
