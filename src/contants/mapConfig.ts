export const GOONG_MAP_KEY =
  (import.meta.env.VITE_GOONG_MAP_KEY as string | undefined)?.trim() ||
  ((import.meta.env as any).GOONG_MAP_KEY as string | undefined)?.trim() ||
  "";

export const GOONG_API_KEY =
  (import.meta.env.VITE_GOONG_API_KEY as string | undefined)?.trim() ||
  ((import.meta.env as any).GOONG_API_KEY as string | undefined)?.trim() ||
  "";

export const GOONG_MAP_STYLES = {
  web: `https://tiles.goong.io/assets/goong_map_web.json?api_key=${GOONG_MAP_KEY}`,
  highlight: `https://tiles.goong.io/assets/goong_map_highlight.json?api_key=${GOONG_MAP_KEY}`,
  satellite: `https://tiles.goong.io/assets/goong_satellite.json?api_key=${GOONG_MAP_KEY}`,
  light: `https://tiles.goong.io/assets/goong_light_v2.json?api_key=${GOONG_MAP_KEY}`,
} as const;

export const DEFAULT_MAP_STYLE = GOONG_MAP_STYLES.web;
