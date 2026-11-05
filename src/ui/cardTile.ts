import { activePhoto, type CardEntry, type Store } from '../app/store.ts'
import { DEFAULT_CROP, MAX_ZOOM, panCropByPixels } from '../core/crop.ts'
import { FORMATS, type Palette } from '../core/theme.ts'
import { drawOnCanvas } from '../render/canvas.ts'
import { drawFront, frontGeometry } from '../render/front.ts'
import { element } from './dom.ts'

const PREVIEW_WIDTH = 160
const PREVIEW_SCALE = 2

export interface TileHandle {
  root: HTMLElement
  render: (card: CardEntry, palette: Palette) => void
}

export interface TileActions {
  onUniformize: (id: string) => void
}

export const createCardTile = (store: Store, id: string, actions: TileActions): TileHandle => {
  const format = FORMATS.insert
  const previewHeight = Math.round((PREVIEW_WIDTH * format.heightMm) / format.widthMm)
  const geometry = frontGeometry(PREVIEW_WIDTH, previewHeight)
  const canvas = element('canvas', {
    class: 'card-preview',
    title: 'Glisser pour recadrer',
    style: `width:${PREVIEW_WIDTH}px;height:${previewHeight}px`,
  })
  const nameInput = element('input', {
    type: 'text',
    class: 'card-name',
    'aria-label': 'Nom affiché',
    spellcheck: false,
  })
  const zoomInput = element('input', {
    type: 'range',
    min: 1,
    max: MAX_ZOOM,
    step: 0.01,
    'aria-label': 'Zoom',
    title: 'Zoom',
  })
  const sourceToggle = element('button', { type: 'button', class: 'chip' })
  const aiButton = element('button', { type: 'button', class: 'chip ai', text: '✨ IA' })
  const removeButton = element('button', {
    type: 'button',
    class: 'chip danger',
    text: '✕',
    title: 'Supprimer la carte',
    'aria-label': 'Supprimer la carte',
  })
  const status = element('p', { class: 'card-status' })
  const root = element('article', { class: 'card-tile' }, [
    canvas,
    nameInput,
    element('label', { class: 'zoom' }, ['🔍', zoomInput]),
    element('div', { class: 'card-actions' }, [sourceToggle, aiButton, removeButton]),
    status,
  ])

  nameInput.addEventListener('input', () => store.update(id, { name: nameInput.value }))
  zoomInput.addEventListener('input', () => {
    const card = store.find(id)
    if (card) store.update(id, { crop: { ...card.crop, zoom: Number(zoomInput.value) } })
  })
  sourceToggle.addEventListener('click', () => {
    const card = store.find(id)
    if (card?.ai) store.update(id, { useAi: !card.useAi })
  })
  aiButton.addEventListener('click', () => actions.onUniformize(id))
  removeButton.addEventListener('click', () => store.remove(id))

  let drag: { x: number; y: number } | null = null
  canvas.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    const card = store.find(id)
    if (!drag || !card) return
    const photo = activePhoto(card)
    const crop = panCropByPixels(card.crop, {
      imageWidth: photo.width,
      imageHeight: photo.height,
      targetAspect: geometry.panel.width / geometry.photoHeight,
      displayWidth: geometry.panel.width,
      deltaX: event.clientX - drag.x,
      deltaY: event.clientY - drag.y,
    })
    drag = { x: event.clientX, y: event.clientY }
    store.update(id, { crop })
  })
  const endDrag = () => {
    drag = null
  }
  canvas.addEventListener('pointerup', endDrag)
  canvas.addEventListener('pointercancel', endDrag)
  canvas.addEventListener('dblclick', () => store.update(id, { crop: DEFAULT_CROP }))

  const render = (card: CardEntry, palette: Palette) => {
    drawOnCanvas(
      canvas,
      PREVIEW_WIDTH * PREVIEW_SCALE,
      previewHeight * PREVIEW_SCALE,
      (ctx, w, h) =>
        drawFront(ctx, w, h, {
          name: card.name,
          photo: activePhoto(card),
          crop: card.crop,
          palette,
        }),
    )
    if (document.activeElement !== nameInput) nameInput.value = card.name
    zoomInput.value = String(card.crop.zoom)
    sourceToggle.hidden = !card.ai
    sourceToggle.textContent = card.useAi ? 'Photo IA' : 'Original'
    sourceToggle.title = 'Basculer entre la photo originale et la version IA'
    const pending = card.aiStatus === 'pending'
    aiButton.disabled = pending
    aiButton.textContent = pending ? '⏳ IA…' : card.ai ? '↻ IA' : '✨ IA'
    root.classList.toggle('pending', pending)
    status.textContent = card.aiStatus === 'error' ? `Erreur IA : ${card.aiError}` : ''
  }

  return { root, render }
}
