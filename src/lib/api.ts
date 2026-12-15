import { useQuery } from '@tanstack/react-query'
import type { Comment, NewsItem } from '../types'
import { categories, resolveCategory } from '../data/categories'
import { authHeaders } from './auth'
import { decodeItem } from './entities'

type CollectedItem = NewsItem & {
  status?: string
  score?: number
  rawTitle?: string
  fullText?: boolean
}

async function getFallbackNews(): Promise<NewsItem[]> {
  try {
    const mod = await import('../data/collected.json')
    const list = ((mod.default || mod) as CollectedItem[]).filter((i) => i.status === 'published')
    return (list as NewsItem[]).map(decodeItem)
  } catch {
    return []
  }
}

/**
 * Veri kaynağı sırası:
 *  1) VITE_API_URL tanımlıysa canlı Worker/Supabase API
 *  2) Toplayıcının ürettiği gerçek haberler (src/data/collected.json)
 */
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
export const isLive = Boolean(BASE)
export const dataSource: 'api' | 'collected' = isLive ? 'api' : 'collected'

/**
 * Görseller artık Worker'da (D1'de) saklanıyor ve veritabanında "/img/..."
 * olarak duruyor. Site adresinden okunabilmesi için API kökeni ekleniyor.
 * `collected.json`'dan gelen yerel veride bu ekleme yapılmaz.
 */
function withImageBase(item: NewsItem): NewsItem {
  const img = item.source?.image
  if (!img?.startsWith('/img/')) return item
  return { ...item, source: { ...item.source, image: `${BASE}${img}` } }
}

async function fetchAll(): Promise<NewsItem[]> {
  if (!BASE) return await getFallbackNews()
  try {
    // Başlık "x-refresh" göndermiyordu: Worker'da tazeleme anlamına geliyordu ve
    // ücretsiz kademede her sayfa açılışında CPU limitini patlatıyordu. Toplama
    // artık GitHub Actions'ta, tek bir POST ile yapılıyor.
    const res = await fetch(`${BASE}/api/news?limit=5000`)
    if (!res.ok) throw new Error(String(res.status))
    const data = (await res.json()) as { items: NewsItem[] }
    return data.items.map((i) => decodeItem(withImageBase(i)))
  } catch {
    return await getFallbackNews()
  }
}

export function useAllNews() {
  return useQuery({
    queryKey: ['news', 'all'],
    queryFn: fetchAll,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  })
}

export function useArticle(slug: string | undefined) {
  const { data, isLoading } = useAllNews()
  const cached = data?.find((n) => n.slug === slug)

  const single = useQuery({
    queryKey: ['news', 'item', slug],
    queryFn: async (): Promise<NewsItem | null> => {
      if (!slug || !BASE) return null
      const res = await fetch(`${BASE}/api/news/${encodeURIComponent(slug)}`)
      if (!res.ok) return null
      const item = (await res.json()) as NewsItem
      return decodeItem(withImageBase(item))
    },
    enabled: Boolean(slug && BASE),
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  })

  const item = single.data ?? cached
  const isBodyLoading = Boolean(slug && BASE && single.isLoading && (!item?.body || item.body.length === 0))
  return { item, isLoading: !item && (isLoading || single.isLoading), isBodyLoading }
}

export type FeedFilters = {
  category?: string
  tag?: string
  province?: string
  query?: string
  mode?: 'latest' | 'featured' | 'following' | 'foryou'
  followed?: string[]
  hideRead?: boolean
  readMarks?: string[]
  sort?: 'newest' | 'mostRead' | 'relevance'
  /** Bu tarihten sonrası (ISO) */
  dateFrom?: string
  /** Bu kategoride ara */
  filterCategory?: string
}

export function selectNews(items: NewsItem[], f: FeedFilters): NewsItem[] {
  let list = [...items]

  if (f.mode === 'featured') list = list.filter((n) => n.featured)
  if (f.mode === 'following' && f.followed?.length) {
    list = list.filter((n) => f.followed!.includes(n.category))
  }
  // Kategori filtresi etiketleri de kapsar: bir haberin ana kategorisi Çorum
  // olsa bile "mesem" etiketi taşıyorsa MESEM kategorisinde de görünür.
  // Birleşen kategoriler (liseler → ortaöğretim) çözümlenir.
  if (f.category) {
    const cat = f.category
    list = list.filter(
      (n) => resolveCategory(n.category) === cat || n.tags.includes(cat) || n.tags.includes('liseler'),
    )
  }
  if (f.filterCategory) {
    list = list.filter((n) => resolveCategory(n.category) === f.filterCategory)
  }
  if (f.tag) list = list.filter((n) => n.tags.includes(f.tag!))
  if (f.province) list = list.filter((n) => n.province === f.province)
  if (f.hideRead && f.readMarks?.length) {
    list = list.filter((n) => !f.readMarks!.includes(n.id))
  }
  if (f.dateFrom) {
    const from = +new Date(f.dateFrom)
    list = list.filter((n) => +new Date(n.publishedAt) >= from)
  }
  if (f.query) {
    const q = f.query.toLocaleLowerCase('tr')
    list = list.filter(
      (n) =>
        n.title.toLocaleLowerCase('tr').includes(q) ||
        n.excerpt.toLocaleLowerCase('tr').includes(q) ||
        n.tags.some((t) => t.toLocaleLowerCase('tr').includes(q)) ||
        n.category.includes(q),
    )
  }

  if (f.sort === 'mostRead') list.sort((a, b) => b.views - a.views)
  else if (f.sort === 'relevance') list.sort((a, b) => relevanceScore(b) - relevanceScore(a))
  else list.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt))

  return list
}

/** Arama sonuçlarında alaka puanı: başlık eşleşmesi + tazelik + etkileşim. */
function relevanceScore(n: NewsItem): number {
  const ageH = (Date.now() - +new Date(n.publishedAt)) / 3600_000
  return Math.exp(-ageH / 72) * 2 + Math.min(1, n.likes / 200) + Math.min(1, n.views / 8000) * 0.5
}

/** İlgi alanı + güncellik + etkileşim ağırlıklı sıralama. */
export function selectForYou(items: NewsItem[], liked: string[]): NewsItem[] {
  const likedCats = new Set(items.filter((n) => liked.includes(n.id)).map((n) => n.category))
  const now = Date.now()
  return [...items]
    .map((n) => {
      const ageH = (now - +new Date(n.publishedAt)) / 3600_000
      const freshness = Math.exp(-ageH / 36)
      const affinity = likedCats.has(n.category) ? 0.35 : 0
      const quality = Math.min(1, n.likes / 300) * 0.2
      const pop = Math.min(1, n.views / 8000) * 0.15
      return { n, score: freshness * 0.5 + affinity + quality + pop + (n.featured ? 0.15 : 0) }
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.n)
}

export function useFeed(f: FeedFilters) {
  const { data, isLoading, isFetching, refetch } = useAllNews()
  const items = data ? selectNews(data, f) : []
  return { items, total: data?.length ?? 0, isLoading, isFetching, refetch, raw: data }
}

/**
 * Yorumlar veritabanından gelir. Canlı API yoksa liste boş kalır —
 * sahte yorum üretilmez.
 */
export function useComments(articleId: string | undefined) {
  return useQuery({
    queryKey: ['comments', articleId],
    queryFn: async (): Promise<Comment[]> => {
      if (!BASE || !articleId) return []
      const res = await fetch(`${BASE}/api/engagement?article=${encodeURIComponent(articleId)}`, {
        headers: authHeaders(),
      })
      if (!res.ok) return []
      const data = (await res.json()) as { comments?: Comment[] }
      return data.comments ?? []
    },
    enabled: Boolean(articleId) && Boolean(BASE),
    staleTime: 30_000,
  })
}

/** Hazır üretilmiş sesin adresi (EMA Lightning). Yoksa boş string. */
export function audioUrlFor(item: NewsItem): string {
  if (!item.hasAudio || !BASE) return ''
  return `${BASE}/api/audio/${encodeURIComponent(item.id)}`
}

export type Engagement = {
  likes: number
  bookmarks: number
  myLikes: string[]
  myBookmarks: string[]
  myCommentLikes: string[]
  comments: Comment[]
}

/** Bir haberin beğeni/kaydetme/yorum durumu — gerçek kullanıcı verisinden. */
export function useEngagement(articleId: string | undefined) {
  return useQuery({
    queryKey: ['engagement', articleId],
    queryFn: async (): Promise<Engagement> => {
      const bos: Engagement = {
        likes: 0,
        bookmarks: 0,
        myLikes: [],
        myBookmarks: [],
        myCommentLikes: [],
        comments: [],
      }
      if (!BASE || !articleId) return bos
      const res = await fetch(`${BASE}/api/engagement?article=${encodeURIComponent(articleId)}`, {
        headers: authHeaders(),
      })
      if (!res.ok) return bos
      return { ...bos, ...((await res.json()) as Engagement) }
    },
    enabled: Boolean(articleId) && Boolean(BASE),
    staleTime: 15_000,
  })
}

/** Beğeniyi aç/kapat. Sunucu gerçek sayacı döner. */
export async function setLike(articleId: string, on: boolean): Promise<number> {
  if (!BASE) return 0
  const res = await fetch(`${BASE}/api/like`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ article: articleId, on }),
  })
  if (!res.ok) throw new Error('Beğeni kaydedilemedi')
  const data = (await res.json()) as { likes: number }
  return data.likes
}

/** Kaydetmeyi aç/kapat. */
export async function setBookmark(articleId: string, on: boolean): Promise<void> {
  if (!BASE) return
  const res = await fetch(`${BASE}/api/bookmark`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ article: articleId, on }),
  })
  if (!res.ok) throw new Error('Kaydedilemedi')
}

/** Yorum gönderir. */
export async function postComment(
  articleId: string,
  body: string,
  parentId?: string | null,
): Promise<Comment> {
  if (!BASE) throw new Error('Sunucuya bağlanılamadı')
  const res = await fetch(`${BASE}/api/comment`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ article: articleId, body, parentId: parentId ?? null }),
  })
  if (!res.ok) throw new Error('Yorum gönderilemedi')
  const data = (await res.json()) as { comment: Comment }
  return data.comment
}

/** Yorum beğenisi — veritabanına yazılır. */
export async function setCommentLike(commentId: string, on: boolean): Promise<number> {
  if (!BASE) return 0
  const res = await fetch(`${BASE}/api/comment-like`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ comment: commentId, on }),
  })
  if (!res.ok) throw new Error('Beğeni kaydedilemedi')
  const data = (await res.json()) as { likes: number }
  return data.likes
}

/* ── ZEN Asistan ──────────────────────────────────────────────────────────── */

export type AssistantQuota = { used: number; limit: number; remaining: number }

/** Web kaynağı ya da sitedeki bir haber. */
export type AssistantSource =
  | { type: 'web'; url: string }
  | { type: 'news'; slug: string; title: string }

export type AssistantMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  sources: AssistantSource[]
  createdAt: string
}

/** Asistan sohbet geçmişi (sunucuda saklanır). */
export function useAssistantHistory(enabled: boolean) {
  return useQuery({
    queryKey: ['assistant', 'history'],
    queryFn: async (): Promise<{ messages: AssistantMessage[]; quota: AssistantQuota }> => {
      const endpoints = ['/api/assistant/history', `${BASE}/api/assistant/history`].filter(Boolean)
      for (const ep of endpoints) {
        try {
          const res = await fetch(ep, { headers: authHeaders() })
          if (res.ok) return await res.json()
        } catch {}
      }
      return { messages: [], quota: { used: 0, limit: 20, remaining: 20 } }
    },
    enabled: enabled,
    staleTime: 60_000,
  })
}

/** Asistana soru sorar. */
export async function askAssistant(
  question: string,
): Promise<{ text: string; sources: AssistantSource[]; quota: AssistantQuota }> {
  const endpoints = ['/api/assistant', `${BASE}/api/assistant`].filter(Boolean)
  let lastErr: any = null

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ question }),
      })
      if (res.status === 401) throw new Error('Giriş yapmalısın.')
      if (res.status === 429) throw new Error('Günlük soru hakkın doldu.')
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || 'Asistan şu an yanıt veremiyor.')
      }
      return await res.json()
    } catch (err: any) {
      lastErr = err
      if (err?.message?.includes('Giriş') || err?.message?.includes('doldu')) throw err
    }
  }
  throw lastErr || new Error('Asistan şu an yanıt veremiyor.')
}

export interface GazetePageItem {
  page: number
  img: string
  thumb: string
}

export interface TamSayiGazete {
  id: string
  name: string
  title: string
  date: string
  thumb: string
  pdf: string
  pageCount?: number
  pages?: GazetePageItem[]
  is_archived?: boolean
}

export interface MansetGazete {
  name: string
  slug: string
  thumb: string
  full: string
  date: string
}

export interface GazetelerResponse {
  tam_sayi: TamSayiGazete[]
  mansetler: MansetGazete[]
  dergiler?: TamSayiGazete[]
  updated_at: string
}

function withApiOrigin(u?: string): string {
  if (!u) return ''
  if (BASE && (u.startsWith('/api/') || u.startsWith('/img/'))) {
    return `${BASE}${u}`
  }
  return u
}

function normalizeTamSayiItem(g: TamSayiGazete): TamSayiGazete {
  return {
    ...g,
    thumb: withApiOrigin(g.thumb),
    pdf: withApiOrigin(g.pdf),
    pages: g.pages?.map((p) => ({
      ...p,
      img: withApiOrigin(p.img),
      thumb: withApiOrigin(p.thumb),
    })),
  }
}

/** Günlük e-gazeteler ve günün manşetlerini çeker. */
export function useGazeteler() {
  return useQuery({
    queryKey: ['gazeteler'],
    queryFn: async (): Promise<GazetelerResponse> => {
      const endpoints = [BASE ? `${BASE}/api/gazeteler` : '', '/api/gazeteler'].filter(Boolean)
      for (const ep of endpoints) {
        try {
          const res = await fetch(ep)
          if (!res.ok) continue
          const ct = res.headers.get('content-type') || ''
          if (!ct.includes('json')) continue
          const raw = (await res.json()) as GazetelerResponse
          return {
            ...raw,
            tam_sayi: (raw.tam_sayi || []).map(normalizeTamSayiItem),
            dergiler: (raw.dergiler || []).map(normalizeTamSayiItem),
            mansetler: (raw.mansetler || []).map((m) => ({
              ...m,
              thumb: withApiOrigin(m.thumb),
              full: withApiOrigin(m.full),
            })),
          }
        } catch {}
      }
      throw new Error('Gazeteler yüklenemedi')
    },
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  })
}

/** Sunucudaki tüm e-gazete dalgalarını (1..6) anlık tazeler. */
export async function refreshGazetelerAllWaves(): Promise<void> {
  const base = BASE ? `${BASE}/api/gazeteler` : '/api/gazeteler'
  for (const w of [1, 2, 3, 4, 5, 6]) {
    try {
      await fetch(`${base}?fresh=1&wave=${w}`, { cache: 'no-store' })
    } catch {}
  }
}

export interface GztNewspaper {
  id: number
  name: string
  imgSrc: string
}

export interface GztMansetlerResponse {
  success: boolean
  date: string
  formattedDate: string
  fileName: string
  count: number
  newspapers: GztNewspaper[]
}

/** GZT üzerinden günün tüm ulusal gazete manşet listesini çeker. */
export async function fetchGztMansetler(): Promise<GztMansetlerResponse> {
  const endpoints = ['/api/gzt-mansetler', `${BASE}/api/gzt-mansetler`].filter(Boolean)
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep)
      if (res.ok) {
        return (await res.json()) as GztMansetlerResponse
      }
    } catch {}
  }
  throw new Error('GZT Manşet verisi alınamadı')
}

/** Görüntülenme sayacını bir kez artırır (oturum başına). */
export async function countView(articleId: string): Promise<number | null> {
  if (!BASE) return null
  const key = `eh.view.${articleId}`
  try {
    if (sessionStorage.getItem(key)) return null
    sessionStorage.setItem(key, '1')
  } catch {
    /* depolama kapalı olabilir */
  }
  try {
    const res = await fetch(`${BASE}/api/view`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ article: articleId }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { views: number }
    return data.views
  } catch {
    return null
  }
}

export function useRelated(item: NewsItem | undefined) {
  const { data } = useAllNews()
  if (!data || !item) return []
  return data
    .filter((n) => n.id !== item.id)
    .map((n) => ({
      n,
      score:
        (n.category === item.category ? 2 : 0) +
        n.tags.filter((t) => item.tags.includes(t)).length +
        (n.province && n.province === item.province ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || +new Date(b.n.publishedAt) - +new Date(a.n.publishedAt))
    .slice(0, 6)
    .map((x) => x.n)
}

export function useTrending() {
  const { data } = useAllNews()
  if (!data) return []
  const now = Date.now()
  return [...data]
    .map((n) => {
      const pubTime = +new Date(n.publishedAt)
      const ageHours = Math.max(1, (now - pubTime) / (1000 * 60 * 60))
      // 7 günden eski haberlerin trend puanı sönümlenir
      const decay = ageHours > 168 ? 0.001 : 1 / Math.pow(ageHours + 2, 1.1)
      const trendScore = (n.views + 1) * decay
      return { n, trendScore }
    })
    .sort((a, b) => b.trendScore - a.trendScore || +new Date(b.n.publishedAt) - +new Date(a.n.publishedAt))
    .map((x) => x.n)
    .slice(0, 8)
}

export function useMostRead() {
  const { data } = useAllNews()
  if (!data) return []
  return [...data].sort((a, b) => b.views - a.views).slice(0, 8)
}

export function useAllTags() {
  const { data } = useAllNews()
  const counts = new Map<string, number>()
  for (const n of data ?? []) for (const t of n.tags) counts.set(t, (counts.get(t) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

export function useProvinces() {
  const { data } = useAllNews()
  const counts = new Map<string, number>()
  for (const n of data ?? [])
    if (n.province) counts.set(n.province, (counts.get(n.province) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

export { categories }

import type { ColumnArticle, ColumnAuthor } from '../types'

export async function fetchColumns({ author = '', q = '', limit = 30, offset = 0 } = {}): Promise<{ items: ColumnArticle[]; total: number }> {
  if (!BASE) return { items: [], total: 0 }
  try {
    const params = new URLSearchParams()
    if (author) params.set('author', author)
    if (q) params.set('q', q)
    params.set('limit', String(limit))
    params.set('offset', String(offset))
    const res = await fetch(`${BASE}/api/columns?${params.toString()}`)
    if (!res.ok) throw new Error(String(res.status))
    return await res.json()
  } catch {
    return { items: [], total: 0 }
  }
}

export function useColumns(options: { author?: string; q?: string; limit?: number; offset?: number } = {}) {
  return useQuery({
    queryKey: ['columns', options.author ?? '', options.q ?? '', options.limit ?? 30, options.offset ?? 0],
    queryFn: () => fetchColumns(options),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  })
}

export async function fetchColumnArticle(slug: string): Promise<ColumnArticle | null> {
  if (!BASE || !slug) return null
  try {
    const res = await fetch(`${BASE}/api/columns/${encodeURIComponent(slug)}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export function useColumnArticle(slug: string | undefined) {
  return useQuery({
    queryKey: ['column', slug],
    queryFn: () => (slug ? fetchColumnArticle(slug) : null),
    enabled: Boolean(slug),
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  })
}

export async function fetchColumnAuthors(): Promise<ColumnAuthor[]> {
  if (!BASE) return []
  try {
    const res = await fetch(`${BASE}/api/columns/authors`)
    if (!res.ok) return []
    const data = await res.json()
    return data.authors || []
  } catch {
    return []
  }
}

export function useColumnAuthors() {
  return useQuery({
    queryKey: ['columns', 'authors'],
    queryFn: fetchColumnAuthors,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  })
}

export async function likeColumnArticle(id: string): Promise<number | null> {
  if (!BASE || !id) return null
  try {
    const res = await fetch(`${BASE}/api/column-like`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.likes ?? null
  } catch {
    return null
  }
}