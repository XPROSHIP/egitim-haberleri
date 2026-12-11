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

function applyRubberBand(val: number, maxAbs: number): number {
  if (maxAbs <= 0) return val * 0.22
  if (val > maxAbs) return maxAbs + (val - maxAbs) * 0.24
  if (val < -maxAbs) return -maxAbs + (val + maxAbs) * 0.24
  return val
}

function clampVal(val: number, maxAbs: number): number {
  if (maxAbs <= 0) return 0
  return Math.max(-maxAbs, Math.min(maxAbs, val))
}

function getVisiblePages(currentPage: number, totalPages: number, isMobile: boolean): number[] {
  if (totalPages <= 0) return []
  const clamped = Math.max(0, Math.min(totalPages - 1, currentPage))
  if (isMobile) return [clamped]
  if (clamped === 0) return [0]
  const left = clamped % 2 === 1 ? clamped : clamped - 1
  if (left + 1 < totalPages) return [left, left + 1]
  return [left]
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
  const bookWrapRef = useRef<HTMLDivElement | null>(null)
  const bookHostRef = useRef<HTMLDivElement | null>(null)
  const flipRef = useRef<PageFlip | null>(null)
  const pdfDocRef = useRef<any>(null)
  const pdfLoadingTaskRef = useRef<any>(null)

  // Doğrudan DOM düğüm referansları (PageFlip sayfaları sanallaştırsa bile kaybolmaz!)
  const pageDomRef = useRef<Map<number, { img: HTMLImageElement; spin: HTMLElement | null }>>(new Map())
  const renderedUrlsRef = useRef<Map<number, string>>(new Map())
  const renderedHeightRef = useRef<Map<number, number>>(new Map())
  const renderingSetRef = useRef<Set<string>>(new Set())
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const pageBoxRef = useRef<{ w: number; h: number }>({ w: 450, h: 640 })
  const lastStageSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 })
  const lastWheelFlipMsRef = useRef<number>(0)

  const [totalPages, setTotalPages] = useState<number>(() => source.pages?.length || 0)
  const [currentPage, setCurrentPage] = useState<number>(0)
  const [aspectRatio, setAspectRatio] = useState<number>(0.707)
  const [pageBox, setPageBox] = useState<{ w: number; h: number }>({ w: 450, h: 640 })
  const [loading, setLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string>('')
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  )
  const [stageLayoutTick, setStageLayoutTick] = useState<number>(0)
  const [soundOn, setSoundOn] = useState<boolean>(true)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  )
  const [showThumbs, setShowThumbs] = useState<boolean>(false)
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isSpringing, setIsSpringing] = useState<boolean>(false)
  const [isPanning, setIsPanning] = useState<boolean>(false)
  const [renderVersion, setRenderVersion] = useState<number>(0)

  const soundOnRef = useRef(soundOn)
  soundOnRef.current = soundOn
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom
  const panRef = useRef(pan)
  panRef.current = pan
  const currentPageRef = useRef(currentPage)
  currentPageRef.current = currentPage

  const isPanningRef = useRef(false)
  const panCapturedRef = useRef(false)
  const panStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 })

  const isImageMode = Boolean(source.pages && source.pages.length > 0 && !source.pdfUrl)

  const visiblePages = useMemo(
    () => getVisiblePages(currentPage, totalPages, isMobile),
    [currentPage, totalPages, isMobile],
  )
  const visiblePagesRef = useRef<number[]>(visiblePages)
  visiblePagesRef.current = visiblePages

  const resetZoom = useCallback(() => {
    setZoom(1)
    setIsSpringing(false)
    setPan({ x: 0, y: 0 })
  }, [])

  const handleClose = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    }
    onClose()
  }, [onClose])

  const playFlipSound = useCallback(() => {
    if (!soundOnRef.current) return
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio('/sounds/flip.mp3')
        audioRef.current.volume = 0.58
      }
      const a = audioRef.current
      a.currentTime = 0
      void a.play().catch(() => {})
    } catch {}
  }, [])

  const getPanBounds = useCallback((z: number) => {
    const stage = stageRef.current
    if (!stage || z <= 1.01) return { maxX: 0, maxY: 0 }
    const stageW = stage.clientWidth
    const stageH = stage.clientHeight
    const pageCount = Math.max(1, visiblePagesRef.current.length)
    // Zoom katmanında tekli sayfalar (kapak/son sayfa/mobil) tam ortaya hizalı, çift sayfalar 2*pageW genişliğindedir.
    // Bu sayede hem sol kenar ekranın soluna hem sağ kenar ekranın sağına birebir sabitlenir!
    const contentW = pageBoxRef.current.w * pageCount * z
    const contentH = pageBoxRef.current.h * z
    return {
      maxX: contentW > stageW ? (contentW - stageW) / 2 + 16 : 0,
      maxY: contentH > stageH ? (contentH - stageH) / 2 + 16 : 0,
    }
  }, [])

  const clampPanWithSpring = useCallback(
    (targetZoom: number, rawX: number, rawY: number, animate = true) => {
      const { maxX, maxY } = getPanBounds(targetZoom)
      setIsSpringing(animate)
      setPan({ x: clampVal(rawX, maxX), y: clampVal(rawY, maxY) })
    },
    [getPanBounds],
  )

  // Yalnızca anlamlı pencere boyutu değişikliklerinde kitabı yeniden ölçekle (tam ekran açılışında gereksiz sıfırlama yapma!)
  useEffect(() => {
    let timer: number | null = null
    const checkResize = () => {
      setIsMobile(window.innerWidth < 768)
      const stage = stageRef.current
      if (!stage) return
      const w = stage.clientWidth
      const h = stage.clientHeight
      const dw = Math.abs(w - lastStageSizeRef.current.w)
      const dh = Math.abs(h - lastStageSizeRef.current.h)
      if (w > 120 && h > 120 && (dw > 60 || dh > 60)) {
        if (timer) window.clearTimeout(timer)
        timer = window.setTimeout(() => setStageLayoutTick((t) => t + 1), 160)
      }
    }
    const onFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
      checkResize()
    }
    window.addEventListener('resize', checkResize)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('resize', checkResize)
      document.removeEventListener('fullscreenchange', onFs)
    }
  }, [])

  // Klavye kısayolları ve body scroll kilidi
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (zoomRef.current > 1.01) resetZoom()
        flipRef.current?.flipNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (zoomRef.current > 1.01) resetZoom()
        flipRef.current?.flipPrev()
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => {
          const next = Math.min(4, +(z + 0.35).toFixed(2))
          clampPanWithSpring(next, panRef.current.x, panRef.current.y, true)
          return next
        })
      } else if (e.key === '-') {
        setZoom((z) => {
          const next = Math.max(1, +(z - 0.35).toFixed(2))
          clampPanWithSpring(next, panRef.current.x, panRef.current.y, true)
          return next
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [handleClose, clampPanWithSpring, resetZoom])

  // PDF sayfasını OpenJPEG WASM destekli gerçek HD çözünürlükle çiz (zoom yapıldıkça 4200px'e kadar)
  const renderPdfPage = useCallback(async (pageIdx0: number, desiredHeight = 1550) => {
    const pdf = pdfDocRef.current
    if (!pdf || pageIdx0 < 0 || pageIdx0 >= pdf.numPages) return
    const clampedH = Math.min(4200, Math.max(1100, Math.round(desiredHeight)))
    const existingH = renderedHeightRef.current.get(pageIdx0) || 0
    if (existingH >= clampedH - 120) return

    const jobKey = `${pageIdx0}_${clampedH}`
    if (renderingSetRef.current.has(jobKey)) return
    renderingSetRef.current.add(jobKey)

    try {
      const page = await pdf.getPage(pageIdx0 + 1)
      const baseVp = page.getViewport({ scale: 1 })
      const scale = Math.min(5.0, Math.max(1.0, clampedH / Math.max(1, baseVp.height)))
      const vp = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.round(vp.width)
      canvas.height = Math.round(vp.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise

      const quality = clampedH > 1900 ? 0.96 : 0.91
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality))
      if (!blob) return
      const objUrl = URL.createObjectURL(blob)

      const prevUrl = renderedUrlsRef.current.get(pageIdx0)
      renderedUrlsRef.current.set(pageIdx0, objUrl)
      renderedHeightRef.current.set(pageIdx0, clampedH)

      const dom = pageDomRef.current.get(pageIdx0)
      if (dom) {
        dom.img.src = objUrl
        dom.img.style.opacity = '1'
        if (dom.spin) dom.spin.style.display = 'none'
      }
      if (prevUrl) {
        window.setTimeout(() => URL.revokeObjectURL(prevUrl), 800)
      }
      // Her çözünürlük yükselmesinde HD zoom katmanının da anında taze net görseli almasını sağla
      setRenderVersion((v) => v + 1)
    } catch {
      // sessiz geç
    } finally {
      renderingSetRef.current.delete(jobKey)
    }
  }, [])

  const warmPagesAround = useCallback(
    (centerIdx: number, count: number) => {
      if (isImageMode) return
      const baseH = window.innerWidth < 768 ? 1300 : 1550
      const targets = [centerIdx, centerIdx + 1, centerIdx + 2, centerIdx - 1, centerIdx + 3]
      for (const idx of targets) {
        if (idx >= 0 && idx < count) {
          void renderPdfPage(idx, baseH)
        }
      }
    },
    [isImageMode, renderPdfPage],
  )

  // Zoom yapıldığında görünür sayfaları gerçek ekran DPI * zoom piksel çözünürlüğüyle yeniden çiz
  useEffect(() => {
    if (isImageMode || loading || loadError || totalPages <= 0 || zoom <= 1.05) return
    const timer = window.setTimeout(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const targetH = Math.min(4200, Math.round(pageBoxRef.current.h * zoom * dpr))
      for (const idx of visiblePages) {
        void renderPdfPage(idx, targetH)
      }
    }, 90)
    return () => window.clearTimeout(timer)
  }, [zoom, visiblePages, isImageMode, loading, loadError, totalPages, renderPdfPage])

  // PDF veya görsel kaynağını aç
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    setCurrentPage(0)

    if (isImageMode && source.pages) {
      setTotalPages(source.pages.length)
      const firstImgUrl = source.pages[0]?.img || source.pages[0]?.thumb || ''
      if (firstImgUrl) {
        const probe = new Image()
        probe.onload = () => {
          if (!cancelled && probe.naturalWidth > 0 && probe.naturalHeight > 0) {
            setAspectRatio(Math.min(1.05, Math.max(0.52, probe.naturalWidth / probe.naturalHeight)))
          }
        }
        probe.src = firstImgUrl
      }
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
          wasmUrl: '/pdfjs-wasm/',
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
          setAspectRatio(Math.min(1.05, Math.max(0.52, vp1.width / vp1.height)))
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
      renderedHeightRef.current.clear()
      renderingSetRef.current.clear()
      pageDomRef.current.clear()
    }
  }, [isImageMode, source.pdfUrl, source.pages])

  // PageFlip motorunu kur — 1 frame sonra sahne kesin boyutunu alınca başlat (boş ekran riskini sıfırlar!)
  useEffect(() => {
    if (loading || loadError || totalPages <= 0) return
    let disposed = false

    const rafId = window.requestAnimationFrame(() => {
      if (disposed) return
      const host = bookHostRef.current
      const stage = stageRef.current
      if (!host || !stage) return

      const stageW = Math.max(300, (stage.clientWidth || window.innerWidth) - (isMobile ? 14 : 90))
      const stageH = Math.max(320, (stage.clientHeight || window.innerHeight - 96) - (isMobile ? 14 : 24))
      lastStageSizeRef.current = { w: stage.clientWidth, h: stage.clientHeight }

      const savedPage = currentPageRef.current

      if (flipRef.current) {
        try {
          flipRef.current.destroy()
        } catch {}
        flipRef.current = null
      }
      host.innerHTML = ''
      pageDomRef.current.clear()

      // ÖNEMLİ: PageFlip.destroy() kendine verilen blok elemanını DOM'dan siler (this.block.remove()).
      // React'in bookHostRef elemanını kaybetmemek için her seferinde taze bir alt sarmalayıcı oluşturuyoruz!
      const mountEl = document.createElement('div')
      host.appendChild(mountEl)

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

      pageBoxRef.current = { w: pageW, h: pageH }
      setPageBox({ w: pageW, h: pageH })

      const pageNodes: HTMLElement[] = []
      for (let i = 0; i < totalPages; i++) {
        const pageEl = document.createElement('div')
        pageEl.className = 'zen-fb-page'
        // Tüm sayfalar yumuşak gazete kağıdı (sert kapak yok!)
        pageEl.setAttribute('data-density', 'soft')
        pageEl.style.cssText =
          'position:relative;width:100%;height:100%;background:#ffffff;overflow:hidden;user-select:none;-webkit-user-select:none;'

        const img = document.createElement('img')
        img.alt = `${source.title} Sayfa ${i + 1}`
        img.draggable = false
        img.style.cssText =
          'width:100%;height:100%;object-fit:contain;display:block;background:#ffffff;transition:opacity 180ms ease;'

        let spin: HTMLElement | null = null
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
            spin = document.createElement('div')
            spin.style.cssText =
              'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:#f7f4ee;color:#6e6354;font-size:12px;font-weight:600;'
            spin.innerHTML = `<div style="width:24px;height:24px;border:2.5px solid #b88636;border-top-color:transparent;border-radius:9999px;animation:spin 0.8s linear infinite;"></div><span>Sayfa ${i + 1}</span>`
            pageEl.appendChild(spin)
          }
        }

        // Gerçekçi orta cilt gölgesi
        const spineShadow = document.createElement('div')
        spineShadow.style.cssText =
          i % 2 === 1
            ? 'pointer-events:none;position:absolute;top:0;bottom:0;right:0;width:36px;background:linear-gradient(to left, rgba(0,0,0,0.22), rgba(0,0,0,0.06) 44%, transparent);'
            : i > 0
              ? 'pointer-events:none;position:absolute;top:0;bottom:0;left:0;width:36px;background:linear-gradient(to right, rgba(0,0,0,0.22), rgba(0,0,0,0.06) 44%, transparent);'
              : 'pointer-events:none;position:absolute;top:0;bottom:0;left:0;width:12px;background:linear-gradient(to right, rgba(0,0,0,0.14), transparent);'

        pageEl.appendChild(img)
        pageEl.appendChild(spineShadow)
        mountEl.appendChild(pageEl)
        pageNodes.push(pageEl)
        pageDomRef.current.set(i, { img, spin })
      }

      const pf = new PageFlip(mountEl, {
        width: pageW,
        height: pageH,
        size: 'fixed',
        minWidth: 220,
        maxWidth: 1400,
        minHeight: 300,
        maxHeight: 1800,
        drawShadow: true,
        maxShadowOpacity: 0.45,
        flippingTime: 650,
        usePortrait: isMobile,
        startPage: Math.min(savedPage, Math.max(0, totalPages - 1)),
        startZIndex: 0,
        autoSize: false,
        showCover: true,
        mobileScrollSupport: false,
        swipeDistance: 24,
        clickEventForward: false,
        useMouseEvents: true,
        showPageCorners: true,
        disableFlipByClick: true,
      })

      pf.loadFromHTML(pageNodes)
      // page-flip showCover:true ayarı ilk ve son sayfayı otomatik "hard" yapar;
      // gazete deneyimi için tüm sayfaları tekrar "soft" yumuşak kağıt yapıyoruz.
      try {
        const pfAny = pf as unknown as {
          getPageCount?: () => number
          getPage?: (idx: number) => { setDensity?: (d: string) => void } | undefined
        }
        const pageCount = pfAny.getPageCount?.() ?? 0
        for (let i = 0; i < pageCount; i++) {
          pfAny.getPage?.(i)?.setDensity?.('soft')
        }
      } catch {}
      pf.on('flip', (e: any) => {
        const idx = typeof e?.data === 'number' ? e.data : 0
        setCurrentPage(idx)
        playFlipSound()
        warmPagesAround(idx, totalPages)
      })

      flipRef.current = pf
      warmPagesAround(savedPage, totalPages)
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
      if (flipRef.current) {
        try {
          flipRef.current.destroy()
        } catch {}
        flipRef.current = null
      }
    }
  }, [loading, loadError, totalPages, isMobile, aspectRatio, stageLayoutTick, isImageMode, source.pages, source.title, playFlipSound, warmPagesAround])

  // Tıklayınca otomatik çevirmeyi engelle — SADECE kenar/köşeden tutup sürükleyince çevir!
  useEffect(() => {
    const wrap = bookWrapRef.current
    if (!wrap) return

    const isInCornerOrEdge = (clientX: number, clientY: number): boolean => {
      const rect = wrap.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return false
      const rx = (clientX - rect.left) / rect.width
      const ry = (clientY - rect.top) / rect.height
      return rx <= 0.2 || rx >= 0.8 || ry <= 0.14 || ry >= 0.86
    }

    const onMouseDownCapture = (e: MouseEvent) => {
      if (zoomRef.current > 1.01) {
        e.stopPropagation()
        return
      }
      if (!isInCornerOrEdge(e.clientX, e.clientY)) {
        e.stopPropagation()
      }
    }

    const onTouchStartCapture = (e: TouchEvent) => {
      if (zoomRef.current > 1.01 || e.touches.length > 1) {
        e.stopPropagation()
        return
      }
      const t = e.touches[0]
      if (!isInCornerOrEdge(t.clientX, t.clientY)) {
        e.stopPropagation()
      }
    }

    wrap.addEventListener('mousedown', onMouseDownCapture, true)
    wrap.addEventListener('touchstart', onTouchStartCapture, { capture: true, passive: true })
    return () => {
      wrap.removeEventListener('mousedown', onMouseDownCapture, true)
      wrap.removeEventListener('touchstart', onTouchStartCapture, true)
    }
  }, [loading, loadError])

  // LONDRA GAZETE BİREBİR TEKERLEK (WHEEL) DAVRANIŞI:
  // - Zoom 1x iken: tekerlek ile SAYFA ÇEVİRİR (aşağı = sonraki, yukarı = önceki)
  // - Çift tıklayıp zoom yapınca (zoom > 1): tekerlek ile ZOOM IN / OUT yapar!
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const prevZ = zoomRef.current

      if (prevZ <= 1.01) {
        const now = Date.now()
        if (now - lastWheelFlipMsRef.current < 360) return
        if (Math.abs(e.deltaY) < 8) return
        lastWheelFlipMsRef.current = now
        if (e.deltaY > 0) {
          flipRef.current?.flipNext()
        } else {
          flipRef.current?.flipPrev()
        }
        return
      }

      // Zumlu modda tekerlek ile zoom in / out
      const factor = e.deltaY < 0 ? 1.16 : 0.86
      const nextZ = Math.max(1, Math.min(4, +(prevZ * factor).toFixed(3)))
      if (nextZ === prevZ) return

      if (nextZ <= 1.04) {
        resetZoom()
        return
      }

      const rect = stage.getBoundingClientRect()
      const cx = e.clientX - rect.left - rect.width / 2
      const cy = e.clientY - rect.top - rect.height / 2
      const ratio = nextZ / prevZ
      const nextX = cx - (cx - panRef.current.x) * ratio
      const nextY = cy - (cy - panRef.current.y) * ratio
      setZoom(nextZ)
      clampPanWithSpring(nextZ, nextX, nextY, false)
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [clampPanWithSpring, resetZoom])

  // Küçük resim çekmecesi açılınca sayfaları ısıt
  useEffect(() => {
    if (!showThumbs || isImageMode) return
    const limit = Math.min(totalPages, 24)
    for (let i = 0; i < limit; i++) {
      void renderPdfPage(i, 1200)
    }
  }, [showThumbs, isImageMode, totalPages, renderPdfPage])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {}
  }

  const pageLabel = useMemo(() => {
    if (totalPages <= 0 || visiblePages.length === 0) return '0/0'
    if (visiblePages.length === 1) {
      return `${visiblePages[0] + 1}/${totalPages}`
    }
    return `${visiblePages[0] + 1}-${visiblePages[1] + 1}/${totalPages}`
  }, [visiblePages, totalPages])

  const toggleZoomBtn = () => {
    if (zoom > 1.05) {
      resetZoom()
    } else {
      setZoom(2.2)
      clampPanWithSpring(2.2, 0, 0, false)
    }
  }

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[95] flex flex-col select-none text-white overflow-hidden"
      style={
        isMobile
          ? { background: '#121418' }
          : {
              backgroundImage: "url('/wood-bg.jpg')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundColor: '#d4ae7e',
            }
      }
    >
      {/* Üst İnce Koyu Şerit (Ekran görüntüsündeki Londra Gazete üst çubuğu) */}
      <div className="z-30 flex h-10 shrink-0 items-center justify-between bg-[#2b221a]/88 px-3.5 backdrop-blur-xs">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span className="truncate font-serif text-base font-black tracking-tight text-white sm:text-lg">
            {source.title}
          </span>
          {source.date && (
            <span className="hidden truncate text-[11px] font-medium text-white/65 sm:inline">
              {source.date}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="flex h-7 w-7 items-center justify-center rounded-md text-white/80 transition hover:bg-white/15 hover:text-white"
          title="Kapat (Esc)"
        >
          <Icon name="X" size={16} />
        </button>
      </div>

      {/* Orta Flipbook Sahnesi */}
      <div
        ref={stageRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden"
        style={{
          cursor: zoom > 1.01 ? (isPanning ? 'grabbing' : 'grab') : 'default',
          touchAction: zoom > 1.01 ? 'none' : 'auto',
        }}
        onPointerDown={(e) => {
          if (zoom <= 1.01 || e.button > 0) return
          isPanningRef.current = true
          panCapturedRef.current = false
          setIsPanning(true)
          setIsSpringing(false)
          panStartRef.current = { x: e.clientX, y: e.clientY, origX: pan.x, origY: pan.y }
        }}
        onPointerMove={(e) => {
          if (!isPanningRef.current || zoom <= 1.01) return
          const dx = e.clientX - panStartRef.current.x
          const dy = e.clientY - panStartRef.current.y
          if (!panCapturedRef.current && dx * dx + dy * dy > 9) {
            panCapturedRef.current = true
            try {
              ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
            } catch {}
          }
          const rawX = panStartRef.current.origX + dx
          const rawY = panStartRef.current.origY + dy
          const { maxX, maxY } = getPanBounds(zoom)
          setPan({
            x: applyRubberBand(rawX, maxX),
            y: applyRubberBand(rawY, maxY),
          })
        }}
        onPointerUp={(e) => {
          if (!isPanningRef.current) return
          isPanningRef.current = false
          setIsPanning(false)
          if (panCapturedRef.current) {
            panCapturedRef.current = false
            try {
              ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
            } catch {}
          }
          clampPanWithSpring(zoom, panRef.current.x, panRef.current.y, true)
        }}
        onPointerCancel={() => {
          if (!isPanningRef.current) return
          isPanningRef.current = false
          panCapturedRef.current = false
          setIsPanning(false)
          clampPanWithSpring(zoom, panRef.current.x, panRef.current.y, true)
        }}
        onDoubleClick={(e) => {
          const stage = stageRef.current
          if (!stage || loading || loadError) return
          if (zoom > 1.05) {
            resetZoom()
          } else {
            const targetZ = 2.2
            const rect = stage.getBoundingClientRect()
            const cx = e.clientX - rect.left - rect.width / 2
            const cy = e.clientY - rect.top - rect.height / 2
            // Masaüstünde tekli kapak sağ yarıda (+pageW/2), tekli son sayfa sol yarıda (-pageW/2) durur;
            // zoom katmanı tekli sayfayı ortaladığı için tıklanan noktanın gerçek konumunu haritala:
            let singleOffsetX = 0
            if (!isMobile && visiblePages.length === 1) {
              singleOffsetX = visiblePages[0] === 0 ? pageBoxRef.current.w / 2 : -pageBoxRef.current.w / 2
            }
            const px = cx - singleOffsetX
            setZoom(targetZ)
            clampPanWithSpring(targetZ, cx - px * targetZ, -cy * (targetZ - 1), false)
          }
        }}
      >
        {loading && (
          <div className="flex flex-col items-center gap-3 rounded-xl bg-[#2b221a]/80 px-6 py-5 text-center backdrop-blur-md">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-300 border-t-transparent" />
            <p className="text-xs font-semibold text-white/90">Gazete sayfaları hazırlanıyor...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="mx-4 max-w-md rounded-xl border border-white/15 bg-[#2b221a]/90 p-6 text-center backdrop-blur-md">
            <Icon name="AlertCircle" size={36} className="mx-auto mb-3 text-amber-300" />
            <p className="text-sm font-semibold text-white">{loadError}</p>
            {source.pdfUrl && (
              <a
                href={source.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-black hover:bg-amber-300"
              >
                <Icon name="ExternalLink" size={14} />
                Doğrudan PDF Olarak Aç
              </a>
            )}
          </div>
        )}

        {/* Ekranın En Solunda ve En Sağında İnce Zarif Oklar (Ekran görüntüsündeki gibi) */}
        {!loading && !loadError && totalPages > 1 && zoom <= 1.01 && (
          <>
            <button
              type="button"
              onClick={() => flipRef.current?.flipPrev()}
              disabled={currentPage <= 0}
              className="absolute left-2 z-20 hidden h-16 w-10 items-center justify-center text-white/75 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] transition hover:scale-110 hover:text-white disabled:opacity-20 sm:flex"
              title="Önceki Sayfa"
            >
              <Icon name="ChevronLeft" size={34} />
            </button>
            <button
              type="button"
              onClick={() => flipRef.current?.flipNext()}
              disabled={currentPage >= totalPages - 1}
              className="absolute right-2 z-20 hidden h-16 w-10 items-center justify-center text-white/75 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] transition hover:scale-110 hover:text-white disabled:opacity-20 sm:flex"
              title="Sonraki Sayfa"
            >
              <Icon name="ChevronRight" size={34} />
            </button>
          </>
        )}

        {/* Yumuşak Gazete Kağıdı 3D Flipbook Tuvali (Normal 1x okuma & köşeden sayfa çevirme) */}
        <div
          ref={bookWrapRef}
          style={{
            display: loading || loadError ? 'none' : 'block',
            visibility: zoom > 1.01 ? 'hidden' : 'visible',
            pointerEvents: zoom > 1.01 ? 'none' : 'auto',
          }}
        >
          <div
            ref={bookHostRef}
            className="shadow-[0_18px_50px_rgba(0,0,0,0.48)]"
          />
        </div>

        {/* Gerçek Piksel Boyutlu HD Zoom Katmanı (CSS scale() YOK -> Firefox/Chrome'da asla bulanıklaşmaz!) */}
        {!loading && !loadError && zoom > 1.01 && visiblePages.length > 0 && (
          <div
            data-rv={renderVersion}
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
          >
            <div
              className="flex shrink-0 bg-white shadow-[0_20px_56px_rgba(0,0,0,0.52)]"
              style={{
                width: `${Math.round(pageBox.w * zoom) * visiblePages.length}px`,
                height: `${Math.round(pageBox.h * zoom)}px`,
                transform: `translate(${Math.round(pan.x)}px, ${Math.round(pan.y)}px)`,
                transition: isSpringing
                  ? 'transform 260ms cubic-bezier(0.22, 1.25, 0.36, 1)'
                  : 'none',
              }}
            >
              {visiblePages.map((pageIdx, pos) => {
                const rawImg = isImageMode
                  ? source.pages?.[pageIdx]?.img || source.pages?.[pageIdx]?.thumb || ''
                  : renderedUrlsRef.current.get(pageIdx) || ''
                const isPair = visiblePages.length === 2
                return (
                  <div
                    key={pageIdx}
                    className="relative shrink-0 overflow-hidden bg-white"
                    style={{
                      width: `${Math.round(pageBox.w * zoom)}px`,
                      height: `${Math.round(pageBox.h * zoom)}px`,
                    }}
                  >
                    {rawImg && (
                      <img
                        src={rawImg}
                        alt={`${source.title} Sayfa ${pageIdx + 1}`}
                        draggable={false}
                        className="block h-full w-full object-contain"
                        onError={(e) => {
                          const el = e.currentTarget
                          if (isImageMode && !el.dataset.proxied && rawImg) {
                            el.dataset.proxied = '1'
                            el.src = buildProxiedImageUrl(rawImg)
                          }
                        }}
                      />
                    )}
                    {isPair && pos === 0 && (
                      <div
                        className="pointer-events-none absolute top-0 right-0 bottom-0"
                        style={{
                          width: `${Math.round(32 * zoom)}px`,
                          background:
                            'linear-gradient(to left, rgba(0,0,0,0.2), rgba(0,0,0,0.05) 45%, transparent)',
                        }}
                      />
                    )}
                    {isPair && pos === 1 && (
                      <div
                        className="pointer-events-none absolute top-0 bottom-0 left-0"
                        style={{
                          width: `${Math.round(32 * zoom)}px`,
                          background:
                            'linear-gradient(to right, rgba(0,0,0,0.2), rgba(0,0,0,0.05) 45%, transparent)',
                        }}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Küçük Resim (Thumbnail) Çekmecesi */}
      {showThumbs && !loading && !loadError && totalPages > 0 && (
        <div className="z-30 border-t border-white/15 bg-[#241c15]/92 px-3 py-2.5 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto pb-1">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const thumbSrc = isImageMode
                ? source.pages?.[idx]?.thumb || source.pages?.[idx]?.img || ''
                : renderedUrlsRef.current.get(idx) || ''
              const isActive =
                idx === currentPage || (!isMobile && currentPage > 0 && idx === currentPage + 1)
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (zoomRef.current > 1.01) resetZoom()
                    flipRef.current?.turnToPage(idx)
                    setCurrentPage(idx)
                    warmPagesAround(idx, totalPages)
                  }}
                  className={`relative flex h-20 w-14 shrink-0 flex-col items-center justify-center overflow-hidden rounded border-2 bg-neutral-800 transition ${
                    isActive ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  {thumbSrc ? (
                    <img src={thumbSrc} alt={`Sayfa ${idx + 1}`} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-semibold text-white/70">{idx + 1}</span>
                  )}
                  <span className="absolute right-0 bottom-0 left-0 bg-black/75 py-0.5 text-center text-[9px] font-bold text-white">
                    {idx + 1}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Alt İnce Koyu Bar — Londra Gazete Birebir Sol / Orta / Sağ Düzeni */}
      <div className="z-30 flex h-10 shrink-0 items-center justify-between bg-[#2b221a]/92 px-3 backdrop-blur-xs">
        {/* Sol Grup: Küçük Resimler, Zoom, Ses */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowThumbs((v) => !v)}
            className={`flex h-7 w-7 items-center justify-center rounded transition ${
              showThumbs ? 'bg-amber-400 text-black' : 'text-white/80 hover:bg-white/15'
            }`}
            title="Sayfa Küçük Resimleri"
          >
            <Icon name="LayoutGrid" size={15} />
          </button>

          <button
            type="button"
            onClick={toggleZoomBtn}
            className={`flex h-7 w-7 items-center justify-center rounded transition ${
              zoom > 1.05 ? 'bg-amber-400/25 text-amber-300' : 'text-white/80 hover:bg-white/15'
            }`}
            title={zoom > 1.05 ? 'Yakınlaştırmayı Sıfırla' : 'Yakınlaştır (Çift tıkla)'}
          >
            <Icon name={zoom > 1.05 ? 'ZoomOut' : 'ZoomIn'} size={15} />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className={`flex h-7 w-7 items-center justify-center rounded transition ${
              soundOn ? 'text-white/90 hover:bg-white/15' : 'text-white/35 hover:bg-white/15'
            }`}
            title={soundOn ? 'Sayfa çevirme sesini kapat' : 'Sayfa çevirme sesini aç'}
          >
            <Icon name={soundOn ? 'Volume2' : 'VolumeX'} size={15} />
          </button>
        </div>

        {/* Orta Grup: İlk, Önceki, 6-7/16 Sayfa Kutusu, Sonraki, Son */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              if (zoomRef.current > 1.01) resetZoom()
              flipRef.current?.turnToPage(0)
              setCurrentPage(0)
            }}
            disabled={currentPage <= 0}
            className="flex h-7 w-7 items-center justify-center rounded text-white/80 hover:bg-white/15 disabled:opacity-30"
            title="İlk Sayfa"
          >
            <Icon name="ChevronsLeft" size={15} />
          </button>

          <button
            type="button"
            onClick={() => {
              if (zoomRef.current > 1.01) resetZoom()
              flipRef.current?.flipPrev()
            }}
            disabled={currentPage <= 0}
            className="flex h-7 w-7 items-center justify-center rounded text-white/80 hover:bg-white/15 disabled:opacity-30"
            title="Önceki Sayfa"
          >
            <Icon name="ChevronLeft" size={16} />
          </button>

          <span className="min-w-[58px] rounded bg-white/95 px-2 py-0.5 text-center font-mono text-[11px] font-bold text-neutral-900">
            {pageLabel}
          </span>

          <button
            type="button"
            onClick={() => {
              if (zoomRef.current > 1.01) resetZoom()
              flipRef.current?.flipNext()
            }}
            disabled={currentPage >= totalPages - 1}
            className="flex h-7 w-7 items-center justify-center rounded text-white/80 hover:bg-white/15 disabled:opacity-30"
            title="Sonraki Sayfa"
          >
            <Icon name="ChevronRight" size={16} />
          </button>

          <button
            type="button"
            onClick={() => {
              if (zoomRef.current > 1.01) resetZoom()
              const last = Math.max(0, totalPages - 1)
              flipRef.current?.turnToPage(last)
              setCurrentPage(last)
              warmPagesAround(last, totalPages)
            }}
            disabled={currentPage >= totalPages - 1}
            className="flex h-7 w-7 items-center justify-center rounded text-white/80 hover:bg-white/15 disabled:opacity-30"
            title="Son Sayfa"
          >
            <Icon name="ChevronsRight" size={15} />
          </button>
        </div>

        {/* Sağ Grup: Tek PDF İndir, Tam Ekran */}
        <div className="flex items-center gap-1">
          {source.onDownloadSinglePdf ? (
            <button
              type="button"
              onClick={source.onDownloadSinglePdf}
              disabled={source.downloadingPdf}
              className="flex h-7 items-center gap-1 rounded px-2 text-xs font-semibold text-white/85 hover:bg-white/15 disabled:opacity-50"
              title="Tüm sayfaları tek PDF olarak indir"
            >
              <Icon name="Download" size={14} />
              {source.downloadingPdf && (
                <span className="hidden text-[10.5px] sm:inline">{source.downloadProgress || 'PDF...'}</span>
              )}
            </button>
          ) : source.pdfUrl ? (
            <a
              href={source.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="flex h-7 w-7 items-center justify-center rounded text-white/85 hover:bg-white/15"
              title="PDF İndir"
            >
              <Icon name="Download" size={14} />
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="flex h-7 w-7 items-center justify-center rounded text-white/85 hover:bg-white/15"
            title={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
          >
            <Icon name={isFullscreen ? 'Minimize2' : 'Maximize2'} size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
