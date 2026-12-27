import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'

const series = [
  { title: 'Demon Slayer', subtitle: 'Kimetsu no Yaiba', genres: ['Acción', 'Fantasía'], score: '9.1', year: 2019, episode: 8, arc: 'Arco del entrenamiento Hashira', hours: 2, color: '#70301e', description: 'Tanjiro y sus compañeros se preparan para la batalla decisiva. Para alcanzar el nivel de los Hashira, deberán superar un entrenamiento que pondrá a prueba todos sus límites.' },
  { title: 'Jujutsu Kaisen', subtitle: '', genres: ['Acción', 'Sobrenatural'], score: '8.9', year: 2020, episode: 23, arc: 'Temporada 2', hours: 5, color: '#173450', description: 'Tras entrar en contacto con un objeto maldito, Yuji Itadori se une a una escuela de hechicería para combatir las amenazas que acechan a la humanidad.' },
  { title: 'Solo Leveling', subtitle: '', genres: ['Acción', 'Fantasía'], score: '8.8', year: 2024, episode: 12, arc: 'Temporada 1', hours: 24, color: '#44275f', description: 'Sung Jinwoo, conocido como el cazador más débil, recibe una segunda oportunidad en una mazmorra y descubre un poder que solo él puede desarrollar.' },
  { title: 'One Piece', subtitle: '', genres: ['Aventura', 'Acción'], score: '9.0', year: 1999, episode: 1109, arc: 'Arco de Egghead', hours: 24, color: '#24506d', description: 'Monkey D. Luffy y los Sombrero de Paja navegan hacia lo desconocido en busca del legendario tesoro que dará nombre al próximo Rey de los Piratas.' },
  { title: 'Chainsaw Man', subtitle: '', genres: ['Acción', 'Sobrenatural'], score: '8.6', year: 2022, color: '#633621', description: 'Denji, un joven cazador de demonios, hace un pacto con Pochita que cambia para siempre su vida.' },
  { title: 'Frieren', subtitle: 'Tras finalizar el viaje', genres: ['Fantasía', 'Aventura'], score: '9.3', year: 2023, color: '#414c33', description: 'Mucho después de derrotar al Rey Demonio, una elfa maga emprende otro viaje para entender mejor a las personas que conoció en el camino.' },
]

const genres = ['Todos', 'Acción', 'Aventura', 'Fantasía', 'Sobrenatural']
const genreAliases: Record<string, string[]> = {
  accion: ['accion', 'action'],
  aventura: ['aventura', 'adventure'],
  fantasia: ['fantasia', 'fantasy'],
  sobrenatural: ['sobrenatural', 'supernatural'],
}

const paths: Record<string, ReactNode> = {
  flame: <path d="M12 22c-4.4 0-7-2.9-7-6.5 0-2.9 1.5-5 3.3-6.6-.1 2 1.1 3 1.1 3C12 8.7 12.9 5 12 2c3.7 2.9 5.2 6.1 5.2 9.1.8-.5 1.3-1.3 1.5-2.3 1.4 1.8 2.3 4 2.3 6.5 0 4.2-3.1 6.7-7.1 6.7 1.5-.9 2.3-2.1 2.3-3.7 0-2-1.5-3.4-3.1-4.9.1 1.7-.8 3-1.8 4.3-1.2 1.6-.7 3.3.7 4.3Z" fill="currentColor" stroke="none" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  play: <path d="m8 5 12 7-12 7Z" fill="currentColor" stroke="none" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12 4 4L19 6" />,
  left: <path d="m15 18-6-6 6-6" />,
  right: <path d="m9 18 6-6-6-6" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="currentColor" stroke="none" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  bookmark: <path d="M6 4h12v16l-6-4-6 4Z" />,
  addon: <path d="M20 9h-3V6a2 2 0 0 0-4 0v3H9V6a2 2 0 0 0-4 0v3H3v4h3a2 2 0 0 1 0 4H3v4h6v-3a2 2 0 0 1 4 0v3h7v-4h-3a2 2 0 0 1 0-4h3Z" />,
  refresh: <><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></>,
  external: <><path d="M14 4h6v6" /><path d="M10 14 20 4" /><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" /></>,
  copy: <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
}

const STORAGE_KEYS = {
  addons: 'wazaanimes.addons.v1',
  saved: 'wazaanimes.saved.v1',
  savedStremio: 'wazaanimes.savedStremio.v1',
  history: 'wazaanimes.history.v1',
  proxy: 'wazaanimes.proxy.v1',
  dismissedDefaults: 'wazaanimes.dismissedDefaults.v1',
}

type PreloadedAddon = {
  id: string
  name: string
  manifestUrl: string
  configureUrl?: string
  note: string
  category: 'Catálogo' | 'Streams'
}

const PRELOADED_ADDONS: PreloadedAddon[] = [
  {
    id: 'anime-kitsu',
    name: 'Anime Kitsu',
    manifestUrl: 'https://anime-kitsu.strem.fun/manifest.json',
    category: 'Catálogo',
    note: 'Catálogo completo, buscador y episodios de anime (IDs kitsu).',
  },
  {
    id: 'cinemeta',
    name: 'Cinemeta (Series y Películas)',
    manifestUrl: 'https://v3-cinemeta.strem.fun/manifest.json',
    category: 'Catálogo',
    note: 'Catálogo oficial de Stremio para series y películas (IDs IMDb tt...).',
  },
  {
    id: 'anime-layom',
    name: 'Anime Layom',
    manifestUrl: 'https://www.anime-layom-test.tech/manifest.json',
    category: 'Streams',
    note: 'Manifiesto de streams de anime compatible con Stremio.',
  },
  {
    id: 'animes-addon',
    name: 'AnimES',
    manifestUrl: 'https://animes-addon.vercel.app/manifest.json',
    configureUrl: 'https://animes-addon.vercel.app/configure',
    category: 'Streams',
    note: 'Streams de anime en español. Si pide configuración previa, abrí /configure.',
  },
]

const DEFAULT_LOCAL_PROXY = '/api/proxy?url='

const translationCache = new Map<string, string>()

async function translateToEs(text: string): Promise<string> {
  const clean = text.trim()
  if (!clean) return ''
  const cached = translationCache.get(clean)
  if (cached) return cached
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=${encodeURIComponent(clean)}`
    const res = await fetch(url)
    if (!res.ok) return clean
    const data = (await res.json()) as [[string, string][]]
    const translated = data[0].map((part) => part[0]).join('')
    translationCache.set(clean, translated)
    return translated
  } catch {
    return clean
  }
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function Art({ src, className = '', color }: { src: string; className?: string; color: string }) {
  const [failed, setFailed] = useState(!src)
  useEffect(() => { setFailed(!src) }, [src])
  return failed
    ? <div role="img" aria-label="Ilustración no disponible" className={`grid place-items-center text-white ${className}`} style={{ background: `radial-gradient(ellipse at 60% 25%, ${color}, #17191e)` }}><Icon name="flame" size={36} /></div>
    : <img alt="" src={src} className={className} onError={() => setFailed(true)} />
}

const poster = (i: number) => `/art/poster-${i}.webp`
const episode = (i: number) => `/art/episode-${i}.webp`
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function SectionTitle({ icon, children }: { icon: string; children: ReactNode }) {
  return <h2 className="flex items-center gap-3 font-display text-[32px] leading-none font-bold tracking-wide uppercase sm:text-[34px]">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#ff642c]/12 text-accent"><Icon name={icon} size={20} /></span>
    {children}
  </h2>
}

function PosterCard({ index, open, saved }: { index: number; open: () => void; saved: boolean }) {
  const item = series[index]
  return <button type="button" onClick={open} className="group min-w-0 rounded-xl text-left">
    <div className="relative isolate aspect-[.736] overflow-hidden rounded-xl border border-line bg-panel transition group-hover:border-accent/70">
      <Art src={poster(index)} color={item.color} className="size-full object-cover transition duration-300 group-hover:scale-105" />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-black/15" />
      <span className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded bg-[#0b0c10]/90 px-2 py-1 text-xs font-bold"><span className="text-[#ffc16a]"><Icon name="star" size={13} /></span>{item.score}</span>
      {saved && <span aria-label="Guardado" className="absolute bottom-2.5 left-2.5 rounded bg-accent p-1.5 text-[#160a05]"><Icon name="bookmark" size={15} /></span>}
    </div>
    <h3 className="mt-2.5 text-base leading-snug font-bold">{item.title}</h3>
    <p className="mt-1 text-sm text-muted">{item.genres.join(' · ')}</p>
  </button>
}

function StremioPosterCard({ item, open, saved }: { item: StremioMetaPreview; open: () => void; saved: boolean }) {
  return <button type="button" onClick={open} className="group min-w-0 rounded-xl text-left">
    <div className="relative isolate aspect-[.736] overflow-hidden rounded-xl border border-line bg-panel transition group-hover:border-accent/70">
      <Art src={item.poster ?? ''} color="#262936" className="size-full object-cover transition duration-300 group-hover:scale-105" />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/65 via-transparent to-black/20" />
      <span className="absolute top-2.5 left-2.5 max-w-[82%] truncate rounded bg-[#0b0c10]/90 px-2 py-1 text-[11px] font-bold tracking-wide text-accent">{item.addonName}</span>
      {item.imdbRating && <span className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded bg-[#0b0c10]/90 px-2 py-1 text-xs font-bold"><span className="text-[#ffc16a]"><Icon name="star" size={13} /></span>{item.imdbRating}</span>}
      {saved && <span aria-label="Guardado" className="absolute bottom-2.5 left-2.5 rounded bg-accent p-1.5 text-[#160a05]"><Icon name="bookmark" size={15} /></span>}
    </div>
    <h3 className="mt-2.5 line-clamp-2 text-base leading-snug font-bold">{item.name}</h3>
    <p className="mt-1 truncate text-sm text-muted">{item.genres?.length ? item.genres.slice(0, 2).join(' · ') : item.releaseInfo || item.type}</p>
  </button>
}

type View = 'Inicio' | 'Explorar' | 'Mi lista'
type MediaSource = { url: string; kind: 'hls' | 'video' | 'embed' }
type ExternalKind = MediaSource['kind'] | 'vtt'
type CatalogSource = MediaSource & { anime: string; episode?: number; label: string }

type StremioExtra = { name: string; isRequired?: boolean; options?: string[] }
type StremioCatalog = { type: string; id: string; name?: string; extra?: StremioExtra[] }
type StremioResource = string | { name: string; types?: string[]; idPrefixes?: string[] }
type StremioManifest = {
  id: string
  name: string
  version?: string
  description?: string
  logo?: string
  types?: string[]
  catalogs?: StremioCatalog[]
  resources?: StremioResource[]
  idPrefixes?: string[]
  behaviorHints?: { configurable?: boolean; configurationRequired?: boolean }
}

type StremioMetaPreview = {
  id: string
  type: string
  name: string
  poster?: string
  background?: string
  description?: string
  genres?: string[]
  releaseInfo?: string
  imdbRating?: string
  addonUrl: string
  addonName: string
}

type StremioVideo = {
  id: string
  title?: string
  name?: string
  season?: number
  episode?: number
  number?: number
  released?: string
  thumbnail?: string
  overview?: string
}

type StremioSubtitle = { id?: string; url: string; lang?: string }
type StremioStream = {
  url?: string
  name?: string
  title?: string
  description?: string
  externalUrl?: string
  infoHash?: string
  subtitles?: StremioSubtitle[]
  behaviorHints?: { proxyHeaders?: unknown; notWebReady?: boolean }
}

type LocalAddon = { format: 'aniverse'; name: string; url: string; enabled: boolean; sources: CatalogSource[] }
type StremioAddon = {
  format: 'stremio'
  name: string
  url: string
  configureUrl?: string
  enabled: boolean
  manifest: StremioManifest
  lastError?: string
}
type Addon = LocalAddon | StremioAddon

type Details =
  | { kind: 'demo'; index: number; showEpisode: boolean }
  | { kind: 'stremio'; item: StremioMetaPreview }

type PlayableStreamOption = {
  id: string
  label: string
  rawLabel: string
  source: MediaSource
  subtitle?: string
  hasProxyHeaders?: boolean
}

const animeIds = series.map((item) => normalize(item.title).replace(/ /g, '-'))
const hlsDemo: MediaSource = { kind: 'hls', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' }
const playerField = 'min-h-11 w-full min-w-0 rounded-lg border border-line bg-canvas px-3 text-sm text-ink disabled:text-muted'

const playerEpisodes = [
  { title: 'Big Buck Bunny', image: '/art/hero.webp', file: 'BigBuckBunny.mp4' },
  { title: 'Sintel', image: '/art/episode-1.webp', file: 'Sintel.mp4' },
  { title: 'Tears of Steel', image: '/art/episode-2.webp', file: 'TearsOfSteel.mp4' },
]

function httpOrHttpsUrl(input: string, base?: string, allowHttp = false) {
  const cleaned = input.trim().replace(/^stremio:\/\//i, 'https://')
  const url = new URL(cleaned, base)
  const isLocalHttp = url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
  if ((url.protocol !== 'https:' && !(allowHttp && url.protocol === 'http:') && !isLocalHttp) || url.username || url.password) {
    throw new Error('URL inválida. Usá un enlace HTTPS (o http://localhost para pruebas locales).')
  }
  return url
}

function normalizeManifestUrl(raw: string): { manifestUrl: string; configureUrl?: string } {
  const url = httpOrHttpsUrl(raw)
  url.hash = ''
  if (/\/configure\/?$/i.test(url.pathname)) {
    const configureUrl = url.href
    url.pathname = url.pathname.replace(/\/configure\/?$/i, '/manifest.json')
    return { manifestUrl: url.href, configureUrl }
  }
  if (!/\/manifest\.json$/i.test(url.pathname) && (url.pathname === '/' || url.pathname === '')) {
    url.pathname = '/manifest.json'
  }
  return { manifestUrl: url.href }
}

function applyProxy(targetUrl: string, proxy: string) {
  const trimmed = proxy.trim()
  if (!trimmed || targetUrl.startsWith('/api/proxy')) return targetUrl
  if (trimmed.includes('{url}')) return trimmed.replace('{url}', encodeURIComponent(targetUrl))
  if (trimmed.endsWith('=') || trimmed.endsWith('?')) return `${trimmed}${encodeURIComponent(targetUrl)}`
  return `${trimmed.replace(/\/+$/, '')}/${targetUrl}`
}

async function fetchJson<T>(targetUrl: string, proxy: string, timeoutMs = 12000): Promise<T> {
  const finalUrl = applyProxy(targetUrl, proxy)
  const response = await fetch(finalUrl, { credentials: 'omit', redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) })
  if (!response.ok) throw new Error(`El servidor respondió con un error (${response.status}).`)
  try {
    return (await response.json()) as T
  } catch {
    throw new Error('El enlace no devolvió un documento JSON válido.')
  }
}

function stremioEndpoint(manifestUrl: string, resourcePath: string) {
  const parsed = new URL(manifestUrl)
  const basePath = parsed.pathname.replace(/\/manifest\.json$/i, '').replace(/\/+$/, '')
  const cleanResource = resourcePath.replace(/^\/+/, '')
  return `${parsed.origin}${basePath}/${cleanResource}${parsed.search}`
}

function supportsResource(manifest: StremioManifest, resourceName: string, type?: string, id?: string) {
  const resources = manifest.resources ?? []
  if (resourceName === 'catalog' && resources.length === 0 && (manifest.catalogs?.length ?? 0) > 0) return true
  const matches = resources.filter((entry) => (typeof entry === 'string' ? entry === resourceName : entry?.name === resourceName))
  if (!matches.length) return false
  return matches.some((entry) => {
    const entryObj = typeof entry === 'string' ? null : entry
    const types = entryObj?.types ?? manifest.types
    const prefixes = entryObj?.idPrefixes ?? manifest.idPrefixes
    const typeOk = !type || !types?.length || types.includes(type)
    const prefixOk = !id || !prefixes?.length || prefixes.some((prefix) => id.startsWith(prefix))
    return typeOk && prefixOk
  })
}

function inferStreamKind(streamUrl: string): 'hls' | 'video' | 'embed' {
  const lower = streamUrl.toLowerCase()
  if (/\/embed[-_/]|\.html(?:$|\?|#)/i.test(lower)) return 'embed'
  if (/\.m3u8(?:$|\?|#|&)|[?&](?:format|type)=m3u8|\/hls\//.test(lower)) return 'hls'
  return 'video'
}

function stremioKey(item: Pick<StremioMetaPreview, 'type' | 'id'>) {
  return `${item.type}:${item.id}`
}

function normalizeMetaPreview(raw: unknown, addon: StremioAddon): StremioMetaPreview | null {
  if (!raw || typeof raw !== 'object') return null
  const entry = raw as Record<string, unknown>
  if (typeof entry.id !== 'string' || !entry.id.trim() || typeof entry.name !== 'string' || !entry.name.trim()) return null
  const type = typeof entry.type === 'string' && entry.type.trim() ? entry.type.trim() : addon.manifest.types?.[0] ?? 'series'
  return {
    id: entry.id.trim(),
    type,
    name: entry.name.trim(),
    poster: typeof entry.poster === 'string' && entry.poster.trim() ? entry.poster.trim() : undefined,
    background: typeof entry.background === 'string' && entry.background.trim() ? entry.background.trim() : undefined,
    description: typeof entry.description === 'string' && entry.description.trim() ? entry.description.trim() : undefined,
    genres: Array.isArray(entry.genres) ? entry.genres.filter((g): g is string => typeof g === 'string') : undefined,
    releaseInfo: typeof entry.releaseInfo === 'string' ? entry.releaseInfo : typeof entry.year === 'number' ? String(entry.year) : undefined,
    imdbRating: typeof entry.imdbRating === 'string' || typeof entry.imdbRating === 'number' ? String(entry.imdbRating) : undefined,
    addonUrl: addon.url,
    addonName: addon.name,
  }
}

function matchesSelectedGenre(itemGenres: string[] | undefined, selectedGenre: string) {
  if (selectedGenre === 'Todos') return true
  if (!itemGenres?.length) return false
  const target = normalize(selectedGenre)
  const aliases = genreAliases[target] ?? [target]
  return itemGenres.some((g) => {
    const ng = normalize(g)
    return aliases.some((alias) => ng.includes(alias))
  })
}

function parseAddon(data: unknown, url: string, configureUrl?: string): Addon {
  const invalid = () => new Error('El manifiesto no es compatible. Se admite formato Stremio (manifest.json con id, name y catalogs/resources) o el formato simple local (name y sources).')
  if (!data || typeof data !== 'object') throw invalid()
  const obj = data as Record<string, unknown>

  if (typeof obj.id === 'string' && obj.id.trim() && typeof obj.name === 'string' && obj.name.trim() && (Array.isArray(obj.catalogs) || Array.isArray(obj.resources))) {
    const manifest: StremioManifest = {
      id: obj.id.trim(),
      name: obj.name.trim().slice(0, 80),
      version: typeof obj.version === 'string' ? obj.version : undefined,
      description: typeof obj.description === 'string' ? obj.description : undefined,
      logo: typeof obj.logo === 'string' ? obj.logo : undefined,
      types: Array.isArray(obj.types) ? obj.types.filter((t): t is string => typeof t === 'string') : undefined,
      catalogs: Array.isArray(obj.catalogs)
        ? obj.catalogs.filter((c): c is StremioCatalog => Boolean(c && typeof c === 'object' && typeof (c as StremioCatalog).type === 'string' && typeof (c as StremioCatalog).id === 'string'))
        : [],
      resources: Array.isArray(obj.resources) ? (obj.resources as StremioResource[]) : [],
      idPrefixes: Array.isArray(obj.idPrefixes) ? obj.idPrefixes.filter((p): p is string => typeof p === 'string') : undefined,
      behaviorHints: obj.behaviorHints && typeof obj.behaviorHints === 'object' ? (obj.behaviorHints as StremioManifest['behaviorHints']) : undefined,
    }
    return {
      format: 'stremio',
      name: manifest.name,
      url,
      configureUrl: configureUrl ?? (manifest.behaviorHints?.configurable ? url.replace(/\/manifest\.json$/i, '/configure') : undefined),
      enabled: true,
      manifest,
    }
  }

  if (typeof obj.name !== 'string' || !obj.name.trim() || !Array.isArray(obj.sources) || !obj.sources.length) throw invalid()
  const sources: CatalogSource[] = (obj.sources as Partial<CatalogSource>[]).map((entry) => {
    if (!entry || typeof entry.anime !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.anime) ||
      typeof entry.url !== 'string' || !entry.url.trim() || (entry.kind !== 'hls' && entry.kind !== 'video' && entry.kind !== 'embed') ||
      (entry.episode !== undefined && (!Number.isSafeInteger(entry.episode) || entry.episode < 1))) throw invalid()
    let sourceUrl: URL
    try { sourceUrl = httpOrHttpsUrl(entry.url, url.startsWith('local://') ? undefined : url) } catch { throw invalid() }
    return {
      anime: entry.anime,
      episode: entry.episode,
      url: sourceUrl.href,
      kind: entry.kind,
      label: typeof entry.label === 'string' && entry.label.trim() ? entry.label.trim().slice(0, 60) : entry.kind === 'hls' ? 'HLS' : 'Vídeo',
    }
  })
  return { format: 'aniverse', name: obj.name.trim().slice(0, 80), url, enabled: true, sources }
}

function getBrowseCatalogs(addon: StremioAddon) {
  if (!supportsResource(addon.manifest, 'catalog')) return []
  return (addon.manifest.catalogs ?? []).filter((cat) => !cat.extra?.some((e) => e.isRequired))
}

function getSearchCatalogs(addon: StremioAddon) {
  if (!supportsResource(addon.manifest, 'catalog')) return []
  return (addon.manifest.catalogs ?? []).filter((cat) => cat.extra?.some((e) => e.name === 'search'))
}

function formatStremioStreamLabel(stream: StremioStream, addonName: string) {
  const head = [addonName, stream.name].filter(Boolean).join(' · ').replace(/\s+/g, ' ').trim()
  const detail = (stream.title ?? stream.description ?? '').split('\n')[0]?.trim()
  const combined = detail ? `${head} — ${detail}` : head || addonName
  return combined.slice(0, 88)
}

function pickWazaMp4Streams(items: PlayableStreamOption[]): PlayableStreamOption[] {
  const isBlocked = (text: string) =>
    text.includes('yourupload') ||
    text.includes('your upload') ||
    text.includes('uqload')

  const isMp4 = (text: string) =>
    text.includes('mp4upload') ||
    text.includes('mp4 upload') ||
    text.includes('.mp4') ||
    /\bmp4\b/.test(text)

  const isLatino = (text: string) =>
    text.includes('latino') ||
    text.includes('mx dub') ||
    text.includes('mx latino') ||
    /\bdub\b/.test(text)

  const scoreSource = (text: string) => {
    let score = 0
    if (text.includes('animes ·')) score += 0
    else if (text.includes('animes')) score += 10
    else score += 20

    if (text.includes('animeav1')) score += 0
    else if (text.includes('henaojara')) score += 3
    else score += 6

    return score
  }

  const mp4Candidates = items.filter((item) => {
    const text = normalize(item.rawLabel)
    return !isBlocked(text) && isMp4(text)
  })

  const latino = mp4Candidates
    .filter((item) => isLatino(normalize(item.rawLabel)))
    .sort((a, b) => scoreSource(normalize(a.rawLabel)) - scoreSource(normalize(b.rawLabel)))

  const japonesSubLatino = mp4Candidates
    .filter((item) => !isLatino(normalize(item.rawLabel)))
    .sort((a, b) => scoreSource(normalize(a.rawLabel)) - scoreSource(normalize(b.rawLabel)))

  const picked: PlayableStreamOption[] = []
  if (japonesSubLatino[0]) {
    picked.push({ ...japonesSubLatino[0], label: 'MP4 Japonés (Sub Latino)' })
  }
  if (latino[0]) {
    picked.push({ ...latino[0], label: 'MP4 Español Latino' })
  }
  return picked
}

function pickBestVtt(subtitles: StremioSubtitle[] | undefined) {
  if (!subtitles?.length) return undefined
  const vtts = subtitles.filter((s) => s?.url && /\.vtt(?:$|\?|#)/i.test(s.url) && /^https?:\/\//i.test(s.url))
  if (!vtts.length) return undefined
  const es = vtts.find((s) => /^(es|spa|lat)/i.test(s.lang ?? ''))
  return (es ?? vtts[0]).url
}

function sortStremioVideos(videos: StremioVideo[]): StremioVideo[] {
  const seen = new Set<string>()
  return videos
    .filter((v) => {
      if (!v || typeof v.id !== 'string' || !v.id.trim() || seen.has(v.id)) return false
      seen.add(v.id)
      return true
    })
    .sort((a, b) => {
      const sa = a.season === 0 ? 9999 : a.season ?? 1
      const sb = b.season === 0 ? 9999 : b.season ?? 1
      if (sa !== sb) return sa - sb
      return (a.episode ?? a.number ?? 0) - (b.episode ?? b.number ?? 0)
    })
}

function episodeDisplayLabel(video: StremioVideo, index: number) {
  const num = video.episode ?? video.number ?? index + 1
  const seasonPrefix = video.season && video.season > 1 ? `T${video.season} · ` : video.season === 0 ? 'ESP · ' : ''
  return `${seasonPrefix}Episodio ${num}`
}

function AddonPanel({ addons, onChange, proxy, onProxyChange, onDismissDefault, installByUrl, dialog }: {
  addons: Addon[]
  onChange: (update: (previous: Addon[]) => Addon[]) => void
  proxy: string
  onProxyChange: (next: string) => void
  onDismissDefault: (url: string) => void
  installByUrl: (rawUrl: string, explicitConfigureUrl?: string) => Promise<Addon>
  dialog: RefObject<HTMLDialogElement | null>
}) {
  const [mode, setMode] = useState<'url' | 'json'>('url')
  const [url, setUrl] = useState('')
  const [jsonText, setJsonText] = useState('')
  const [jsonBaseUrl, setJsonBaseUrl] = useState('')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)
  const [busyUrl, setBusyUrl] = useState('')
  const activeCount = addons.filter((addon) => addon.enabled).length
  const action = 'min-h-10 rounded-lg border border-line px-3 text-sm font-bold text-ink hover:border-accent hover:text-accent disabled:cursor-wait disabled:text-muted'

  async function install(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setLoading(true)
    setFeedback('')
    try {
      if (mode === 'url') {
        const addon = await installByUrl(url)
        setUrl('')
        setFeedback(`${addon.name} (${addon.format === 'stremio' ? 'Stremio' : 'Local'}) se instaló y quedó guardado.`)
      } else {
        let data: unknown
        try { data = JSON.parse(jsonText) } catch { throw new Error('El texto pegado no es un JSON válido.') }
        let targetUrl = `local://${Date.now()}`
        let configureUrl: string | undefined
        if (jsonBaseUrl.trim()) {
          const normalized = normalizeManifestUrl(jsonBaseUrl)
          targetUrl = normalized.manifestUrl
          configureUrl = normalized.configureUrl
        }
        const addon = parseAddon(data, targetUrl, configureUrl)
        if (addon.format === 'stremio' && targetUrl.startsWith('local://')) {
          throw new Error('Para un manifiesto Stremio pegado a mano, indicá también su URL base (ej. https://servidor.com/manifest.json).')
        }
        onChange((previous) => [...previous.filter((item) => item.url !== addon.url), addon])
        setJsonText('')
        setJsonBaseUrl('')
        setFeedback(`${addon.name} se importó y quedó activo.`)
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo descargar el manifiesto.')
    } finally {
      setLoading(false)
    }
  }

  async function refreshAddon(addon: Addon) {
    if (addon.url.startsWith('local://') || busyUrl) return
    setBusyUrl(addon.url)
    setFeedback('')
    try {
      const data = await fetchJson<unknown>(addon.url, proxy)
      const refreshed = parseAddon(data, addon.url, addon.format === 'stremio' ? addon.configureUrl : undefined)
      onChange((previous) => previous.map((item) => item.url === addon.url ? { ...refreshed, enabled: item.enabled } : item))
      setFeedback(`${refreshed.name} se actualizó correctamente.`)
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al actualizar el manifiesto.'
      onChange((previous) => previous.map((item) => item.url === addon.url && item.format === 'stremio' ? { ...item, lastError: msg } : item))
      setFeedback(`No se pudo actualizar ${addon.name}: ${msg}`)
    } finally {
      setBusyUrl('')
    }
  }

  return <dialog ref={dialog} id="addon-panel" aria-labelledby="addons-title" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }} className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[580px] overflow-y-auto border-l border-line bg-canvas p-0 text-ink backdrop:bg-black/75 backdrop:backdrop-blur-sm motion-safe:open:animate-drawer-in">
    <div className="min-h-full">
      <div className="flex items-start justify-between gap-3 border-b border-line bg-panel px-5 py-5 sm:px-7">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent"><Icon name="addon" size={22} /></span>
          <div><h2 id="addons-title" className="font-display text-4xl leading-none font-bold uppercase">Extensiones</h2><p className="mt-2 text-sm text-muted">Con proxy local de Vite activado para saltar bloqueos CORS en catálogo, meta y streams.</p></div>
        </div>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar extensiones" className="grid size-11 shrink-0 place-items-center rounded-lg border border-line text-muted hover:text-accent"><Icon name="close" /></button>
      </div>
      <div className="space-y-6 px-5 py-6 sm:px-7">
        <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
          <h3 className="font-display text-2xl font-bold tracking-wide uppercase">Precargados</h3>
          <div className="mt-3 grid gap-2.5">
            {PRELOADED_ADDONS.map((preset) => {
              const installed = addons.some((a) => a.url === preset.manifestUrl || (preset.configureUrl && a.configureUrl === preset.configureUrl))
              return <div key={preset.id} className="rounded-xl border border-line bg-canvas p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold">{preset.name}</p>
                      <span className="rounded border border-line bg-panel px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">{preset.category}</span>
                    </div>
                    <p className="wrap-anywhere text-xs text-muted">{preset.manifestUrl}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {preset.configureUrl && <a href={preset.configureUrl} target="_blank" rel="noopener noreferrer" className={`${action} flex items-center gap-1.5`}><Icon name="external" size={14} />Configurar</a>}
                    <button type="button" disabled={Boolean(busyUrl)} className={action} onClick={async () => {
                      setBusyUrl(preset.manifestUrl)
                      setFeedback('')
                      try {
                        const addon = await installByUrl(preset.manifestUrl, preset.configureUrl)
                        setFeedback(`${addon.name} se conectó correctamente.`)
                      } catch (error) {
                        setFeedback(`${preset.name}: ${error instanceof Error ? error.message : 'No se pudo conectar.'}`)
                      } finally {
                        setBusyUrl('')
                      }
                    }}>{busyUrl === preset.manifestUrl ? 'Conectando…' : installed ? 'Reconectar' : 'Instalar'}</button>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-muted">{preset.note}</p>
              </div>
            })}
          </div>
        </section>

        <form onSubmit={install} noValidate className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-bold tracking-wide uppercase">Instalar manifiesto</h3>
            <div className="flex rounded-lg border border-line bg-canvas p-0.5 text-xs font-bold">
              <button type="button" onClick={() => { setMode('url'); setFeedback('') }} className={`rounded-md px-3 py-1.5 ${mode === 'url' ? 'bg-accent text-[#190b04]' : 'text-muted hover:text-ink'}`}>URL</button>
              <button type="button" onClick={() => { setMode('json'); setFeedback('') }} className={`rounded-md px-3 py-1.5 ${mode === 'json' ? 'bg-accent text-[#190b04]' : 'text-muted hover:text-ink'}`}>Pegar JSON</button>
            </div>
          </div>

          {mode === 'url' ? <>
            <label className="mt-3 grid gap-1.5 text-sm font-bold">URL del manifiesto o /configure
              <input type="url" autoFocus required value={url} onChange={(event) => setUrl(event.target.value)} className={playerField} placeholder="https://servidor.com/manifest.json o stremio://..." />
            </label>
          </> : <div className="mt-3 grid gap-3">
            <label className="grid gap-1.5 text-sm font-bold">URL base (obligatoria para Stremio)
              <input type="url" value={jsonBaseUrl} onChange={(event) => setJsonBaseUrl(event.target.value)} className={playerField} placeholder="https://anime-kitsu.strem.fun/manifest.json" />
            </label>
            <label className="grid gap-1.5 text-sm font-bold">Contenido JSON del manifiesto
              <textarea rows={5} value={jsonText} onChange={(event) => setJsonText(event.target.value)} className="w-full rounded-lg border border-line bg-canvas p-3 font-mono text-xs text-ink" placeholder='{"id":"...","name":"...","resources":["catalog","meta","stream"],"catalogs":[...]}' required />
            </label>
          </div>}

          <button disabled={loading} type="submit" className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 text-sm font-extrabold text-[#190b04] hover:bg-[#ff865f] disabled:cursor-wait"><Icon name="plus" size={18} />{loading ? 'Instalando…' : mode === 'url' ? 'Instalar manifiesto' : 'Importar JSON'}</button>
          {feedback && <p role="status" className="mt-3 wrap-anywhere text-sm text-ink">{feedback}</p>}

          <div className="mt-4 border-t border-line pt-4">
            <label className="grid gap-1.5 text-sm font-bold">Proxy CORS (Node/Vite)
              <input type="text" value={proxy} onChange={(event) => onProxyChange(event.target.value)} className={playerField} placeholder="/api/proxy?url=" />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => onProxyChange(DEFAULT_LOCAL_PROXY)} className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-bold text-accent hover:border-accent">Usar proxy local (/api/proxy?url=)</button>
              <button type="button" onClick={() => onProxyChange('')} className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-bold text-muted hover:text-ink">Desactivar proxy</button>
            </div>
          </div>
        </form>

        <section aria-labelledby="installed-title">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 id="installed-title" className="font-display text-2xl font-bold tracking-wide uppercase">Instalados ({addons.length})</h3>
            <span className="rounded-md border border-line px-2.5 py-1 text-xs font-bold text-muted">{activeCount} {activeCount === 1 ? 'activo' : 'activos'}</span>
          </div>
          {addons.length === 0 ? <div className="rounded-2xl border border-dashed border-line p-5 text-sm text-muted">Todavía no hay manifiestos instalados. Usá los accesos precargados o pegá una URL arriba.</div> :
            <ul className="grid gap-2">{addons.map((addon) => <li key={addon.url} className="rounded-xl border border-line bg-panel p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <p className="min-w-0 wrap-anywhere font-bold">{addon.name}</p>
                  <span className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[11px] font-bold uppercase text-muted">{addon.format === 'stremio' ? `Stremio${addon.manifest.version ? ` v${addon.manifest.version}` : ''}` : 'Local'}</span>
                </div>
                <span className={`rounded px-2 py-1 text-xs font-bold ${addon.enabled ? 'bg-accent/15 text-accent' : 'bg-canvas text-muted'}`}>{addon.enabled ? 'Activo' : 'Inactivo'}</span>
              </div>
              <p className="mt-1 wrap-anywhere text-xs text-muted">{addon.url}</p>
              {addon.format === 'stremio' ? (
                <p className="mt-1 text-xs text-muted">
                  Catálogos: {addon.manifest.catalogs?.length ?? 0} · Recursos: {(addon.manifest.resources ?? []).map((r) => (typeof r === 'string' ? r : r.name)).join(', ') || 'ninguno'}
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted">{addon.sources.length} {addon.sources.length === 1 ? 'fuente' : 'fuentes'} locales</p>
              )}
              {addon.format === 'stremio' && addon.lastError && <p className="mt-2 rounded-lg bg-canvas px-2.5 py-1.5 text-xs text-[#ff966f]">{addon.lastError}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={action} onClick={() => {
                  onChange((previous) => previous.map((item) => item.url === addon.url ? { ...item, enabled: !item.enabled } : item))
                  setFeedback('')
                }}>{addon.enabled ? 'Desactivar' : 'Activar'}</button>
                {!addon.url.startsWith('local://') && <button type="button" disabled={busyUrl === addon.url} className={`${action} flex items-center gap-1.5`} onClick={() => void refreshAddon(addon)}><Icon name="refresh" size={14} />{busyUrl === addon.url ? 'Actualizando…' : 'Actualizar'}</button>}
                {addon.format === 'stremio' && addon.configureUrl && <a href={addon.configureUrl} target="_blank" rel="noopener noreferrer" className={`${action} flex items-center gap-1.5`}><Icon name="external" size={14} />Configurar</a>}
                <button type="button" className={action} onClick={() => {
                  onDismissDefault(addon.url)
                  onChange((previous) => previous.filter((item) => item.url !== addon.url))
                  setFeedback('')
                }}>Eliminar</button>
              </div>
            </li>)}</ul>}
        </section>
      </div>
    </div>
  </dialog>
}

type CatalogPlayback = { index: number; episodes: number[]; initial: number; sources: (CatalogSource & { provider: string })[] }
type StremioPlayback = {
  title: string
  image: string
  type: string
  itemId: string
  episodes: StremioVideo[]
  initial: number
  addons: StremioAddon[]
  proxy: string
}

function VideoPlayer({ catalog, stremio }: { catalog?: CatalogPlayback; stremio?: StremioPlayback }) {
  const [chapter, setChapter] = useState(stremio?.initial ?? catalog?.initial ?? 0)
  const [choice, setSourceId] = useState('')
  const [custom, setCustom] = useState<Partial<Record<number, MediaSource>>>({})
  const [track, setTrack] = useState<Partial<Record<number, string>>>({})
  const [kind, setKind] = useState<ExternalKind>('hls')
  const [url, setUrl] = useState('')
  const [notice, setNotice] = useState('')
  const [started, setStarted] = useState(false)
  const [useProxyForVideo, setUseProxyForVideo] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [levels, setLevels] = useState<{ index: number; label: string }[]>([])
  const [quality, setQuality] = useState(-1)
  const [retriedAsHls, setRetriedAsHls] = useState(false)

  const [stremioStreams, setStremioStreams] = useState<PlayableStreamOption[]>([])
  const [externalStreams, setExternalStreams] = useState<{ id: string; label: string; url: string }[]>([])
  const [torrentCount, setTorrentCount] = useState(0)
  const [streamsLoading, setStreamsLoading] = useState(false)
  const [streamsError, setStreamsError] = useState('')
  const [translatedEpTitle, setTranslatedEpTitle] = useState('')

  const video = useRef<HTMLVideoElement>(null)
  const engine = useRef<import('hls.js').default | null>(null)

  const activeStremioEp = stremio?.episodes[chapter]
  const rawEpTitle = activeStremioEp?.title || activeStremioEp?.name || ''
  useEffect(() => {
    let cancelled = false
    setTranslatedEpTitle(rawEpTitle)
    if (rawEpTitle && stremio) {
      void translateToEs(rawEpTitle).then((esText) => {
        if (!cancelled) setTranslatedEpTitle(esText)
      })
    }
    return () => { cancelled = true }
  }, [rawEpTitle, stremio])

  const episodeNumber = stremio
    ? activeStremioEp?.episode ?? activeStremioEp?.number ?? chapter + 1
    : catalog?.episodes[chapter] ?? chapter + 1
  const current = stremio
    ? { title: stremio.title, image: activeStremioEp?.thumbnail || stremio.image }
    : catalog
      ? { title: series[catalog.index].title, image: series[catalog.index].episode ? episode(catalog.index) : poster(catalog.index) }
      : playerEpisodes[chapter]
  const displayEpTitle = translatedEpTitle || current.title
  const count = stremio?.episodes.length ?? catalog?.episodes.length ?? playerEpisodes.length

  useEffect(() => {
    if (!stremio || !activeStremioEp) return
    let cancelled = false
    const compatible = stremio.addons.filter((addon) => addon.enabled && supportsResource(addon.manifest, 'stream', stremio.type, activeStremioEp.id))
    setStremioStreams([])
    setExternalStreams([])
    setTorrentCount(0)
    setStreamsError('')
    setSourceId('')
    if (!compatible.length) {
      setStreamsLoading(false)
      setStreamsError('Ninguna extensión activa ofrece streams compatibles con este ID/tipo.')
      return
    }
    setStreamsLoading(true)
    const path = `stream/${encodeURIComponent(stremio.type)}/${encodeURIComponent(activeStremioEp.id)}.json`
    void Promise.allSettled(
      compatible.map(async (addon) => {
        const data = await fetchJson<{ streams?: StremioStream[] }>(stremioEndpoint(addon.url, path), stremio.proxy, 15000)
        return { addon, streams: Array.isArray(data.streams) ? data.streams : [] }
      }),
    ).then((results) => {
      if (cancelled) return
      const rawPlayable: PlayableStreamOption[] = []
      const externals: { id: string; label: string; url: string }[] = []
      let torrents = 0
      let failedCalls = 0
      results.forEach((res, addonIdx) => {
        if (res.status === 'rejected') {
          failedCalls += 1
          return
        }
        const { addon, streams } = res.value
        streams.forEach((stream, idx) => {
          const label = formatStremioStreamLabel(stream, addon.name)
          if (typeof stream.url === 'string' && /^https?:\/\//i.test(stream.url.trim())) {
            const cleanUrl = stream.url.trim()
            rawPlayable.push({
              id: `stremio-${addonIdx}-${idx}`,
              label,
              rawLabel: `${label} ${cleanUrl}`,
              source: { kind: inferStreamKind(cleanUrl), url: cleanUrl },
              subtitle: pickBestVtt(stream.subtitles),
              hasProxyHeaders: Boolean(stream.behaviorHints?.proxyHeaders),
            })
          } else if (typeof stream.externalUrl === 'string' && /^https?:\/\//i.test(stream.externalUrl.trim())) {
            externals.push({ id: `ext-${addonIdx}-${idx}`, label, url: stream.externalUrl.trim() })
          } else if (stream.infoHash) {
            torrents += 1
          }
        })
      })
      const filteredMp4 = pickWazaMp4Streams(rawPlayable)
      setStremioStreams(filteredMp4.length ? filteredMp4 : rawPlayable)
      setExternalStreams(externals)
      setTorrentCount(torrents)
      setStreamsLoading(false)
      if (!rawPlayable.length && !externals.length && !torrents && failedCalls === compatible.length) {
        setStreamsError('No se pudo conectar con las extensiones para obtener streams.')
      }
    })
    return () => { cancelled = true }
  }, [stremio, activeStremioEp])

  const matched = (catalog?.sources ?? []).filter((source) => source.episode === undefined || source.episode === episodeNumber)
    .sort((a, b) => Number(b.episode !== undefined) - Number(a.episode !== undefined))

  const options = stremio
    ? stremioStreams.map((s) => ({
        id: s.id,
        label: s.label,
        source: s.source,
        subtitle: s.subtitle,
        hasProxyHeaders: s.hasProxyHeaders,
      }))
    : [
        ...matched.map((source, index) => ({ id: `addon-${index}`, label: `${source.provider} · ${source.label}`, source, subtitle: undefined, hasProxyHeaders: false })),
        ...(!catalog && chapter === 0 ? [{ id: 'hls', label: 'Servidor HLS', source: hlsDemo, subtitle: undefined, hasProxyHeaders: false }] : []),
        ...(!catalog ? [{ id: 'mp4', label: 'Vídeo MP4', source: { kind: 'video' as const, url: `https://storage.googleapis.com/gtv-videos-bucket/sample/${playerEpisodes[chapter].file}` }, subtitle: undefined, hasProxyHeaders: false }] : []),
        ...(custom[chapter] ? [{ id: 'custom', label: 'Fuente externa', source: custom[chapter], subtitle: undefined, hasProxyHeaders: false }] : []),
      ]

  const activeOption = options.find((option) => option.id === choice) ?? options[0]
  const sourceId = activeOption?.id ?? ''
  const selected = activeOption?.source
  const rawUrl = selected?.url ?? ''
  const isEmbed = selected?.kind === 'embed'
  const effectiveUrl = useMemo(() => {
    if (!rawUrl || isEmbed) return rawUrl
    if (useProxyForVideo && stremio?.proxy) return applyProxy(rawUrl, stremio.proxy)
    return rawUrl
  }, [rawUrl, isEmbed, useProxyForVideo, stremio?.proxy])

  const effectiveIsHls = Boolean(selected && !isEmbed && (selected.kind === 'hls' || retriedAsHls))
  const allowHlsFallback = Boolean(selected && selected.kind === 'video' && !retriedAsHls && !/\.(mp4|webm|ogg|mov)(?:$|\?|#)/i.test(rawUrl))
  const subtitles = track[chapter] ?? activeOption?.subtitle

  useEffect(() => {
    const element = video.current
    if (!element || !started || !effectiveUrl || isEmbed) return
    let disposed = false
    let hls: import('hls.js').default | null = null
    const failed = () => {
      if (disposed) return
      if (allowHlsFallback) {
        setRetriedAsHls(true)
        return
      }
      setLoading(false)
      setError('No se pudo cargar el vídeo. Probá activando/desactivando "Proxy de vídeo", cambiando de Fuente o usando "Abrir directo" / VLC.')
    }
    const ready = () => {
      if (disposed) return
      setLoading(false)
      void element.play().catch(() => { /* Native controls remain available. */ })
    }
    element.addEventListener('error', failed)
    element.addEventListener('loadedmetadata', ready, { once: true })
    function loadDirect() {
      element!.src = effectiveUrl
      element!.load()
    }
    if (!effectiveIsHls) {
      loadDirect()
    } else {
      void import('hls.js').then(({ default: Hls }) => {
        if (disposed) return
        if (!Hls.isSupported()) {
          if (element.canPlayType('application/vnd.apple.mpegurl')) loadDirect()
          else {
            setLoading(false)
            setError('Este navegador no admite HLS. Probá con un enlace de vídeo directo.')
          }
          return
        }
        hls = new Hls()
        engine.current = hls
        hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => setLevels(data.levels.map((level, index) => ({
          index, label: `${level.height ? `${level.height}p · ` : ''}${(level.bitrate / 1_000_000).toLocaleString('es', { maximumFractionDigits: 2 })} Mbps`,
        }))))
        hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) failed() })
        hls.loadSource(effectiveUrl)
        hls.attachMedia(element)
      }).catch(failed)
    }
    return () => {
      disposed = true
      element.removeEventListener('error', failed)
      element.removeEventListener('loadedmetadata', ready)
      hls?.destroy()
      engine.current = null
      element.removeAttribute('src')
      element.load()
    }
  }, [effectiveUrl, effectiveIsHls, sourceId, started, subtitles, allowHlsFallback, isEmbed])

  function preparePlayback() {
    setLevels([])
    setQuality(-1)
    setError('')
    setRetriedAsHls(false)
    setLoading(!isEmbed)
    setStarted(true)
  }

  function move(nextIndex: number) {
    if (nextIndex < 0 || nextIndex >= count || nextIndex === chapter) return
    setStarted(false)
    setError('')
    setRetriedAsHls(false)
    setLoading(false)
    setLevels([])
    setQuality(-1)
    setChapter(nextIndex)
    setSourceId('')
    setNotice('')
  }

  function addExternal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let address: URL
    try {
      address = httpOrHttpsUrl(url, undefined, true)
    } catch {
      setNotice('Ingresá una URL HTTP/HTTPS válida, sin usuario ni contraseña.')
      return
    }
    if (kind === 'vtt') {
      if (started && subtitles !== address.href) preparePlayback()
      setTrack((previous) => ({ ...previous, [chapter]: address.href }))
      setNotice('Pista de subtítulos añadida.')
    } else {
      if (!started || sourceId !== 'custom' || rawUrl !== address.href || effectiveIsHls !== (kind === 'hls')) preparePlayback()
      setCustom((previous) => ({ ...previous, [chapter]: { kind, url: address.href } }))
      setSourceId('custom')
      setNotice('Fuente externa seleccionada.')
    }
    setUrl('')
  }

  async function copyStreamUrl() {
    if (!rawUrl) return
    try {
      await navigator.clipboard.writeText(rawUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setNotice('No se pudo copiar automáticamente al portapapeles.')
    }
  }

  const navButton = 'flex min-h-11 items-center gap-2 rounded-lg border border-line bg-canvas px-3 text-sm font-bold hover:border-accent enabled:hover:text-accent disabled:cursor-not-allowed disabled:text-muted disabled:hover:border-line'
  const isModal = Boolean(catalog || stremio)
  return <section aria-label={isModal ? `Reproductor de ${current.title}` : 'Reproductor principal'} className={isModal ? 'mt-5' : 'mt-10 border-t border-line pt-6'}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <SectionTitle icon="play">Reproductor principal</SectionTitle>
      <span className="rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs font-bold tracking-wide text-muted uppercase">{stremio ? 'Streams de Stremio' : catalog ? 'Fuentes de extensiones' : 'Vídeos de demostración'}</span>
    </div>
    <div className={`grid gap-4 ${isModal ? 'min-[850px]:grid-cols-[minmax(0,2fr)_minmax(250px,1fr)]' : 'lg:grid-cols-[minmax(0,2.3fr)_minmax(285px,1fr)]'}`}>
      <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="relative isolate aspect-video overflow-hidden bg-[#08090b]">
          {started && isEmbed ? (
            <iframe
              src={rawUrl}
              title={`Reproductor embed: ${current.title}`}
              className="absolute inset-0 size-full border-0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video ref={video} key={subtitles} controls={started} playsInline preload="metadata" crossOrigin={subtitles ? 'anonymous' : undefined} aria-label={`Vídeo: ${current.title}`} className={`absolute inset-0 size-full ${started ? '' : 'invisible'}`}>
              {subtitles && <track kind="subtitles" label="Subtítulos" srcLang="es" src={subtitles} default onError={() => setNotice('No se pudo cargar la pista. Comprobá que sea WebVTT y permita CORS.')} />}
            </video>
          )}

          {!started && <>
            <Art key={current.image} src={current.image} color="#4a2922" className="absolute inset-0 -z-20 size-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#09090ded,transparent_65%),linear-gradient(90deg,#09090d77,#09090d20)]" />
            <div className="absolute inset-0 grid place-items-center">
              {selected ? (
                <button type="button" onClick={preparePlayback} aria-label={`Reproducir ${current.title}, episodio ${episodeNumber}`} className="grid size-14 place-items-center rounded-full bg-accent text-[#190b04] shadow-lg hover:bg-[#ff865f] sm:size-[70px]"><Icon name="play" size={30} /></button>
              ) : (
                <p className="mx-4 rounded-lg bg-canvas/90 px-3 py-2 text-center text-sm text-ink">
                  {streamsLoading ? 'Buscando streams en las extensiones activas…' : streamsError || 'No hay streams directos para este episodio.'}
                </p>
              )}
            </div>
            <div className="pointer-events-none absolute bottom-3 left-4 sm:bottom-5 sm:left-6">
              <span className="text-xs font-extrabold tracking-widest text-[#ff966f] uppercase">{activeStremioEp ? episodeDisplayLabel(activeStremioEp, chapter) : `Episodio ${episodeNumber}`}</span>
              <p className="font-display text-2xl leading-none font-bold text-white uppercase sm:text-4xl">{displayEpTitle}</p>
            </div>
          </>}
        </div>
        {(loading || error) && <div role={error ? 'alert' : 'status'} className="border-t border-line px-4 py-3 text-sm text-muted">
          <p>{error || (retriedAsHls ? 'Reintentando como flujo HLS…' : 'Cargando fuente…')}</p>
          {error && rawUrl && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyStreamUrl()} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-xs font-bold text-ink hover:border-accent hover:text-accent">
                <Icon name="copy" size={14} />{copied ? '¡Enlace copiado!' : 'Copiar enlace (VLC)'}
              </button>
              <a href={rawUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-xs font-bold text-ink hover:border-accent hover:text-accent">
                <Icon name="external" size={14} />Abrir directo
              </a>
            </div>
          )}
        </div>}
        <nav aria-label="Navegación de episodios" className="grid grid-cols-2 items-center gap-2 border-t border-line p-3 sm:grid-cols-[auto_1fr_auto]">
          <button type="button" disabled={chapter === 0} onClick={() => move(chapter - 1)} className={navButton}><Icon name="left" size={17} />Anterior</button>
          <div aria-live="polite" className="col-span-2 row-start-1 min-w-0 text-center sm:col-span-1 sm:row-auto">
            <p className="truncate text-sm font-bold">{displayEpTitle}</p>
            <p className="text-sm text-muted">{stremio ? `${episodeDisplayLabel(activeStremioEp!, chapter)} de ${count}` : catalog ? `Episodio ${episodeNumber}` : `Episodio ${episodeNumber} de ${count}`}</p>
          </div>
          <button type="button" disabled={chapter === count - 1} onClick={() => move(chapter + 1)} className={`${navButton} justify-end`}>Siguiente<Icon name="right" size={17} /></button>
        </nav>

        {stremio && stremio.episodes.length > 1 && (
          <div className="border-t border-line p-3">
            <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">Episodios ({stremio.episodes.length})</p>
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {stremio.episodes.map((ep, idx) => (
                <button key={ep.id} type="button" onClick={() => move(idx)} className={`min-h-9 rounded-lg border px-2.5 text-xs font-bold transition ${idx === chapter ? 'border-accent bg-accent text-[#190b04]' : 'border-line bg-canvas text-muted hover:border-accent/70 hover:text-ink'}`}>
                  {ep.season && ep.season > 1 ? `T${ep.season}·` : ep.season === 0 ? 'ESP·' : ''}{ep.episode ?? ep.number ?? idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="min-w-0 self-start rounded-2xl border border-line bg-panel p-4 sm:p-5">
        <h3 className="font-display text-2xl font-bold tracking-wide uppercase">Fuente y calidad</h3>
        <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-bold">Fuente
            <select className={playerField} value={sourceId} disabled={!options.length} onChange={(event) => {
              const next = event.target.value
              if (started) preparePlayback()
              setSourceId(next)
              setNotice('')
            }}>
              {!options.length && <option value="">{streamsLoading ? 'Buscando…' : 'Sin fuentes'}</option>}
              {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-bold">Calidad
            <select className={playerField} value={quality} disabled={!effectiveIsHls || levels.length < 2} onChange={(event) => {
              const next = Number(event.target.value)
              if (engine.current) engine.current.loadLevel = next
              setQuality(next)
            }}>
              <option value={-1}>{!selected ? 'No disponible' : isEmbed ? 'Embed' : effectiveIsHls ? 'Automática' : 'Original'}</option>
              {levels.map((level) => <option key={level.index} value={level.index}>{level.label}</option>)}
            </select>
          </label>
        </div>

        {stremio?.proxy && !isEmbed && (
          <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-bold text-ink">
            <input type="checkbox" checked={useProxyForVideo} onChange={(e) => { setUseProxyForVideo(e.target.checked); if (started) preparePlayback() }} className="accent-accent" />
            Usar proxy local para vídeo (evita CORS)
          </label>
        )}

        <p className="mt-2 text-xs text-muted">
          {streamsLoading ? 'Consultando extensiones activas…'
            : !selected ? 'Los manifiestos activos no devolvieron enlaces directos reproducibles en navegador.'
              : isEmbed ? 'Modo iframe/embed detectado: reproduce directamente desde el servidor original.'
                : effectiveIsHls ? 'Flujo HLS detectado: las resoluciones dependen del manifiesto.'
                  : 'Vídeo directo en su calidad original.'}
        </p>

        {torrentCount > 0 && (
          <p className="mt-2 rounded-lg border border-line bg-canvas px-2.5 py-2 text-xs text-muted">
            Se omitieron {torrentCount} {torrentCount === 1 ? 'stream torrent' : 'streams torrent'} (<code>infoHash</code>): el navegador no reproduce P2P directamente.
          </p>
        )}

        {externalStreams.length > 0 && (
          <div className="mt-3 grid gap-1.5 border-t border-line pt-3">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">Enlaces externos de addons</p>
            {externalStreams.map((ext) => (
              <a key={ext.id} href={ext.url} target="_blank" rel="noopener noreferrer" className="flex min-h-9 items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-2.5 text-xs font-bold text-ink hover:border-accent hover:text-accent">
                <span className="truncate">{ext.label}</span>
                <Icon name="external" size={14} />
              </a>
            ))}
          </div>
        )}

        <form onSubmit={addExternal} noValidate className="mt-5 grid gap-2.5 border-t border-line pt-4">
          <h3 className="font-display text-2xl font-bold tracking-wide uppercase">Enlaces externos</h3>
          <label className="grid gap-1.5 text-sm font-bold">Tipo de enlace
            <select className={playerField} value={kind} onChange={(event) => { setKind(event.target.value as ExternalKind); setNotice('') }}>
              <option value="hls">Manifiesto HLS (.m3u8)</option>
              <option value="video">Vídeo directo (MP4 / WebM)</option>
              <option value="embed">Reproductor Embed (iframe)</option>
              <option value="vtt">Complemento: subtítulos (.vtt)</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-bold">URL del recurso
            <input type="url" className={playerField} value={url} onChange={(event) => { setUrl(event.target.value); setNotice('') }} placeholder="https://…" required />
          </label>
          <button type="submit" className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-3 text-sm font-extrabold text-[#190b04] hover:bg-[#ff865f]"><Icon name="plus" size={17} />{kind === 'vtt' ? 'Añadir subtítulos' : 'Cargar fuente'}</button>
          {notice && <p role="status" className="break-words text-sm text-ink">{notice}</p>}
        </form>
      </div>
    </div>
  </section>
}

export default function App() {
  const [view, setView] = useState<View>('Inicio')
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('Todos')
  const [saved, setSaved] = useState<number[]>(() => readStorage<number[]>(STORAGE_KEYS.saved, []))
  const [savedStremio, setSavedStremio] = useState<StremioMetaPreview[]>(() => readStorage<StremioMetaPreview[]>(STORAGE_KEYS.savedStremio, []))
  const [history, setHistory] = useState<StremioMetaPreview[]>(() => readStorage<StremioMetaPreview[]>(STORAGE_KEYS.history, []))
  const [addons, setAddons] = useState<Addon[]>(() => readStorage<Addon[]>(STORAGE_KEYS.addons, []))
  const [proxy, setProxy] = useState<string>(() => readStorage<string>(STORAGE_KEYS.proxy, DEFAULT_LOCAL_PROXY))
  const [dismissedDefaults, setDismissedDefaults] = useState<string[]>(() => readStorage<string[]>(STORAGE_KEYS.dismissedDefaults, []))
  const [details, setDetails] = useState<Details | null>(null)

  const [stremioCatalog, setStremioCatalog] = useState<StremioMetaPreview[]>([])
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [catalogNotice, setCatalogNotice] = useState('')

  const [stremioSearchResults, setStremioSearchResults] = useState<StremioMetaPreview[]>([])
  const [searchLoading, setSearchLoading] = useState(false)

  const [stremioMetaEpisodes, setStremioMetaEpisodes] = useState<StremioVideo[]>([])
  const [stremioMetaLoading, setStremioMetaLoading] = useState(false)
  const [stremioMetaDesc, setStremioMetaDesc] = useState('')
  const [demoStremioMatches, setDemoStremioMatches] = useState<StremioMetaPreview[]>([])
  const [demoMatchesLoading, setDemoMatchesLoading] = useState(false)

  const search = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const addonDialog = useRef<HTMLDialogElement>(null)
  const autoTriedRef = useRef(false)

  useEffect(() => { writeStorage(STORAGE_KEYS.saved, saved) }, [saved])
  useEffect(() => { writeStorage(STORAGE_KEYS.savedStremio, savedStremio) }, [savedStremio])
  useEffect(() => { writeStorage(STORAGE_KEYS.history, history) }, [history])
  useEffect(() => { writeStorage(STORAGE_KEYS.addons, addons) }, [addons])
  useEffect(() => { writeStorage(STORAGE_KEYS.proxy, proxy) }, [proxy])
  useEffect(() => { writeStorage(STORAGE_KEYS.dismissedDefaults, dismissedDefaults) }, [dismissedDefaults])

  async function installByUrl(rawUrl: string, explicitConfigureUrl?: string): Promise<Addon> {
    const normalized = normalizeManifestUrl(rawUrl)
    const data = await fetchJson<unknown>(normalized.manifestUrl, proxy)
    const addon = parseAddon(data, normalized.manifestUrl, explicitConfigureUrl ?? normalized.configureUrl)
    setAddons((previous) => {
      const idx = previous.findIndex((item) => item.url === addon.url)
      if (idx === -1) return [...previous, addon]
      const copy = [...previous]
      copy[idx] = { ...addon, enabled: previous[idx].enabled }
      return copy
    })
    setDismissedDefaults((previous) => previous.filter((u) => u !== addon.url))
    return addon
  }

  useEffect(() => {
    if (autoTriedRef.current) return
    autoTriedRef.current = true
    const missing = PRELOADED_ADDONS.filter((preset) =>
      !addons.some((a) => a.url === preset.manifestUrl) && !dismissedDefaults.includes(preset.manifestUrl),
    )
    if (!missing.length) return
    void Promise.allSettled(missing.map(async (preset) => {
      const data = await fetchJson<unknown>(preset.manifestUrl, proxy)
      return parseAddon(data, preset.manifestUrl, preset.configureUrl)
    })).then((results) => {
      const loaded: Addon[] = []
      results.forEach((res) => {
        if (res.status === 'fulfilled') loaded.push(res.value)
      })
      if (loaded.length) {
        setAddons((previous) => {
          const map = new Map(previous.map((a) => [a.url, a]))
          loaded.forEach((a) => { if (!map.has(a.url)) map.set(a.url, a) })
          return [...map.values()]
        })
      }
    })
  }, [addons, dismissedDefaults, proxy])

  const activeStremioAddons = useMemo(
    () => addons.filter((addon): addon is StremioAddon => addon.format === 'stremio' && addon.enabled),
    [addons],
  )

  useEffect(() => {
    if (!activeStremioAddons.length) {
      setStremioCatalog([])
      setCatalogNotice('')
      setCatalogLoading(false)
      return
    }
    let cancelled = false
    const tasks = activeStremioAddons.flatMap((addon) =>
      getBrowseCatalogs(addon).map((cat) => ({ addon, cat })),
    )
    if (!tasks.length) {
      setStremioCatalog([])
      setCatalogNotice('Las extensiones activas no exponen catálogos abiertos.')
      setCatalogLoading(false)
      return
    }
    setCatalogLoading(true)
    setCatalogNotice('')
    void Promise.allSettled(
      tasks.map(async ({ addon, cat }) => {
        const path = `catalog/${encodeURIComponent(cat.type)}/${encodeURIComponent(cat.id)}.json`
        const data = await fetchJson<{ metas?: unknown[] }>(stremioEndpoint(addon.url, path), proxy)
        return (Array.isArray(data.metas) ? data.metas : [])
          .map((m) => normalizeMetaPreview(m, addon))
          .filter((m): m is StremioMetaPreview => Boolean(m))
      }),
    ).then((results) => {
      if (cancelled) return
      const merged: StremioMetaPreview[] = []
      const seen = new Set<string>()
      let failures = 0
      results.forEach((res) => {
        if (res.status === 'rejected') {
          failures += 1
          return
        }
        res.value.forEach((item) => {
          const key = stremioKey(item)
          if (!seen.has(key)) {
            seen.add(key)
            merged.push(item)
          }
        })
      })
      setStremioCatalog(merged)
      setCatalogLoading(false)
      if (!merged.length && failures === tasks.length) {
        setCatalogNotice('No se pudo descargar el catálogo de las extensiones.')
      }
    })
    return () => { cancelled = true }
  }, [activeStremioAddons, proxy])

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed || !activeStremioAddons.length) {
      setStremioSearchResults([])
      setSearchLoading(false)
      return
    }
    let cancelled = false
    const timer = window.setTimeout(() => {
      const tasks = activeStremioAddons.flatMap((addon) =>
        getSearchCatalogs(addon).map((cat) => ({ addon, cat })),
      )
      if (!tasks.length) {
        setStremioSearchResults([])
        setSearchLoading(false)
        return
      }
      setSearchLoading(true)
      void Promise.allSettled(
        tasks.map(async ({ addon, cat }) => {
          const path = `catalog/${encodeURIComponent(cat.type)}/${encodeURIComponent(cat.id)}/search=${encodeURIComponent(trimmed)}.json`
          const data = await fetchJson<{ metas?: unknown[] }>(stremioEndpoint(addon.url, path), proxy)
          return (Array.isArray(data.metas) ? data.metas : [])
            .map((m) => normalizeMetaPreview(m, addon))
            .filter((m): m is StremioMetaPreview => Boolean(m))
        }),
      ).then((results) => {
        if (cancelled) return
        const merged: StremioMetaPreview[] = []
        const seen = new Set<string>()
        results.forEach((res) => {
          if (res.status !== 'fulfilled') return
          res.value.forEach((item) => {
            const key = stremioKey(item)
            if (!seen.has(key)) {
              seen.add(key)
              merged.push(item)
            }
          })
        })
        setStremioSearchResults(merged)
        setSearchLoading(false)
      })
    }, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query, activeStremioAddons, proxy])

  useEffect(() => {
    if (!details || details.kind !== 'stremio') {
      setStremioMetaEpisodes([])
      setStremioMetaDesc('')
      setStremioMetaLoading(false)
      return
    }
    const target = details.item
    let cancelled = false
    const owner = activeStremioAddons.find((a) => a.url === target.addonUrl && supportsResource(a.manifest, 'meta', target.type, target.id))
    const others = activeStremioAddons.filter((a) => a.url !== target.addonUrl && supportsResource(a.manifest, 'meta', target.type, target.id))
    const candidates = owner ? [owner, ...others] : others

    const initialDesc = target.description ?? ''
    setStremioMetaDesc(initialDesc)
    if (initialDesc) {
      void translateToEs(initialDesc).then((esText) => {
        if (!cancelled) setStremioMetaDesc(esText)
      })
    }
    setStremioMetaEpisodes([])
    if (!candidates.length) {
      setStremioMetaEpisodes([{ id: target.id, title: target.name, episode: 1, thumbnail: target.background ?? target.poster }])
      setStremioMetaLoading(false)
      return
    }
    setStremioMetaLoading(true)
    const path = `meta/${encodeURIComponent(target.type)}/${encodeURIComponent(target.id)}.json`
    void (async () => {
      for (const candidate of candidates) {
        try {
          const data = await fetchJson<{ meta?: { description?: string; videos?: StremioVideo[] } }>(stremioEndpoint(candidate.url, path), proxy)
          if (cancelled) return
          const meta = data.meta
          if (meta?.description) {
            setStremioMetaDesc(meta.description)
            void translateToEs(meta.description).then((esText) => {
              if (!cancelled) setStremioMetaDesc(esText)
            })
          }
          const videos = Array.isArray(meta?.videos) ? sortStremioVideos(meta.videos) : []
          setStremioMetaEpisodes(videos.length ? videos : [{ id: target.id, title: target.name, episode: 1, thumbnail: target.background ?? target.poster }])
          setStremioMetaLoading(false)
          return
        } catch {
          // Try next addon providing meta.
        }
      }
      if (!cancelled) {
        setStremioMetaEpisodes([{ id: target.id, title: target.name, episode: 1, thumbnail: target.background ?? target.poster }])
        setStremioMetaLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [details, activeStremioAddons, proxy])

  useEffect(() => {
    if (!details || details.kind !== 'demo' || !activeStremioAddons.length) {
      setDemoStremioMatches([])
      setDemoMatchesLoading(false)
      return
    }
    const title = series[details.index].title
    const tasks = activeStremioAddons.flatMap((addon) =>
      getSearchCatalogs(addon).slice(0, 1).map((cat) => ({ addon, cat })),
    )
    if (!tasks.length) {
      setDemoStremioMatches([])
      setDemoMatchesLoading(false)
      return
    }
    let cancelled = false
    setDemoMatchesLoading(true)
    setDemoStremioMatches([])
    void Promise.allSettled(
      tasks.map(async ({ addon, cat }) => {
        const path = `catalog/${encodeURIComponent(cat.type)}/${encodeURIComponent(cat.id)}/search=${encodeURIComponent(title)}.json`
        const data = await fetchJson<{ metas?: unknown[] }>(stremioEndpoint(addon.url, path), proxy)
        return (Array.isArray(data.metas) ? data.metas : [])
          .map((m) => normalizeMetaPreview(m, addon))
          .filter((m): m is StremioMetaPreview => Boolean(m))
          .slice(0, 4)
      }),
    ).then((results) => {
      if (cancelled) return
      const seen = new Set<string>()
      const matches: StremioMetaPreview[] = []
      results.forEach((res) => {
        if (res.status !== 'fulfilled') return
        res.value.forEach((item) => {
          const key = stremioKey(item)
          if (!seen.has(key)) {
            seen.add(key)
            matches.push(item)
          }
        })
      })
      setDemoStremioMatches(matches.slice(0, 6))
      setDemoMatchesLoading(false)
    })
    return () => { cancelled = true }
  }, [details, activeStremioAddons, proxy])

  const searching = Boolean(query.trim())
  const matches = series.map((_, i) => i).filter((i) => {
    const item = series[i]
    return (searching || view !== 'Mi lista' || saved.includes(i)) &&
      (searching || genre === 'Todos' || item.genres.includes(genre)) &&
      (!searching || normalize(`${item.title} ${item.subtitle} ${item.genres.join(' ')} ${item.arc ?? ''}`).includes(normalize(query.trim())))
  })

  const filteredStremioCatalog = (view === 'Mi lista' ? savedStremio : stremioCatalog).filter((item) =>
    view === 'Mi lista' || matchesSelectedGenre(item.genres, genre),
  )

  const stremioCatalogMatches = useMemo(() => {
    if (!searching) return []
    const q = normalize(query.trim())
    return stremioCatalog.filter((item) =>
      normalize(`${item.name} ${item.genres?.join(' ') ?? ''} ${item.addonName}`).includes(q),
    )
  }, [searching, query, stremioCatalog])

  const combinedStremioSearch = useMemo(() => {
    const map = new Map<string, StremioMetaPreview>()
    ;[...stremioSearchResults, ...stremioCatalogMatches].forEach((item) => {
      map.set(stremioKey(item), item)
    })
    return [...map.values()]
  }, [stremioSearchResults, stremioCatalogMatches])

  const activeDemo = details?.kind === 'demo' ? series[details.index] : null
  let playback: CatalogPlayback | undefined
  if (details?.kind === 'demo' && activeDemo) {
    const sources = addons
      .filter((addon): addon is LocalAddon => addon.format === 'aniverse' && addon.enabled)
      .flatMap((addon) => addon.sources
        .filter((source) => source.anime === animeIds[details.index])
        .map((source) => ({ ...source, provider: addon.name })))
    if (sources.length) {
      const exactEpisodes = sources.flatMap((source) => source.episode === undefined ? [] : [source.episode])
      const start = details.showEpisode && activeDemo.episode ? activeDemo.episode
        : exactEpisodes.length ? Math.max(...exactEpisodes) : activeDemo.episode ?? 1
      const episodes = [...new Set([...exactEpisodes, start])].sort((a, b) => a - b)
      playback = { index: details.index, episodes, initial: episodes.indexOf(start), sources }
    }
  }

  const stremioPlayback: StremioPlayback | undefined = details?.kind === 'stremio' && stremioMetaEpisodes.length
    ? {
        title: details.item.name,
        image: details.item.background ?? details.item.poster ?? '',
        type: details.item.type,
        itemId: details.item.id,
        episodes: stremioMetaEpisodes,
        initial: 0,
        addons: activeStremioAddons,
        proxy,
      }
    : undefined

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !dialog.current?.open && !addonDialog.current?.open && !(event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable]'))) {
        event.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (details && !dialog.current?.open) dialog.current?.showModal()
    if (!details && dialog.current?.open) dialog.current.close()
  }, [details])

  function navigate(next: View) {
    setView(next)
    setQuery('')
    setGenre('Todos')
    window.scrollTo(0, 0)
  }

  function toggleSaved(index: number) {
    setSaved((previous) => previous.includes(index) ? previous.filter((i) => i !== index) : [...previous, index])
  }

  function toggleSavedStremio(item: StremioMetaPreview) {
    const key = stremioKey(item)
    setSavedStremio((previous) => previous.some((x) => stremioKey(x) === key) ? previous.filter((x) => stremioKey(x) !== key) : [...previous, item])
  }

  function openDemo(index: number, showEpisode = false) {
    setDetails({ kind: 'demo', index, showEpisode })
  }

  function openStremio(item: StremioMetaPreview) {
    setDetails({ kind: 'stremio', item })
    setHistory((previous) => {
      const key = stremioKey(item)
      const filtered = previous.filter((x) => stremioKey(x) !== key)
      return [item, ...filtered].slice(0, 12)
    })
  }

  const isStremioSaved = (item: StremioMetaPreview) => savedStremio.some((x) => stremioKey(x) === stremioKey(item))

  return <div className="relative min-h-screen overflow-x-hidden text-ink">
    <header className="sticky top-0 z-30 border-b border-white/12 bg-[#0a0a0a] shadow-[0_8px_28px_#0005] supports-backdrop-filter:bg-black/78 supports-backdrop-filter:backdrop-blur-xl supports-backdrop-filter:backdrop-saturate-150 [@media(max-height:440px)_and_(orientation:landscape)]:static">
      <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3 sm:px-8 lg:grid-cols-[auto_auto_minmax(140px,1fr)_auto] lg:gap-x-6 lg:px-12 xl:gap-x-10">
        <button type="button" onClick={() => navigate('Inicio')} aria-label="WAZAANIMES, inicio" className="col-start-1 row-start-1 flex min-h-[60px] w-fit items-center gap-2.5 lg:min-h-[68px]">
          <span className="grid size-9 place-items-center rounded-[10px] bg-accent text-[#170a05]"><Icon name="flame" size={23} /></span>
          <span className="font-display text-[30px] leading-none font-extrabold tracking-[.025em] uppercase">WAZA<span className="text-accent">ANIMES</span></span>
        </button>
        <nav aria-label="Principal" className="col-span-2 col-start-1 row-start-3 grid grid-cols-3 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:flex lg:gap-5 xl:gap-8">
          {(['Inicio', 'Explorar', 'Mi lista'] as const).map((item) => <button key={item} type="button" aria-current={!searching && item === view ? 'page' : undefined} onClick={() => navigate(item)} className={`relative min-h-11 rounded-t-lg px-2 text-sm font-semibold whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent after:content-[''] motion-safe:after:transition-transform lg:min-h-[68px] lg:rounded-none lg:after:inset-x-1 ${!searching && item === view ? 'bg-accent/10 text-accent after:scale-x-100 lg:bg-transparent' : 'text-muted after:scale-x-0 hover:bg-white/5 hover:text-white'}`}>{item}</button>)}
        </nav>
        <button type="button" aria-haspopup="dialog" aria-controls="addon-panel" onClick={() => addonDialog.current?.showModal()} className="col-start-2 row-start-1 flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/6 px-3 text-sm font-bold transition-colors hover:border-accent hover:text-accent lg:col-start-4">
          <span className="text-accent"><Icon name="addon" size={17} /></span>
          Extensiones
          {activeStremioAddons.length > 0 && <span className="rounded bg-accent px-1.5 py-0.5 text-[11px] font-extrabold text-[#190b04]">{activeStremioAddons.length}</span>}
        </button>
        <div className="relative col-span-2 col-start-1 row-start-2 mb-1.5 w-full justify-self-end lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:mb-0 lg:max-w-[320px]">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"><Icon name="search" size={17} /></span>
          <input ref={search} type="search" aria-label="Buscar anime o serie" placeholder="Buscar anime o serie..." value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 w-full appearance-none rounded-xl border border-white/15 bg-white/7 pr-11 pl-10 text-base text-ink transition-colors placeholder:text-muted focus:border-accent lg:text-sm [&::-webkit-search-cancel-button]:hidden" />
          {query ? <button type="button" onClick={() => { setQuery(''); search.current?.focus() }} aria-label="Borrar búsqueda" className="absolute top-0 right-0 grid size-11 place-items-center text-muted hover:text-white"><Icon name="close" size={17} /></button> : <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 hidden h-6 w-6 -translate-y-1/2 place-items-center rounded border border-[#393a43] text-sm text-muted sm:grid">/</kbd>}
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-[1440px] px-3 pt-4 pb-12 sm:px-8 sm:pt-6 lg:px-12">
      {!searching && view === 'Inicio' && (
        <section className="mt-2">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-4">
            <SectionTitle icon="clock">Episodios recientes</SectionTitle>
            <button type="button" onClick={() => navigate('Explorar')} className="ml-auto flex min-h-11 items-center gap-2 text-sm font-bold text-accent hover:text-[#ffab8b]">Ver catálogo <Icon name="arrow" size={16} /></button>
          </div>
          {history.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6 lg:gap-x-5 motion-safe:animate-enter">
              {history.map((item) => (
                <StremioPosterCard key={stremioKey(item)} item={item} open={() => openStremio(item)} saved={isStremioSaved(item)} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-panel px-6 py-10 text-center text-muted">
              Aún no has visto ningún anime, empieza a ver para que aparezcan aquí.
            </div>
          )}
        </section>
      )}

      {!searching && (catalogLoading || filteredStremioCatalog.length > 0 || catalogNotice) && (
        <section className={`${view === 'Inicio' ? 'mt-9 border-t border-line pt-5' : 'mt-2'}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
            <SectionTitle icon="addon">{view === 'Mi lista' ? 'Guardados de extensiones' : `Catálogo de extensiones (${filteredStremioCatalog.length})`}</SectionTitle>
            <button type="button" onClick={() => addonDialog.current?.showModal()} className="min-h-11 text-sm font-bold text-accent hover:text-[#ffab8b]">Gestionar extensiones</button>
          </div>
          {catalogLoading && <p role="status" className="mb-4 text-sm text-muted">Cargando catálogos desde tus extensiones Stremio…</p>}
          {catalogNotice && <p role="status" className="mb-4 rounded-xl border border-line bg-panel px-4 py-3 text-sm text-muted">{catalogNotice}</p>}
          {filteredStremioCatalog.length > 0 && (
            <div key={`${view}-${genre}-stremio`} className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6 lg:gap-x-5 motion-safe:animate-enter">
              {filteredStremioCatalog.map((item) => (
                <StremioPosterCard key={stremioKey(item)} item={item} open={() => openStremio(item)} saved={isStremioSaved(item)} />
              ))}
            </div>
          )}
        </section>
      )}

      {searching && (
        <section className="mt-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <SectionTitle icon="search">Resultados de búsqueda</SectionTitle>
            {searchLoading && <span className="text-sm text-muted">Buscando en extensiones…</span>}
          </div>
          <p role="status" className="mb-5 text-sm text-muted">{matches.length + combinedStremioSearch.length} resultado{(matches.length + combinedStremioSearch.length) === 1 ? '' : 's'} para «{query.trim()}»</p>

          {combinedStremioSearch.length > 0 && <>
            <h3 className="mb-3 font-display text-2xl font-bold tracking-wide text-accent uppercase">Desde extensiones ({combinedStremioSearch.length})</h3>
            <div className="mb-8 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6 lg:gap-x-5 motion-safe:animate-enter">
              {combinedStremioSearch.map((item) => (
                <StremioPosterCard key={stremioKey(item)} item={item} open={() => openStremio(item)} saved={isStremioSaved(item)} />
              ))}
            </div>
          </>}

          {matches.length > 0 ? <>
            {combinedStremioSearch.length > 0 && <h3 className="mb-3 font-display text-2xl font-bold tracking-wide text-muted uppercase">Catálogo local</h3>}
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6 lg:gap-x-5 motion-safe:animate-enter">
              {matches.map((i) => <PosterCard key={i} index={i} open={() => openDemo(i)} saved={saved.includes(i)} />)}
            </div>
          </> : !combinedStremioSearch.length && !searchLoading && (
            <div className="rounded-xl border border-line bg-panel p-6 text-muted">
              No encontramos ningún anime ni serie. Probá con otro título o revisá que las extensiones estén activas en <strong>Extensiones</strong>.
            </div>
          )}
        </section>
      )}

      {!searching && (
        <section className={`${view === 'Inicio' || filteredStremioCatalog.length > 0 ? 'mt-9 border-t border-line pt-5' : 'mt-2'}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
            <SectionTitle icon={view === 'Mi lista' ? 'bookmark' : 'grid'}>{view === 'Mi lista' ? 'Mi lista (base)' : 'Explorar catálogo base'}</SectionTitle>
            {view !== 'Mi lista' && <div role="group" aria-label="Filtrar por género" className="flex flex-wrap gap-2">
              {genres.map((label) => <button key={label} type="button" onClick={() => setGenre(label)} aria-pressed={genre === label} className={`min-h-11 rounded-lg border px-3.5 text-sm font-semibold transition ${genre === label ? 'border-accent bg-accent text-[#190b04]' : 'border-line bg-panel text-muted hover:border-accent/70 hover:text-white'}`}>{label}</button>)}
            </div>}
          </div>
          {matches.length ? <div key={`${view}-${genre}`} className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6 lg:gap-x-5 motion-safe:animate-enter">
            {matches.map((i) => <PosterCard key={i} index={i} open={() => openDemo(i)} saved={saved.includes(i)} />)}
          </div> : <div className="rounded-xl border border-line bg-panel p-6 text-muted">
            <p>Todavía no tienes series guardadas en el catálogo base.</p>
            <button type="button" onClick={() => navigate('Explorar')} className="mt-2 min-h-11 font-bold text-accent">Explorar el catálogo</button>
          </div>}
        </section>
      )}
      {!searching && view === 'Inicio' && <VideoPlayer />}
    </main>

    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm text-muted sm:px-8 lg:px-12"><span className="flex items-center gap-1.5 font-bold text-ink"><span className="text-accent"><Icon name="flame" size={17} /></span>WAZAANIMES</span><span>Extensiones Stremio + proxy local Vite</span></div>
    </footer>

    <AddonPanel
      addons={addons}
      onChange={setAddons}
      proxy={proxy}
      onProxyChange={setProxy}
      onDismissDefault={(removedUrl) => setDismissedDefaults((previous) => previous.includes(removedUrl) ? previous : [...previous, removedUrl])}
      installByUrl={installByUrl}
      dialog={addonDialog}
    />

    <dialog ref={dialog} onClose={() => setDetails(null)} aria-labelledby="details-title" onClick={(event) => { if (event.target === event.currentTarget) setDetails(null) }} className={`fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-auto rounded-2xl border border-line bg-panel p-0 text-ink backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:w-[calc(100%-2rem)] motion-safe:open:animate-enter ${playback || details?.kind === 'stremio' ? 'max-w-[1000px]' : 'max-w-[600px]'}`}>
      {details?.kind === 'demo' && activeDemo && <div>
        <div className="relative h-48 bg-canvas sm:h-56">
          <Art key={details.index} src={activeDemo.episode ? episode(details.index) : poster(details.index)} color={activeDemo.color} className="size-full object-cover object-[center_35%]" />
          <div className="absolute inset-0 bg-linear-to-t from-panel via-transparent to-black/40" />
          <button type="button" autoFocus onClick={() => setDetails(null)} aria-label="Cerrar ficha" className="absolute top-3 right-3 grid size-11 place-items-center rounded-lg border border-white/30 bg-[#15161b] hover:text-accent"><Icon name="close" /></button>
        </div>
        <div className="px-5 pt-1 pb-6 sm:px-7">
          <h2 id="details-title" className="font-display text-5xl leading-tight font-extrabold uppercase">{activeDemo.title}</h2>
          <p className="text-sm font-semibold text-accent">{activeDemo.genres.join(' · ')} · {activeDemo.year}</p>
          <p className="mt-3 leading-relaxed text-muted">{activeDemo.description}</p>

          {(demoMatchesLoading || demoStremioMatches.length > 0) && (
            <div className="mt-4 rounded-xl border border-line bg-canvas p-3.5">
              <p className="mb-2 text-xs font-bold tracking-wide text-accent uppercase">
                {demoMatchesLoading ? 'Buscando este anime en tus extensiones Stremio…' : 'Abrir desde extensiones instaladas'}
              </p>
              {demoStremioMatches.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {demoStremioMatches.map((match) => (
                    <button key={stremioKey(match)} type="button" onClick={() => openStremio(match)} className="flex items-center gap-3 rounded-lg border border-line bg-panel p-2 text-left hover:border-accent">
                      <Art src={match.poster ?? ''} color="#262936" className="size-12 shrink-0 rounded object-cover" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{match.name}</p>
                        <p className="truncate text-xs text-muted">{match.addonName}{match.releaseInfo ? ` · ${match.releaseInfo}` : ''}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {playback ? <VideoPlayer key={`local-${details.index}`} catalog={playback} /> : activeDemo.episode && <div className="mt-5 rounded-lg border border-line bg-canvas p-3">
            <button type="button" aria-expanded={details.showEpisode} aria-controls="episode-information" onClick={() => setDetails({ ...details, showEpisode: !details.showEpisode })} className="flex min-h-11 w-full items-center justify-between gap-3 rounded text-left text-sm font-bold"><span>Episodio {activeDemo.episode} · {activeDemo.arc}</span><Icon name={details.showEpisode ? 'close' : 'right'} size={17} /></button>
            <div id="episode-information" hidden={!details.showEpisode} className="pb-1 text-sm text-muted">Vista previa del catálogo local. Activá un addon en Extensiones para buscar episodios reales.</div>
          </div>}
          <button type="button" aria-pressed={saved.includes(details.index)} onClick={() => toggleSaved(details.index)} className="mt-5 flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-bold text-[#190b04] hover:bg-[#ff865f]"><Icon name={saved.includes(details.index) ? 'check' : 'plus'} size={18} />{saved.includes(details.index) ? 'En mi lista' : 'Añadir a mi lista'}</button>
        </div>
      </div>}

      {details?.kind === 'stremio' && <div>
        <div className="relative h-48 bg-canvas sm:h-56">
          <Art key={stremioKey(details.item)} src={details.item.background ?? details.item.poster ?? ''} color="#262936" className="size-full object-cover object-[center_30%]" />
          <div className="absolute inset-0 bg-linear-to-t from-panel via-transparent to-black/45" />
          <button type="button" autoFocus onClick={() => setDetails(null)} aria-label="Cerrar ficha" className="absolute top-3 right-3 grid size-11 place-items-center rounded-lg border border-white/30 bg-[#15161b] hover:text-accent"><Icon name="close" /></button>
        </div>
        <div className="px-5 pt-1 pb-6 sm:px-7">
          <h2 id="details-title" className="font-display text-4xl leading-tight font-extrabold uppercase sm:text-5xl">{details.item.name}</h2>
          <p className="text-sm font-semibold text-accent">
            {details.item.addonName} · {details.item.genres?.join(' · ') || details.item.type}{details.item.releaseInfo ? ` · ${details.item.releaseInfo}` : ''}
          </p>
          {stremioMetaDesc && <p className="mt-3 leading-relaxed text-muted">{stremioMetaDesc}</p>}

          {stremioMetaLoading && <p role="status" className="mt-5 text-sm text-muted">Cargando episodios desde la extensión…</p>}
          {!stremioMetaLoading && stremioPlayback && <VideoPlayer key={`stremio-${stremioKey(details.item)}`} stremio={stremioPlayback} />}

          <button type="button" aria-pressed={isStremioSaved(details.item)} onClick={() => toggleSavedStremio(details.item)} className="mt-5 flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-bold text-[#190b04] hover:bg-[#ff865f]">
            <Icon name={isStremioSaved(details.item) ? 'check' : 'plus'} size={18} />
            {isStremioSaved(details.item) ? 'En mi lista' : 'Añadir a mi lista'}
          </button>
        </div>
      </div>}
    </dialog>
  </div>
}