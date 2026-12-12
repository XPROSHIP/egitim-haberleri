import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link } from 'react-router-dom'
import { ChevronUp } from 'lucide-react'
import { getCategory } from '../data/categories'
import { useArticle } from '../lib/api'
import { formatDate } from '../lib/format'
import { playWhoosh } from '../lib/sound'
import type { NewsItem } from '../types'
import { CategoryBadge } from './NewsCard'
import { Cover } from './Cover'
import { Icon } from './Icon'

/** Bir haberin ekranda kalma süresi */
const SLIDE_MS = 6000

interface DragSession {
  pointerId: number
  startX: number
  startY: number
  startOffset: number
  lastY: number
  lastTime: number
  velocity: number
  didDrag: boolean
  downTime: number
}

function normalizeForCompare(s: string) {
  return s
    .toLocaleLowerCase('tr')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Instagram hikâyeleri benzeri tam ekran haber oynatıcı.
 *
 * Kontroller:
 * - Sağ/sol yarıya tıklama, ok tuşları, boşluk (sonraki), Esc (kapat).
 * - Fare tekerleği (scroll) veya dokunmatik/fare ile yukarı-aşağı çekme:
 *   haberin tam metnini görselin üzerine kaydırarak açar, ters yönde kapatır.
 */
export function StoryViewer({
  open,
  items,
  startIndex,
  onClose,
}: {
  open: boolean
  items: NewsItem[]
  startIndex: number
  onClose: () => void
}) {
  const [index, setIndex] = useState(startIndex)
  const [slideDir, setSlideDir] = useState<1 | -1>(1)
  const indexRef = useRef(startIndex)
  const [isHolding, setIsHolding] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const enteredFullscreenRef = useRef(false)

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null }
      const active = Boolean(document.fullscreenElement || doc.webkitFullscreenElement)
      setIsFullscreen(active)
      if (!active) enteredFullscreenRef.current = false
    }
    syncFs()
    document.addEventListener('fullscreenchange', syncFs)
    document.addEventListener('webkitfullscreenchange', syncFs)
    return () => {
      document.removeEventListener('fullscreenchange', syncFs)
      document.removeEventListener('webkitfullscreenchange', syncFs)
    }
  }, [])

  const exitFullscreenIfOwned = useCallback(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void> | void
    }
    if (enteredFullscreenRef.current && (document.fullscreenElement || doc.webkitFullscreenElement)) {
      enteredFullscreenRef.current = false
      if (document.exitFullscreen) void document.exitFullscreen().catch(() => {})
      else if (doc.webkitExitFullscreen) void doc.webkitExitFullscreen()
    }
  }, [])

  const handleClose = useCallback(() => {
    exitFullscreenIfOwned()
    onClose()
  }, [exitFullscreenIfOwned, onClose])

  const toggleFullscreen = useCallback(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void> | void
    }
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void
    }
    if (document.fullscreenElement || doc.webkitFullscreenElement) {
      enteredFullscreenRef.current = false
      if (document.exitFullscreen) void document.exitFullscreen().catch(() => {})
      else if (doc.webkitExitFullscreen) void doc.webkitExitFullscreen()
    } else {
      enteredFullscreenRef.current = true
      if (el.requestFullscreen) void el.requestFullscreen().catch(() => { enteredFullscreenRef.current = false })
      else if (el.webkitRequestFullscreen) void el.webkitRequestFullscreen()
    }
  }, [])

  useEffect(() => {
    if (!open) exitFullscreenIfOwned()
  }, [open, exitFullscreenIfOwned])

  const [scrollOffset, setScrollOffset] = useState(0)
  const scrollOffsetRef = useRef(0)
  const maxScrollRef = useRef(0)
  const momentumRafRef = useRef<number | null>(null)
  const dragRef = useRef<DragSession | null>(null)

  const frameRef = useRef<HTMLDivElement | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const headerRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  const [metrics, setMetrics] = useState({
    viewportH: 480,
    headerH: 100,
    contentH: 220,
  })

  const clamp = useCallback((i: number, len: number) => Math.min(Math.max(i, 0), Math.max(len - 1, 0)), [])

  const stopMomentum = useCallback(() => {
    if (momentumRafRef.current !== null) {
      window.cancelAnimationFrame(momentumRafRef.current)
      momentumRafRef.current = null
    }
  }, [])

  const applyScrollOffset = useCallback((nextVal: number) => {
    const clamped = Math.min(Math.max(nextVal, 0), maxScrollRef.current)
    scrollOffsetRef.current = clamped
    setScrollOffset(clamped)
  }, [])

  /** Belirtilen sıraya git; sonun dışındaysa hikâyeleri kapat */
  const goTo = useCallback(
    (target: number) => {
      stopMomentum()
      dragRef.current = null
      setIsDragging(false)
      setIsHolding(false)
      scrollOffsetRef.current = 0
      setScrollOffset(0)

      if (target >= items.length) {
        onClose()
        return
      }
      const next = clamp(target, items.length)
      if (next !== indexRef.current) {
        const dir: 1 | -1 = next > indexRef.current ? 1 : -1
        setSlideDir(dir)
        playWhoosh(dir)
      }
      indexRef.current = next
      setIndex(next)
    },
    [clamp, items.length, onClose, stopMomentum],
  )

  const step = useCallback((delta: number) => goTo(indexRef.current + delta), [goTo])

  /* index'in aynası: geri çağrılar (klavye, tıklama, zamanlayıcı) render dışında okur */
  useEffect(() => {
    indexRef.current = index
  }, [index])

  /* Yeni açılışta ya da başlangıç değiştiğinde sıfırla (render sırasında düzeltme) */
  const [lastOpen, setLastOpen] = useState(open)
  const [lastStart, setLastStart] = useState(startIndex)
  if (open !== lastOpen || startIndex !== lastStart) {
    setLastOpen(open)
    setLastStart(startIndex)
    setIndex(open ? clamp(startIndex, items.length) : 0)
    setScrollOffset(0)
    scrollOffsetRef.current = 0
  }

  const activeIndex = clamp(index, items.length)
  const item = items.length > 0 ? items[activeIndex] : undefined
  const { item: fullItem, isBodyLoading: bodyLoading } = useArticle(open && item ? item.slug : undefined)

  /* Tam haber metni paragraflarını hazırla (özet + tekrar etmeyen gövde paragrafları) */
  const extraParagraphs = useMemo(() => {
    if (!item) return []
    const rawBody = fullItem?.body && fullItem.body.length > 0 ? fullItem.body : item.body
    if (!Array.isArray(rawBody) || rawBody.length === 0) return []

    const excerptNorm = normalizeForCompare(item.excerpt || '')
    const out: string[] = []

    for (let i = 0; i < rawBody.length; i++) {
      const p = String(rawBody[i] ?? '').trim()
      if (!p) continue
      if (i === 0 && excerptNorm) {
        const firstNorm = normalizeForCompare(p)
        const prefix = firstNorm.slice(0, 60)
        const excPrefix = excerptNorm.slice(0, 60)
        if (
          firstNorm === excerptNorm ||
          (prefix.length >= 25 && excerptNorm.includes(prefix)) ||
          (excPrefix.length >= 25 && firstNorm.includes(excPrefix))
        ) {
          continue
        }
      }
      out.push(p)
    }
    return out
  }, [item, fullItem])

  /* İçerik ve pencere boyutlarını ölç */
  useEffect(() => {
    if (!open || !item) return

    const measure = () => {
      const vpH = viewportRef.current?.clientHeight || 480
      const hdH = headerRef.current?.offsetHeight || 100
      const ctH = contentRef.current?.scrollHeight || 220
      setMetrics((prev) =>
        prev.viewportH === vpH && prev.headerH === hdH && prev.contentH === ctH
          ? prev
          : { viewportH: vpH, headerH: hdH, contentH: ctH },
      )
    }

    measure()
    const raf1 = window.requestAnimationFrame(measure)
    const t1 = window.setTimeout(measure, 180)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (ro) {
      if (viewportRef.current) ro.observe(viewportRef.current)
      if (headerRef.current) ro.observe(headerRef.current)
      if (contentRef.current) ro.observe(contentRef.current)
    }
    return () => {
      window.cancelAnimationFrame(raf1)
      window.clearTimeout(t1)
      ro?.disconnect()
    }
  }, [open, item?.id, extraParagraphs.length, fullItem?.body?.length])

  const collapsedH = Math.min(metrics.viewportH * 0.48, Math.max(150, metrics.headerH + 74))
  const innerViewportH = Math.max(120, metrics.viewportH - 28)
  const targetExpandedH = Math.min(metrics.viewportH, Math.max(collapsedH, metrics.contentH + 28))
  const expandRange = Math.max(0, targetExpandedH - collapsedH)
  const overflowScroll = Math.max(0, metrics.contentH - innerViewportH)
  const maxScroll = expandRange + overflowScroll

  useEffect(() => {
    maxScrollRef.current = maxScroll
    if (scrollOffsetRef.current > maxScroll) {
      applyScrollOffset(maxScroll)
    }
  }, [maxScroll, applyScrollOffset])

  const clampedOffset = Math.min(scrollOffset, maxScroll)
  const panelHeight = Math.min(metrics.viewportH, collapsedH + clampedOffset)
  const innerShift = Math.max(0, clampedOffset - expandRange)
  const revealRatio =
    expandRange > 0
      ? Math.min(1, clampedOffset / expandRange)
      : maxScroll > 0
        ? Math.min(1, clampedOffset / maxScroll)
        : 0

  /* Otomatik ilerleme — basılı tutulduğunda, sürüklenirken veya metin kaydırılmışken duraklar */
  const effectivelyPaused = isHolding || isDragging || clampedOffset > 4

  useEffect(() => {
    if (!open || items.length === 0 || effectivelyPaused) return
    const timer = window.setInterval(() => step(1), SLIDE_MS)
    return () => window.clearInterval(timer)
  }, [open, items.length, step, effectivelyPaused])

  /* Fare tekerleği (scroll wheel) ile haber metnini görsel üzerinde kaydır */
  useEffect(() => {
    const el = frameRef.current
    if (!open || !el) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      stopMomentum()
      let dy = e.deltaY
      if (e.deltaMode === 1) dy *= 28
      else if (e.deltaMode === 2) dy *= 300
      if (dy === 0) return
      applyScrollOffset(scrollOffsetRef.current + dy * 0.9)
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [open, applyScrollOffset, stopMomentum])

  /* Temizlik: kapanışta ya da unmount'ta animasyon döngüsünü durdur */
  useEffect(() => {
    if (!open) stopMomentum()
    return () => stopMomentum()
  }, [open, stopMomentum])

  /* Klavye kontrolleri */
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault()
        step(1)
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        step(-1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, step, onClose])

  /* Arkadaki sayfa kaymasın */
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  /* Tarayıcının geri tuşu hikâyeyi kapatsın */
  useEffect(() => {
    if (!open) return
    const marker = `eh-story-${Date.now()}`
    window.history.pushState({ [marker]: true }, '')
    const onPop = () => onClose()
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      // Kapatılırken eklediğimiz geçmiş kaydını temizle
      if (window.history.state?.[marker]) window.history.back()
    }
  }, [open, onClose])

  /* Dokunmatik & Fare basılı tutup yukarı-aşağı çekme + tek tıkla sağ/sol geçiş */
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if ((e.target as HTMLElement).closest('a, button')) return

    stopMomentum()
    setIsHolding(true)
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: scrollOffsetRef.current,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocity: 0,
      didDrag: false,
      downTime: performance.now(),
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return

    const dyFromStart = d.startY - e.clientY
    const dxFromStart = e.clientX - d.startX

    if (!d.didDrag && Math.abs(dyFromStart) > 6 && Math.abs(dyFromStart) >= Math.abs(dxFromStart)) {
      d.didDrag = true
      setIsDragging(true)
      try {
        frameRef.current?.setPointerCapture?.(e.pointerId)
      } catch {}
    }

    if (d.didDrag) {
      const now = performance.now()
      const dt = Math.max(1, now - d.lastTime)
      const instV = (d.lastY - e.clientY) / dt
      d.velocity = d.velocity * 0.4 + instV * 0.6
      d.lastY = e.clientY
      d.lastTime = now
      applyScrollOffset(d.startOffset + dyFromStart)
    }
  }

  const finishPointer = (e: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    dragRef.current = null
    setIsHolding(false)
    setIsDragging(false)

    try {
      if (frameRef.current?.hasPointerCapture?.(e.pointerId)) {
        frameRef.current.releasePointerCapture(e.pointerId)
      }
    } catch {}

    if (cancelled) return

    if (d.didDrag) {
      // Ataletli akıcı kaydırma (momentum glide)
      let v = d.velocity * 16
      if (Math.abs(v) > 0.6) {
        const tick = () => {
          v *= 0.91
          const next = scrollOffsetRef.current + v
          applyScrollOffset(next)
          if (Math.abs(v) < 0.3 || next <= 0 || next >= maxScrollRef.current) {
            momentumRafRef.current = null
            return
          }
          momentumRafRef.current = window.requestAnimationFrame(tick)
        }
        momentumRafRef.current = window.requestAnimationFrame(tick)
      }
      return
    }

    // Yatay swipe ile önceki / sonraki habere geçiş
    const dxTotal = e.clientX - d.startX
    const dyTotal = e.clientY - d.startY
    if (Math.abs(dxTotal) > 52 && Math.abs(dxTotal) > Math.abs(dyTotal) * 1.25) {
      step(dxTotal < 0 ? 1 : -1)
      return
    }

    // Dikey sürükleme yapılmadıysa ve kısa bir dokunuşsa: sol/sağ yarı ile haber değiştir
    const elapsed = performance.now() - d.downTime
    const totalMove = Math.hypot(dxTotal, dyTotal)
    if (elapsed < 320 && totalMove < 10 && frameRef.current) {
      const rect = frameRef.current.getBoundingClientRect()
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width)
      step(relX < 0.5 ? -1 : 1)
    }
  }

  if (!open || items.length === 0 || !item) return null

  const cat = getCategory(item.category)
  // Bir önceki kart arkada kalıp hafif küçülerek "destek" hissi verir.
  const prev = activeIndex > 0 ? items[activeIndex - 1] : null

  const hasMoreBelow = clampedOffset < maxScroll - 8
  const hasScrolledAbove = innerShift > 4
  const contentMask =
    hasScrolledAbove && hasMoreBelow
      ? 'linear-gradient(to bottom, transparent 0%, black 18px, black calc(100% - 22px), transparent 100%)'
      : hasScrolledAbove
        ? 'linear-gradient(to bottom, transparent 0%, black 18px, black 100%)'
        : hasMoreBelow
          ? 'linear-gradient(to bottom, black 0%, black calc(100% - 22px), transparent 100%)'
          : undefined

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${cat.name} hikâyeleri — ${activeIndex + 1} / ${items.length}`}
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur"
    >
      {/* 9:16'ya yakın, ortalanmış hikâye karesi */}
      <div
        ref={frameRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, false)}
        onPointerCancel={(e) => finishPointer(e, true)}
        style={{ touchAction: 'none' }}
        className="relative mx-auto h-full w-full max-w-[480px] cursor-grab select-none overflow-hidden bg-black active:cursor-grabbing"
      >
        {/* Arka kart (önceki haber) — kart desteği efekti. */}
        {prev && (
          <div
            key={`prev-${prev.id}`}
            aria-hidden="true"
            className="absolute inset-0 origin-top transition-all duration-300"
            style={{ transform: 'translateY(2.5%) scale(0.94)', opacity: 0.4 }}
          >
            <Cover
              id={prev.id}
              category={prev.category}
              image={prev.source.image}
              className="absolute inset-0 size-full"
            />
            <div className="absolute inset-0 bg-black/70" />
          </div>
        )}

        {/* Görsel + dinamik karartma; haber değişince yönlü kayma animasyonuyla girer */}
        <div
          key={item.id}
          className="pointer-events-none absolute inset-0"
          style={{
            animation: `${slideDir >= 0 ? 'eh-story-next' : 'eh-story-prev'} 360ms cubic-bezier(0.22, 1, 0.36, 1) both`,
          }}
        >
          <Cover
            id={item.id}
            category={item.category}
            image={item.source.image}
            className="absolute inset-0 size-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/80" />
          <div
            className="absolute inset-0 bg-black backdrop-blur-[2px] transition-opacity duration-150"
            style={{ opacity: revealRatio * 0.82 }}
          />
        </div>

        {/* Üst bar: kategori adı, sayaç, ilerleme çubukları, kapatma */}
        <div className="pointer-events-auto absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/80 via-black/45 to-transparent px-4 pt-4 pb-5">
          <div className="flex items-center gap-3">
            <span
              className="grid size-7 shrink-0 place-items-center rounded-full"
              style={{ background: cat.color }}
            >
              <Icon name="Newspaper" size={14} className="text-white" />
            </span>

            <span className="truncate text-[0.8125rem] font-semibold text-white">{cat.name}</span>

            <span className="tnum ml-auto shrink-0 text-[0.75rem] font-medium text-white/60">
              {activeIndex + 1} / {items.length}
            </span>

            <button
              type="button"
              aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
              title={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
              onClick={toggleFullscreen}
              className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white/20"
            >
              <Icon name={isFullscreen ? 'Minimize2' : 'Maximize2'} size={16} />
            </button>

            <button
              type="button"
              aria-label="Hikâyeleri kapat"
              onClick={handleClose}
              className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white/20"
            >
              <Icon name="X" size={18} />
            </button>
          </div>

          {/* Her haber için bir segment (Instagram tarzı dolan akış çizgisi) */}
          <div className="mt-3 flex gap-1" aria-hidden="true">
            {items.map((n, i) => (
              <div
                key={n.id}
                className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"
              >
                {i < activeIndex ? (
                  <div className="size-full bg-white" />
                ) : i === activeIndex ? (
                  <div
                    key={`bar-${n.id}-${activeIndex}`}
                    className="size-full origin-left bg-white"
                    style={{
                      animation: `story-progress ${SLIDE_MS}ms linear forwards`,
                      animationPlayState: effectivelyPaused ? 'paused' : 'running',
                    }}
                  />
                ) : (
                  <div className="h-full w-0 bg-white" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Orta görünüm alanı: üst bar (76px) ile alt işlem çubuğu (76px) arası */}
        <div
          ref={viewportRef}
          className="pointer-events-none absolute inset-x-0 top-[76px] bottom-[76px] z-20 overflow-hidden"
        >
          {/* Alt kısımdan yukarı doğru büyüyerek tam metni açan haber penceresi */}
          <div
            className="absolute inset-x-0 bottom-0 overflow-hidden px-5"
            style={{
              height: `${panelHeight}px`,
              transition: isDragging ? 'none' : 'height 120ms ease-out',
            }}
          >
            {/* İnce tutamaç ve ilk açılış ipucu */}
            <div className="mb-2 flex flex-col items-center gap-1">
              <span className="h-1 w-9 rounded-full bg-white/30" />
              {clampedOffset <= 4 && (maxScroll > 12 || bodyLoading) && (
                <span className="inline-flex items-center gap-1 text-[0.65rem] font-medium tracking-wide text-white/55">
                  <ChevronUp size={11} />
                  <span>Yukarı kaydır · Tam metin</span>
                </span>
              )}
            </div>

            <div
              key={`${item.id}-viewport`}
              className="relative h-[calc(100%-26px)] overflow-hidden"
              style={{
                ...(contentMask
                  ? {
                      maskImage: contentMask,
                      WebkitMaskImage: contentMask,
                    }
                  : {}),
                animation: `${slideDir >= 0 ? 'eh-story-next' : 'eh-story-prev'} 340ms cubic-bezier(0.22, 1, 0.36, 1) both`,
              }}
            >
              {/* ÖNEMLİ: Kaydırılan iç düğümde CSS keyframe transform animasyonu OLMAMALI,
                  aksi halde animation-fill-mode: both satır içi translate3d'yi kilitleyip kaydırmayı bozar! */}
              <div
                ref={contentRef}
                className="pb-12 pr-2"
                style={{
                  transform: `translate3d(0, -${innerShift}px, 0)`,
                  transition: isDragging ? 'none' : 'transform 110ms ease-out',
                }}
              >
                <div ref={headerRef}>
                  <CategoryBadge slug={item.category} size="sm" />

                  <h2 className="mt-2.5 text-[1.5rem] leading-[1.18] font-extrabold tracking-tight text-white">
                    {item.title}
                  </h2>

                  <p className="tnum mt-2 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-white/55">
                    <span className="truncate">{item.source.name}</span>
                    <span>·</span>
                    <span>{formatDate(item.publishedAt, 'tr')}</span>
                  </p>
                </div>

                {/* Giriş / özet paragrafı */}
                <p className="mt-3 text-[0.875rem] leading-relaxed text-white/85">
                  {item.excerpt}
                </p>

                {/* Haberin tam metni (scroll / yukarı sürükleme ile görünür) */}
                {extraParagraphs.length > 0 && (
                  <div className="mt-3.5 space-y-3 border-t border-white/10 pt-3.5">
                    {extraParagraphs.map((p, idx) =>
                      p.startsWith('## ') ? (
                        <h3
                          key={idx}
                          className="pt-1 text-[0.9375rem] font-bold leading-snug text-white"
                        >
                          {p.slice(3).trim()}
                        </h3>
                      ) : (
                        <p key={idx} className="text-[0.875rem] leading-relaxed text-white/82">
                          {p}
                        </p>
                      ),
                    )}
                  </div>
                )}

                {bodyLoading && extraParagraphs.length === 0 && (
                  <p className="mt-3 text-[0.75rem] text-white/45">Haberin devamı yükleniyor…</p>
                )}
              </div>
            </div>

            {/* Sağ kenarda dikey okuma ilerleme göstergesi */}
            {clampedOffset > 4 && maxScroll > 0 && (
              <div
                aria-hidden="true"
                className="absolute top-3 right-1.5 bottom-2 w-[2.5px] overflow-hidden rounded-full bg-white/15"
              >
                <div
                  className="w-full rounded-full bg-white/80"
                  style={{ height: `${Math.max(10, Math.round((clampedOffset / maxScroll) * 100))}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Sabit alt çubuk: Tam metni kaydırma ipucu + "Habere Git" + "Sonraki" */}
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-t from-black via-black/90 to-transparent px-5 pt-4 pb-5">
          <div className="flex items-center gap-2">
            <Link
              to={`/haber/${item.slug}`}
              onClick={onClose}
              className="rounded-full bg-white px-4 py-2 text-[0.8125rem] font-semibold text-black transition hover:bg-white/90"
            >
              Habere Git
            </Link>
            <button
              type="button"
              onClick={() => step(1)}
              className="rounded-full border border-white/25 px-4 py-2 text-[0.8125rem] font-semibold text-white/85 transition hover:bg-white/10"
            >
              Sonraki
            </button>
          </div>

          {clampedOffset > 20 ? (
            <button
              type="button"
              onClick={() => {
                stopMomentum()
                applyScrollOffset(0)
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[0.72rem] font-medium text-white/85 transition hover:bg-white/20"
              title="Metni kapat / eski haline dön"
            >
              <Icon name="ChevronDown" size={14} />
              <span>Aşağı</span>
            </button>
          ) : (maxScroll > 12 || bodyLoading) ? (
            <button
              type="button"
              onClick={() => applyScrollOffset(Math.min(maxScroll || 180, expandRange || maxScroll || 180))}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[0.7rem] font-medium text-white/70 transition hover:bg-white/20 hover:text-white"
              title="Yukarı kaydırarak tam metni oku"
            >
              <ChevronUp size={13} />
              <span>Tam Metin</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
