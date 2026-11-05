import { describe, expect, test } from 'bun:test'
import { buildRequestBody, extractImageUrl, parseImageModels } from './openrouter.ts'

describe('parseImageModels', () => {
  test('keeps only image-to-image models, sorted by name', () => {
    const models = parseImageModels({
      data: [
        {
          id: 'b/edit',
          name: 'B Edit',
          architecture: { input_modalities: ['text', 'image'], output_modalities: ['image'] },
        },
        {
          id: 'a/text-only-input',
          name: 'A',
          architecture: { input_modalities: ['text'], output_modalities: ['image'] },
        },
        {
          id: 'openrouter/auto',
          name: 'Auto',
          architecture: { input_modalities: ['image'], output_modalities: ['image', 'text'] },
        },
        {
          id: 'a/gemini',
          name: 'A Gemini',
          architecture: {
            input_modalities: ['image', 'text'],
            output_modalities: ['image', 'text'],
          },
        },
      ],
    })
    expect(models.map((model) => model.id)).toEqual(['a/gemini', 'b/edit'])
  })

  test('tolerates a malformed payload', () => {
    expect(parseImageModels(null)).toEqual([])
    expect(parseImageModels({ data: 'nope' })).toEqual([])
  })
})

describe('buildRequestBody', () => {
  test('asks for text too only when the model can output it', () => {
    expect(buildRequestBody('m', ['image', 'text'], 'p', 'data:x', '4:5').modalities).toEqual([
      'image',
      'text',
    ])
    expect(buildRequestBody('m', ['image'], 'p', 'data:x', '4:5').modalities).toEqual(['image'])
  })

  test('sends the photo after the prompt', () => {
    const body = buildRequestBody('m', ['image'], 'prompt', 'data:image/jpeg;base64,AA', '4:5')
    expect(body.image_config).toEqual({ aspect_ratio: '4:5' })
    expect(body.messages[0]?.content[1]).toEqual({
      type: 'image_url',
      image_url: { url: 'data:image/jpeg;base64,AA' },
    })
  })
})

describe('extractImageUrl', () => {
  test('returns the first generated image', () => {
    const url = extractImageUrl({
      choices: [{ message: { images: [{ image_url: { url: 'data:image/png;base64,AA' } }] } }],
    })
    expect(url).toBe('data:image/png;base64,AA')
  })

  test('surfaces the model text when no image came back', () => {
    expect(() =>
      extractImageUrl({ choices: [{ message: { content: 'I cannot edit this photo' } }] }),
    ).toThrow(/I cannot edit this photo/)
  })

  test('surfaces API errors', () => {
    expect(() => extractImageUrl({ error: { message: 'Insufficient credits' } })).toThrow(
      'Insufficient credits',
    )
  })
})
