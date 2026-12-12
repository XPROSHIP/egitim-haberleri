import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LogoSvg } from './Logo'

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

interface CorumLiveData {
  ok: boolean
  city: string
  weather: {
    temp: number
    min: number
    max: number
    code: number
    isDay: boolean
  } | null
  prayer: {
    imsak: string
    gunes: string
    ogle: string
    ikindi: string
    aksam: string
    yatsi: string
  } | null
  updatedAt: string
}

/** Çorum Saat Kulesi altın siluet SVG simgesi */
function ClockTowerIcon({ className = 'h-7 w-4 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="corum-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff1be" />
          <stop offset="50%" stopColor="#e8c068" />
          <stop offset="100%" stopColor="#b8842d" />
        </linearGradient>
      </defs>
      {/* Kubbe ve alem */}
      <path d="M12 1.5V4.5" stroke="url(#corum-gold)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M7.5 11C7.5 7.6 9.5 5 12 5C14.5 5 16.5 7.6 16.5 11H7.5Z" fill="url(#corum-gold)" />
      {/* Saat katı */}
      <rect x="6" y="11" width="12" height="10" rx="1.2" fill="url(#corum-gold)" />
      <circle cx="12" cy="16" r="3.4" fill="#1b222c" />
      <path d="M12 14V16.2L13.5 17" stroke="#f6d889" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
      {/* Şerefe / pervaz */}
      <rect x="4.5" y="21" width="15" height="2" rx="0.8" fill="url(#corum-gold)" />
      {/* Gövde */}
      <path d="M6.5 23H17.5L18.5 39H5.5L6.5 23Z" fill="url(#corum-gold)" />
      <rect x="10.4" y="26.5" width="3.2" height="4.5" rx="1.6" fill="#1b222c" />
      <rect x="10.4" y="33.5" width="3.2" height="5.5" rx="1.2" fill="#1b222c" />
      {/* Kaide */}
      <rect x="3.5" y="39" width="17" height="3.2" rx="1" fill="url(#corum-gold)" />
    </svg>
  )
}

/** Canlı WMO hava koduna göre parlayan altın hava durumu simgesi */
function WeatherGlyph({ code, isDay }: { code: number; isDay: boolean }) {
  // Açık hava
  if (code === 0) {
    if (!isDay) {
      return (
        <svg viewBox="0 0 28 28" className="size-6 shrink-0 drop-shadow-[0_0_8px_rgba(245,204,102,0.55)]" aria-hidden="true">
          <path
            d="M19.8 17.6A7.5 7.5 0 0 1 10.4 8.2a7.5 7.5 0 1 0 9.4 9.4Z"
            fill="url(#corum-sun)"
          />
          <defs>
            <linearGradient id="corum-sun" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff3c4" />
              <stop offset="100%" stopColor="#d99a32" />
            </linearGradient>
          </defs>
        </svg>
      )
    }
    return (
      <svg viewBox="0 0 28 28" className="size-6 shrink-0 drop-shadow-[0_0_8px_rgba(245,204,102,0.6)]" aria-hidden="true">
        <defs>
          <radialGradient id="corum-sun-core" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fff6cf" />
            <stop offset="55%" stopColor="#f5c961" />
            <stop offset="100%" stopColor="#c88a28" />
          </radialGradient>
        </defs>
        <circle cx="14" cy="14" r="5.3" fill="url(#corum-sun-core)" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="14"
            y1="3.4"
            x2="14"
            y2="6.1"
            stroke="#f5c961"
            strokeWidth="1.9"
            strokeLinecap="round"
            transform={`rotate(${deg} 14 14)`}
          />
        ))}
      </svg>
    )
  }

  // Parçalı bulutlu (1, 2)
  if (code === 1 || code === 2) {
    return (
      <svg viewBox="0 0 28 28" className="size-6 shrink-0 drop-shadow-[0_0_6px_rgba(245,204,102,0.4)]" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="4.3" fill="#f5c961" />
        <path
          d="M11 21h9.2a4.3 4.3 0 0 0 .5-8.57A5.6 5.6 0 0 0 9.9 11.1 4.8 4.8 0 0 0 11 21Z"
          fill="#e2e8f0"
          fillOpacity="0.92"
        />
      </svg>
    )
  }

  // Kar (71-77, 85-86)
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return (
      <svg viewBox="0 0 28 28" className="size-6 shrink-0" aria-hidden="true">
        <path
          d="M8.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 9.3 8.9 4.5 4.5 0 0 0 8.5 18Z"
          fill="#cbd5e1"
        />
        <circle cx="10" cy="22" r="1.4" fill="#93c5fd" />
        <circle cx="14.5" cy="23.2" r="1.4" fill="#e0f2fe" />
        <circle cx="19" cy="22" r="1.4" fill="#93c5fd" />
      </svg>
    )
  }

  // Yağmur / sağanak / fırtına (51-67, 80-82, 95-99)
  if (code >= 51) {
    return (
      <svg viewBox="0 0 28 28" className="size-6 shrink-0" aria-hidden="true">
        <path
          d="M8.5 17.5h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 9.3 8.4 4.5 4.5 0 0 0 8.5 17.5Z"
          fill="#cbd5e1"
        />
        <path d="M10.5 20.5l-1 3M14.5 20.5l-1 3M18.5 20.5l-1 3" stroke="#7dd3fc" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    )
  }

  // Bulutlu / sisli (3, 45, 48)
  return (
    <svg viewBox="0 0 28 28" className="size-6 shrink-0" aria-hidden="true">
      <path
        d="M8 20.5h12a4.3 4.3 0 0 0 .5-8.57A5.7 5.7 0 0 0 9.4 10.6 4.8 4.8 0 0 0 8 20.5Z"
        fill="#d5dce5"
      />
    </svg>
  )
}

/** Parlayan altın hilal simgesi (Namaz Vakitleri) */
function CrescentIcon() {
  return (
    <svg viewBox="0 0 26 26" className="size-5 shrink-0 drop-shadow-[0_0_8px_rgba(245,204,102,0.55)]" aria-hidden="true">
      <defs>
        <linearGradient id="corum-moon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff4c8" />
          <stop offset="55%" stopColor="#f1c560" />
          <stop offset="100%" stopColor="#b98129" />
        </linearGradient>
      </defs>
      <path
        d="M18.6 16.4A7.6 7.6 0 0 1 9.6 7.4a7.7 7.7 0 1 0 9 9Z"
        fill="url(#corum-moon)"
      />
    </svg>
  )
}

function getNextPrayer(prayer: NonNullable<CorumLiveData['prayer']>) {
  // İstanbul yerel saati (UTC+3)
  const trNow = new Date(Date.now() + 3 * 3600 * 1000)
  const curMins = trNow.getUTCHours() * 60 + trNow.getUTCMinutes()
  const list = [
    { key: 'imsak', label: 'İmsak', short: 'İMSAK', time: prayer.imsak },
    { key: 'gunes', label: 'Güneş', short: 'GÜNEŞ', time: prayer.gunes },
    { key: 'ogle', label: 'Öğle', short: 'ÖĞLE', time: prayer.ogle },
    { key: 'ikindi', label: 'İkindi', short: 'İKİNDİ', time: prayer.ikindi },
    { key: 'aksam', label: 'Akşam', short: 'AKŞAM', time: prayer.aksam },
    { key: 'yatsi', label: 'Yatsı', short: 'YATSI', time: prayer.yatsi },
  ]
  for (const item of list) {
    const [h, m] = item.time.split(':').map(Number)
    if (!Number.isNaN(h) && !Number.isNaN(m) && h * 60 + m > curMins) {
      return { next: item, list }
    }
  }
  return { next: list[0], list }
}

/**
 * Üst çubuktaki site logosunun üzerine gelindiğinde (hover) logoyu gizleyip
 * Çorum Merkez canlı hava durumu -> birkaç saniye sonra kayarak Çorum Merkez
 * Diyanet namaz vakitleri şeridine dönüşen etkileşimli logo bileşeni.
 */
export function CorumLiveLogo({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const [hovered, setHovered] = useState(false)
  const [slide, setSlide] = useState<'weather' | 'prayer'>('weather')

  const { data } = useQuery<CorumLiveData | null>({
    queryKey: ['corum-live'],
    queryFn: async () => {
      if (!API_BASE) return null
      const res = await fetch(`${API_BASE}/api/corum-live`)
      if (!res.ok) return null
      return (await res.json()) as CorumLiveData
    },
    staleTime: 10 * 60_000,
    refetchInterval: 15 * 60_000,
    retry: 1,
  })

  // Hover beklerken ~2.8 sn sonra hava durumundan namaz vakitlerine kayarak geç, sonra dönüşümlü sürdür
  useEffect(() => {
    if (!hovered) {
      setSlide('weather')
      return
    }
    if (!data?.prayer) return
    let firstTimer: number | null = null
    let loopTimer: number | null = null
    firstTimer = window.setTimeout(() => {
      setSlide('prayer')
      loopTimer = window.setInterval(() => {
        setSlide((s) => (s === 'weather' ? 'prayer' : 'weather'))
      }, 4500)
    }, 2600)
    return () => {
      if (firstTimer) window.clearTimeout(firstTimer)
      if (loopTimer) window.clearInterval(loopTimer)
    }
  }, [hovered, data?.prayer])

  const prayerInfo = useMemo(() => (data?.prayer ? getNextPrayer(data.prayer) : null), [data?.prayer])
  const hasLive = Boolean(data?.weather || data?.prayer)
  const showBanner = !compact && hovered && hasLive
  const isPrayer = slide === 'prayer' && Boolean(prayerInfo)

  return (
    <div
      className={`relative flex shrink-0 items-center ${className}`}
      onMouseEnter={() => {
        if (!compact) setHovered(true)
      }}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Orijinal SVG Logo (hover'da şeffaflaşarak gizlenir, yerini korur) */}
      <a
        href="https://corummesem.com.tr/"
        onClick={(e) => {
          if (window.location.origin === 'https://corummesem.com.tr' && window.location.pathname === '/') {
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }
        }}
        className={`group flex shrink-0 items-center transition-opacity duration-250 ${
          showBanner ? 'opacity-0' : 'opacity-100 hover:opacity-90'
        }`}
        aria-label="Eğitim Haberleri - corummesem.com.tr"
      >
        <LogoSvg
          compact={compact}
          className={compact ? 'h-7 sm:h-8 w-auto max-w-[190px]' : 'h-8 sm:h-9 md:h-10 w-auto'}
        />
      </a>

      {/* Hover Canlı Çorum Hava Durumu / Namaz Vakitleri Banner'ı */}
      {!compact && hasLive && (
        <div
          role="status"
          aria-live="polite"
          onClick={() => {
            if (data?.prayer && data?.weather) {
              setSlide((s) => (s === 'weather' ? 'prayer' : 'weather'))
            }
          }}
          title="Hava Durumu / Namaz Vakitleri arasında geçmek için tıklayın"
          className={`font-sans absolute top-1/2 left-0 z-50 flex h-[42px] -translate-y-1/2 cursor-pointer items-center overflow-hidden rounded-xl border border-white/15 bg-[#1b222c]/95 px-3 text-white shadow-[0_10px_28px_rgba(0,0,0,0.48)] backdrop-blur-xl transition-all duration-300 ease-out ${
            showBanner
              ? 'pointer-events-auto scale-100 opacity-100'
              : 'pointer-events-none scale-[0.97] opacity-0'
          }`}
          style={{
            fontFamily: "var(--font-sans)",
            width: isPrayer ? 'min(calc(100vw - 60px), 565px)' : 'min(calc(100vw - 60px), 296px)',
          }}
        >
          {/* Üst ve alt altın parıltı çizgisi (tasarım detayları) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 8%, rgba(232,192,104,0.42) 32%, rgba(255,245,204,0.95) 50%, rgba(232,192,104,0.42) 68%, transparent 92%)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 14%, rgba(232,192,104,0.35) 38%, rgba(255,240,185,0.85) 50%, rgba(232,192,104,0.35) 62%, transparent 86%)',
            }}
          />

          {/* Dikey kayan 2 katmanlı görünüm (Hava Durumu <-> Namaz Vakitleri) */}
          <div className="relative h-full w-full overflow-hidden">
            {/* SLIDE 1: ÇORUM HAVA DURUMU */}
            <div
              className="absolute inset-0 flex items-center justify-between gap-2 whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: isPrayer ? 'translateY(-100%)' : 'translateY(0%)',
                opacity: isPrayer ? 0 : 1,
              }}
            >
              <div className="flex shrink-0 items-center gap-1.5">
                <ClockTowerIcon className="h-7 w-3.5 shrink-0" />
                <div className="leading-none">
                  <div className="text-[12px] font-extrabold tracking-tight text-white">ÇORUM</div>
                  <div className="mt-0.5 text-[7.5px] font-semibold tracking-[0.06em] text-[#e5be6d]">
                    HAVA DURUMU
                  </div>
                </div>
              </div>

              <span className="h-6 w-px shrink-0 bg-white/15" />

              {data?.weather && (
                <>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <WeatherGlyph code={data.weather.code} isDay={data.weather.isDay} />
                    <span className="tnum text-[19px] leading-none font-bold tracking-tight text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.22)]">
                      {data.weather.temp}°C
                    </span>
                  </div>

                  <div className="tnum flex shrink-0 items-center gap-2 text-[11.5px] font-semibold">
                    <span className="text-white/85">↓ {data.weather.min}°C</span>
                    <span className="text-[#ecc472]">↑ {data.weather.max}°C</span>
                  </div>
                </>
              )}
            </div>

            {/* SLIDE 2: ÇORUM NAMAZ VAKİTLERİ */}
            {prayerInfo && (
              <div
                className="absolute inset-0 flex items-center justify-between gap-2 whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: isPrayer ? 'translateY(0%)' : 'translateY(100%)',
                  opacity: isPrayer ? 1 : 0,
                }}
              >
                <div className="flex shrink-0 items-center gap-1.5">
                  <ClockTowerIcon className="h-7 w-3.5 shrink-0" />
                  <div className="leading-none">
                    <div className="text-[11.5px] font-extrabold tracking-tight text-white sm:text-[12px]">ÇORUM</div>
                    <div className="mt-0.5 text-[6.5px] font-semibold tracking-[0.03em] text-[#e5be6d] sm:text-[7px]">
                      NAMAZ VAKİTLERİ
                    </div>
                  </div>
                </div>

                <span className="h-6 w-px shrink-0 bg-white/15" />

                <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                  <CrescentIcon />
                  <div className="leading-none">
                    <div className="text-[7px] font-semibold tracking-[0.08em] text-white/60">
                      SIRADAKİ VAKİT
                    </div>
                    <div className="tnum mt-0.5 text-[12px] font-bold text-white">
                      {prayerInfo.next.label} {prayerInfo.next.time}
                    </div>
                  </div>
                </div>

                <span className="hidden h-6 w-px shrink-0 bg-white/15 sm:block" />

                <div className="tnum flex flex-1 items-center justify-between gap-1 sm:flex-none sm:gap-1.5">
                  {prayerInfo.list.map((p, idx) => {
                    const isNext = p.key === prayerInfo.next.key
                    return (
                      <div key={p.key} className="flex items-center gap-1 sm:gap-1.5">
                        {idx > 0 && <span className="hidden size-1 rounded-full bg-[#e5be6d]/75 sm:inline-block" />}
                        <div className="text-center leading-none">
                          <div
                            className={`text-[6.5px] font-semibold tracking-wider ${
                              isNext ? 'text-[#f5c451]' : 'text-white/55'
                            }`}
                          >
                            {p.short}
                          </div>
                          <div
                            className={`mt-0.5 text-[10px] font-bold sm:text-[10.5px] ${
                              isNext ? 'text-[#fde047]' : 'text-white/95'
                            }`}
                          >
                            {p.time}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
