import { del, get, patch, post } from "@/services/axiosClient";
import type { ApiResponse, PageResponse } from "@/types/response";
import type { ItemFilterParams, ItemResponse } from "@/types/item";

export const getItems = async (
  filterParams: ItemFilterParams = {}
): Promise<PageResponse<ItemResponse>> => {
  const params: Record<string, any> = {
    page: filterParams.page ?? 0,
    size: filterParams.size ?? 20,
  };

  if (filterParams.keyword?.trim()) {
    params.keyword = filterParams.keyword.trim();
  }

  const response = await get<ApiResponse<PageResponse<ItemResponse>>>(
    "/v1/items",
    { params }
  );

  if (response?.data?.content) {
    return response.data;
  }

  return {
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    isLast: true,
  };
};

export const getItemById = async (id: string): Promise<ItemResponse> => {
  const response = await get<ApiResponse<ItemResponse>>(`/v1/items/${id}`);
  return response.data;
};

export const createItem = async (formData: FormData): Promise<ItemResponse> => {
  const response = await post<ApiResponse<ItemResponse>>("/v1/items", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const updateItem = async (
  id: string,
  formData: FormData
): Promise<ItemResponse> => {
  const response = await patch<ApiResponse<ItemResponse>>(
    `/v1/items/${id}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};

export const deleteItem = async (id: string): Promise<void> => {
  await del<ApiResponse<void>>(`/v1/items/${id}`);
};

