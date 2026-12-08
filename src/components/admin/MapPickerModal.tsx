import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FaCheck,
  FaCrosshairs,
  FaDrawPolygon,
  FaLayerGroup,
  FaMapMarkerAlt,
  FaTimes,
  FaTrash,
  FaUndo,
} from "react-icons/fa";

import { FaMapLocationDot } from "react-icons/fa6";

import Button from "@/components/ui/common/Button";
import PlaceSearchBox, { type SelectedPlace } from "@/components/map/PlaceSearchBox";
import type { GisMapMarker } from "@/components/admin/GisMap";
import { pointTypeLabel } from "@/contants/mapPointLables";
import { useCoordinatorZones } from "@/hooks/useCoordinatorZones";
import { getAllMapPoints } from "@/services/dispatch";
import { reverseGeocodeGoong } from "@/services/goong";
import type { GeoJsonPolygon } from "@/types/location";
import type { PointType } from "@/types/mapPoint";

const GisBoundaryMap = lazy(() => import("@/components/admin/GisMap"));

const DEFAULT_CENTER: [number, number] = [16.059432, 108.223547];

const QUICK_HAZARD_RADII = [50, 100, 200, 500];

export interface PickedPointResult {
  latitude: number;
  longitude: number;
  address: string;
  radiusMeters?: number;
}

export interface MapPickerModalProps {
  open: boolean;
  onClose: () => void;
  /** Chế độ hoạt động: chọn 1 điểm, vẽ đa giác, hoặc xem toàn màn hình */
  mode: "point" | "polygon" | "view";
  title?: string;
  /** Chế độ point: vị trí ban đầu nếu đã chọn */
  initialPoint?: PickedPointResult | null;
  /** Loại điểm để hiển thị đúng màu/icon ghim */
  pinType?: PointType | string;
  /** Bật thanh chọn bán kính ảnh hưởng mô phỏng khi ghim điểm nguy hiểm */
  enableRadiusPicker?: boolean;
  initialRadiusMeters?: number;
  defaultRadiusMeters?: number;
  /** Callback xác nhận khi mode = "point" */
  onConfirmPoint?: (result: PickedPointResult) => void;
  /** Chế độ polygon: danh sách đỉnh ban đầu */
  initialPolygon?: [number, number][];
  /** Callback xác nhận khi mode = "polygon" */
  onConfirmPolygon?: (points: [number, number][]) => void;
  /** Chế độ view: ranh giới hoặc danh sách marker cần focus */
  boundary?: GeoJsonPolygon | null;
  zoneName?: string;
  viewMarkers?: GisMapMarker[];
}

export default function MapPickerModal({
  open,
  onClose,
  mode,
  title,
  initialPoint,
  pinType,
  enableRadiusPicker = false,
  initialRadiusMeters,
  defaultRadiusMeters = 120,
  onConfirmPoint,
  initialPolygon,
  onConfirmPolygon,
  boundary,
  zoneName,
  viewMarkers,
}: MapPickerModalProps) {
  const [searchText, setSearchText] = useState("");
  const [flyToCenter, setFlyToCenter] = useState<[number, number] | undefined>(
    undefined
  );
  const [showSystemPoints, setShowSystemPoints] = useState(false);

  // State cho mode="point"
  const [pickedLat, setPickedLat] = useState<number | null>(null);
  const [pickedLng, setPickedLng] = useState<number | null>(null);
  const [pickedAddress, setPickedAddress] = useState("");
  const [pickedRadiusInput, setPickedRadiusInput] = useState("");
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  // State cho mode="polygon"
  const [polygonPoints, setPolygonPoints] = useState<[number, number][]>([]);
  const { zones, myLocationIds, myBounds, isCoordinator } = useCoordinatorZones();
  const [zoneFocusTrigger, setZoneFocusTrigger] = useState(0);

  // Đồng bộ dữ liệu mỗi khi mở modal
  useEffect(() => {
    if (!open) return;

    setSearchText("");
    setShowSystemPoints(false);

    if (mode === "point") {
      setPickedRadiusInput(
        initialRadiusMeters != null && Number.isFinite(initialRadiusMeters)
          ? String(initialRadiusMeters)
          : "",
      );
      if (
        initialPoint &&
        Number.isFinite(initialPoint.latitude) &&
        Number.isFinite(initialPoint.longitude)
      ) {
        setPickedLat(initialPoint.latitude);
        setPickedLng(initialPoint.longitude);
        setPickedAddress(initialPoint.address || "");
        setFlyToCenter([initialPoint.latitude, initialPoint.longitude]);
      } else {
        setPickedLat(null);
        setPickedLng(null);
        setPickedAddress("");
        setFlyToCenter(undefined);
      }
    } else if (mode === "polygon") {
      const pts = initialPolygon ? [...initialPolygon] : [];
      setPolygonPoints(pts);
      setFlyToCenter(pts.length > 0 ? pts[0] : undefined);
    } else {
      setFlyToCenter(undefined);
    }

    if (
      isCoordinator &&
      myBounds &&
      mode !== "view" &&
      !(mode === "point" && initialPoint && Number.isFinite(initialPoint.latitude) && Number.isFinite(initialPoint.longitude)) &&
      !(mode === "polygon" && initialPolygon && initialPolygon.length > 0)
    ) {
      setZoneFocusTrigger((c) => c + 1);
    }
  }, [open, mode, initialPoint, initialPolygon, initialRadiusMeters, isCoordinator, myBounds]);

  const parsedCustomRadius = useMemo(() => {
    const trimmed = pickedRadiusInput.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isInteger(n) && n >= 10 && n <= 1000 ? n : undefined;
  }, [pickedRadiusInput]);

  const effectivePreviewRadius =
    mode === "point" && enableRadiusPicker
      ? (parsedCustomRadius ?? defaultRadiusMeters)
      : null;

  // Đóng khi nhấn Escape
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Tải danh sách điểm hiện có của hệ thống chỉ khi người dùng bật lớp tham chiếu
  const { data: systemPoints = [], isFetching: isLoadingSystemPoints } = useQuery({
    queryKey: ["map-picker-system-points"],
    queryFn: () => getAllMapPoints({}),
    enabled: open && showSystemPoints,
    staleTime: 60 * 1000,
  });

  const referenceMarkers = useMemo<GisMapMarker[]>(() => {
    if (mode === "view") return viewMarkers ?? [];
    if (!showSystemPoints) return [];
    return systemPoints.map((pt) => ({
      id: pt.id,
      latitude: pt.latitude,
      longitude: pt.longitude,
      title: pt.subType || pointTypeLabel[pt.pointType] || pt.pointType,
      subtitle: pointTypeLabel[pt.pointType],
      pointType: pt.pointType,
      subType: pt.subType,
      priority: pt.priority,
      status: pt.status,
    }));
  }, [mode, viewMarkers, showSystemPoints, systemPoints]);

  // Chọn địa điểm từ thanh tìm kiếm Goong → focus bản đồ tới ngay vị trí đó
  const handleSelectPlace = useCallback(
    (place: SelectedPlace) => {
      setFlyToCenter([place.latitude, place.longitude]);
      if (mode === "point") {
        setPickedLat(place.latitude);
        setPickedLng(place.longitude);
        setPickedAddress(place.address);
      }
    },
    [mode]
  );

  // Click trực tiếp trên bản đồ ở chế độ chọn 1 điểm
  const handleMapClick = useCallback(async (lat: number, lng: number) => {
    setPickedLat(lat);
    setPickedLng(lng);
    setIsReverseGeocoding(true);
    try {
      const resolved = await reverseGeocodeGoong(lat, lng);
      setPickedAddress(resolved || `${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    } catch {
      setPickedAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    } finally {
      setIsReverseGeocoding(false);
    }
  }, []);

  // Định vị vị trí hiện tại của thiết bị
  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const next: [number, number] = [coords.latitude, coords.longitude];
      setFlyToCenter(next);
      if (mode === "point") {
        void handleMapClick(coords.latitude, coords.longitude);
      }
    });
  };

  if (!open) return null;

  const hasPoint = pickedLat !== null && pickedLng !== null;
  const polygonInvalid =
    mode === "polygon" && polygonPoints.length > 0 && polygonPoints.length < 3;

  const resolvedTitle =
    title ||
    (mode === "point"
      ? "Chọn vị trí trên bản đồ"
      : mode === "polygon"
        ? "Vẽ ranh giới khu vực trên bản đồ"
        : "Xem vị trí trên bản đồ");

  const initialCenter: [number, number] =
    mode === "point" && hasPoint
      ? [pickedLat, pickedLng]
      : mode === "polygon" && polygonPoints.length > 0
        ? polygonPoints[0]
        : DEFAULT_CENTER;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-white"
      role="dialog"
      aria-modal="true"
      aria-label={resolvedTitle}
    >
      {/* Top Bar: Tiêu đề + Thanh tìm kiếm địa điểm Goong + Nút điều khiển */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            icon={<FaTimes size={15} />}
            onClick={onClose}
            title="Đóng bản đồ"
            aria-label="Đóng bản đồ"
          />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900">
              {resolvedTitle}
            </h3>
          </div>
        </div>

        {/* Thanh tìm kiếm địa điểm Goong */}
        <div className="order-3 w-full sm:order-2 sm:w-96 lg:w-[28rem]">
          <PlaceSearchBox
            value={searchText}
            onValueChange={setSearchText}
            onSelect={handleSelectPlace}
            loading={isReverseGeocoding}
            placeholder="Tìm tỉnh/thành, đường, địa danh để focus bản đồ..."
          />
        </div>

        {/* Nút tiện ích bên phải */}
        <div className="order-2 flex items-center gap-2 sm:order-3">
          {mode !== "view" && (
            <Button
              variant={showSystemPoints ? "primary" : "outline"}
              size="sm"
              icon={<FaLayerGroup size={12} />}
              onClick={() => setShowSystemPoints((prev) => !prev)}
              disabled={isLoadingSystemPoints}
              title="Bật/tắt hiển thị các điểm hiện có của hệ thống để đối chiếu"
            >
              <span className="hidden md:inline">
                {"Hiện điểm hệ thống"}
              </span>
            </Button>
          )}

          {isCoordinator && myBounds && mode !== "view" && (
            <Button
              variant="outline"
              size="sm"
              className="border-secondary text-cyan-700 hover:bg-cyan-50"
              icon={<FaMapLocationDot size={12} />}
              onClick={() => setZoneFocusTrigger((c) => c + 1)}
              title="Quay lại khu vực điều phối của tôi"
            >
              <span className="hidden lg:inline">Khu vực của tôi</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            icon={<FaCrosshairs size={12} />}
            onClick={handleLocateMe}
            title="Về vị trí hiện tại của tôi"
          >
            <span className="hidden lg:inline">Vị trí của tôi</span>
          </Button>
        </div>
      </div>

      {/* Main Map Area */}
      <div className="relative flex-1 min-h-0 bg-slate-100">
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center text-sm text-slate-500">
              Đang tải bản đồ hệ thống...
            </div>
          }
        >
          <GisBoundaryMap
            height="100%"
            hideHeader={true}
            readOnly={mode === "view"}
            initialCenter={initialCenter}
            initialZoom={mode === "point" && hasPoint ? 15 : 12}
            flyToCenter={flyToCenter}
            pinPosition={
              mode === "point" && hasPoint ? [pickedLat, pickedLng] : null
            }
            pinType={pinType}
            previewRadiusMeters={effectivePreviewRadius}
            onMapClick={mode === "point" ? handleMapClick : undefined}
            points={mode === "polygon" ? polygonPoints : undefined}
            onChange={mode === "polygon" ? setPolygonPoints : undefined}
            boundary={mode === "view" ? boundary : undefined}
            zoneName={zoneName}
            markers={referenceMarkers.length > 0 ? referenceMarkers : undefined}
            autoFit={mode === "view"}
            showCoordinateBadge={mode === "point"}
            zones={mode !== "view" ? zones : []}
            highlightedZoneIds={myLocationIds}
            focusBounds={
              isCoordinator && myBounds && mode !== "view"
                ? { bounds: myBounds, trigger: zoneFocusTrigger }
                : null
            }
          />
        </Suspense>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          {mode === "point" ? (
            hasPoint ? (
              <div className="flex items-start gap-2 text-sm">
                <FaMapMarkerAlt
                  size={14}
                  className="mt-0.5 shrink-0 text-cyan-700"
                />
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">
                    {isReverseGeocoding
                      ? "Đang xác định địa chỉ..."
                      : pickedAddress || "Đã ghim vị trí"}
                  </p>
                  <p className="text-xs text-slate-500">
                    Tọa độ: {pickedLat.toFixed(6)}, {pickedLng.toFixed(6)}
                  </p>
                  {enableRadiusPicker && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-slate-600">
                        Bán kính mô phỏng:
                      </span>
                      <button
                        type="button"
                        onClick={() => setPickedRadiusInput("")}
                        className={`rounded border px-2 py-0.5 text-xs font-medium ${
                          pickedRadiusInput.trim() === ""
                            ? "border-rose-500 bg-rose-50 text-rose-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        Mặc định ({defaultRadiusMeters}m)
                      </button>
                      {QUICK_HAZARD_RADII.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setPickedRadiusInput(String(r))}
                          className={`rounded border px-2 py-0.5 text-xs font-medium ${
                            Number(pickedRadiusInput) === r
                              ? "border-rose-500 bg-rose-50 text-rose-700"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {r}m
                        </button>
                      ))}
                      <input
                        type="number"
                        min={10}
                        max={1000}
                        step={10}
                        value={pickedRadiusInput}
                        onChange={(e) => setPickedRadiusInput(e.target.value)}
                        placeholder="Khác (m)"
                        className="h-6 w-24 rounded border border-slate-300 px-2 text-xs text-slate-700 outline-none focus:border-cyan-600"
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Chưa chọn vị trí — hãy tìm địa điểm ở ô phía trên hoặc bấm vào
                bản đồ để ghim.
              </p>
            )
          ) : mode === "polygon" ? (
            <div className="flex items-center gap-2 text-sm">
              <FaDrawPolygon size={14} className="shrink-0 text-cyan-700" />
              <span className="text-slate-700">
                Đã chấm{" "}
                <strong className="text-slate-900">
                  {polygonPoints.length}
                </strong>{" "}
                đỉnh tọa độ
              </span>
              {polygonInvalid && (
                <span className="text-xs text-danger">
                  (Cần tối thiểu 3 đỉnh để tạo đa giác ranh giới)
                </span>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              {zoneName || "Bản đồ tổng quan hệ thống"}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {mode === "polygon" && (
            <>
              <Button
                variant="outline"
                size="sm"
                icon={<FaUndo size={11} />}
                onClick={() => setPolygonPoints((prev) => prev.slice(0, -1))}
                disabled={polygonPoints.length === 0}
              >
                Hoàn tác
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={<FaTrash size={11} />}
                className="text-danger hover:bg-red-50"
                onClick={() => setPolygonPoints([])}
                disabled={polygonPoints.length === 0}
              >
                Xóa hết
              </Button>
            </>
          )}

          <Button variant="outline" size="sm" onClick={onClose}>
            {mode === "view" ? "Đóng" : "Hủy"}
          </Button>

          {mode === "point" && (
            <Button
              variant="primary"
              size="sm"
              icon={<FaCheck size={12} />}
              disabled={!hasPoint || isReverseGeocoding}
              onClick={() => {
                if (!hasPoint) return;
                onConfirmPoint?.({
                  latitude: pickedLat,
                  longitude: pickedLng,
                  address:
                    pickedAddress ||
                    `${pickedLat.toFixed(6)}, ${pickedLng.toFixed(6)}`,
                  ...(enableRadiusPicker ? { radiusMeters: parsedCustomRadius } : {}),
                });
                onClose();
              }}
            >
              Xác nhận vị trí
            </Button>
          )}

          {mode === "polygon" && (
            <Button
              variant="primary"
              size="sm"
              icon={<FaCheck size={12} />}
              disabled={polygonInvalid}
              onClick={() => {
                onConfirmPolygon?.(polygonPoints);
                onClose();
              }}
            >
              Xác nhận ranh giới
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
