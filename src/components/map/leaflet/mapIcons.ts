import L from "leaflet";
import {
  getHazardIconDetails,
  getSafePointIconDetails,
  getWarehouseIconDetails,
  hazardIconMeta,
  safePointIconMeta,
  sosCompletedIconSvg,
} from "@/contants/mapPointMeta";
import type { MapPointRes, PointType, SafeZoneMapPointRes } from "@/types/mapPoint";

export const clusteredPointTypes: PointType[] = [
  "SOS",
  "HAZARD",
  "SAFE_ZONE",
  "WARE_HOUSE",
];

export const clusterColors: Record<PointType, string> = {
  SOS: "var(--danger)",
  HAZARD: "var(--warning)",
  SAFE_ZONE: "var(--success)",
  WARE_HOUSE: "var(--secondary)",
};

const sosIconCache = new Map<string, L.DivIcon>();

export const createSosIcon = (point: { status?: string; priority?: string }) => {
  const status = typeof point.status === "string" ? point.status.toUpperCase() : "";
  const priority = typeof point.priority === "string" ? point.priority.toUpperCase() : "";
  const cacheKey = `${status}_${priority}`;
  const cached = sosIconCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  if (status === "COMPLETED" || status === "SAFE") {
    const completedIcon = L.divIcon({
      html: `
        <div class="relative flex h-8 w-8 items-center justify-center">
          <div class="relative flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-white bg-success text-white shadow-lg">
            ${sosCompletedIconSvg}
          </div>
        </div>
      `,
      className: "custom-div-icon",
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });
    sosIconCache.set(cacheKey, completedIcon);
    return completedIcon;
  }

  const color =
    priority === "HIGH"
      ? "var(--danger)"
      : priority === "MEDIUM" || priority === "LOW"
        ? "var(--warning)"
        : "#64748b";
  const pingElement =
    status === "PENDING"
      ? `<span class="absolute h-10 w-10 rounded-full border-[3px] opacity-70 animate-ping" style="border-color:${color};"></span>`
      : "";

  const sosIcon = L.divIcon({
    html: `
      <div class="relative flex h-10 w-10 items-center justify-center">
        ${pingElement}
        <div class="h-full w-full rounded-full border-[5px] border-white shadow-lg" style="background-color:${color};"></div>
      </div>
    `,
    className: "custom-div-icon",
    iconSize: [40, 40],
    iconAnchor: [24, 24],
    popupAnchor: [0, -22],
  });
  sosIconCache.set(cacheKey, sosIcon);
  return sosIcon;
};

const mapImageIconCache = new Map<string, L.DivIcon>();

export const createMapImageIcon = (iconUrl: string, label: string) => {
  const cachedIcon = mapImageIconCache.get(iconUrl);
  if (cachedIcon) {
    return cachedIcon;
  }

  const icon = L.divIcon({
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:56px;height:56px;">
        <img
          src="${iconUrl}"
          alt="${label}"
          style="width:28px;height:28px;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(15, 23, 42, 0.35));"
        />
      </div>
    `,
    className: "custom-div-icon",
    iconSize: [54, 54],
    iconAnchor: [28, 28],
    popupAnchor: [0, -28],
  });

  mapImageIconCache.set(iconUrl, icon);
  return icon;
};

export interface CustomMapPointIconInput {
  pointType: PointType;
  subType?: string;
  status?: string;
  priority?: string;
}

export const createCustomMapPointIcon = (point: CustomMapPointIconInput) => {
  if (point.pointType === "SOS") {
    return createSosIcon(point);
  }

  if (point.pointType === "HAZARD") {
    const hazardIconDetails =
      getHazardIconDetails(point as MapPointRes) ?? hazardIconMeta.FLOOD_DEEP;
    return createMapImageIcon(
      hazardIconDetails.iconUrl,
      hazardIconDetails.label,
    );
  }

  if (point.pointType === "SAFE_ZONE") {
    const safePointIconDetails =
      getSafePointIconDetails(point as SafeZoneMapPointRes) ??
      safePointIconMeta.EVACUATION_CENTER;
    return createMapImageIcon(
      safePointIconDetails.iconUrl,
      safePointIconDetails.label,
    );
  }

  const warehouseIconDetails = getWarehouseIconDetails();
  return createMapImageIcon(
    warehouseIconDetails.iconUrl,
    warehouseIconDetails.label,
  );
};

const createClusterIcon =
  (color: string) => (cluster: { getChildCount: () => number }) =>
    L.divIcon({
      html: `
        <div style="
          display:flex;
          align-items:center;
          justify-content:center;
          width:42px;
          height:42px;
          border-radius:9999px;
          border:4px solid #ffffff;
          background:${color};
          color:#ffffff;
          font-size:14px;
          font-weight:800;
          box-shadow:0 8px 18px rgba(15, 23, 42, 0.3);
        ">
          ${cluster.getChildCount()}
        </div>
      `,
      className: "map-point-cluster-icon",
      iconSize: [42, 42],
      iconAnchor: [21, 21],
    });

export const clusterIconFunctions: Record<
  PointType,
  (cluster: { getChildCount: () => number }) => L.DivIcon
> = {
  SOS: createClusterIcon(clusterColors.SOS),
  HAZARD: createClusterIcon(clusterColors.HAZARD),
  SAFE_ZONE: createClusterIcon(clusterColors.SAFE_ZONE),
  WARE_HOUSE: createClusterIcon(clusterColors.WARE_HOUSE),
};
