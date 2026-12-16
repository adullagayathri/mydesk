import type { SheetChoice } from './excel'

export async function loadExcel(file: File): Promise<SheetChoice[]> {
  if (file.size > 20 * 1024 * 1024) throw Error('This workbook exceeds 20 MB. Choose a smaller workbook or CSV.')
  const buffer = await file.arrayBuffer()
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./excel.worker.ts', import.meta.url), { type: 'module' })
    const timer = setTimeout(() => finish(null), 30000)
    function finish(sheets: SheetChoice[] | null) {
      clearTimeout(timer)
      worker.terminate()
      if (sheets) resolve(sheets)
      else reject(Error('Unable to read this workbook. Choose an unlocked Excel file or a fresh CSV export.'))
    }
    worker.onmessage = e => finish(e.data)
    worker.onerror = () => finish(null)
    worker.postMessage(buffer, [buffer])
  })
}
