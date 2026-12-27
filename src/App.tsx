import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface EpisodeOption {
  id: string;
  number: number;
  title: string;
}

export interface VideoSource {
  label: string;
  url: string;
  format?: "hls" | "mp4";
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

function inferFormat(url: string, fallback: "hls" | "mp4" = "hls"): "hls" | "mp4" {
  const lower = url.toLowerCase();
  if (lower.includes(".mp4") || lower.includes("mp4upload")) return "mp4";
  if (lower.includes(".m3u8") || lower.includes("hls")) return "hls";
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

async function fetchEpisodesForAnime(animeId: string, signal: AbortSignal): Promise<EpisodeOption[]> {
  const url = `${KITSU_BASE}/meta/anime/${encodeURIComponent(animeId)}.json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as MetaResponse;
  const videos = Array.isArray(data.meta?.videos) ? data.meta.videos : [];

  if (videos.length === 0) {
    return Array.from({ length: 12 }, (_, idx) => ({
      id: `${animeId}:${idx + 1}`,
      number: idx + 1,
      title: `Episodio ${idx + 1}`
    }));
  }

  return videos
    .map((v, idx) => {
      const num = typeof v.episode === "number" && v.episode > 0 ? v.episode : idx + 1;
      const epId = v.id ?? `${animeId}:${num}`;
      const epTitle = v.title ?? v.name ?? `Episodio ${num}`;
      return { id: epId, number: num, title: epTitle };
    })
    .sort((a, b) => a.number - b.number);
}

async function resolveEpisodeSources(
  episode: EpisodeOption,
  provider: string,
  signal: AbortSignal
): Promise<VideoSource[]> {
  const orderedBases = provider === "backup" ? [...STREAM_ENDPOINTS].reverse() : STREAM_ENDPOINTS;
  const collected: VideoSource[] = [];

  for (const base of orderedBases) {
    const target = `${base}/${encodeURIComponent(episode.id)}.json`;
    try {
      const res = await fetch(target, { signal });
      if (!res.ok) continue;
      const payload = (await res.json()) as StreamResponse;
      const items = Array.isArray(payload.streams) ? payload.streams : [];
      for (const item of items) {
        const rawUrl = item.url ?? item.externalUrl;
        if (!rawUrl) continue;
        const label = [item.name, item.title].filter(Boolean).join(" · ") || "Stream";
        collected.push({
          label,
          url: rawUrl,
          format: inferFormat(rawUrl, "hls")
        });
      }
    } catch (err: unknown) {
      if (signal.aborted) throw err;
    }
  }

  return collected;
}

interface EpisodeNavBarProps {
  episodes: EpisodeOption[];
  currentIndex: number;
  onSelectEpisode: (index: number) => void;
}

function EpisodeNavBar({ episodes, currentIndex, onSelectEpisode }: EpisodeNavBarProps) {
  const total = episodes.length;
  const current = episodes[currentIndex];
  const canPrev = currentIndex > 0;
  const canNext = total > 0 && currentIndex < total - 1;

  return (
    <div className="waza-episode-bar" role="region" aria-label="Navegación de episodios">
      <button
        type="button"
        className="waza-nav-btn"
        disabled={!canPrev}
        onClick={() => canPrev && onSelectEpisode(currentIndex - 1)}
      >
        &lt; Anterior
      </button>

      <div className="waza-episode-meta">
        <div className="waza-episode-title" title={current?.title ?? ""}>
          {current?.title ?? `Episodio ${currentIndex + 1}`}
        </div>
        <div className="waza-episode-controls">
          <span className="waza-episode-counter">
            Ep. {total ? currentIndex + 1 : 0} de {total}
          </span>
          <select
            aria-label="Seleccionar capítulo"
            className="waza-select waza-select--compact"
            value={String(currentIndex)}
            disabled={total <= 1}
            onChange={(e) => onSelectEpisode(Number(e.target.value))}
          >
            {episodes.map((ep, idx) => (
              <option key={ep.id} value={String(idx)}>
                Ep. {ep.number ?? idx + 1}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        className="waza-nav-btn"
        disabled={!canNext}
        onClick={() => canNext && onSelectEpisode(currentIndex + 1)}
      >
        Siguiente &gt;
      </button>
    </div>
  );
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const requestSeqRef = useRef(0);

  const animeId = useMemo(() => getAnimeIdFromUrl(), []);
  const [episodes, setEpisodes] = useState<EpisodeOption[]>(() =>
    Array.from({ length: 12 }, (_, idx) => ({
      id: `${animeId}:${idx + 1}`,
      number: idx + 1,
      title: `Episodio ${idx + 1}`
    }))
  );
  const [episodeIndex, setEpisodeIndex] = useState<number>(() => getInitialEpisodeFromUrl());

  const [provider, setProvider] = useState<string>("default");
  const [sources, setSources] = useState<VideoSource[]>([]);
  const [selectedSourceUrl, setSelectedSourceUrl] = useState<string>("");
  const [useProxy, setUseProxy] = useState<boolean>(true);
  const [manualFormat, setManualFormat] = useState<"hls" | "mp4">("mp4");
  const [manualUrl, setManualUrl] = useState<string>("");
  const [statusBadge, setStatusBadge] = useState<string>("Listo");
  const [feedback, setFeedback] = useState<string>("");

  const safeIndex = Math.min(Math.max(episodeIndex, 0), Math.max(episodes.length - 1, 0));
  const currentEpisode = episodes[safeIndex];

  const applyPlayback = useCallback((rawUrl: string, format: "hls" | "mp4", proxyEnabled: boolean) => {
    const clean = rawUrl.trim();
    if (!clean) {
      setFeedback("Ingresá una URL válida o elegí una fuente.");
      return;
    }
    const finalUrl = proxyEnabled ? buildProxyUrl(clean, format) : clean;
    if (videoRef.current) {
      videoRef.current.src = finalUrl;
    }
    setFeedback("");
    setStatusBadge(proxyEnabled ? "Proxy activo" : "Directo");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchEpisodesForAnime(animeId, controller.signal)
      .then((list) => {
        if (list.length > 0) {
          setEpisodes(list);
          setEpisodeIndex((prev) => Math.min(prev, list.length - 1));
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          console.warn("Usando lista base de episodios:", err);
        }
      });
    return () => controller.abort();
  }, [animeId]);

  useEffect(() => {
    if (!currentEpisode) return;

    const controller = new AbortController();
    const seq = ++requestSeqRef.current;

    setStatusBadge("Buscando...");
    setFeedback("");

    resolveEpisodeSources(currentEpisode, provider, controller.signal)
      .then((found) => {
        if (seq !== requestSeqRef.current) return;
        if (found.length > 0) {
          setSources(found);
          const first = found[0];
          setSelectedSourceUrl(first.url);
          const fmt = first.format ?? "hls";
          setManualFormat(fmt);
          applyPlayback(first.url, fmt, useProxy);
        } else {
          setStatusBadge("Sin fuentes");
          setFeedback("No hubo fuentes automáticas; podés pegar una URL manual y tocar Cargar.");
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        console.warn("Error resolviendo fuentes:", err);
        setStatusBadge("Error");
        setFeedback("Falló la consulta de fuentes; se conservó el panel.");
      });

    return () => controller.abort();
  }, [currentEpisode, provider, useProxy, applyPlayback]);

  const handleSelectSource = (url: string) => {
    setSelectedSourceUrl(url);
    const match = sources.find((s) => s.url === url);
    const fmt = match?.format ?? inferFormat(url, manualFormat);
    setManualFormat(fmt);
    applyPlayback(url, fmt, useProxy);
  };

  const handleManualLoad = () => {
    const target = manualUrl.trim() || selectedSourceUrl;
    if (!target) {
      setFeedback("Pegá un enlace https://... antes de cargar.");
      return;
    }
    if (manualUrl.trim()) {
      setSelectedSourceUrl(target);
    }
    applyPlayback(target, manualFormat, useProxy);
  };

  return (
    <section className="waza-player-shell">
      <div className="waza-player-main">
        <div className="waza-video-frame">
          <video ref={videoRef} controls playsinline preload="metadata" />
        </div>

        <EpisodeNavBar
          episodes={episodes}
          currentIndex={safeIndex}
          onSelectEpisode={(idx) => setEpisodeIndex(idx)}
        />
      </div>

      <aside className="waza-source-panel" aria-label="Fuente y calidad">
        <div className="waza-panel-header">
          <h2>FUENTE Y CALIDAD</h2>
          <span className="waza-status-badge">{statusBadge}</span>
        </div>

        <label className="waza-field">
          <span>Proveedor</span>
          <select
            className="waza-select"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          >
            <option value="default">Principal</option>
            <option value="backup">Respaldo</option>
          </select>
        </label>

        <label className="waza-field">
          <span>Calidad / Fuente</span>
          <select
            className="waza-select"
            value={selectedSourceUrl}
            disabled={sources.length === 0}
            onChange={(e) => handleSelectSource(e.target.value)}
          >
            {sources.length === 0 ? (
              <option value="">No disponible</option>
            ) : (
              sources.map((src) => (
                <option key={src.url} value={src.url}>
                  {src.label}
                </option>
              ))
            )}
          </select>
        </label>

        <label className="waza-checkbox">
          <input
            type="checkbox"
            checked={useProxy}
            onChange={(e) => setUseProxy(e.target.checked)}
          />
          <span>Usar proxy local para vídeo</span>
        </label>

        <div className="waza-manual-box">
          <label className="waza-field">
            <span>Formato</span>
            <select
              className="waza-select"
              value={manualFormat}
              onChange={(e) => setManualFormat(e.target.value as "hls" | "mp4")}
            >
              <option value="hls">HLS (.m3u8)</option>
              <option value="mp4">MP4 directo</option>
            </select>
          </label>

          <label className="waza-field">
            <span>URL manual</span>
            <input
              type="url"
              className="waza-input"
              placeholder="https://..."
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
            />
          </label>

          <button type="button" className="waza-load-btn" onClick={handleManualLoad}>
            Cargar
          </button>
        </div>

        <p className="waza-feedback" role="status" aria-live="polite">
          {feedback}
        </p>
      </aside>
    </section>
  );
}