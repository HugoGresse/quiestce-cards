import { type Crop, DEFAULT_CROP } from '../core/crop.ts'
import { nameFromFileName } from '../core/names.ts'
import {
  clearStoredCards,
  deleteStoredCard,
  loadStoredCards,
  type StoredCard,
  saveStoredCard,
} from './storage.ts'

export type AiStatus = 'idle' | 'pending' | 'error'

export interface CardEntry {
  id: string
  order: number
  name: string
  originalBlob: Blob
  original: ImageBitmap
  aiBlob: Blob | null
  ai: ImageBitmap | null
  useAi: boolean
  crop: Crop
  aiStatus: AiStatus
  aiError: string | null
}

export type CardPatch = Partial<Omit<CardEntry, 'id'>>

type Listener = (cards: readonly CardEntry[], changedId: string | null) => void

const PERSISTED_FIELDS: readonly (keyof CardPatch)[] = ['name', 'aiBlob', 'useAi', 'crop', 'order']

const toStored = (card: CardEntry): StoredCard => ({
  id: card.id,
  order: card.order,
  name: card.name,
  originalBlob: card.originalBlob,
  aiBlob: card.aiBlob,
  useAi: card.useAi,
  crop: card.crop,
})

export const activePhoto = (card: CardEntry): ImageBitmap =>
  card.useAi && card.ai ? card.ai : card.original

export const createStore = () => {
  let cards: CardEntry[] = []
  const listeners = new Set<Listener>()
  const emit = (changedId: string | null) => {
    for (const listener of listeners) listener(cards, changedId)
  }

  const nextOrder = () => (cards.at(-1)?.order ?? 0) + 1

  return {
    get cards(): readonly CardEntry[] {
      return cards
    },
    find: (id: string) => cards.find((card) => card.id === id),
    subscribe(listener: Listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async restore() {
      const stored = await loadStoredCards()
      const restored = await Promise.all(
        stored.map(async (card) => ({
          ...card,
          original: await createImageBitmap(card.originalBlob),
          ai: card.aiBlob ? await createImageBitmap(card.aiBlob) : null,
          aiStatus: 'idle' as const,
          aiError: null,
        })),
      )
      cards = restored
      console.info('store.restored', { cards: cards.length })
      emit(null)
    },
    async addFiles(files: readonly File[]) {
      const images = files.filter((file) => file.type.startsWith('image/'))
      for (const file of images) {
        try {
          const card: CardEntry = {
            id: crypto.randomUUID(),
            order: nextOrder(),
            name: nameFromFileName(file.name),
            originalBlob: file,
            original: await createImageBitmap(file),
            aiBlob: null,
            ai: null,
            useAi: false,
            crop: DEFAULT_CROP,
            aiStatus: 'idle',
            aiError: null,
          }
          cards = [...cards, card]
          void saveStoredCard(toStored(card))
          emit(card.id)
        } catch (error) {
          console.warn('store.add_failed', { file: file.name, error })
        }
      }
    },
    update(id: string, patch: CardPatch) {
      const current = cards.find((card) => card.id === id)
      if (!current) return
      const updated = { ...current, ...patch }
      cards = cards.map((card) => (card.id === id ? updated : card))
      if (PERSISTED_FIELDS.some((field) => field in patch)) void saveStoredCard(toStored(updated))
      emit(id)
    },
    remove(id: string) {
      cards = cards.filter((card) => card.id !== id)
      void deleteStoredCard(id)
      emit(null)
    },
    clear() {
      cards = []
      void clearStoredCards()
      emit(null)
    },
  }
}

export type Store = ReturnType<typeof createStore>
