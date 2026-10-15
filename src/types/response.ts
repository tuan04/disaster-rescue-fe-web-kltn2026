export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    timestamp: string;
}

export interface ErrorResponse {
    success: boolean;
    code: string;
    message: string;
    details?: Record<string, string>;
    timestamp: string;
}
export interface PageResponse<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    isLast: boolean;
}
