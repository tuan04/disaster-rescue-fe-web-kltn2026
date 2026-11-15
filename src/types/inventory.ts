import type { ItemUnit } from "@/types/item";

export interface WarehouseInventoryResponse {
  id: string;
  warehouseId: string;
  itemId: string;
  itemName: string;
  itemImageUrl?: string | null;
  itemUnit: ItemUnit;
  quantity: number;
  isDeleted: boolean;
  createdAt: string;
  modifiedAt: string;
}

export interface WarehouseItemImportRequest {
  itemId: string;
  quantity: number;
}

export interface CreateWarehouseInventoryRequest {
  warehouseId: string;
  items: WarehouseItemImportRequest[];
}

export interface UpdateWarehouseInventoryRequest {
  id: string;
  quantity: number;
  isDeleted?: boolean;
}

export interface ItemAllocationRequest {
  warehouseInventoryId?: string;
  itemId: string;
  quantity: number;
}

export interface AllocateInventoryRequest {
  warehouseId: string;
  campaignTeamId: string;
  items: ItemAllocationRequest[];
}

export interface TeamMobileInventoryResponse {
  id: string;
  campaignTeamId: string;
  teamName?: string;
  itemId: string;
  itemName: string;
  itemImageUrl?: string | null;
  itemUnit: ItemUnit;
  currentQuantity: number;
  isDeleted: boolean;
  createdAt: string;
  modifiedAt: string;
}
