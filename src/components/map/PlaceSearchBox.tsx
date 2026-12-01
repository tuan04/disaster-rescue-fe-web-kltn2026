import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { FaMapMarkerAlt, FaSearch, FaTimes } from "react-icons/fa";

import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import { getGoongPlaceDetail, searchGoongPlaces } from "@/services/goong";
import type { GoongPrediction } from "@/types/goong";

export interface SelectedPlace {
  latitude: number;
  longitude: number;
  address: string;
  name: string;
}

export interface PlaceSearchBoxProps {
  /** Giá trị điều khiển từ ngoài (tùy chọn) */
  value?: string;
  /** Callback khi người dùng gõ text (tùy chọn) */
  onValueChange?: (value: string) => void;
  /** Callback khi người dùng chọn 1 địa điểm từ gợi ý */
  onSelect: (place: SelectedPlace) => void;
  placeholder?: string;
  label?: ReactNode;
  labelClassName?: string;
  biasLocation?: { lat: number; lng: number };
  loading?: boolean;
  className?: string;
  inputClassName?: string;
}

export default function PlaceSearchBox({
  value,
  onValueChange,
  onSelect,
  placeholder = "Tìm địa điểm, tên đường, phường/xã...",
  label,
  labelClassName,
  biasLocation,
  loading = false,
  className = "",
  inputClassName = "",
}: PlaceSearchBoxProps) {
  const isControlled = value !== undefined;
  const [internalQuery, setInternalQuery] = useState("");
  const query = isControlled ? value : internalQuery;

  const [predictions, setPredictions] = useState<GoongPrediction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const updateQuery = useCallback(
    (next: string) => {
      if (!isControlled) setInternalQuery(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange]
  );

  // Đóng dropdown khi bấm ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Dọn timeout và AbortController khi unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const triggerSearch = useCallback(
    (text: string) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      abortRef.current?.abort();

      const trimmed = text.trim();
      if (trimmed.length < 2) {
        setPredictions([]);
        setShowDropdown(false);
        setIsSearching(false);
        return;
      }

      timeoutRef.current = setTimeout(async () => {
        const controller = new AbortController();
        abortRef.current = controller;
        setIsSearching(true);
        try {
          const results = await searchGoongPlaces(
            trimmed,
            biasLocation,
            controller.signal
          );
          if (!controller.signal.aborted) {
            setPredictions(results);
            setShowDropdown(results.length > 0);
          }
        } catch {
          if (!controller.signal.aborted) {
            setPredictions([]);
          }
        } finally {
          if (!controller.signal.aborted) {
            setIsSearching(false);
          }
        }
      }, 350);
    },
    [biasLocation]
  );

  const handleSelectPrediction = async (prediction: GoongPrediction) => {
    setIsResolving(true);
    setShowDropdown(false);
    try {
      const detail = await getGoongPlaceDetail(prediction.place_id);
      if (detail?.geometry?.location) {
        const lat = detail.geometry.location.lat;
        const lng = detail.geometry.location.lng;
        const fullAddress = detail.formatted_address || prediction.description;
        const placeName =
          detail.name ||
          prediction.structured_formatting?.main_text ||
          fullAddress;

        updateQuery(fullAddress);
        onSelect({
          latitude: lat,
          longitude: lng,
          address: fullAddress,
          name: placeName,
        });
      } else {
        updateQuery(prediction.description);
      }
    } finally {
      setIsResolving(false);
    }
  };

  const handleClear = () => {
    updateQuery("");
    setPredictions([]);
    setShowDropdown(false);
  };

  const busy = loading || isSearching || isResolving;

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`.trim()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <FormField
        type="text"
        fieldSize="sm"
        label={label}
        labelClassName={labelClassName}
        icon={<FaSearch size={12} />}
        rightSlot={
          busy ? (
            <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-600 border-t-transparent" />
          ) : query ? (
            <Button
              variant="unstyled"
              type="button"
              onClick={handleClear}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Xóa nội dung tìm kiếm"
            >
              <FaTimes size={12} />
            </Button>
          ) : undefined
        }
        value={query}
        onChange={(e) => {
          const val = e.target.value;
          updateQuery(val);
          triggerSearch(val);
        }}
        onFocus={() => {
          if (predictions.length > 0) setShowDropdown(true);
        }}
        placeholder={placeholder}
        className={`bg-white text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600 ${inputClassName}`.trim()}
      />

      {showDropdown && predictions.length > 0 && (
        <ul className="absolute left-0 right-0 z-[1200] mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
          {predictions.map((item) => (
            <li key={item.place_id}>
              <Button
                variant="unstyled"
                type="button"
                onClick={() => void handleSelectPrediction(item)}
                className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-cyan-50"
              >
                <FaMapMarkerAlt
                  className="mt-1 shrink-0 text-cyan-600"
                  size={13}
                />
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-1 font-medium text-slate-900">
                    {item.structured_formatting?.main_text || item.description}
                  </div>
                  {item.structured_formatting?.secondary_text && (
                    <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {item.structured_formatting.secondary_text}
                    </div>
                  )}
                </div>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
