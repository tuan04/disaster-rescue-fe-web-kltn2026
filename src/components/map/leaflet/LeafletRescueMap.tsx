import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import { FaAmbulance, FaPhoneAlt } from "react-icons/fa";
import { Circle, MapContainer, Marker, Polygon, Popup, Tooltip, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import GoongMapLayer from "./GoongMapLayer";

import PointDetail from "@/components/ui/map/PointDetail";
import {
  clusterIconFunctions,
  clusteredPointTypes,
  createCustomMapPointIcon,
} from "./mapIcons";
import type { LatLngBoundsTuple } from "@/hooks/useCoordinatorZones";
import type { RescueMapProps } from "../RescueMap";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import Button from "@/components/ui/common/Button";
import Tag from "@/components/ui/common/Tag";

const userLocationIcon = L.divIcon({
  html: `
    <div class="relative flex h-8 w-8 items-center justify-center">
      <span class="absolute h-8 w-8 rounded-full bg-blue-500/25 animate-ping"></span>
      <div class="relative h-4 w-4 rounded-full border-[3px] border-white bg-blue-600 shadow-lg"></div>
    </div>
  `,
  className: "custom-div-icon",
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const PointMarkerItem = memo(function PointMarkerItem({
  point,
  pointDetail,
  loading,
  error,
  onSelect,
}: {
  point: RescueMapProps["points"][number];
  pointDetail: RescueMapProps["selectedPointDetail"];
  loading: boolean;
  error: Error | null;
  onSelect: (id: string) => void;
}) {
  const position = useMemo<[number, number]>(
    () => [point.latitude, point.longitude],
    [point.latitude, point.longitude],
  );
  const icon = useMemo(() => createCustomMapPointIcon(point), [point]);
  const eventHandlers = useMemo(
    () => ({
      click: () => onSelect(point.id),
    }),
    [onSelect, point.id],
  );

  return (
    <Marker position={position} icon={icon} eventHandlers={eventHandlers}>
      <Popup minWidth={360} maxWidth={500}>
        <PointDetail
          className="w-96"
          point={pointDetail ?? null}
          loading={loading && !pointDetail}
          error={error}
        />
      </Popup>
    </Marker>
  );
});

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

const createTeamIcon = (teamName?: string | null, selected = false, candidate = false) =>
  L.divIcon({
    html: `
      <div class="relative flex flex-col items-center justify-center">
        <span class="absolute h-9 w-9 rounded-full bg-emerald-500/35 animate-ping"></span>
        <div style="outline:${selected ? '4px solid #f59e0b' : candidate ? '3px solid #14b8a6' : 'none'};outline-offset:3px" class="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v10c0 .6.4 1 1 1h2"/>
            <circle cx="7" cy="17" r="2"/>
            <path d="M9 17h6"/>
            <circle cx="17" cy="17" r="2"/>
          </svg>
        </div>
        ${
          teamName
            ? `<div class="mt-1 whitespace-nowrap rounded-md bg-slate-900/85 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-md backdrop-blur-xs">${escapeHtml(teamName)}</div>`
            : ""
        }
      </div>
    `,
    className: "custom-div-icon",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20],
  });

export default function LeafletRescueMap({
  center,
  points,
  teamLocations = [],
  zoom = 13,
  userLocation,
  onPointDetailRequest,
  selectedPointDetail,
  detailLoading = false,
  detailError = null,
  dispatchOverlay,
  focusPosition,
  zones = [],
  highlightedZoneIds,
  focusBounds,
}: RescueMapProps) {
  const onPointDetailRequestRef = useRef(onPointDetailRequest);
  useEffect(() => {
    onPointDetailRequestRef.current = onPointDetailRequest;
  }, [onPointDetailRequest]);

  const handleSelectPoint = useCallback((id: string) => {
    onPointDetailRequestRef.current?.(id);
  }, []);

  const pointsByType = useMemo(
    () =>
      clusteredPointTypes.map((pointType) => ({
        pointType,
        typedPoints: points.filter((point) => point.pointType === pointType),
      })),
    [points],
  );

  return (
    <MapContainer
      zoomControl={false}
      center={center}
      zoom={zoom}
      maxZoom={20}
      scrollWheelZoom={true}
      style={{ height: "100%", width: "100%" }}
    >
      <GoongMapLayer />
      {focusPosition && <FlyToLocation position={focusPosition} zoom={16} />}
      {focusBounds && <FitBoundsToZone bounds={focusBounds.bounds} trigger={focusBounds.trigger} />}
      {zones.map((zone) => {
        const ring = zone.boundary?.coordinates?.[0];
        if (!ring || ring.length < 3) return null;
        const positions = ring.map(([lng, lat]) => [lat, lng] as [number, number]);
        const isHighlighted = highlightedZoneIds?.includes(zone.id) ?? false;
        return (
          <Polygon
            key={zone.id}
            positions={positions}
            pathOptions={
              isHighlighted
                ? {
                    color: "#0f766e",
                    weight: 3,
                    fillColor: "#14b8a6",
                    fillOpacity: 0.14,
                    dashArray: undefined,
                  }
                : {
                    color: "#2563eb",
                    weight: 2,
                    fillColor: "#3b82f6",
                    fillOpacity: 0.08,
                    dashArray: "6 4",
                  }
            }
          >
            <Tooltip sticky>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">{zone.name}</div>
                <div className="text-slate-600">
                  {zone.userName ? `Điều phối: ${zone.userName}` : "Chưa gán điều phối"}
                </div>
              </div>
            </Tooltip>
          </Polygon>
        );
      })}
      {dispatchOverlay && selectedPointDetail?.id === dispatchOverlay.requestId && <Circle
        center={[selectedPointDetail.latitude, selectedPointDetail.longitude]}
        radius={dispatchOverlay.radius}
        pathOptions={{ color: "#0d9488", fillOpacity: 0.06, weight: 2, dashArray: "6 6" }}
        interactive={false}
      />}

      {userLocation ? (
        <>
          <FlyToLocation position={userLocation} zoom={16} />
          <Marker position={userLocation} icon={userLocationIcon} />
        </>
      ) : null}

      {teamLocations.map((team, index) => {
        const teamName =
          team.team_name || team.teamName || `Đội cứu hộ ${index + 1}`;
        const leaderPhone = team.leaderPhone;
        const dispatchTeam = dispatchOverlay?.teams.find(item => item.leaderId === team.leaderId);
        if (!Number.isFinite(team.latitude) || !Number.isFinite(team.longitude)) return null;
        return (
          <Marker
            key={team.teamId}
            position={[team.latitude, team.longitude]}
            icon={createTeamIcon(teamName, dispatchTeam?.selected, !!dispatchTeam)}
          >
            <Popup minWidth={260} maxWidth={320}>
              <div className="p-1 font-sans text-slate-800">
                {dispatchTeam && <Button variant="primary" disabled={dispatchOverlay?.locked} onClick={() => dispatchOverlay?.toggleTeam(dispatchTeam.id)} className="mb-3 w-full bg-teal-700 hover:bg-teal-800">{dispatchTeam.selected ? "Bỏ chọn đội" : "Chọn đội cho SOS này"}</Button>}
                <div className="mb-2 flex items-center gap-2 border-b border-slate-100 pb-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-base font-bold text-emerald-700">
                    <FaAmbulance size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold leading-tight text-slate-900">
                      {teamName}
                    </h3>
                    <Tag tone="success">Đội cứu hộ đang trực</Tag>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs text-slate-600">
                  {leaderPhone ? (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Số điện thoại:</span>
                      <a
                        href={`tel:${leaderPhone}`}
                        className="flex items-center gap-1.5 font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                      >
                        <FaPhoneAlt size={12} />
                        <span>{leaderPhone}</span>
                      </a>
                    </div>
                  ) : null}
                  {team.speed !== undefined && team.speed !== null ? (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Tốc độ:</span>
                      <span className="font-medium text-slate-700">
                        {team.speed} km/h
                      </span>
                    </div>
                  ) : null}
                  {team.recordedAt ? (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Cập nhật:</span>
                      <span className="font-medium text-slate-700">
                        {new Date(team.recordedAt).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}

      {pointsByType.map(({ pointType, typedPoints }) => {
        if (typedPoints.length === 0) {
          return null;
        }

        return (
          <MarkerClusterGroup
            key={pointType}
            chunkedLoading
            iconCreateFunction={clusterIconFunctions[pointType]}
          >
            {typedPoints.map((point) => {
              const isSelected = selectedPointDetail?.id === point.id;
              return (
                <PointMarkerItem
                  key={point.id}
                  point={point}
                  pointDetail={isSelected ? selectedPointDetail : null}
                  loading={isSelected && detailLoading}
                  error={isSelected ? detailError : null}
                  onSelect={handleSelectPoint}
                />
              );
            })}
          </MarkerClusterGroup>
        );
      })}
    </MapContainer>
  );
}

function FlyToLocation({
  position,
  zoom,
}: {
  position: [number, number];
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    map.flyTo(position, Math.max(map.getZoom(), zoom), {
      duration: 0.8,
    });
  }, [map, position, zoom]);

  return null;
}

function FitBoundsToZone({
  bounds,
  trigger,
}: {
  bounds: LatLngBoundsTuple;
  trigger: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (trigger <= 0) return;
    map.fitBounds(bounds, {
      padding: [36, 36],
      maxZoom: 15,
      animate: true,
    });
  }, [map, bounds, trigger]);

  return null;
}
