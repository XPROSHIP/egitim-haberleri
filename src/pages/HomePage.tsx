import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import clsx from 'clsx'
import type { NewsItem } from '../types'
import { useAllNews, useFeed, useMostRead, audioUrlFor } from '../lib/api'
import { useStore } from '../lib/store'
import { useAudioQueue } from '../lib/audioQueue'
import { cleanForTts } from '../lib/ttsText'
import { interestScore, useInterests } from '../lib/interest'
import { selectForYou } from '../lib/api'
import { NewsCard } from '../components/NewsCard'
import { StoryBar } from '../components/StoryBar'
import { PushBanner } from '../components/PushBanner'
import { Icon } from '../components/Icon'
import { groupByDay, type Lang } from '../lib/format'

const HERO_SLIDE_MS = 3000

/** En son yayınlanan 5 haberi 3 saniyede bir sanatsal yatay kaydırma efektiyle döndürür; hover'da duraklar. */
function HeroCarousel({ items, lang }: { items: NewsItem[]; lang: Lang }) {
  const [active, setActive] = useState(0)
  const [prev, setPrev] = useState<number | null>(null)
  const [dir, setDir] = useState<1 | -1>(1)
  const [paused, setPaused] = useState(false)
  const clearTimerRef = useRef<number | null>(null)
  const count = items.length

  const safeActive = count > 0 ? active % count : 0
  const firstId = items[0]?.id

  useEffect(() => {
    setActive(0)
    setPrev(null)
  }, [firstId])

  const goTo = useCallback(
    (nextIdx: number, direction: 1 | -1 = 1) => {
      if (count <= 1) return
      const normalized = ((nextIdx % count) + count) % count
      setActive((curr) => {
        const currNorm = curr % count
        if (currNorm === normalized) return currNorm
        setPrev(currNorm)
        setDir(direction)
        if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current)
        clearTimerRef.current = window.setTimeout(() => setPrev(null), 580)
        return normalized
      })
    },
    [count],
  )

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (paused || count <= 1) return
    const id = window.setInterval(() => {
      setActive((curr) => {
        const currNorm = curr % count
        const nextNorm = (currNorm + 1) % count
        setPrev(currNorm)
        setDir(1)
        if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current)
        clearTimerRef.current = window.setTimeout(() => setPrev(null), 580)
        return nextNorm
      })
    }, HERO_SLIDE_MS)
    return () => window.clearInterval(id)
  }, [paused, count])

  if (count === 0) return null
  if (count === 1) return <NewsCard item={items[0]} variant="hero" lang={lang} />

  const currentItem = items[safeActive]
  const prevItem = prev !== null && prev < count && prev !== safeActive ? items[prev] : null

  return (
    <div
      className="group/carousel relative overflow-hidden rounded-2xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-2xl">
        {/* Çıkan kart (sola / sağa derinlikle kayarak çıkar) */}
        {prevItem && (
          <div
            key={`out-${prevItem.id}-${safeActive}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              animation: `${dir === 1 ? 'eh-hero-out-next' : 'eh-hero-out-prev'} 560ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
            }}
          >
            <NewsCard item={prevItem} variant="hero" lang={lang} />
          </div>
        )}

        {/* Giren / aktif kart */}
        <div
          key={`in-${currentItem.id}-${safeActive}`}
          className="relative z-20"
          style={
            prevItem
              ? {
                  animation: `${dir === 1 ? 'eh-hero-in-next' : 'eh-hero-in-prev'} 560ms cubic-bezier(0.22, 1, 0.36, 1) both`,
                }
              : undefined
          }
        >
          <NewsCard item={currentItem} variant="hero" lang={lang} />
        </div>
      </div>

      {/* Hover'da beliren zarif sol / sağ geçiş okları */}
      <button
        type="button"
        aria-label="Önceki manşet"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          goTo(safeActive - 1, -1)
        }}
        className="absolute top-1/2 left-3 z-30 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white/90 ring-1 ring-white/20 backdrop-blur-md opacity-0 transition-all duration-200 group-hover/carousel:opacity-100 hover:bg-black/75 hover:text-[#fde047] hover:ring-[#f5c451]/60"
      >
        <Icon name="ChevronLeft" size={18} />
      </button>
      <button
        type="button"
        aria-label="Sonraki manşet"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          goTo(safeActive + 1, 1)
        }}
        className="absolute top-1/2 right-3 z-30 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white/90 ring-1 ring-white/20 backdrop-blur-md opacity-0 transition-all duration-200 group-hover/carousel:opacity-100 hover:bg-black/75 hover:text-[#fde047] hover:ring-[#f5c451]/60"
      >
        <Icon name="ChevronRight" size={18} />
      </button>

      {/* Sağ alt 5'li ilerleme çubuğu noktaları (hover'da duraklar) */}
      <div className="absolute right-4 bottom-3.5 z-30 flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1.5 backdrop-blur-md ring-1 ring-white/15">
        {items.map((n, i) => {
          const isCurr = i === safeActive
          return (
            <button
              key={n.id}
              type="button"
              aria-label={`Manşet ${i + 1}: ${n.title}`}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                goTo(i, i >= safeActive ? 1 : -1)
              }}
              className={clsx(
                'relative h-1.5 overflow-hidden rounded-full transition-all duration-300',
                isCurr ? 'w-7 bg-white/30' : 'w-1.5 bg-white/45 hover:bg-[#f5c451]',
              )}
            >
              {isCurr && (
                <span
                  key={`prog-${n.id}-${safeActive}`}
                  className="absolute inset-0 origin-left rounded-full bg-[#f5c451]"
                  style={{
                    animation: `eh-hero-dot-fill ${HERO_SLIDE_MS}ms linear forwards`,
                    animationPlayState: paused ? 'paused' : 'running',
                  }}
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const MODES = ['latest', 'featured', 'following', 'foryou'] as const

/** Akışta bir seferde gösterilen haber sayısı. */
const PAGE_SIZE = 20

const MODE_KEYS: Record<(typeof MODES)[number], string> = {
  latest: 'feed.modeLatest',
  featured: 'feed.modeFeatured',
  following: 'feed.modeFollowing',
  foryou: 'feed.modeForYou',
}

export function HomePage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'en' ? 'en' : 'tr'
  const { data, isLoading } = useAllNews()
  const { feedMode, setFeedMode, followed, likes, hideRead, readMarks, setHideRead, signedIn } =
    useStore()
  const { startQueue } = useAudioQueue()
  const { data: interests = [] } = useInterests(signedIn)

  const list = useMemo(() => {
    if (!data) return []
    if (feedMode === 'foryou') {
      const sorted = selectForYou(data, likes)
      // Öğrenilen ilgi alanları (kategori/etiket ağırlıkları) sıralamayı güçlendirir.
      const scored = sorted.map((n) => ({
        n,
        score: interestScore(n, interests),
      }))
      scored.sort((a, b) => b.score - a.score)
      const result = scored.map((x) => x.n)
      return hideRead ? result.filter((n) => !readMarks.includes(n.id)) : result
    }
    return null
  }, [data, feedMode, likes, hideRead, readMarks, interests])

  const { items } = useFeed({
    mode: feedMode,
    followed,
    hideRead,
    readMarks,
  })
  const mostRead = useMostRead()

  const latestNews = useMemo(() => {
    if (!data) return []
    return [...data].sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt))
  }, [data])

  const feed = list ?? items
  // En son yayınlanan 5 haber dönüşümlü manşet slider'ında yer alır
  const heroItems = feed.slice(0, 5)
  const heroIds = new Set(heroItems.map((n) => n.id))
  const side = (feed.length >= 7 ? feed.slice(5, 7) : feed.slice(1, 3))
  const rest = feed.filter((n) => !heroIds.has(n.id))

  // Kademeli açılma: önce 20 haber, sonra "daha fazla" ile 20'şer artar.
  // Böylece sayfa dibindeki açıklamalara da kolayca ulaşılır.
  const [limit, setLimit] = useState(PAGE_SIZE)
  const visible = rest.slice(0, limit)
  const grouped = groupByDay(visible, (n) => n.publishedAt, lang)
  const remaining = rest.length - visible.length

  const modeLabel = (m: (typeof MODES)[number]) => t(MODE_KEYS[m])

  return (
    <div className="mx-auto max-w-[1400px] px-3 pb-16 sm:px-4">
      {/* Mod seçici */}
      <div className="sticky top-14 z-30 -mx-3 mb-4 border-b border-line bg-bg/90 px-3 py-3 backdrop-blur-xl sm:-mx-4 sm:px-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface p-1">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setFeedMode(m)
                  setLimit(PAGE_SIZE)
                }}
                className={clsx(
                  'rounded-full px-3 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap transition',
                  feedMode === m ? 'bg-fg text-bg' : 'text-muted hover:text-fg',
                )}
              >
                {modeLabel(m)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setHideRead(!hideRead)}
            className={clsx(
              'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.75rem] transition',
              hideRead
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-line text-muted hover:text-fg',
            )}
          >
            <Icon name="Check" size={13} />
            {t('feed.hideRead')}
          </button>
          <button
            type="button"
            disabled={feed.length === 0}
            onClick={() => {
              const tracks = feed.slice(0, 15).map((n) => ({
                id: n.id,
                title: n.title,
                subtitle: n.source.name,
                href: `/haber/${n.slug}`,
                audioUrl: audioUrlFor(n) || undefined,
                ttsText: cleanForTts(`${n.title}. ${(n.fullText && n.body?.length ? n.body : [n.excerpt]).join(' ')}`),
              }))
              startQueue(tracks, 0)
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-[0.75rem] font-semibold text-primary transition hover:bg-primary/20 disabled:opacity-40"
          >
            <Icon name="Headphones" size={13} />
            Sırayla Dinle
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-4 text-[0.75rem] text-muted">
            <span className="hidden items-center gap-1.5 sm:flex">
              <Icon name="TrendingUp" size={14} />
              {feed.length} {t('nav.all').toLocaleLowerCase('tr')}
            </span>
          </div>
        </div>
      </div>

      {isLoading && !data ? (
        <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
          <div className="skeleton h-56 rounded-xl" />
          <div className="skeleton h-96 rounded-xl" />
        </div>
      ) : feed.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-lg font-semibold text-fg">{t('feed.empty')}</p>
          <p className="mt-2 text-sm text-muted">{t('feed.emptyDesc')}</p>
          <Link
            to="/kategoriler"
            className="mt-5 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-fg"
          >
            {t('feed.emptyCta')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* Sol sütun */}
          <aside className="order-2 space-y-6 lg:order-1">
            {side.map((n) => (
              <NewsCard key={n.id} item={n} variant="overlay" lang={lang} showExcerpt={false} />
            ))}

            <section className="rounded-xl border border-line bg-surface p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-fg">
                <Icon name="TrendingUp" size={16} className="text-accent" />
                {t('nav.digest')}
              </h3>
              <div className="space-y-1">
                {latestNews.slice(0, 5).map((n, i) => (
                  <Link
                    key={n.id}
                    to={`/haber/${n.slug}`}
                    className="group flex gap-3 rounded-lg p-1.5 transition hover:bg-surface-2"
                  >
                    <span className="w-5 shrink-0 text-center text-lg font-black text-faint/50 transition-colors dark:group-hover:text-[#f5c451]">
                      {i + 1}
                    </span>
                    <span className="line-clamp-2x text-[0.8125rem] leading-snug text-muted transition-colors group-hover:text-fg dark:group-hover:text-[#fde047]">
                      {n.title}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </aside>

          {/* Ana sütun */}
          <main className="order-1 min-w-0 lg:order-2">
            <HeroCarousel items={heroItems} lang={lang} />

            <StoryBar items={data ?? []} />

            <PushBanner />

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Link
                to="/podcast"
                className="flex items-center gap-3 rounded-xl border border-line bg-gradient-to-r from-primary/10 via-surface to-accent/10 p-3.5 transition hover:border-primary/30"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-white">
                  <Icon name="Mic" size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.875rem] font-bold text-fg">
                    ZENPOD Eğitim — Günlük Bülten
                  </span>
                  <span className="block truncate text-[0.75rem] text-muted">
                    Her sabah iki dakikada eğitim gündemi
                  </span>
                </span>
                <Icon name="ArrowRight" size={16} className="shrink-0 text-muted" />
              </Link>

              <Link
                to="/kose"
                className="flex items-center gap-3 rounded-xl border border-line bg-gradient-to-r from-amber-500/10 via-surface to-primary/10 p-3.5 transition hover:border-amber-500/30"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-500 to-rose-500 text-white">
                  <Icon name="Feather" size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.875rem] font-bold text-fg">
                    Eğitim Köşe Yazıları
                  </span>
                  <span className="block truncate text-[0.75rem] text-muted">
                    Yazarlar, görüşler ve analizler
                  </span>
                </span>
                <Icon name="ArrowRight" size={16} className="shrink-0 text-muted" />
              </Link>
            </div>

            <section className="mt-2">
              <div className="mb-1 flex items-end justify-between">
                <h2 className="text-xl font-extrabold tracking-tight text-fg">
                  {t('nav.latest')}
                </h2>
                <Link
                  to="/kategoriler"
                  className="text-[0.75rem] text-muted transition hover:text-fg"
                >
                  {t('common.all')} →
                </Link>
              </div>

              {grouped.map(([day, items]) => (
                <div key={day}>
                  <div className="sticky top-[108px] z-20 -mx-3 mb-1 bg-bg/90 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4">
                    <h3 className="text-[0.6875rem] font-bold tracking-[0.12em] text-faint uppercase">
                      {day}
                    </h3>
                  </div>
                  <div className="grid gap-4 pb-2 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((n) => (
                      <NewsCard key={n.id} item={n} variant="standard" lang={lang} />
                    ))}
                  </div>
                </div>
              ))}

              {remaining > 0 && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLimit((v) => v + PAGE_SIZE)}
                    className="rounded-full border border-line bg-surface px-6 py-2.5 text-sm font-semibold text-fg transition hover:bg-surface-2"
                  >
                    Daha fazla göster
                  </button>
                  <span className="text-[0.71875rem] text-faint">
                    {remaining} haber daha var
                  </span>
                </div>
              )}
            </section>

            {/* En çok okunanlar */}
            <section className="mt-8">
              <h2 className="mb-3 flex items-center gap-2 text-xl font-extrabold tracking-tight text-fg">
                <Icon name="Flame" size={20} className="text-accent" />
                {lang === 'tr' ? 'En çok okunanlar' : 'Most read'}
              </h2>
              <div className="rounded-xl border border-line bg-surface p-2">
                {mostRead.slice(0, 6).map((n) => (
                  <NewsCard key={n.id} item={n} variant="compact" lang={lang} />
                ))}
              </div>
            </section>
          </main>
        </div>
      )}
    </div>
  )
}
