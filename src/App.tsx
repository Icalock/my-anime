import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export interface EpisodeOption {
  id: string;
  number: number;
  title: string;
}

export interface VideoSource {
  id: string;
  label: string;
  variant: string;
  url: string;
  format: "hls" | "mp4";
}

interface StreamResponse {
  streams?: Array<{
    name?: string;
    title?: string;
    url?: string;
    externalUrl?: string;
  }>;
}

interface MetaResponse {
  meta?: {
    name?: string;
    description?: string;
    videos?: Array<{
      id?: string;
      title?: string;
      name?: string;
      episode?: number;
    }>;
  };
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class PlayerErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(err: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: err instanceof Error ? err.message : "Error inesperado en la interfaz."
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto max-w-2xl p-6 text-zinc-100">
          <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h1 className="text-base font-bold text-orange-400">WazaAnime</h1>
            <p className="text-sm text-zinc-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-zinc-950"
            >
              Reintentar
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

const KITSU_BASE = "https://anime-kitsu.strem.fun";
const STREAM_ENDPOINTS = [
  "https://www.anime-layom-test.tech/stream/anime",
  "https://animes-addon.vercel.app/stream/anime"
];

function buildProxyUrl(rawUrl: string, format: "hls" | "mp4"): string {
  const params = new URLSearchParams({ url: rawUrl, format });
  return `/api/proxy?${params.toString()}`;
}

function inferFormat(url: string, fallback: "hls" | "mp4" = "mp4"): "hls" | "mp4" {
  const lower = url.toLowerCase();
  if (lower.includes(".m3u8") || lower.includes("hls")) return "hls";
  if (lower.includes(".mp4") || lower.includes("mp4upload")) return "mp4";
  return fallback;
}

function getAnimeIdFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get("anime") || params.get("id") || "kitsu:12";
  } catch {
    return "kitsu:12";
  }
}

function getInitialEpisodeFromUrl(): number {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = Number(params.get("ep") || params.get("episode") || "1");
    return Number.isFinite(raw) && raw > 0 ? raw - 1 : 0;
  } catch {
    return 0;
  }
}

async function fetchAnimeMeta(
  animeId: string,
  signal: AbortSignal
): Promise<{ description: string; episodes: EpisodeOption[] }> {
  const url = `${KITSU_BASE}/meta/anime/${encodeURIComponent(animeId)}.json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as MetaResponse;

  const description = data.meta?.description ?? "";
  const videos = Array.isArray(data.meta?.videos) ? data.meta.videos : [];

  const episodes: EpisodeOption[] =
    videos.length > 0
      ? videos
          .map((v, idx) => {
            const num = typeof v.episode === "number" && v.episode > 0 ? v.episode : idx + 1;
            const epId = v.id ?? `${animeId}:${num}`;
            const epTitle = v.title ?? v.name ?? `Episodio ${num}`;
            return { id: epId, number: num, title: epTitle };
          })
          .sort((a, b) => a.number - b.number)
      : Array.from({ length: 12 }, (_, idx) => ({
          id: `${animeId}:${idx + 1}`,
          number: idx + 1,
          title: `Episodio ${idx + 1}`
        }));

  return { description, episodes };
}

async function resolveEpisodeSources(
  episode: EpisodeOption,
  signal: AbortSignal
): Promise<VideoSource[]> {
  const collected: VideoSource[] = [];
  const seenUrls = new Set<string>();

  for (const base of STREAM_ENDPOINTS) {
    const target = `${base}/${encodeURIComponent(episode.id)}.json`;
    try {
      const res = await fetch(target, { signal });
      if (!res.ok) continue;
      const payload = (await res.json()) as StreamResponse;
      const items = Array.isArray(payload.streams) ? payload.streams : [];

      for (const item of items) {
        const rawUrl = (item.url ?? item.externalUrl ?? "").trim();
        if (!rawUrl || seenUrls.has(rawUrl)) continue;
        seenUrls.add(rawUrl);

        const format = inferFormat(rawUrl, "mp4");
        const label =
          item.name?.trim() || (format === "mp4" ? "MP4 Japonés (Sub Latino)" : "HLS Stream");
        const variant = item.title?.trim() || "Original";

        collected.push({
          id: `${collected.length}-${rawUrl}`,
          label,
          variant,
          url: rawUrl,
          format
        });
      }
    } catch (err: unknown) {
      if (signal.aborted) throw err;
    }
  }

  return collected;
}

function WazaAnimePlayer() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const requestSeqRef = useRef(0);
  const stallTimerRef = useRef<number | null>(null);
  const fallbackAttemptedRef = useRef<Set<string>>(new Set());

  const animeId = useMemo(() => getAnimeIdFromUrl(), []);
  const [description, setDescription] = useState<string>("");
  const [episodes, setEpisodes] = useState<EpisodeOption[]>(() =>
    Array.from({ length: 12 }, (_, idx) => ({
      id: `${animeId}:${idx + 1}`,
      number: idx + 1,
      title: `Episodio ${idx + 1}`
    }))
  );
  const [episodeIndex, setEpisodeIndex] = useState<number>(() => getInitialEpisodeFromUrl());

  const [sourcesCache, setSourcesCache] = useState<Record<string, VideoSource[]>>({});
  const [sources, setSources] = useState<VideoSource[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>("");
  const [selectedVariant, setSelectedVariant] = useState<string>("Original");
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const [useProxy, setUseProxy] = useState<boolean>(true);
  const [manualFormat, setManualFormat] = useState<"hls" | "mp4">("hls");
  const [manualUrl, setManualUrl] = useState<string>("");
  const [inMyList, setInMyList] = useState<boolean>(false);

  const [videoError, setVideoError] = useState<string>("");
  const [activeRawUrl, setActiveRawUrl] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const safeIndex = Math.min(Math.max(episodeIndex, 0), Math.max(episodes.length - 1, 0));
  const currentEpisode = episodes[safeIndex];

  const activeSource = useMemo(
    () => sources.find((s) => s.id === selectedSourceId) ?? sources[0],
    [sources, selectedSourceId]
  );

  const variants = useMemo(() => {
    const list = Array.from(new Set(sources.map((s) => s.variant).filter(Boolean)));
    return list.length > 0 ? list : ["Original"];
  }, [sources]);

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  const loadIntoVideo = useCallback(
    (rawUrl: string, format: "hls" | "mp4", proxyEnabled: boolean, scheduleFallback: boolean) => {
      const clean = rawUrl.trim();
      if (!clean) return;

      clearStallTimer();
      setVideoError("");
      setCopiedLink(false);
      setActiveRawUrl(clean);

      const finalUrl = proxyEnabled ? buildProxyUrl(clean, format) : clean;
      const el = videoRef.current;
      if (el) {
        el.pause();
        el.src = finalUrl;
        el.load();
      }

      if (proxyEnabled && scheduleFallback) {
        stallTimerRef.current = window.setTimeout(() => {
          const videoEl = videoRef.current;
          if (!videoEl || videoEl.readyState >= 2) return;
          if (fallbackAttemptedRef.current.has(clean)) return;
          fallbackAttemptedRef.current.add(clean);
          setUseProxy(false);
          videoEl.pause();
          videoEl.src = clean;
          videoEl.load();
        }, 7000);
      }
    },
    [clearStallTimer]
  );

  useEffect(() => () => clearStallTimer(), [clearStallTimer]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAnimeMeta(animeId, controller.signal)
      .then(({ description: desc, episodes: list }) => {
        if (desc) setDescription(desc);
        if (list.length > 0) {
          setEpisodes(list);
          setEpisodeIndex((prev) => Math.min(prev, list.length - 1));
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          console.warn("Meta fallback:", err);
        }
      });
    return () => controller.abort();
  }, [animeId]);

  useEffect(() => {
    if (!currentEpisode) return;

    const epKey = currentEpisode.id;
    const cached = sourcesCache?.[epKey];

    if (Array.isArray(cached) && cached.length > 0) {
      setSources(cached);
      const first = cached[0];
      setSelectedSourceId(first.id);
      setSelectedVariant(first.variant);
      setManualFormat(first.format);
      setIsSearching(false);
      loadIntoVideo(first.url, first.format, useProxy, useProxy);
      return;
    }

    const controller = new AbortController();
    const seq = ++requestSeqRef.current;
    setIsSearching(true);
    setVideoError("");

    resolveEpisodeSources(currentEpisode, controller.signal)
      .then((found) => {
        if (seq !== requestSeqRef.current) return;
        setIsSearching(false);

        if (found.length > 0) {
          setSourcesCache((prev) => ({ ...(prev ?? {}), [epKey]: found }));
          setSources(found);
          const first = found[0];
          setSelectedSourceId(first.id);
          setSelectedVariant(first.variant);
          setManualFormat(first.format);
          loadIntoVideo(first.url, first.format, useProxy, useProxy);
        } else {
          setSources([]);
          setSelectedSourceId("");
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        setIsSearching(false);
      });

    return () => controller.abort();
  }, [currentEpisode, sourcesCache, useProxy, loadIntoVideo]);

  const handleVideoError = () => {
    const clean = (manualUrl.trim() || activeRawUrl || activeSource?.url || "").trim();
    const fmt = manualUrl.trim() ? manualFormat : activeSource?.format ?? "mp4";

    if (useProxy && clean && !fallbackAttemptedRef.current.has(clean)) {
      fallbackAttemptedRef.current.add(clean);
      setUseProxy(false);
      loadIntoVideo(clean, fmt, false, false);
      return;
    }

    clearStallTimer();
    setVideoError("No se pudo cargar el vídeo.");
  };

  const handleSourceChange = (id: string) => {
    setSelectedSourceId(id);
    const chosen = sources.find((s) => s.id === id);
    if (chosen) {
      setSelectedVariant(chosen.variant);
      setManualFormat(chosen.format);
      loadIntoVideo(chosen.url, chosen.format, useProxy, useProxy);
    }
  };

  const handleVariantChange = (variant: string) => {
    setSelectedVariant(variant);
    const chosen = sources.find((s) => s.variant === variant);
    if (chosen) {
      setSelectedSourceId(chosen.id);
      setManualFormat(chosen.format);
      loadIntoVideo(chosen.url, chosen.format, useProxy, useProxy);
    }
  };

  const handleProxyToggle = (checked: boolean) => {
    setUseProxy(checked);
    const targetUrl = (manualUrl.trim() || activeSource?.url || "").trim();
    const targetFormat = manualUrl.trim() ? manualFormat : activeSource?.format ?? "mp4";
    if (targetUrl) {
      loadIntoVideo(targetUrl, targetFormat, checked, checked);
    }
  };

  const handleManualLoad = () => {
    const clean = manualUrl.trim();
    if (!clean) return;
    loadIntoVideo(clean, manualFormat, useProxy, useProxy);
  };

  const handleCopyLink = async () => {
    const target = (manualUrl.trim() || activeRawUrl || activeSource?.url || "").trim();
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target);
      setCopiedLink(true);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleOpenDirect = () => {
    const target = (manualUrl.trim() || activeRawUrl || activeSource?.url || "").trim();
    if (!target) return;
    window.open(target, "_blank", "noopener,noreferrer");
  };

  const canPrev = safeIndex > 0;
  const canNext = episodes.length > 0 && safeIndex < episodes.length - 1;

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 text-zinc-100">
      {description ? <p className="text-sm text-zinc-200">{description}</p> : null}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
          <div className="aspect-video bg-black">
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              onLoadedMetadata={() => {
                clearStallTimer();
                setVideoError("");
              }}
              onCanPlay={() => {
                clearStallTimer();
                setVideoError("");
              }}
              onError={handleVideoError}
              className="h-full w-full"
            />
          </div>

          {videoError ? (
            <div className="space-y-2.5 border-t border-zinc-800 bg-zinc-950 px-4 py-3">
              <p className="text-sm text-zinc-200">{videoError}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm font-semibold hover:border-zinc-500"
                >
                  {copiedLink ? "Enlace copiado" : "Copiar enlace"}
                </button>
                <button
                  type="button"
                  onClick={handleOpenDirect}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm font-semibold hover:border-zinc-500"
                >
                  Abrir directo
                </button>
              </div>
            </div>
          ) : null}

          <div className="waza-episode-bar justify-between border-t border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => canPrev && setEpisodeIndex(safeIndex - 1)}
              className="waza-nav-btn rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm font-semibold disabled:opacity-40"
            >
              &lt; Anterior
            </button>

            <div className="waza-episode-meta text-center">
              <div className="waza-episode-title text-sm font-bold">
                {currentEpisode?.title ?? `Episodio ${safeIndex + 1}`}
              </div>
              <div className="text-xs text-zinc-400">
                Ep. {safeIndex + 1} de {episodes.length}
              </div>
            </div>

            <button
              type="button"
              disabled={!canNext}
              onClick={() => canNext && setEpisodeIndex(safeIndex + 1)}
              className="waza-nav-btn rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm font-semibold disabled:opacity-40"
            >
              Siguiente &gt;
            </button>
          </div>
        </div>

        <aside className="min-w-0 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/80 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold tracking-wider text-zinc-200 uppercase">
              FUENTE Y CALIDAD
            </h2>
            {isSearching && sources.length > 0 ? (
              <span className="text-[11px] text-orange-400">Actualizando</span>
            ) : null}
          </div>

          <select
            aria-label="Fuente"
            value={activeSource?.id ?? ""}
            onChange={(e) => handleSourceChange(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
          >
            {sources.length > 0 ? (
              sources.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.label}
                </option>
              ))
            ) : (
              <option value="">{isSearching ? "Buscando..." : "No disponible"}</option>
            )}
          </select>

          <select
            aria-label="Variante"
            value={selectedVariant}
            onChange={(e) => handleVariantChange(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
          >
            {variants.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={useProxy}
              onChange={(e) => handleProxyToggle(e.target.checked)}
              className="accent-orange-500"
            />
            <span>Usar proxy local para vídeo</span>
          </label>

          <div className="space-y-2 border-t border-zinc-800 pt-3">
            <select
              aria-label="Formato manual"
              value={manualFormat}
              onChange={(e) => setManualFormat(e.target.value as "hls" | "mp4")}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            >
              <option value="hls">HLS (.m3u8)</option>
              <option value="mp4">MP4 directo</option>
            </select>

            <input
              type="url"
              placeholder="https://..."
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            />

            <button
              type="button"
              onClick={handleManualLoad}
              className="w-full rounded-lg bg-orange-500 py-2 text-sm font-bold text-zinc-950 hover:bg-orange-400"
            >
              Cargar
            </button>
          </div>
        </aside>
      </div>

      <button
        type="button"
        onClick={() => setInMyList((v) => !v)}
        className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-zinc-950 hover:bg-orange-400"
      >
        {inMyList ? "En mi lista" : "+ Añadir a mi lista"}
      </button>
    </main>
  );
}

export default function App() {
  return (
    <PlayerErrorBoundary>
      <WazaAnimePlayer />
    </PlayerErrorBoundary>
  );
}