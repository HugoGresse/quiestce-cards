import type { Crop } from '../core/crop.ts'

export interface StoredCard {
  id: string
  order: number
  name: string
  originalBlob: Blob
  aiBlob: Blob | null
  useAi: boolean
  crop: Crop
}

const DB_NAME = 'quiestce'
const STORE = 'cards'

const request = <T>(operation: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result)
    operation.onerror = () => reject(operation.error)
  })

let database: Promise<IDBDatabase> | null = null

const open = (): Promise<IDBDatabase> => {
  database ??= new Promise((resolve, reject) => {
    const opening = indexedDB.open(DB_NAME, 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE, { keyPath: 'id' })
    opening.onsuccess = () => resolve(opening.result)
    opening.onerror = () => reject(opening.error)
  })
  return database
}

const withStore = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> => {
  try {
    const db = await open()
    return await request(run(db.transaction(STORE, mode).objectStore(STORE)))
  } catch (error) {
    console.warn('storage.unavailable', error)
    return null
  }
}

export const loadStoredCards = async (): Promise<StoredCard[]> => {
  const cards = await withStore('readonly', (store) => store.getAll() as IDBRequest<StoredCard[]>)
  return (cards ?? []).sort((a, b) => a.order - b.order)
}

export const saveStoredCard = (card: StoredCard) =>
  withStore('readwrite', (store) => store.put(card))

export const deleteStoredCard = (id: string) => withStore('readwrite', (store) => store.delete(id))

export const clearStoredCards = () => withStore('readwrite', (store) => store.clear())
