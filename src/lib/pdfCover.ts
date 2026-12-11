/**
 * Kapak görseli sunmayan PDF gazetelerin (ör. Büyükliman Postası)
 * 1. sayfasını tarayıcıda HTTP Range akışıyla hızlıca kapak görseline dönüştürür.
 */
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

const coverCache = new Map<string, string>()
const inflight = new Map<string, Promise<string | null>>()

export function isPlaceholderBannerThumb(thumb?: string | null): boolean {
  if (!thumb || !thumb.trim()) return true
  return /\/images\/banner\/|buyukliman-500\.jpg|\/uploads\/2024\/03\/b\.jpg/i.test(thumb)
}

export function getCachedPdfCover(pdfUrl?: string | null): string {
  if (!pdfUrl) return ''
  return coverCache.get(pdfUrl) || ''
}

export async function renderPdfFirstPageUrl(pdfUrl: string, targetWidth = 520): Promise<string | null> {
  if (!pdfUrl) return null
  const hit = coverCache.get(pdfUrl)
  if (hit) return hit
  const pending = inflight.get(pdfUrl)
  if (pending) return pending

  const job = (async (): Promise<string | null> => {
    try {
      const pdfjs = await import('pdfjs-dist')
      if (pdfjs.GlobalWorkerOptions.workerSrc !== pdfWorkerUrl) {
        pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
      }
      const loadingTask = pdfjs.getDocument({
        url: pdfUrl,
        wasmUrl: '/pdfjs-wasm/',
        disableAutoFetch: true,
        disableStream: false,
        rangeChunkSize: 131072,
      })
      const pdf = await loadingTask.promise
      try {
        const page = await pdf.getPage(1)
        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.min(2, Math.max(0.4, targetWidth / Math.max(1, baseViewport.width)))
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(viewport.width)
        canvas.height = Math.round(viewport.height)
        const ctx = canvas.getContext('2d')
        if (!ctx) return null
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: ctx, viewport, canvas }).promise
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.88))
        if (!blob) return null
        const objUrl = URL.createObjectURL(blob)
        coverCache.set(pdfUrl, objUrl)
        return objUrl
      } finally {
        await loadingTask.destroy().catch(() => {})
      }
    } catch {
      return null
    } finally {
      inflight.delete(pdfUrl)
    }
  })()

  inflight.set(pdfUrl, job)
  return job
}

/**
 * Yerel bir PDF File nesnesinin 1. sayfasını tarayıcıda yüksek kaliteli PNG Blob'a dönüştürür.
 * Admin panelinde kapak resmi seçilmeden yüklenen dergiler için otomatik kapak üretir.
 */
export async function renderPdfFileFirstPageToPngBlob(file: File, targetWidth = 840): Promise<Blob | null> {
  try {
    const pdfjs = await import('pdfjs-dist')
    if (pdfjs.GlobalWorkerOptions.workerSrc !== pdfWorkerUrl) {
      pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
    }
    const buf = await file.arrayBuffer()
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buf),
      wasmUrl: '/pdfjs-wasm/',
    })
    const pdf = await loadingTask.promise
    try {
      const page = await pdf.getPage(1)
      const baseViewport = page.getViewport({ scale: 1 })
      const scale = Math.min(2.2, Math.max(0.6, targetWidth / baseViewport.width))
      const viewport = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) return null

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport, canvas }).promise

      return await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob), 'image/png', 0.92),
      )
    } finally {
      await loadingTask.destroy().catch(() => {})
    }
  } catch {
    return null
  }
}
