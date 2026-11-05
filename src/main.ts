import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import './style.css'
import { createStore } from './app/store.ts'
import { type ColorId, PALETTES } from './core/theme.ts'
import { ensureFonts } from './render/canvas.ts'
import { initAiPanel } from './ui/aiPanel.ts'
import { createCardTile, type TileHandle } from './ui/cardTile.ts'
import { byId } from './ui/dom.ts'
import { initExportPanel } from './ui/exportPanel.ts'

const store = createStore()
const grid = byId<HTMLDivElement>('card-grid')
const count = byId<HTMLSpanElement>('card-count')
const empty = byId<HTMLParagraphElement>('card-empty')
const previewColor = byId<HTMLSelectElement>('preview-color')
const fileInput = byId<HTMLInputElement>('file-input')
const dropzone = byId<HTMLLabelElement>('dropzone')
const clearButton = byId<HTMLButtonElement>('clear-cards')

const ai = initAiPanel(store)
initExportPanel(store)

const tiles = new Map<string, TileHandle>()
const palette = () => PALETTES[previewColor.value as ColorId]

const sync = (changedId: string | null) => {
  const ids = new Set(store.cards.map((card) => card.id))
  for (const [id, tile] of tiles) {
    if (ids.has(id)) continue
    tile.root.remove()
    tiles.delete(id)
  }
  for (const card of store.cards) {
    let tile = tiles.get(card.id)
    const isNew = !tile
    if (!tile) {
      tile = createCardTile(store, card.id, { onUniformize: ai.uniformizeOne })
      tiles.set(card.id, tile)
      grid.append(tile.root)
    }
    if (isNew || changedId === null || changedId === card.id) tile.render(card, palette())
  }
  count.textContent = store.cards.length ? `(${store.cards.length})` : ''
  empty.hidden = store.cards.length > 0
  clearButton.hidden = store.cards.length === 0
}

store.subscribe((_, changedId) => sync(changedId))
previewColor.addEventListener('change', () => sync(null))

fileInput.addEventListener('change', () => {
  void store.addFiles([...(fileInput.files ?? [])])
  fileInput.value = ''
})
dropzone.addEventListener('dragover', (event) => {
  event.preventDefault()
  dropzone.classList.add('over')
})
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('over'))
dropzone.addEventListener('drop', (event) => {
  event.preventDefault()
  dropzone.classList.remove('over')
  void store.addFiles([...(event.dataTransfer?.files ?? [])])
})
clearButton.addEventListener('click', () => {
  if (confirm('Supprimer toutes les cartes ?')) store.clear()
})

await ensureFonts()
await store.restore()
sync(null)
