import { del, get, patch, post } from "@/services/axiosClient";
import type { ApiResponse } from "@/types/response";
import type {
  AllocateInventoryRequest,
  CreateWarehouseInventoryRequest,
  TeamMobileInventoryResponse,
  UpdateWarehouseInventoryRequest,
  WarehouseInventoryResponse,
} from "@/types/inventory";

/**
 * Lấy danh sách vật phẩm tồn kho tại một kho cứu trợ (FDP)
 */
export const getWarehouseInventories = async (
  warehouseId: string
): Promise<WarehouseInventoryResponse[]> => {
  const response = await get<ApiResponse<WarehouseInventoryResponse[]>>(
    `/v1/inventories/warehouses/${warehouseId}`
  );

  return response?.data ?? [];
};

/**
 * Thêm mới (nhập hàng) danh sách vật phẩm vào kho chiến dịch (hàng loạt)
 */
export const createWarehouseInventories = async (
  data: CreateWarehouseInventoryRequest
): Promise<WarehouseInventoryResponse[]> => {
  const response = await post<ApiResponse<WarehouseInventoryResponse[]>>(
    "/v1/inventories/warehouses",
    data
  );
  return response.data;
};

/**
 * Cập nhật số lượng tồn kho hàng loạt
 */
export const updateWarehouseInventories = async (
  data: UpdateWarehouseInventoryRequest[]
): Promise<WarehouseInventoryResponse[]> => {
  const response = await patch<ApiResponse<WarehouseInventoryResponse[]>>(
    "/v1/inventories/warehouses",
    data
  );
  return response.data;
};

/**
 * Xóa mềm vật phẩm khỏi kho
 */
export const deleteWarehouseInventory = async (id: string): Promise<void> => {
  await del<ApiResponse<void>>(`/v1/inventories/warehouses/${id}`);
};

/**
 * Cấp phát một hoặc nhiều vật tư từ kho cứu trợ dã chiến cho một đội cứu hộ
 */
export const allocateInventoryToTeam = async (
  payload: AllocateInventoryRequest
): Promise<any[]> => {
  const response = await post<ApiResponse<any>>(
    "/v1/inventories/allocate",
    payload
  );
  return (response?.data as any[]) || payload.items;
};

export const allocateInventory = allocateInventoryToTeam;

/**
 * Lấy danh sách vật phẩm trong kho lưu động của đội cứu hộ
 */
export const getTeamMobileInventories = async (
  teamId: string
): Promise<TeamMobileInventoryResponse[]> => {
  const response = await get<ApiResponse<TeamMobileInventoryResponse[]>>(
    `/v1/inventories/teams/${teamId}`
  );
  return response?.data ?? [];
};

export const getTeamInventories = getTeamMobileInventories;
