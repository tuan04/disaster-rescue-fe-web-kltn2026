import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import { setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "@maplibre/maplibre-gl-leaflet";
import "maplibre-gl/dist/maplibre-gl.css";
import { GOONG_MAP_KEY, GOONG_MAP_STYLES } from "@/contants/mapConfig";

if (typeof window !== "undefined") {
  setWorkerUrl(maplibreWorkerUrl || "https://unpkg.com/maplibre-gl@6.14.0/dist/maplibre-gl-worker.mjs");
}

interface GoongMapLayerProps {
  styleUrl?: string;
  attribution?: string;
}

export default function GoongMapLayer({
  styleUrl = GOONG_MAP_STYLES.web,
  attribution = '<a href="https://www.goong.io/" target="_blank">&copy; Goong Maps</a>',
}: GoongMapLayerProps) {
  const map = useMap();
  const layerRef = useRef<any>(null);

  useEffect(() => {
    if (!map) return;

    const cleanupLayer = (layer: any) => {
      if (!layer) return;

      const glMap =
        typeof layer.getMaplibreMap === "function"
          ? layer.getMaplibreMap()
          : layer._glMap;

      let canvas: HTMLCanvasElement | null = null;
      try {
        canvas =
          typeof layer.getCanvas === "function"
            ? layer.getCanvas()
            : glMap?.getCanvas?.() ?? null;
      } catch {
        canvas = null;
      }

      try {
        if (map.hasLayer(layer)) {
          map.removeLayer(layer);
        }
      } catch {
        // @maplibre/maplibre-gl-leaflet onRemove có thể throw nếu pane/container đã tách khỏi DOM
      }

      // Đảm bảo MapLibre instance luôn được hủy kể cả khi onRemove bị ngắt giữa chừng
      try {
        if (layer._glMap && typeof layer._glMap.remove === "function") {
          layer._glMap.remove();
          layer._glMap = null;
        } else if (glMap && !glMap._removed && typeof glMap.remove === "function") {
          glMap.remove();
        }
      } catch {
        // bỏ qua nếu instance đã được hủy
      }

      // Chủ động giải phóng WebGL context để tránh lỗi quá giới hạn WebGL contexts khi mở/đóng modal nhiều lần
      try {
        if (canvas) {
          const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
          if (gl && !gl.isContextLost()) {
            gl.getExtension("WEBGL_lose_context")?.loseContext();
          }
        }
      } catch {
        // bỏ qua
      }
    };

    // Dọn dẹp layer cũ nếu có
    if (layerRef.current) {
      cleanupLayer(layerRef.current);
      layerRef.current = null;
    }

    if (!GOONG_MAP_KEY) {
      // Fallback về OpenStreetMap nếu chưa cấu hình Goong Map Key
      const fallback = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        },
      );
      fallback.addTo(map);
      layerRef.current = fallback;
      return () => {
        if (layerRef.current) {
          cleanupLayer(layerRef.current);
          layerRef.current = null;
        }
      };
    }

    // Đảm bảo map có maxZoom hữu hạn để các plugin như markercluster không bị lỗi
    if (!isFinite(map.getMaxZoom())) {
      (map as any)._layersMaxZoom = 20;
      map.options.maxZoom = 20;
    }

    try {
      const glLayer = (L as any).maplibreGL({
        style: styleUrl,
        attribution,
        maxZoom: 20,
      });
      glLayer.addTo(map);
      layerRef.current = glLayer;
    } catch (err) {
      console.warn("Không thể tải Goong MapLayer, dùng fallback OpenStreetMap:", err);
      const fallback = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        },
      );
      fallback.addTo(map);
      layerRef.current = fallback;
    }

    return () => {
      if (layerRef.current) {
        cleanupLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [map, styleUrl, attribution]);

  return null;
}
