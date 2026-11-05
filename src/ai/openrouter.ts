const API_BASE = 'https://openrouter.ai/api/v1'

export const DEFAULT_MODEL = 'google/gemini-3.1-flash-image'

export const DEFAULT_PROMPT = [
  'Turn this photo into a head-and-shoulders portrait for a "Guess Who" style game card.',
  'The person is centered, facing the camera, head and top of the shoulders visible, same framing for every card.',
  'Soft, even studio lighting. Plain light-blue gradient studio background.',
  'Photorealistic. Keep the exact identity, face, expression, skin tone, hairstyle, beard, glasses and clothing of the person.',
  'No text, no border, no frame.',
].join(' ')

export interface ImageModel {
  id: string
  name: string
  outputModalities: string[]
}

interface RawModel {
  id?: unknown
  name?: unknown
  architecture?: { input_modalities?: unknown; output_modalities?: unknown }
}

const asStrings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

export const parseImageModels = (payload: unknown): ImageModel[] => {
  const data = (payload as { data?: unknown })?.data
  if (!Array.isArray(data)) return []
  return (data as RawModel[])
    .filter((model) => typeof model.id === 'string' && !model.id.startsWith('openrouter/'))
    .map((model) => ({
      id: model.id as string,
      name: typeof model.name === 'string' ? model.name : (model.id as string),
      input: asStrings(model.architecture?.input_modalities),
      outputModalities: asStrings(model.architecture?.output_modalities),
    }))
    .filter((model) => model.input.includes('image') && model.outputModalities.includes('image'))
    .map(({ id, name, outputModalities }) => ({ id, name, outputModalities }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const buildRequestBody = (
  model: string,
  outputModalities: readonly string[],
  prompt: string,
  imageDataUrl: string,
  aspectRatio: string,
) => ({
  model,
  modalities: outputModalities.includes('text') ? ['image', 'text'] : ['image'],
  image_config: { aspect_ratio: aspectRatio },
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: imageDataUrl } },
      ],
    },
  ],
})

export const extractImageUrl = (payload: unknown): string => {
  const error = (payload as { error?: { message?: unknown } })?.error
  if (error) throw new Error(String(error.message ?? 'OpenRouter error'))
  const message = (payload as { choices?: { message?: Record<string, unknown> }[] })?.choices?.[0]
    ?.message
  const images = message?.images as { image_url?: { url?: unknown } }[] | undefined
  const url = images?.[0]?.image_url?.url
  if (typeof url === 'string' && url.startsWith('data:image/')) return url
  const text = typeof message?.content === 'string' ? message.content.trim() : ''
  throw new Error(text ? `Pas d'image renvoyée : ${text.slice(0, 200)}` : "Pas d'image renvoyée")
}

export const fetchImageModels = async (signal?: AbortSignal): Promise<ImageModel[]> => {
  const response = await fetch(`${API_BASE}/models?output_modalities=image`, { signal })
  if (!response.ok) throw new Error(`OpenRouter models: HTTP ${response.status}`)
  return parseImageModels(await response.json())
}

export interface UniformizeRequest {
  apiKey: string
  model: string
  outputModalities: readonly string[]
  prompt: string
  imageDataUrl: string
  aspectRatio: string
  signal?: AbortSignal
}

export const uniformizeImage = async (request: UniformizeRequest): Promise<string> => {
  console.debug('openrouter.request', { model: request.model })
  const response = await fetch(`${API_BASE}/chat/completions`, {
    method: 'POST',
    signal: request.signal,
    headers: {
      Authorization: `Bearer ${request.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': location.origin,
      'X-Title': 'Qui est-ce ? cartes perso',
    },
    body: JSON.stringify(
      buildRequestBody(
        request.model,
        request.outputModalities,
        request.prompt,
        request.imageDataUrl,
        request.aspectRatio,
      ),
    ),
  })
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = (payload as { error?: { message?: string } } | null)?.error?.message
    throw new Error(message ?? `OpenRouter: HTTP ${response.status}`)
  }
  return extractImageUrl(payload)
}
