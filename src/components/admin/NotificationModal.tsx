import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaBell,
  FaCheckDouble,
  FaClock,
  FaRedo,
  FaTrash,
} from "react-icons/fa";

import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import Tag from "@/components/ui/common/Tag";
import { formatDateTime } from "@/helpers/dateHelper";
import {
  deleteAllNotifications,
  deleteNotification,
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/services/notification";
import type { NotificationResponse } from "@/types/notification";

interface NotificationModalProps {
  open: boolean;
  onClose: () => void;
}

export default function NotificationModal({
  open,
  onClose,
}: NotificationModalProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const size = 10;

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["notifications", page, size],
    queryFn: () => getNotifications(page, size),
    enabled: open,
  });

  const items = data?.content ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const totalElements = data?.totalElements ?? 0;
  const unreadCount = items.filter((item) => !item.isRead).length;

  const invalidateNotifications = () => {
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const markReadMutation = useMutation({
    mutationFn: (id: string) => markNotificationAsRead(id),
    onSuccess: invalidateNotifications,
    onError: (err: Error) => {
      toast.error(err.message || "Không thể đánh dấu đã đọc");
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => {
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc");
      invalidateNotifications();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể đánh dấu tất cả đã đọc");
    },
  });

  const deleteOneMutation = useMutation({
    mutationFn: (id: string) => deleteNotification(id),
    onSuccess: invalidateNotifications,
    onError: (err: Error) => {
      toast.error(err.message || "Không thể xóa thông báo");
    },
  });

  const deleteAllMutation = useMutation({
    mutationFn: deleteAllNotifications,
    onSuccess: () => {
      setPage(0);
      toast.success("Đã xóa tất cả thông báo");
      invalidateNotifications();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Không thể xóa tất cả thông báo");
    },
  });

  const handleItemClick = (item: NotificationResponse) => {
    if (!item.isRead && !markReadMutation.isPending) {
      markReadMutation.mutate(item.id);
    }
  };

  const handleDeleteAll = () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ thông báo không?")) {
      deleteAllMutation.mutate();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Thông báo"
    >
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Tổng cộng: <strong>{totalElements}</strong> thông báo</span>
            {unreadCount > 0 && (
              <Tag tone="info">{unreadCount} chưa đọc (trang này)</Tag>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {items.length > 0 && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<FaCheckDouble size={11} />}
                  onClick={() => markAllReadMutation.mutate()}
                  disabled={markAllReadMutation.isPending}
                >
                  Đọc tất cả
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-danger hover:bg-red-50"
                  icon={<FaTrash size={11} />}
                  onClick={handleDeleteAll}
                  disabled={deleteAllMutation.isPending}
                >
                  Xóa tất cả
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">
            <FaRedo className="mr-2 animate-spin text-cyan-700" />
            Đang tải danh sách thông báo...
          </div>
        ) : isError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
            Không thể tải danh sách thông báo.{" "}
            <Button
              type="button"
              variant="unstyled"
              className="font-semibold underline"
              onClick={() => void refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-center text-slate-400">
            <FaBell size={28} className="mb-2 text-slate-300" />
            <p className="text-sm font-medium text-slate-600">Chưa có thông báo nào</p>
            <p className="mt-0.5 text-xs text-slate-400">
              Các thông báo mới về cứu hộ và điều phối sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
            {items.map((item) => {
              return (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`group relative px-3 py-3 transition-colors ${
                    item.isRead
                      ? "bg-white hover:bg-slate-50"
                      : "cursor-pointer bg-cyan-50/60 hover:bg-cyan-50"
                  }`}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-1.5 top-1.5 h-7 w-7 text-slate-400 opacity-70 hover:bg-red-50 hover:text-rose-600 group-hover:opacity-100"
                    icon={<FaTrash size={11} />}
                    title="Xóa thông báo"
                    aria-label="Xóa thông báo"
                    disabled={deleteOneMutation.isPending}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteOneMutation.mutate(item.id);
                    }}
                  />

                  <div className="min-w-0 space-y-1 pr-7">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-cyan-600"
                          title="Chưa đọc"
                        />
                      )}
                      <span
                        className={`text-sm ${
                          item.isRead
                            ? "font-medium text-slate-800"
                            : "font-semibold text-slate-900"
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>

                    <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600">
                      {item.content}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <FaClock size={10} />
                      <span>{formatDateTime(item.createdAt)}</span>
                      {!item.isRead && (
                        <span className="ml-2 text-cyan-700">
                          · Bấm để đánh dấu đã đọc
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page === 0 || isFetching}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Trước
            </Button>
            <span>
              Trang {page + 1} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={Boolean(data?.last) || page + 1 >= totalPages || isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Sau
            </Button>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
}
