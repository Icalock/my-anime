# WazaAnime

Aplicación web para explorar y reproducir anime utilizando extensiones compatibles con Stremio, con diseño oscuro, acento naranja (`#ff6935`) y despliegue continuo en Cloudflare Pages.

## Características principales

* **Sistema de extensiones (Stremio):** Lectura de manifiestos `manifest.json` y carga de las extensiones por defecto (`anime-kitsu.strem.fun`, `anime-layom-test.tech` y `animes-addon.vercel.app`).
* **Catálogo y búsqueda:** Navegación por secciones (**Inicio**, **Explorar**, **Mi lista**) y panel de **Extensiones** con contador de addons activos.
* **Reproducción y proxy:** Priorización automática de fuentes MP4 con fallback a HLS (`.m3u8`) y embeds, además de soporte de proxy para sortear restricciones de CORS.
* **Historial y progreso local:** Guardado automático del tiempo de reproducción y estado de episodios en almacenamiento local para continuar donde dejaste.
* **Estética oscura:** Interfaz monocroma con acentos `#ff6935` pensada para escritorio y móvil.

## Stack tecnológico

* **Frontend:** React + Vite + TypeScript
* **Hosting y despliegue:** Cloudflare Pages (build desde `dist`)

## Desarrollo local

```bash
npm install
npm run dev
