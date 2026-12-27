import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
  const params = new URLSearchParams(window.location.search);
  return params.get("anime") || params.get("id") || "kitsu:12";
}

function getInitialEpisodeFromUrl(): number {
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get("ep") || params.get("episode") || "1");
  return Number.isFinite(raw) && raw > 0 ? raw - 1 : 0;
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
          item.name?.trim() ||
          (format === "mp4" ? "MP4 Japonés (Sub Latino)" : "HLS Stream");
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

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const requestSeqRef = useRef(0);
  const sourcesCacheRef = useRef>(new Map());
  const loadedEpisodeRef = useRef<string>("");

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

  const [sources, setSources] = useState<VideoSource[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>("");
  const [selectedVariant, setSelectedVariant] = useState<string>("Original");
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const [useProxy, setUseProxy] = useState<boolean>(true);
  const [manualFormat, setManualFormat] = useState<"hls" | "mp4">("hls");
  const [manualUrl, setManualUrl] = useState<string>("");
  const [inMyList, setInMyList] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>("");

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

  const applyVideoSrc = useCallback((rawUrl: string, format: "hls" | "mp4", proxyEnabled: boolean) => {
    const clean = rawUrl.trim();
    if (!clean) return;
    const finalUrl = proxyEnabled ? buildProxyUrl(clean, format) : clean;
    const el = videoRef.current;
    if (el && el.dataset.wazaSrc !== finalUrl) {
      el.dataset.wazaSrc = finalUrl;
      el.src = finalUrl;
    }
  }, []);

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
    const cached = sourcesCacheRef.current.get(epKey);

    if (cached && cached.length > 0) {
      setSources(cached);
      setSelectedSourceId((prev) => (cached.some((s) => s.id === prev) ? prev : cached[0].id));
      setSelectedVariant((prev) => (cached.some((s) => s.variant === prev) ? prev : cached[0].variant));
      setIsSearching(false);
      if (loadedEpisodeRef.current !== epKey) {
        loadedEpisodeRef.current = epKey;
        applyVideoSrc(cached[0].url, cached[0].format, useProxy);
      }
      return;
    }

    const controller = new AbortController();
    const seq = ++requestSeqRef.current;
    setIsSearching(true);
    setFeedback("");

    resolveEpisodeSources(currentEpisode, controller.signal)
      .then((found) => {
        if (seq !== requestSeqRef.current) return;
        setIsSearching(false);

        if (found.length > 0) {
          sourcesCacheRef.current.set(epKey, found);
          setSources(found);
          setSelectedSourceId(found[0].id);
          setSelectedVariant(found[0].variant);
          loadedEpisodeRef.current = epKey;
          applyVideoSrc(found[0].url, found[0].format, useProxy);
        } else {
          // Conserva fuentes previas si existían para no dejar el selector vacío en "No disponible"
          const existing = sourcesCacheRef.current.get(epKey);
          if (!existing || existing.length === 0) {
            setSources([]);
            setSelectedSourceId("");
          }
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        setIsSearching(false);
        setFeedback("No se pudieron actualizar las fuentes; se conservó el estado actual.");
      });

    return () => controller.abort();
  }, [currentEpisode, useProxy, applyVideoSrc]);

  const handleSourceChange = (id: string) => {
    setSelectedSourceId(id);
    const chosen = sources.find((s) => s.id === id);
    if (chosen) {
      setSelectedVariant(chosen.variant);
      setManualFormat(chosen.format);
      applyVideoSrc(chosen.url, chosen.format, useProxy);
    }
  };

  const handleVariantChange = (variant: string) => {
    setSelectedVariant(variant);
    const chosen = sources.find((s) => s.variant === variant);
    if (chosen) {
      setSelectedSourceId(chosen.id);
      setManualFormat(chosen.format);
      applyVideoSrc(chosen.url, chosen.format, useProxy);
    }
  };

  const handleProxyToggle = (checked: boolean) => {
    setUseProxy(checked);
    const targetUrl = manualUrl.trim() || activeSource?.url || "";
    const targetFormat = manualUrl.trim() ? manualFormat : activeSource?.format ?? "mp4";
    if (targetUrl) {
      const finalUrl = checked ? buildProxyUrl(targetUrl, targetFormat) : targetUrl;
      if (videoRef.current) {
        videoRef.current.dataset.wazaSrc = finalUrl;
        videoRef.current.src = finalUrl;
      }
    }
  };

  const handleManualLoad = () => {
    const clean = manualUrl.trim();
    if (!clean) {
      setFeedback("Ingresá una URL https://...");
      return;
    }
    setFeedback("");
    const finalUrl = useProxy ? buildProxyUrl(clean, manualFormat) : clean;
    if (videoRef.current) {
      videoRef.current.dataset.wazaSrc = finalUrl;
      videoRef.current.src = finalUrl;
    }
  };

  const canPrev = safeIndex > 0;
  const canNext = episodes.length > 0 && safeIndex < episodes.length - 1;

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 text-zinc-100">
      {description ? <p className="text-sm text-zinc-200">{description}</p> : null}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
          <div className="aspect-video bg-black">
            <video ref={videoRef} controls playsInline preload="metadata" className="h-full w-full" />
          </div>

          <div className="flex min-w-0 items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => canPrev && setEpisodeIndex(safeIndex - 1)}
              className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm font-semibold disabled:opacity-40"
            >
              &lt; Anterior
            </button>

            <div className="min-w-0 flex-1 text-center">
              <div className="truncate text-sm font-bold">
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
              className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm font-semibold disabled:opacity-40"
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

          {feedback ? <p className="text-xs text-amber-400">{feedback}</p> : null}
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