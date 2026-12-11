import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PageFlip } from 'page-flip'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { Icon } from './Icon'

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export interface FlipbookPageInput {
  page: number
  img: string
  thumb?: string
}

export interface FlipbookSource {
  title: string
  date?: string
  pdfUrl?: string
  pages?: FlipbookPageInput[]
  onDownloadSinglePdf?: () => void
  downloadingPdf?: boolean
  downloadProgress?: string
}

function buildProxiedPdfUrl(rawUrl: string): string {
  if (!rawUrl) return ''
  // Aynı alan adındaki (egitim.store) PDF'ler doğrudan CORS'suz açılabilir; diğerleri proxy-pdf üzerinden Range akışıyla gider
  if (typeof window !== 'undefined') {
    try {
      const u = new URL(rawUrl, window.location.origin)
      if (u.origin === window.location.origin) return u.toString()
    } catch {}
  }
  return `${API_BASE}/api/proxy-pdf?url=${encodeURIComponent(rawUrl)}`
}

function buildProxiedImageUrl(rawUrl: string): string {
  if (!rawUrl) return ''
  if (rawUrl.startsWith('/api/proxy-image')) return `${API_BASE}${rawUrl}`
  if (rawUrl.includes('/api/proxy-image')) return rawUrl
  return `${API_BASE}/api/proxy-image?url=${encodeURIComponent(rawUrl)}`
}

export function FlipbookModal({
  source,
  onClose,
}: {
  source: FlipbookSource
  onClose: () => void
}) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const bookHostRef = useRef<HTMLDivElement | null>(null)
  const flipRef = useRef<PageFlip | null>(null)
  const pdfDocRef = useRef<any>(null)
  const pdfLoadingTaskRef = useRef<any>(null)
  const renderedUrlsRef = useRef<Map<number, string>>(new Map())
  const renderingSetRef = useRef<Set<number>>(new Set())
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const [totalPages, setTotalPages] = useState<number>(() => source.pages?.length || 0)
  const [currentPage, setCurrentPage] = useState<number>(0) // 0-indexed
  const [aspectRatio, setAspectRatio] = useState<number>(0.707) // width / height
  const [loading, setLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string>('')
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  )
  const [soundOn, setSoundOn] = useState<boolean>(true)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false)
  const [showThumbs, setShowThumbs] = useState<boolean>(false)
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [thumbVersion, setThumbVersion] = useState<number>(0)

  const soundOnRef = useRef(soundOn)
  soundOnRef.current = soundOn

  const isPanningRef = useRef(false)
  const panStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 })

  const isImageMode = Boolean(source.pages && source.pages.length > 0 && !source.pdfUrl)

  const playFlipSound = useCallback(() => {
    if (!soundOnRef.current) return
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio('/sounds/flip.mp3')
        audioRef.current.volume = 0.55
      }
      const a = audioRef.current
      a.currentTime = 0
      void a.play().catch(() => {})
    } catch {}
  }, [])

  // Ekran boyutu / mobil takibi
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Tam ekran durumu senkronizasyonu
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  // Arka plan kaydırmasını kilitle + Esc / yön tuşları
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {})
        } else {
          onClose()
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        flipRef.current?.flipNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        flipRef.current?.flipPrev()
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(2.6, +(z + 0.3).toFixed(2)))
      } else if (e.key === '-') {
        setZoom((z) => {
          const next = Math.max(1, +(z - 0.3).toFixed(2))
          if (next <= 1) setPan({ x: 0, y: 0 })
          return next
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {})
      }
    }
  }, [onClose])

  // PDF sayfasını talep üzerine (lazy) yüksek çözünürlükle çizip DOM img elemanına bas
  const renderPdfPage = useCallback(async (pageIdx0: number) => {
    const pdf = pdfDocRef.current
    if (!pdf || pageIdx0 < 0 || pageIdx0 >= pdf.numPages) return
    if (renderedUrlsRef.current.has(pageIdx0) || renderingSetRef.current.has(pageIdx0)) return
    renderingSetRef.current.add(pageIdx0)
    try {
      const page = await pdf.getPage(pageIdx0 + 1)
      const baseVp = page.getViewport({ scale: 1 })
      const targetH = window.innerWidth < 768 ? 1150 : 1400
      const scale = Math.min(2.2, Math.max(0.9, targetH / Math.max(1, baseVp.height)))
      const vp = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.round(vp.width)
      canvas.height = Math.round(vp.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.88))
      if (!blob) return
      const objUrl = URL.createObjectURL(blob)
      renderedUrlsRef.current.set(pageIdx0, objUrl)

      // Flipbook DOM içindeki ilgili sayfa görselini güncelle
      const host = bookHostRef.current
      if (host) {
        const img = host.querySelector(`img[data-fb-page="${pageIdx0}"]`) as HTMLImageElement | null
        const spinner = host.querySelector(`[data-fb-spin="${pageIdx0}"]`) as HTMLElement | null
        if (img) {
          img.src = objUrl
          img.style.opacity = '1'
        }
        if (spinner) spinner.style.display = 'none'
      }
      setThumbVersion((v) => v + 1)
    } catch {
      // sessiz geç
    } finally {
      renderingSetRef.current.delete(pageIdx0)
    }
  }, [])

  const warmPagesAround = useCallback(
    (centerIdx: number, count: number) => {
      if (isImageMode) return
      const targets = [centerIdx, centerIdx + 1, centerIdx + 2, centerIdx - 1, centerIdx + 3]
      for (const idx of targets) {
        if (idx >= 0 && idx < count) {
          void renderPdfPage(idx)
        }
      }
    },
    [isImageMode, renderPdfPage],
  )

  // Kaynağı yükle (PDF ise pdfjs-dist aç, resim listesi ise doğrudan hazırla)
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    setCurrentPage(0)

    if (isImageMode && source.pages) {
      setTotalPages(source.pages.length)
      setLoading(false)
      return
    }

    if (!source.pdfUrl) {
      setLoadError('Okunabilir PDF veya sayfa görseli bulunamadı.')
      setLoading(false)
      return
    }

    const loadPdf = async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        if (pdfjs.GlobalWorkerOptions.workerSrc !== pdfWorkerUrl) {
          pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
        }
        const proxied = buildProxiedPdfUrl(source.pdfUrl!)
        const task = pdfjs.getDocument({
          url: proxied,
          disableAutoFetch: true,
          disableStream: false,
          rangeChunkSize: 65536 * 2,
        })
        pdfLoadingTaskRef.current = task
        const pdf = await task.promise
        if (cancelled) {
          await task.destroy().catch(() => {})
          return
        }
        pdfDocRef.current = pdf
        const p1 = await pdf.getPage(1)
        const vp1 = p1.getViewport({ scale: 1 })
        if (vp1.width > 0 && vp1.height > 0) {
          setAspectRatio(Math.min(1.05, Math.max(0.55, vp1.width / vp1.height)))
        }
        setTotalPages(pdf.numPages)
        setLoading(false)
      } catch (err) {
        if (cancelled) return
        setLoadError(
          err instanceof Error
            ? `PDF yüklenemedi: ${err.message}`
            : 'PDF yüklenemedi. Aşağıdaki düğmeden doğrudan PDF olarak açabilirsiniz.',
        )
        setLoading(false)
      }
    }

    void loadPdf()

    return () => {
      cancelled = true
      if (pdfLoadingTaskRef.current) {
        void pdfLoadingTaskRef.current.destroy().catch(() => {})
        pdfLoadingTaskRef.current = null
      }
      pdfDocRef.current = null
      for (const u of renderedUrlsRef.current.values()) {
        URL.revokeObjectURL(u)
      }
      renderedUrlsRef.current.clear()
      renderingSetRef.current.clear()
    }
  }, [isImageMode, source.pdfUrl, source.pages])

  // PageFlip motorunu oluştur ve sayfaları bağla
  useEffect(() => {
    if (loading || loadError || totalPages <= 0) return
    const host = bookHostRef.current
    const stage = stageRef.current
    if (!host || !stage) return

    // Önceki örneği temizle
    if (flipRef.current) {
      try {
        flipRef.current.destroy()
      } catch {}
      flipRef.current = null
    }
    host.innerHTML = ''

    const stageW = Math.max(300, stage.clientWidth - (isMobile ? 16 : 96))
    const stageH = Math.max(320, stage.clientHeight - 24)

    let pageH = stageH
    let pageW = Math.round(pageH * aspectRatio)
    if (isMobile) {
      if (pageW > stageW) {
        pageW = stageW
        pageH = Math.round(pageW / aspectRatio)
      }
    } else {
      if (pageW * 2 > stageW) {
        pageW = Math.floor(stageW / 2)
        pageH = Math.round(pageW / aspectRatio)
      }
    }

    const pageNodes: HTMLElement[] = []
    for (let i = 0; i < totalPages; i++) {
      const pageEl = document.createElement('div')
      pageEl.className = 'zen-fb-page'
      pageEl.setAttribute('data-density', i === 0 || i === totalPages - 1 ? 'hard' : 'soft')
      pageEl.style.cssText =
        'position:relative;width:100%;height:100%;background:#ffffff;overflow:hidden;user-select:none;-webkit-user-select:none;box-shadow:inset 0 0 24px rgba(0,0,0,0.08);'

      const img = document.createElement('img')
      img.setAttribute('data-fb-page', String(i))
      img.alt = `${source.title} Sayfa ${i + 1}`
      img.draggable = false
      img.style.cssText =
        'width:100%;height:100%;object-fit:contain;display:block;background:#fff;transition:opacity 180ms ease;'

      if (isImageMode && source.pages) {
        const raw = source.pages[i]?.img || source.pages[i]?.thumb || ''
        img.src = raw
        img.loading = i <= 3 ? 'eager' : 'lazy'
        img.onerror = () => {
          if (!img.dataset.proxied && raw) {
            img.dataset.proxied = '1'
            img.src = buildProxiedImageUrl(raw)
          }
        }
      } else {
        const cached = renderedUrlsRef.current.get(i)
        if (cached) {
          img.src = cached
          img.style.opacity = '1'
        } else {
          img.style.opacity = '0'
          const spin = document.createElement('div')
          spin.setAttribute('data-fb-spin', String(i))
          spin.style.cssText =
            'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:#f4f1ea;color:#6b655c;font-size:12px;font-weight:600;'
          spin.innerHTML = `<div style="width:24px;height:24px;border:2.5px solid #d4af5a;border-top-color:transparent;border-radius:9999px;animation:spin 0.8s linear infinite;"></div><span>Sayfa ${i + 1}</span>`
          pageEl.appendChild(spin)
        }
      }

      // Cilt/omurga gerçekçi gölge katmanı (sol ve sağ sayfa birleşiminde derinlik)
      const spineShadow = document.createElement('div')
      spineShadow.style.cssText =
        i % 2 === 1
          ? 'pointer-events:none;position:absolute;top:0;bottom:0;right:0;width:28px;background:linear-gradient(to left, rgba(0,0,0,0.22), rgba(0,0,0,0.06) 45%, transparent);'
          : i > 0
            ? 'pointer-events:none;position:absolute;top:0;bottom:0;left:0;width:28px;background:linear-gradient(to right, rgba(0,0,0,0.22), rgba(0,0,0,0.06) 45%, transparent);'
            : 'pointer-events:none;position:absolute;top:0;bottom:0;left:0;width:16px;background:linear-gradient(to right, rgba(0,0,0,0.16), transparent);'

      pageEl.appendChild(img)
      pageEl.appendChild(spineShadow)
      host.appendChild(pageEl)
      pageNodes.push(pageEl)
    }

    const pf = new PageFlip(host, {
      width: pageW,
      height: pageH,
      size: 'fixed',
      minWidth: 220,
      maxWidth: 1200,
      minHeight: 300,
      maxHeight: 1600,
      drawShadow: true,
      maxShadowOpacity: 0.55,
      flippingTime: 650,
      usePortrait: isMobile,
      startZIndex: 0,
      autoSize: false,
      showCover: true,
      mobileScrollSupport: false,
      swipeDistance: 28,
      clickEventForward: true,
      useMouseEvents: true,
      showPageCorners: true,
    })

    pf.loadFromHTML(pageNodes)
    pf.on('flip', (e: any) => {
      const idx = typeof e?.data === 'number' ? e.data : 0
      setCurrentPage(idx)
      playFlipSound()
      warmPagesAround(idx, totalPages)
    })

    flipRef.current = pf
    warmPagesAround(0, totalPages)

    return () => {
      try {
        pf.destroy()
      } catch {}
      flipRef.current = null
    }
  }, [loading, loadError, totalPages, isMobile, aspectRatio, isImageMode, source.pages, source.title, playFlipSound, warmPagesAround])

  // Küçük resim çekmecesi açıldığında görünür PDF sayfalarını ısıt
  useEffect(() => {
    if (!showThumbs || isImageMode) return
    const limit = Math.min(totalPages, 24)
    for (let i = 0; i < limit; i++) {
      void renderPdfPage(i)
    }
  }, [showThumbs, isImageMode, totalPages, renderPdfPage])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (rootRef.current) {
        await rootRef.current.requestFullscreen()
      }
    } catch {}
  }

  const pageLabel = useMemo(() => {
    if (totalPages <= 0) return '0 / 0'
    if (isMobile || currentPage === 0 || currentPage >= totalPages - 1) {
      return `${currentPage + 1} / ${totalPages}`
    }
    const right = Math.min(totalPages, currentPage + 2)
    return `${currentPage + 1}–${right} / ${totalPages}`
  }, [currentPage, totalPages, isMobile])

  const handleZoomIn = () => setZoom((z) => Math.min(2.6, +(z + 0.35).toFixed(2)))
  const handleZoomOut = () =>
    setZoom((z) => {
      const next = Math.max(1, +(z - 0.35).toFixed(2))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  const handleZoomReset = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[90] flex flex-col select-none text-white"
      style={{
        background: 'radial-gradient(ellipse at center, #272a32 0%, #14161b 70%, #0d0f13 100%)',
      }}
    >
      {/* Üst Bar (Londra Gazete / FlipHTML5 koyu minimal bar) */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-black/45 px-3 py-2.5 backdrop-blur-md sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
            {source.title}
          </h2>
          {source.date && (
            <p className="truncate text-[11px] text-white/60">
              {source.date} {totalPages > 0 ? `· ${totalPages} sayfa` : ''}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {source.onDownloadSinglePdf ? (
            <button
              type="button"
              onClick={source.onDownloadSinglePdf}
              disabled={source.downloadingPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/90 px-2.5 py-1.5 text-xs font-semibold text-black transition hover:bg-amber-400 disabled:opacity-60"
              title="Tüm sayfaları tek PDF olarak indir"
            >
              <Icon name="Download" size={14} />
              <span className="hidden sm:inline">
                {source.downloadingPdf ? source.downloadProgress || 'PDF Hazırlanıyor...' : 'Tek PDF İndir'}
              </span>
            </button>
          ) : source.pdfUrl ? (
            <a
              href={source.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/90 px-2.5 py-1.5 text-xs font-semibold text-black transition hover:bg-amber-400"
              title="Orijinal PDF'i indir / yeni sekmede aç"
            >
              <Icon name="Download" size={14} />
              <span className="hidden sm:inline">PDF İndir</span>
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition hover:bg-white/15"
            title={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
          >
            <Icon name={isFullscreen ? 'Minimize2' : 'Maximize2'} size={15} />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-red-500/80"
            title="Kapat (Esc)"
          >
            <Icon name="X" size={16} />
          </button>
        </div>
      </div>

      {/* Orta Flipbook Sahnesi */}
      <div
        ref={stageRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden"
        onPointerDown={(e) => {
          if (zoom <= 1) return
          isPanningRef.current = true
          panStartRef.current = { x: e.clientX, y: e.clientY, origX: pan.x, origY: pan.y }
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!isPanningRef.current || zoom <= 1) return
          setPan({
            x: panStartRef.current.origX + (e.clientX - panStartRef.current.x),
            y: panStartRef.current.origY + (e.clientY - panStartRef.current.y),
          })
        }}
        onPointerUp={() => {
          isPanningRef.current = false
        }}
        onDoubleClick={() => {
          if (zoom > 1) handleZoomReset()
          else setZoom(1.8)
        }}
      >
        {loading && (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
            <p className="text-sm font-medium text-white/85">Gazete sayfaları hazırlanıyor...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="mx-4 max-w-md rounded-2xl border border-white/15 bg-black/60 p-6 text-center backdrop-blur-md">
            <Icon name="AlertCircle" size={38} className="mx-auto mb-3 text-amber-400" />
            <p className="text-sm font-semibold text-white">{loadError}</p>
            {source.pdfUrl && (
              <a
                href={source.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-black hover:bg-amber-400"
              >
                <Icon name="ExternalLink" size={14} />
                Doğrudan PDF Olarak Aç
              </a>
            )}
          </div>
        )}

        {/* Sol / Sağ Sayfa Çevirme Okları */}
        {!loading && !loadError && totalPages > 1 && (
          <>
            <button
              type="button"
              onClick={() => flipRef.current?.flipPrev()}
              disabled={currentPage <= 0}
              className="absolute left-2 z-20 hidden h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/90 shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/75 disabled:opacity-25 sm:flex"
              title="Önceki Sayfa (←)"
            >
              <Icon name="ChevronLeft" size={24} />
            </button>
            <button
              type="button"
              onClick={() => flipRef.current?.flipNext()}
              disabled={currentPage >= totalPages - 1}
              className="absolute right-2 z-20 hidden h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/90 shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-black/75 disabled:opacity-25 sm:flex"
              title="Sonraki Sayfa (→)"
            >
              <Icon name="ChevronRight" size={24} />
            </button>
          </>
        )}

        {/* Gerçekçi 3D Flipbook Tuvali */}
        <div
          className="transition-transform duration-150 ease-out"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            cursor: zoom > 1 ? 'grab' : 'default',
            display: loading || loadError ? 'none' : 'block',
          }}
        >
          <div
            ref={bookHostRef}
            className="shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
            style={{ pointerEvents: zoom > 1 ? 'none' : 'auto' }}
          />
        </div>
      </div>

      {/* Küçük Resim (Thumbnail) Çekmecesi */}
      {showThumbs && !loading && !loadError && totalPages > 0 && (
        <div className="border-t border-white/10 bg-black/75 px-3 py-2.5 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto pb-1">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const thumbSrc = isImageMode
                ? source.pages?.[idx]?.thumb || source.pages?.[idx]?.img || ''
                : renderedUrlsRef.current.get(idx) || ''
              const isActive =
                idx === currentPage || (!isMobile && currentPage > 0 && idx === currentPage + 1)
              return (
                <button
                  key={`${idx}-${thumbVersion}`}
                  type="button"
                  onClick={() => {
                    flipRef.current?.turnToPage(idx)
                    setCurrentPage(idx)
                    warmPagesAround(idx, totalPages)
                  }}
                  className={`relative flex h-20 w-14 shrink-0 flex-col items-center justify-center overflow-hidden rounded-md border-2 bg-neutral-800 transition ${
                    isActive ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  {thumbSrc ? (
                    <img src={thumbSrc} alt={`Sayfa ${idx + 1}`} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-semibold text-white/70">{idx + 1}</span>
                  )}
                  <span className="absolute bottom-0 inset-x-0 bg-black/70 py-0.5 text-center text-[9px] font-bold text-white">
                    {idx + 1}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Alt Yüzen Koyu Kontrol Çubuğu (FlipHTML5 / Londra Gazete düzeni) */}
      <div className="border-t border-white/10 bg-black/60 px-3 py-2 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              flipRef.current?.turnToPage(0)
              setCurrentPage(0)
            }}
            disabled={currentPage <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
            title="İlk Sayfa"
          >
            <Icon name="ChevronsLeft" size={16} />
          </button>

          <button
            type="button"
            onClick={() => flipRef.current?.flipPrev()}
            disabled={currentPage <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
            title="Önceki Sayfa"
          >
            <Icon name="ChevronLeft" size={17} />
          </button>

          <span className="min-w-[74px] rounded-md bg-white/10 px-2.5 py-1 text-center font-mono text-xs font-semibold text-white">
            {pageLabel}
          </span>

          <button
            type="button"
            onClick={() => flipRef.current?.flipNext()}
            disabled={currentPage >= totalPages - 1}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
            title="Sonraki Sayfa"
          >
            <Icon name="ChevronRight" size={17} />
          </button>

          <button
            type="button"
            onClick={() => {
              const last = Math.max(0, totalPages - 1)
              flipRef.current?.turnToPage(last)
              setCurrentPage(last)
              warmPagesAround(last, totalPages)
            }}
            disabled={currentPage >= totalPages - 1}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
            title="Son Sayfa"
          >
            <Icon name="ChevronsRight" size={16} />
          </button>

          <div className="mx-1 h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => setShowThumbs((v) => !v)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              showThumbs ? 'bg-amber-500 text-black' : 'text-white/80 hover:bg-white/10'
            }`}
            title="Sayfa Küçük Resimleri"
          >
            <Icon name="LayoutGrid" size={16} />
          </button>

          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
            title="Uzaklaştır"
          >
            <Icon name="ZoomOut" size={16} />
          </button>

          {zoom > 1 && (
            <button
              type="button"
              onClick={handleZoomReset}
              className="rounded-md bg-white/10 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-white/20"
              title="Yakınlaştırmayı Sıfırla"
            >
              %{Math.round(zoom * 100)}
            </button>
          )}

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 2.6}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
            title="Yakınlaştır"
          >
            <Icon name="ZoomIn" size={16} />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              soundOn ? 'text-amber-400 hover:bg-white/10' : 'text-white/40 hover:bg-white/10'
            }`}
            title={soundOn ? 'Sayfa çevirme sesini kapat' : 'Sayfa çevirme sesini aç'}
          >
            <Icon name={soundOn ? 'Volume2' : 'VolumeX'} size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
