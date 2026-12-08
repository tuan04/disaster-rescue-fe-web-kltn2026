import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { getLocationPages } from "@/services/location";
import type { RootState } from "@/store/store";
import type { LocationPageResponse } from "@/types/location";

export type LatLngBoundsTuple = [[number, number], [number, number]];

export type ScopeFilter = "ALL" | "IN_SCOPE" | "OUT_OF_SCOPE";

export function canManageInScope(
  role: string | undefined,
  itemLocationId: string | null | undefined,
  myLocationIds: Set<string> | string[],
): boolean {
  if (role === "ADMIN") return true;
  if (role !== "COORDINATOR") return false;
  if (!itemLocationId) return false;
  if (myLocationIds instanceof Set) {
    return myLocationIds.has(itemLocationId);
  }
  return myLocationIds.includes(itemLocationId);
}

export function computeZonesBounds(
  zones: LocationPageResponse[],
): LatLngBoundsTuple | null {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let hasPoint = false;

  for (const zone of zones) {
    const ring = zone.boundary?.coordinates?.[0];
    if (!ring || ring.length === 0) continue;
    for (const [lng, lat] of ring) {
      if (typeof lat !== "number" || typeof lng !== "number") continue;
      hasPoint = true;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
  }

  if (!hasPoint) return null;
  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ];
}

export function useCoordinatorZones() {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const role = user?.role;
  const isAdmin = isAuthenticated && role === "ADMIN";
  const isCoordinator = isAuthenticated && role === "COORDINATOR";

  const query = useQuery({
    queryKey: ["coordinator-zones", role, user?.id],
    queryFn: () =>
      getLocationPages({
        isActive: true,
        size: 100,
        ...(isCoordinator && user?.id ? { userId: user.id } : {}),
      }),
    enabled: isAdmin || isCoordinator,
    staleTime: 60_000,
  });

  const zones = useMemo<LocationPageResponse[]>(
    () => query.data?.content ?? [],
    [query.data],
  );

  const myLocationIds = useMemo(
    () => (isCoordinator ? zones.map((z) => z.id) : []),
    [isCoordinator, zones],
  );

  const myLocationIdSet = useMemo(
    () => new Set(myLocationIds),
    [myLocationIds],
  );

  const myBounds = useMemo(
    () => (isCoordinator ? computeZonesBounds(zones) : null),
    [isCoordinator, zones],
  );

  const checkInScope = useCallback(
    (itemLocationId?: string | null) =>
      canManageInScope(role, itemLocationId, myLocationIdSet),
    [role, myLocationIdSet],
  );

  return {
    zones,
    myLocationIds,
    myLocationIdSet,
    myBounds,
    isAdmin,
    isCoordinator,
    isLoading: query.isLoading,
    canManageInScope: checkInScope,
  };
}
