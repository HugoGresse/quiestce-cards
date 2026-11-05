import { DEFAULT_MODEL, DEFAULT_PROMPT } from './openrouter.ts'

const KEY_STORAGE = 'quiestce.openrouterKey'
const MODEL_STORAGE = 'quiestce.model'
const PROMPT_STORAGE = 'quiestce.prompt'

export interface AiSettings {
  apiKey: string
  rememberKey: boolean
  model: string
  prompt: string
}

const read = (storage: Storage, key: string): string | null => {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

const write = (storage: Storage, key: string, value: string | null): void => {
  try {
    if (value === null) storage.removeItem(key)
    else storage.setItem(key, value)
  } catch {
    // storage unavailable (private mode): settings simply live in memory
  }
}

export const loadAiSettings = (): AiSettings => {
  const remembered = read(localStorage, KEY_STORAGE)
  return {
    apiKey: remembered ?? read(sessionStorage, KEY_STORAGE) ?? '',
    rememberKey: remembered !== null,
    model: read(localStorage, MODEL_STORAGE) ?? DEFAULT_MODEL,
    prompt: read(localStorage, PROMPT_STORAGE) ?? DEFAULT_PROMPT,
  }
}

export const saveAiSettings = (settings: AiSettings): void => {
  write(localStorage, KEY_STORAGE, settings.rememberKey && settings.apiKey ? settings.apiKey : null)
  write(sessionStorage, KEY_STORAGE, settings.apiKey || null)
  write(localStorage, MODEL_STORAGE, settings.model)
  write(localStorage, PROMPT_STORAGE, settings.prompt === DEFAULT_PROMPT ? null : settings.prompt)
}
