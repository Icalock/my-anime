import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface EpisodeOption {
  id: string;
  number: number;
  title: string;
}

export interface AnimeTitle {
  id: string;
  name: string;
  episodes: EpisodeOption[];
}

export interface VideoSource {
  label: string;
  url: string;
  format?: "hls" | "mp4";
}

interface CatalogResponse {
  metas?: Array<{
    id: string;
    name: string;
    videos?: Array<{
      id?: string;
      title?: string;
      name?: string;
      episode?: number;
    }>;
  }>;
}

interface StreamResponse {
  streams?: Array<{
    name?: string;
    title?: string;
    url?: string;
    externalUrl?: string;
  }>;
}

const KITSU_TRENDING_URL =
  "https://anime-kitsu.strem.fun/catalog/anime/kitsu-anime-trending.json";

const STREAM_ENDPOINTS = [
  "https://www.anime-layom-test.tech/stream/anime",
  "https://animes-addon.vercel.app/stream/anime"
];

function buildProxyUrl(rawUrl: string, format: "hls" | "mp4"): string {
  const params = new URLSearchParams({
    url: rawUrl,
    format
  });
  return `/api/proxy?${params.toString()}`;
}

function inferFormat(url: string, fallback: "hls" | "mp4" = "hls"): "hls" | "mp4" {
  const lower = url.toLowerCase();
  if (lower.includes(".mp4") || lower.includes("mp4upload")) return "mp4";
  if (lower.includes(".m3u8") || lower.includes("hls")) return "hls";
  return fallback;
}

async function fetchKitsuCatalog(signal: AbortSignal): Promise<AnimeTitle[]> {
  const res = await fetch(KITSU_TRENDING_URL, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as CatalogResponse;
  const metas = Array.isArray(data.metas) ? data.metas.slice(0, 12) : [];

  return metas.map((meta) => {
    const rawVideos = Array.isArray(meta.videos) ? meta.videos : [];
    const episodes: EpisodeOption[] =
      rawVideos.length > 0
        ? rawVideos
            .map((v, idx) => {
              const num = typeof v.episode === "number" && v.episode > 0 ? v.episode : idx + 1;
              const epId = v.id ?? `${meta.id}:${num}`;
              const epTitle = v.title ?? v.name ?? `Episodio ${num}`;
              return { id: epId, number: num, title: `Ep. ${num} - ${epTitle}` };
            })
            .sort((a, b) => a.number - b.number)
        : Array.from({ length: 12 }, (_, idx) => ({
            id: `${meta.id}:${idx + 1}`,
            number: idx + 1,
            title: `Episodio ${idx + 1}`
          }));

    return {
      id: meta.id,
      name: meta.name,
      episodes
    };
  });
}

async function resolveEpisodeSources(
  episode: EpisodeOption,
  provider: string,
  signal: AbortSignal
): Promise<VideoSource[]> {
  const orderedBases =
    provider === "backup" ? [...STREAM_ENDPOINTS].reverse() : STREAM_ENDPOINTS;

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

  const [catalog, setCatalog] = useState<AnimeTitle[]>([
    {
      id: "fallback-anime",
      name: "WazaAnime Demo",
      episodes: Array.from({ length: 12 }, (_, idx) => ({
        id: `demo:${idx + 1}`,
        number: idx + 1,
        title: `Episodio ${idx + 1}`
      }))
    }
  ]);
  const [selectedAnimeId, setSelectedAnimeId] = useState<string>("fallback-anime");
  const [episodeIndex, setEpisodeIndex] = useState<number>(0);

  const [provider, setProvider] = useState<string>("default");
  const [sources, setSources] = useState<VideoSource[]>([]);
  const [selectedSourceUrl, setSelectedSourceUrl] = useState<string>("");
  const [useProxy, setUseProxy] = useState<boolean>(true);
  const [manualFormat, setManualFormat] = useState<"hls" | "mp4">("hls");
  const [manualUrl, setManualUrl] = useState<string>("");
  const [statusBadge, setStatusBadge] = useState<string>("Listo");
  const [feedback, setFeedback] = useState<string>("");

  const currentAnime = useMemo(
    () => catalog.find((item) => item.id === selectedAnimeId) ?? catalog[0],
    [catalog, selectedAnimeId]
  );

  const episodes = currentAnime?.episodes ?? [];
  const safeIndex = Math.min(Math.max(episodeIndex, 0), Math.max(episodes.length - 1, 0));
  const currentEpisode = episodes[safeIndex];

  const applyPlayback = useCallback(
    (rawUrl: string, format: "hls" | "mp4", proxyEnabled: boolean) => {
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
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchKitsuCatalog(controller.signal)
      .then((items) => {
        if (items.length > 0) {
          setCatalog(items);
          setSelectedAnimeId(items[0].id);
          setEpisodeIndex(0);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          console.warn("Catálogo en modo respaldo:", err);
        }
      });
    return () => controller.abort();
  }, []);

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
          setManualFormat(first.format ?? "hls");
          applyPlayback(first.url, first.format ?? "hls", useProxy);
          setStatusBadge(useProxy ? "Proxy activo" : "Listo");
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

  const handleSelectAnime = (animeId: string) => {
    setSelectedAnimeId(animeId);
    setEpisodeIndex(0);
  };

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
    <main className="waza-app">
      <header className="waza-topbar">
        <div className="waza-brand">
          <h1>WazaAnime</h1>
          <span>Player</span>
        </div>
        <div className="waza-catalog-strip" role="tablist" aria-label="Animes">
          {catalog.map((anime) => (
            <button
              key={anime.id}
              type="button"
              className="waza-anime-chip"
              aria-pressed={anime.id === currentAnime?.id}
              onClick={() => handleSelectAnime(anime.id)}
            >
              {anime.name}
            </button>
          ))}
        </div>
      </header>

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
    </main>
  );
}