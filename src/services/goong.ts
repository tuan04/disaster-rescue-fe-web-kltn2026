import axios from "axios";
import { GOONG_API_KEY } from "@/contants/mapConfig";
import type {
  GoongGeocodeResult,
  GoongPlaceDetail,
  GoongPrediction,
} from "@/types/goong";

const GOONG_BASE_URL = "https://rsapi.goong.io";

/**
 * Tìm kiếm gợi ý địa chỉ qua Goong Place AutoComplete API
 */
export const searchGoongPlaces = async (
  query: string,
  location?: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<GoongPrediction[]> => {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return [];

  if (!GOONG_API_KEY) {
    console.warn("Goong API Key chưa được cấu hình");
    return [];
  }

  try {
    const params: Record<string, string | number> = {
      api_key: GOONG_API_KEY,
      input: trimmed,
    };

    if (location && location.lat && location.lng) {
      params.location = `${location.lat},${location.lng}`;
    }

    const res = await axios.get<{
      predictions: GoongPrediction[];
      status: string;
    }>(`${GOONG_BASE_URL}/Place/AutoComplete`, {
      params,
      signal,
      timeout: 8000,
    });

    if (res.data?.status === "OK" && Array.isArray(res.data.predictions)) {
      return res.data.predictions;
    }
    return [];
  } catch (err) {
    if (axios.isCancel(err) || (err as any)?.name === "CanceledError") {
      return [];
    }
    console.warn("Goong Autocomplete error:", err);
    return [];
  }
};

/**
 * Lấy chi tiết địa điểm (kinh độ, vĩ độ, địa chỉ hoàn chỉnh) từ place_id
 */
export const getGoongPlaceDetail = async (
  placeId: string,
): Promise<GoongPlaceDetail | null> => {
  if (!placeId?.trim() || !GOONG_API_KEY) return null;

  try {
    const res = await axios.get<{
      result: GoongPlaceDetail;
      status: string;
    }>(`${GOONG_BASE_URL}/Place/Detail`, {
      params: {
        place_id: placeId.trim(),
        api_key: GOONG_API_KEY,
      },
      timeout: 8000,
    });

    if (res.data?.status === "OK" && res.data.result) {
      return res.data.result;
    }
    return null;
  } catch (err) {
    console.warn("Goong Place Detail error:", err);
    return null;
  }
};

/**
 * Lấy địa chỉ từ tọa độ (Reverse Geocode)
 */
export const reverseGeocodeGoong = async (
  lat: number,
  lng: number,
): Promise<string> => {
  if (!lat || !lng || !GOONG_API_KEY) return "";

  try {
    const res = await axios.get<{
      results: GoongGeocodeResult[];
      status: string;
    }>(`${GOONG_BASE_URL}/Geocode`, {
      params: {
        latlng: `${lat},${lng}`,
        api_key: GOONG_API_KEY,
      },
      timeout: 8000,
    });

    if (
      res.data?.status === "OK" &&
      Array.isArray(res.data.results) &&
      res.data.results.length > 0
    ) {
      return res.data.results[0].formatted_address || "";
    }
    return "";
  } catch (err) {
    console.warn("Goong Reverse Geocoding error:", err);
    return "";
  }
};

/**
 * Lấy tọa độ và thông tin từ chuỗi địa chỉ
 */
export const geocodeAddressGoong = async (
  address: string,
): Promise<GoongGeocodeResult | null> => {
  if (!address?.trim() || !GOONG_API_KEY) return null;

  try {
    const res = await axios.get<{
      results: GoongGeocodeResult[];
      status: string;
    }>(`${GOONG_BASE_URL}/Geocode`, {
      params: {
        address: address.trim(),
        api_key: GOONG_API_KEY,
      },
      timeout: 8000,
    });

    if (
      res.data?.status === "OK" &&
      Array.isArray(res.data.results) &&
      res.data.results.length > 0
    ) {
      return res.data.results[0];
    }
    return null;
  } catch (err) {
    console.warn("Goong Geocode error:", err);
    return null;
  }
};
