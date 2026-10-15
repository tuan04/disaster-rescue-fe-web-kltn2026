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

    // Dọn dẹp layer cũ nếu có
    if (layerRef.current) {
      try {
        map.removeLayer(layerRef.current);
      } catch {
        // bỏ qua
      }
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
          try {
            map.removeLayer(layerRef.current);
          } catch {}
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
        try {
          map.removeLayer(layerRef.current);
        } catch {}
        layerRef.current = null;
      }
    };
  }, [map, styleUrl, attribution]);

  return null;
}
