import { readWorkbook } from './excel'

self.onmessage = (event: MessageEvent<ArrayBuffer>) => {
  try { self.postMessage(readWorkbook(event.data)) }
  catch { self.postMessage(null) }
}
