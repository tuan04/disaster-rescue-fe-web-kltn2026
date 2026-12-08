import { lazy, Suspense } from 'react';
import type { MapPointDetailRes, MapPointRes } from '@/types/mapPoint';
import type { TeamLocation } from '@/types/teamLocation';
import type { DispatchOverlay } from './MapDispatchPanel';
import type { LocationPageResponse } from '@/types/location';
import type { LatLngBoundsTuple } from '@/hooks/useCoordinatorZones';

const LazyLeafletRescueMap = lazy(() => import('./leaflet/LeafletRescueMap'));

export type RescueMapProps = {
  center: [number, number];
  points: MapPointRes[];
  teamLocations?: TeamLocation[];
  zoom?: number;
  userLocation?: [number, number] | null;
  onPointDetailRequest?: (pointId: string) => void;
  selectedPointDetail?: MapPointDetailRes | null;
  detailLoading?: boolean;
  detailError?: Error | null;
  dispatchOverlay?: DispatchOverlay | null;
  focusPosition?: [number, number] | null;
  zones?: LocationPageResponse[];
  highlightedZoneIds?: string[];
  focusBounds?: { bounds: LatLngBoundsTuple; trigger: number } | null;
};

export default function RescueMap(props: RescueMapProps) {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[280px] w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
          Đang tải bản đồ...
        </div>
      }
    >
      <LazyLeafletRescueMap {...props} />
    </Suspense>
  );
}
