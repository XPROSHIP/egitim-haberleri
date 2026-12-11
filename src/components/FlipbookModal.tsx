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
  if (val > maxAbs) return maxAbs + (val - maxAbs) * 0.25
  if (val < -maxAbs) return -maxAbs + (val + maxAbs) * 0.25
  return val
}

function clampVal(val: number, maxAbs: number): number {
  if (maxAbs <= 0) return 0
  return Math.max(-maxAbs, Math.min(maxAbs, val))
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

  // Sayfa görsel önbellekleri: standart + yüksek çözünürlüklü (HD zoom)
  const renderedUrlsRef = useRef<Map<number, string>>(new Map())
  const renderedHeightRef = useRef<Map<number, number>>(new Map())
  const renderingSetRef = useRef<Set<string>>(new Set())
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const bookSizeRef = useRef<{ w: number; h: number }>({ w: 900, h: 640 })

  const [totalPages, setTotalPages] = useState<number>(() => source.pages?.length || 0)
  const [currentPage, setCurrentPage] = useState<number>(0)
  const [aspectRatio, setAspectRatio] = useState<number>(0.707)
  const [loading, setLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string>('')
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  )
  const [viewportTick, setViewportTick] = useState<number>(0)
  const [soundOn, setSoundOn] = useState<boolean>(true)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  )
  const [showThumbs, setShowThumbs] = useState<boolean>(false)
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isSpringing, setIsSpringing] = useState<boolean>(false)
  const [thumbVersion, setThumbVersion] = useState<number>(0)

  const soundOnRef = useRef(soundOn)
  soundOnRef.current = soundOn
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom
  const panRef = useRef(pan)
  panRef.current = pan
  const currentPageRef = useRef(currentPage)
  currentPageRef.current = currentPage

  // Panning + köşe/kenar sürükleme takibi
  const isPanningRef = useRef(false)
  const panStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 })
  const downInfoRef = useRef<{ x: number; y: number; inEdge: boolean; moved: boolean }>({
    x: 0,
    y: 0,
    inEdge: false,
    moved: false,
  })

  const isImageMode = Boolean(source.pages && source.pages.length > 0 && !source.pdfUrl)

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
    // Kapak (tek sayfa) veya açık 2'li sayfa genişliğini hesaba kat
    const isSingle = isMobile || currentPageRef.current === 0 || currentPageRef.current >= totalPages - 1
    const visibleBookW = isSingle ? bookSizeRef.current.w * (isMobile ? 1 : 0.55) : bookSizeRef.current.w
    const visibleBookH = bookSizeRef.current.h
    const scaledW = visibleBookW * z
    const scaledH = visibleBookH * z
    return {
      maxX: Math.max(0, (scaledW - stageW) / 2 + 24),
      maxY: Math.max(0, (scaledH - stageH) / 2 + 24),
    }
  }, [isMobile, totalPages])

  const clampPanWithSpring = useCallback(
    (targetZoom: number, rawX: number, rawY: number, animate = true) => {
      const { maxX, maxY } = getPanBounds(targetZoom)
      const cx = clampVal(rawX, maxX)
      const cy = clampVal(rawY, maxY)
      setIsSpringing(animate)
      setPan({ x: cx, y: cy })
    },
    [getPanBounds],
  )

  // Ekran boyutu / tam ekran geçişinde kitabı yeniden boyutlandır
  useEffect(() => {
    let timer: number | null = null
    const onResize = () => {
      setIsMobile(window.innerWidth < 768)
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(() => setViewportTick((t) => t + 1), 160)
    }
    const onFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(() => setViewportTick((t) => t + 1), 120)
    }
    window.addEventListener('resize', onResize)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('fullscreenchange', onFs)
    }
  }, [])

  // Klavye kısayolları ve çıkış temizliği
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {})
        }
        onClose()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        flipRef.current?.flipNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        flipRef.current?.flipPrev()
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(3.5, +(z + 0.35).toFixed(2)))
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
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {})
      }
    }
  }, [onClose, clampPanWithSpring])

  // PDF sayfasını hedef piksel yüksekliğinde (standart veya HD zoom) çizip img'e uygula
  const renderPdfPage = useCallback(async (pageIdx0: number, desiredHeight = 1450) => {
    const pdf = pdfDocRef.current
    if (!pdf || pageIdx0 < 0 || pageIdx0 >= pdf.numPages) return
    const existingH = renderedHeightRef.current.get(pageIdx0) || 0
    if (existingH >= desiredHeight - 100) return

    const jobKey = `${pageIdx0}_${desiredHeight}`
    if (renderingSetRef.current.has(jobKey)) return
    renderingSetRef.current.add(jobKey)

    try {
      const page = await pdf.getPage(pageIdx0 + 1)
      const baseVp = page.getViewport({ scale: 1 })
      const clampedH = Math.min(3400, Math.max(1050, desiredHeight))
      const scale = Math.min(3.6, Math.max(1.0, clampedH / Math.max(1, baseVp.height)))
      const vp = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.round(vp.width)
      canvas.height = Math.round(vp.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise

      const quality = desiredHeight > 1900 ? 0.94 : 0.89
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality))
      if (!blob) return
      const objUrl = URL.createObjectURL(blob)

      const prevUrl = renderedUrlsRef.current.get(pageIdx0)
      renderedUrlsRef.current.set(pageIdx0, objUrl)
      renderedHeightRef.current.set(pageIdx0, clampedH)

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
      if (prevUrl) {
        window.setTimeout(() => URL.revokeObjectURL(prevUrl), 400)
      }
      if (existingH === 0) setThumbVersion((v) => v + 1)
    } catch {
      // sessiz geç
    } finally {
      renderingSetRef.current.delete(jobKey)
    }
  }, [])

  const warmPagesAround = useCallback(
    (centerIdx: number, count: number) => {
      if (isImageMode) return
      const baseH = window.innerWidth < 768 ? 1250 : 1550
      const targets = [centerIdx, centerIdx + 1, centerIdx + 2, centerIdx - 1, centerIdx + 3]
      for (const idx of targets) {
        if (idx >= 0 && idx < count) {
          void renderPdfPage(idx, baseH)
        }
      }
    },
    [isImageMode, renderPdfPage],
  )

  // Zoom yapıldığında görünen sayfaları GERÇEK HD PDF çözünürlüğünde (3200px'e kadar) yeniden çiz!
  useEffect(() => {
    if (isImageMode || loading || loadError || totalPages <= 0 || zoom <= 1.15) return
    const timer = window.setTimeout(() => {
      const targetH = Math.min(3400, Math.round(1450 * zoom))
      void renderPdfPage(currentPage, targetH)
      if (!isMobile && currentPage > 0 && currentPage + 1 < totalPages) {
        void renderPdfPage(currentPage + 1, targetH)
      }
    }, 150)
    return () => window.clearTimeout(timer)
  }, [zoom, currentPage, isMobile, isImageMode, loading, loadError, totalPages, renderPdfPage])

  // PDF veya görsel kaynağını aç
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    setCurrentPage(0)

    if (isImageMode && source.pages) {
      setTotalPages(source.pages.length)
      // İlk görselin gerçek en-boy oranını ölç (ör. Yeni Şafak 1858x3000 -> 0.619)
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
    }
  }, [isImageMode, source.pdfUrl, source.pages])

  // PageFlip motorunu oluştur — TÜM sayfalar yumuşak kağıt (`soft`), sert kapak YOK!
  useEffect(() => {
    if (loading || loadError || totalPages <= 0) return
    const host = bookHostRef.current
    const stage = stageRef.current
    if (!host || !stage) return

    const savedPage = currentPageRef.current

    if (flipRef.current) {
      try {
        flipRef.current.destroy()
      } catch {}
      flipRef.current = null
    }
    host.innerHTML = ''

    const stageW = Math.max(300, stage.clientWidth - (isMobile ? 14 : 64))
    const stageH = Math.max(320, stage.clientHeight - (isMobile ? 16 : 26))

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

    bookSizeRef.current = { w: isMobile ? pageW : pageW * 2, h: pageH }

    const pageNodes: HTMLElement[] = []
    for (let i = 0; i < totalPages; i++) {
      const pageEl = document.createElement('div')
      pageEl.className = 'zen-fb-page'
      // Tüm sayfalar (ilk ve son dahil) yumuşak gazete kağıdı — sert kapak değil!
      pageEl.setAttribute('data-density', 'soft')
      pageEl.style.cssText =
        'position:relative;width:100%;height:100%;background:#fbfaf6;overflow:hidden;user-select:none;-webkit-user-select:none;'

      const img = document.createElement('img')
      img.setAttribute('data-fb-page', String(i))
      img.alt = `${source.title} Sayfa ${i + 1}`
      img.draggable = false
      img.style.cssText =
        'width:100%;height:100%;object-fit:contain;display:block;background:#fbfaf6;transition:opacity 180ms ease;image-rendering:auto;'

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
            'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:#f2eee6;color:#6b6358;font-size:12px;font-weight:600;'
          spin.innerHTML = `<div style="width:24px;height:24px;border:2.5px solid #c9973f;border-top-color:transparent;border-radius:9999px;animation:spin 0.8s linear infinite;"></div><span>Sayfa ${i + 1}</span>`
          pageEl.appendChild(spin)
        }
      }

      // Gazete orta katlama gölgesi (gerçek dergi/gazete derinliği)
      const spineShadow = document.createElement('div')
      spineShadow.style.cssText =
        i % 2 === 1
          ? 'pointer-events:none;position:absolute;top:0;bottom:0;right:0;width:34px;background:linear-gradient(to left, rgba(0,0,0,0.26), rgba(0,0,0,0.08) 42%, transparent);'
          : i > 0
            ? 'pointer-events:none;position:absolute;top:0;bottom:0;left:0;width:34px;background:linear-gradient(to right, rgba(0,0,0,0.26), rgba(0,0,0,0.08) 42%, transparent);'
            : 'pointer-events:none;position:absolute;top:0;bottom:0;left:0;width:14px;background:linear-gradient(to right, rgba(0,0,0,0.16), transparent);'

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
      maxWidth: 1400,
      minHeight: 300,
      maxHeight: 1800,
      drawShadow: true,
      maxShadowOpacity: 0.52,
      flippingTime: 680,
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
    pf.on('flip', (e: any) => {
      const idx = typeof e?.data === 'number' ? e.data : 0
      setCurrentPage(idx)
      playFlipSound()
      warmPagesAround(idx, totalPages)
    })

    flipRef.current = pf
    warmPagesAround(savedPage, totalPages)

    return () => {
      try {
        pf.destroy()
      } catch {}
      flipRef.current = null
    }
  }, [loading, loadError, totalPages, isMobile, aspectRatio, viewportTick, isImageMode, source.pages, source.title, playFlipSound, warmPagesAround])

  // Tıklayınca otomatik çevirmeyi engelle — SADECE kenar/köşeden tutup sürükleyince çevir!
  useEffect(() => {
    const wrap = bookWrapRef.current
    if (!wrap) return

    const isInCornerOrEdge = (clientX: number, clientY: number): boolean => {
      const rect = wrap.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return false
      const rx = (clientX - rect.left) / rect.width
      const ry = (clientY - rect.top) / rect.height
      // Sol/sağ dış %20 kenarlar veya köşeler
      return rx <= 0.22 || rx >= 0.78 || ry <= 0.14 || ry >= 0.86
    }

    const onMouseDownCapture = (e: MouseEvent) => {
      if (zoomRef.current > 1.01) {
        e.stopPropagation()
        return
      }
      const inEdge = isInCornerOrEdge(e.clientX, e.clientY)
      downInfoRef.current = { x: e.clientX, y: e.clientY, inEdge, moved: false }
      if (!inEdge) {
        // Sayfa ortasına tıklama/çift tıklama PageFlip'e gitmesin (yanlışlıkla sayfa çevirmesin)
        e.stopPropagation()
      }
    }

    const onMouseMoveCapture = (e: MouseEvent) => {
      const d = downInfoRef.current
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) {
        d.moved = true
      }
    }

    const onTouchStartCapture = (e: TouchEvent) => {
      if (zoomRef.current > 1.01 || e.touches.length > 1) {
        e.stopPropagation()
        return
      }
      const t = e.touches[0]
      const inEdge = isInCornerOrEdge(t.clientX, t.clientY)
      downInfoRef.current = { x: t.clientX, y: t.clientY, inEdge, moved: false }
      if (!inEdge) {
        e.stopPropagation()
      }
    }

    wrap.addEventListener('mousedown', onMouseDownCapture, true)
    wrap.addEventListener('mousemove', onMouseMoveCapture, true)
    wrap.addEventListener('touchstart', onTouchStartCapture, { capture: true, passive: true })
    return () => {
      wrap.removeEventListener('mousedown', onMouseDownCapture, true)
      wrap.removeEventListener('mousemove', onMouseMoveCapture, true)
      wrap.removeEventListener('touchstart', onTouchStartCapture, true)
    }
  }, [loading, loadError])

  // Mouse tekerleği (wheel) ile imleç odaklı pürüzsüz zoom
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.16 : 0.86
      const prevZ = zoomRef.current
      const nextZ = Math.max(1, Math.min(3.5, +(prevZ * factor).toFixed(3)))
      if (nextZ === prevZ) return

      const rect = stage.getBoundingClientRect()
      const cx = e.clientX - rect.left - rect.width / 2
      const cy = e.clientY - rect.top - rect.height / 2
      const ratio = nextZ / prevZ
      const nextX = cx - (cx - panRef.current.x) * ratio
      const nextY = cy - (cy - panRef.current.y) * ratio

      setZoom(nextZ)
      if (nextZ <= 1.01) {
        setIsSpringing(true)
        setPan({ x: 0, y: 0 })
      } else {
        clampPanWithSpring(nextZ, nextX, nextY, false)
      }
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [clampPanWithSpring])

  // Thumbnail çekmecesi açılınca sayfaları ısıt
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
    if (totalPages <= 0) return '0 / 0'
    if (isMobile || currentPage === 0 || currentPage >= totalPages - 1) {
      return `${currentPage + 1} / ${totalPages}`
    }
    const right = Math.min(totalPages, currentPage + 2)
    return `${currentPage + 1}–${right} / ${totalPages}`
  }, [currentPage, totalPages, isMobile])

  const handleZoomIn = () => {
    const next = Math.min(3.5, +(zoom + 0.4).toFixed(2))
    setZoom(next)
    clampPanWithSpring(next, pan.x, pan.y, true)
  }
  const handleZoomOut = () => {
    const next = Math.max(1, +(zoom - 0.4).toFixed(2))
    setZoom(next)
    clampPanWithSpring(next, pan.x, pan.y, true)
  }
  const handleZoomReset = () => {
    setZoom(1)
    setIsSpringing(true)
    setPan({ x: 0, y: 0 })
  }

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[95] flex flex-col select-none text-white overflow-hidden"
      style={
        isMobile
          ? { background: 'radial-gradient(ellipse at center, #1d2026 0%, #101216 75%, #090a0d 100%)' }
          : {
              backgroundImage: "url('/wood-bg.jpg')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundColor: '#2a1c12',
            }
      }
    >
      {/* Sol Üst Köşede Şık Yüzen Gazete Adı (Londra Gazete tarzı, arkaplanı boğmadan) */}
      <div className="pointer-events-none absolute top-3 left-4 z-30 flex flex-col drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
        <span className="font-serif text-base font-bold tracking-wide text-amber-50 sm:text-xl">
          {source.title}
        </span>
        {source.date && (
          <span className="text-[11px] font-medium text-amber-100/75">
            {source.date} {totalPages > 0 ? `· ${totalPages} sayfa` : ''}
          </span>
        )}
      </div>

      {/* Sağ Üst Köşede Minimal Yüzen Aksiyonlar */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5">
        {source.onDownloadSinglePdf ? (
          <button
            type="button"
            onClick={source.onDownloadSinglePdf}
            disabled={source.downloadingPdf}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-black/50 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md transition hover:bg-black/75 disabled:opacity-60"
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
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-black/50 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md transition hover:bg-black/75"
            title="Orijinal PDF'i indir"
          >
            <Icon name="Download" size={14} />
            <span className="hidden sm:inline">PDF İndir</span>
          </a>
        ) : null}

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white/90 shadow-lg backdrop-blur-md transition hover:bg-black/80"
          title={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
        >
          <Icon name={isFullscreen ? 'Minimize2' : 'Maximize2'} size={15} />
        </button>

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white shadow-lg backdrop-blur-md transition hover:bg-red-600/85"
          title="Kapat (Esc)"
        >
          <Icon name="X" size={17} />
        </button>
      </div>

      {/* Orta Flipbook Sahnesi (Wheel Zoom + Çift Tıklama Zoom + Lastik Geri Sekmeli Pan) */}
      <div
        ref={stageRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden pt-10 pb-14"
        onPointerDown={(e) => {
          if (zoom <= 1.01) return
          isPanningRef.current = true
          setIsSpringing(false)
          panStartRef.current = { x: e.clientX, y: e.clientY, origX: pan.x, origY: pan.y }
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!isPanningRef.current || zoom <= 1.01) return
          const rawX = panStartRef.current.origX + (e.clientX - panStartRef.current.x)
          const rawY = panStartRef.current.origY + (e.clientY - panStartRef.current.y)
          const { maxX, maxY } = getPanBounds(zoom)
          // Sayfa dışına çekilince lastik direnci uygula
          setPan({
            x: applyRubberBand(rawX, maxX),
            y: applyRubberBand(rawY, maxY),
          })
        }}
        onPointerUp={() => {
          if (!isPanningRef.current) return
          isPanningRef.current = false
          // Bırakınca dışarı taşan kısmı lastik gibi yumuşakça geri sektir
          clampPanWithSpring(zoom, panRef.current.x, panRef.current.y, true)
        }}
        onPointerCancel={() => {
          if (!isPanningRef.current) return
          isPanningRef.current = false
          clampPanWithSpring(zoom, panRef.current.x, panRef.current.y, true)
        }}
        onDoubleClick={(e) => {
          const stage = stageRef.current
          if (!stage) return
          if (zoom > 1.15) {
            handleZoomReset()
          } else {
            const targetZ = 2.2
            const rect = stage.getBoundingClientRect()
            const cx = e.clientX - rect.left - rect.width / 2
            const cy = e.clientY - rect.top - rect.height / 2
            setZoom(targetZ)
            clampPanWithSpring(targetZ, -cx * (targetZ - 1), -cy * (targetZ - 1), true)
          }
        }}
      >
        {loading && (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-black/55 px-6 py-5 text-center backdrop-blur-md">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
            <p className="text-sm font-medium text-white/90">Gazete sayfaları hazırlanıyor...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="mx-4 max-w-md rounded-2xl border border-white/15 bg-black/70 p-6 text-center backdrop-blur-md">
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

        {/* Gerçekçi Yumuşak Kağıt Flipbook Tuvali */}
        <div
          ref={bookWrapRef}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transition: isSpringing
              ? 'transform 280ms cubic-bezier(0.22, 1.25, 0.36, 1)'
              : 'none',
            cursor: zoom > 1.01 ? 'grab' : 'default',
            display: loading || loadError ? 'none' : 'block',
            willChange: 'transform',
          }}
        >
          <div
            ref={bookHostRef}
            className="shadow-[0_26px_80px_rgba(0,0,0,0.78)]"
            style={{ pointerEvents: zoom > 1.01 ? 'none' : 'auto' }}
          />
        </div>
      </div>

      {/* Küçük Resim (Thumbnail) Çekmecesi */}
      {showThumbs && !loading && !loadError && totalPages > 0 && (
        <div className="absolute right-0 bottom-14 left-0 z-30 border-t border-white/15 bg-black/80 px-3 py-2.5 backdrop-blur-md">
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
                  <span className="absolute right-0 bottom-0 left-0 bg-black/75 py-0.5 text-center text-[9px] font-bold text-white">
                    {idx + 1}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Alt Yüzen Şeffaf Kontrol Çubuğu (FlipHTML5 / Londra Gazete düzeni) */}
      <div className="pointer-events-none absolute right-0 bottom-2.5 left-0 z-30 flex justify-center px-2">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/15 bg-black/65 px-3 py-1.5 shadow-2xl backdrop-blur-md sm:gap-1.5">
          <button
            type="button"
            onClick={() => {
              flipRef.current?.turnToPage(0)
              setCurrentPage(0)
            }}
            disabled={currentPage <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 disabled:opacity-30"
            title="İlk Sayfa"
          >
            <Icon name="ChevronsLeft" size={16} />
          </button>

          <button
            type="button"
            onClick={() => flipRef.current?.flipPrev()}
            disabled={currentPage <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 disabled:opacity-30"
            title="Önceki Sayfa"
          >
            <Icon name="ChevronLeft" size={17} />
          </button>

          <span className="min-w-[74px] rounded-full bg-white/10 px-2.5 py-1 text-center font-mono text-xs font-semibold text-amber-50">
            {pageLabel}
          </span>

          <button
            type="button"
            onClick={() => flipRef.current?.flipNext()}
            disabled={currentPage >= totalPages - 1}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 disabled:opacity-30"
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
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 disabled:opacity-30"
            title="Son Sayfa"
          >
            <Icon name="ChevronsRight" size={16} />
          </button>

          <div className="mx-0.5 h-5 w-px bg-white/20" />

          <button
            type="button"
            onClick={() => setShowThumbs((v) => !v)}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
              showThumbs ? 'bg-amber-500 text-black' : 'text-white/85 hover:bg-white/15'
            }`}
            title="Sayfa Küçük Resimleri"
          >
            <Icon name="LayoutGrid" size={15} />
          </button>

          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 disabled:opacity-30"
            title="Uzaklaştır (-)"
          >
            <Icon name="ZoomOut" size={15} />
          </button>

          {zoom > 1.01 && (
            <button
              type="button"
              onClick={handleZoomReset}
              className="rounded-full bg-amber-500/25 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/40"
              title="Yakınlaştırmayı Sıfırla"
            >
              %{Math.round(zoom * 100)}
            </button>
          )}

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 3.5}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 disabled:opacity-30"
            title="Yakınlaştır (+)"
          >
            <Icon name="ZoomIn" size={15} />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
              soundOn ? 'text-amber-300 hover:bg-white/15' : 'text-white/40 hover:bg-white/15'
            }`}
            title={soundOn ? 'Sayfa çevirme sesini kapat' : 'Sayfa çevirme sesini aç'}
          >
            <Icon name={soundOn ? 'Volume2' : 'VolumeX'} size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
