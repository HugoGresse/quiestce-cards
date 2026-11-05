import { activePhoto, type Store } from '../app/store.ts'
import type { DuplexFlip } from '../core/layout.ts'
import { pdfFileName } from '../core/names.ts'
import { COLOR_IDS, type ColorId, FORMATS, type FormatId, PALETTES } from '../core/theme.ts'
import { buildPdf, downloadBlob, type PrintableCard } from '../pdf/export.ts'
import { byId } from './dom.ts'

interface PdfJob {
  format: FormatId
  color: ColorId
  fileName: string
}

const toPrintable = (store: Store): PrintableCard[] =>
  store.cards.map((card) => ({
    id: card.id,
    name: card.name,
    photo: activePhoto(card),
    crop: card.crop,
  }))

export const initExportPanel = (store: Store): void => {
  const flipSelect = byId<HTMLSelectElement>('export-flip')
  const cutLinesInput = byId<HTMLInputElement>('export-cut-lines')
  const deckColorSelect = byId<HTMLSelectElement>('export-deck-color')
  const status = byId<HTMLParagraphElement>('export-status')
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-export]')]

  const jobFor = (kind: string): PdfJob[] => {
    const deckColor = deckColorSelect.value as ColorId
    const deck: PdfJob = { format: 'deck', color: deckColor, fileName: pdfFileName('cartes') }
    const inserts = COLOR_IDS.map((color) => ({
      format: 'insert' as const,
      color,
      fileName: pdfFileName(`plateau-${PALETTES[color].label.toLowerCase()}`),
    }))
    if (kind === 'all') return [...inserts, deck]
    if (kind === 'deck') return [deck]
    return inserts.filter((job) => job.color === kind)
  }

  const setBusy = (busy: boolean) => {
    for (const button of buttons) button.disabled = busy || store.cards.length === 0
  }

  store.subscribe(() => setBusy(false))
  setBusy(false)

  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const cards = toPrintable(store)
      if (cards.length === 0) return
      setBusy(true)
      try {
        const jobs = jobFor(button.dataset.export ?? '')
        for (const job of jobs) {
          const blob = await buildPdf(
            cards,
            {
              format: FORMATS[job.format],
              palette: PALETTES[job.color],
              flip: flipSelect.value as DuplexFlip,
              showCutLines: cutLinesInput.checked,
            },
            (done, total) => {
              status.textContent = `${job.fileName} : ${done} / ${total} cartes`
            },
          )
          downloadBlob(blob, job.fileName)
        }
        status.textContent = `${jobs.length} PDF généré(s) ✔`
      } catch (error) {
        console.error('export.failed', error)
        status.textContent = `Erreur : ${error instanceof Error ? error.message : String(error)}`
      } finally {
        setBusy(false)
      }
    })
  }
}
