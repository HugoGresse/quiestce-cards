export const nameFromFileName = (fileName: string): string =>
  fileName
    .replace(/\.[^./\\]+$/, '')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const displayName = (name: string): string => name.trim().toLocaleUpperCase('fr-FR')

export const pdfFileName = (suffix: string): string => `qui-est-ce-${suffix}.pdf`

export const splitName = (label: string): [string, string] | null => {
  const breaks = [...label.matchAll(/[\s-]/g)].map((match) => match.index)
  if (breaks.length === 0) return null
  const middle = label.length / 2
  const at = breaks.reduce((best, index) =>
    Math.abs(index - middle) < Math.abs(best - middle) ? index : best,
  )
  const keepHyphen = label[at] === '-' ? 1 : 0
  return [label.slice(0, at + keepHyphen).trim(), label.slice(at + 1).trim()]
}
