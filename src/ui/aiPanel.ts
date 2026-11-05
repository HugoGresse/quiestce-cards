import { DEFAULT_PROMPT, fetchImageModels, type ImageModel } from '../ai/openrouter.ts'
import { loadAiSettings, saveAiSettings } from '../ai/settings.ts'
import type { Store } from '../app/store.ts'
import { type UniformizeConfig, uniformizeAll, uniformizeCard } from '../app/uniformize.ts'
import { byId, element } from './dom.ts'

export interface AiPanel {
  uniformizeOne: (id: string) => void
}

export const initAiPanel = (store: Store): AiPanel => {
  const keyInput = byId<HTMLInputElement>('ai-key')
  const rememberInput = byId<HTMLInputElement>('ai-remember')
  const modelSelect = byId<HTMLSelectElement>('ai-model')
  const promptInput = byId<HTMLTextAreaElement>('ai-prompt')
  const resetPrompt = byId<HTMLButtonElement>('ai-reset-prompt')
  const runAll = byId<HTMLButtonElement>('ai-run-all')
  const status = byId<HTMLParagraphElement>('ai-status')

  const settings = loadAiSettings()
  keyInput.value = settings.apiKey
  rememberInput.checked = settings.rememberKey
  promptInput.value = settings.prompt
  let models: ImageModel[] = []

  const persist = () =>
    saveAiSettings({
      apiKey: keyInput.value.trim(),
      rememberKey: rememberInput.checked,
      model: modelSelect.value || settings.model,
      prompt: promptInput.value.trim() || DEFAULT_PROMPT,
    })

  const fillModels = (list: ImageModel[]) => {
    const wanted = modelSelect.value || settings.model
    const known = list.some((model) => model.id === wanted)
    const options = list.map((model) => element('option', { value: model.id, text: model.name }))
    if (!known) options.unshift(element('option', { value: wanted, text: wanted }))
    modelSelect.replaceChildren(...options)
    modelSelect.value = wanted
  }

  fillModels([])
  fetchImageModels()
    .then((list) => {
      models = list
      fillModels(list)
    })
    .catch((error) => console.warn('ai.models_failed', error))

  for (const input of [keyInput, rememberInput, modelSelect, promptInput]) {
    input.addEventListener('change', persist)
  }
  resetPrompt.addEventListener('click', () => {
    promptInput.value = DEFAULT_PROMPT
    persist()
  })

  const config = (): UniformizeConfig | null => {
    const apiKey = keyInput.value.trim()
    if (!apiKey) {
      status.textContent = 'Renseigne ta clé API OpenRouter pour utiliser l’IA.'
      keyInput.focus()
      return null
    }
    const model = modelSelect.value
    return {
      apiKey,
      model,
      outputModalities: models.find((entry) => entry.id === model)?.outputModalities ?? [
        'image',
        'text',
      ],
      prompt: promptInput.value.trim() || DEFAULT_PROMPT,
    }
  }

  runAll.addEventListener('click', async () => {
    const current = config()
    if (!current) return
    const ids = store.cards.filter((card) => !card.ai).map((card) => card.id)
    const targets = ids.length > 0 ? ids : store.cards.map((card) => card.id)
    if (targets.length === 0) {
      status.textContent = 'Ajoute d’abord des photos.'
      return
    }
    runAll.disabled = true
    await uniformizeAll(store, targets, current, (done, total) => {
      status.textContent = `Uniformisation : ${done} / ${total}`
    })
    const failed = store.cards.filter((card) => card.aiStatus === 'error').length
    status.textContent = failed
      ? `Terminé, ${failed} erreur(s) — voir les cartes concernées.`
      : 'Terminé ✔'
    runAll.disabled = false
  })

  return {
    uniformizeOne: (id) => {
      const current = config()
      if (current) void uniformizeCard(store, id, current)
    },
  }
}
