import { useState } from "react";
import {
  FaCheckCircle,
  FaCopy,
  FaEdit,
  FaIdCard,
  FaPhoneAlt,
  FaShieldAlt,
  FaUsers,
  FaCalendarAlt,
} from "react-icons/fa";
import toast from "react-hot-toast";

import { AdminButton, StatusTag } from "@/components/ui/admin/AdminUi";
import Modal from "@/components/ui/common/Modal";
import { formatDateTime } from "@/helpers/dateHelper";
import { upgradeToRescuerAccept } from "@/services/user";
import type { RoleInTeam, UserListResponse, VerifiedStatus } from "@/types/user";

interface UserDetailModalProps {
  open: boolean;
  user: UserListResponse | null;
  onClose: () => void;
  onSuccess?: () => void;
  onEdit?: (user: UserListResponse) => void;
}

export const getRoleMeta = (
  roleInTeam?: RoleInTeam | null,
  systemRole?: string
): { label: string; tone: "info" | "primary" | "success" | "volcano" | "default" } => {
  if (roleInTeam === "COORDINATOR") {
    return { label: "Điều phối viên", tone: "info" };
  }
  if (roleInTeam === "LEADER") {
    return { label: "Đội trưởng", tone: "primary" };
  }
  if (roleInTeam === "RESCUER") {
    return { label: "Cứu hộ viên", tone: "success" };
  }
  if (roleInTeam === "ADMIN") {
    return { label: "Quản trị viên", tone: "volcano" };
  }
  if (systemRole === "EMPLOYEE") {
    return { label: "Nhân viên cứu hộ", tone: "primary" };
  }
  return { label: "Người dân", tone: "default" };
};

export const getVerifiedStatusMeta = (
  status?: VerifiedStatus | null
): { label: string; tone: "success" | "warning" | "danger" | "default" } => {
  if (status === "VERIFIED") {
    return { label: "Đã xác minh", tone: "success" };
  }
  if (status === "PENDING") {
    return { label: "Chờ xác minh", tone: "warning" };
  }
  if (status === "REJECTED") {
    return { label: "Từ chối", tone: "danger" };
  }
  return { label: "Chưa gửi hồ sơ", tone: "default" };
};

export default function UserDetailModal({
  open,
  user,
  onClose,
  onSuccess,
  onEdit,
}: UserDetailModalProps) {
  const [approving, setApproving] = useState(false);

  if (!user) return null;

  const roleMeta = getRoleMeta(user.currentRoleInTeam, user.role);
  const verifiedMeta = getVerifiedStatusMeta(user.verifiedStatus);

  const handleCopyId = () => {
    if (!user.code) return;
    navigator.clipboard.writeText(user.code);
    toast.success("Đã sao chép mã người dùng!");
  };

  const handleApproveRescuer = async () => {
    try {
      setApproving(true);
      await upgradeToRescuerAccept(user.id);
      toast.success("Duyệt yêu cầu nâng cấp cứu hộ viên thành công!");
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Có lỗi xảy ra khi duyệt yêu cầu cứu hộ viên!";
      toast.error(msg);
    } finally {
      setApproving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Chi tiết thông tin người dùng"
      size="lg"
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        {/* Header Avatar & Summary */}
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-cyan-700 text-xl font-bold text-white shadow-sm">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>
                {user.fullName
                  ? user.fullName
                      .split(" ")
                      .slice(-2)
                      .map((w) => w[0])
                      .join("")
                      .toUpperCase()
                  : "U"}
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-bold text-slate-900">
                {user.fullName || "Chưa đặt tên"}
              </h3>
              <StatusTag tone={roleMeta.tone}>{roleMeta.label}</StatusTag>
              <StatusTag tone={verifiedMeta.tone}>{verifiedMeta.label}</StatusTag>
            </div>

            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">Mã người dùng: {user.code || "Chưa có mã"}</span>
              <button
                type="button"
                onClick={handleCopyId}
                className="text-slate-400 hover:text-slate-600"
                title="Sao chép mã người dùng"
                disabled={!user.code}
              >
                <FaCopy size={12} />
              </button>
            </div>
          </div>
        </div>

        {/* Detailed Information Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Số điện thoại */}
          <div className="rounded-lg border border-slate-100 bg-white p-3.5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Số điện thoại
            </span>
            <div className="mt-1 flex items-center gap-2">
              <FaPhoneAlt size={13} className="text-cyan-600" />
              <a
                href={`tel:${user.phone}`}
                className="font-mono text-sm font-semibold text-slate-800 hover:text-cyan-700 hover:underline"
              >
                {user.phone || "-"}
              </a>
            </div>
          </div>

          {/* Số CCCD */}
          <div className="rounded-lg border border-slate-100 bg-white p-3.5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Số CCCD / Định danh
            </span>
            <div className="mt-1 flex items-center gap-2">
              <FaIdCard size={15} className="text-amber-600" />
              <span className="font-mono text-sm font-medium text-slate-800">
                {user.cccdNumber || "Chưa cập nhật"}
              </span>
            </div>
          </div>

          {/* Vai trò hệ thống */}
          <div className="rounded-lg border border-slate-100 bg-white p-3.5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Phân quyền hệ thống
            </span>
            <div className="mt-1 flex items-center gap-2">
              <FaShieldAlt size={14} className="text-blue-600" />
              <span className="text-sm font-medium text-slate-800">
                {user.role === "EMPLOYEE" ? "Nhân viên" : "Người dân"}
              </span>
            </div>
          </div>

          {/* Đội cứu hộ */}
          <div className="rounded-lg border border-slate-100 bg-white p-3.5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Đội cứu hộ tham gia
            </span>
            <div className="mt-1 flex items-center gap-2">
              <FaUsers size={14} className="text-emerald-600" />
              <span className="text-sm font-medium text-slate-800">
                {user.teamName ? (
                  <span>
                    {user.teamName}{" "}
                    {user.currentRoleInTeam && (
                      <span className="text-xs font-normal text-slate-500">
                        ({roleMeta.label})
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-slate-400">Chưa thuộc đội nào</span>
                )}
              </span>
            </div>
          </div>

          {/* Trạng thái tài khoản */}
          <div className="rounded-lg border border-slate-100 bg-white p-3.5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Trạng thái tài khoản
            </span>
            <div className="mt-1.5 flex items-center gap-2">
              {user.isDeleted ? (
                <StatusTag tone="danger">Đã vô hiệu hóa / Xóa</StatusTag>
              ) : user.isValidated ? (
                <StatusTag tone="success">Đã xác thực OTP / Hoạt động</StatusTag>
              ) : (
                <StatusTag tone="warning">Chưa kích hoạt OTP</StatusTag>
              )}
            </div>
          </div>

          {/* Ngày đăng ký */}
          <div className="rounded-lg border border-slate-100 bg-white p-3.5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Ngày đăng ký tài khoản
            </span>
            <div className="mt-1 flex items-center gap-2">
              <FaCalendarAlt size={13} className="text-slate-400" />
              <span className="text-sm font-medium text-slate-800">
                {formatDateTime(user.createdAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            {user.verifiedStatus === "PENDING" && (
              <AdminButton
                variant="primary"
                size="sm"
                icon={<FaCheckCircle size={13} />}
                disabled={approving}
                onClick={handleApproveRescuer}
              >
                {approving ? "Đang phê duyệt..." : "Duyệt làm Cứu hộ viên"}
              </AdminButton>
            )}
            {onEdit && (
              <AdminButton
                variant="outline"
                size="sm"
                icon={<FaEdit size={13} className="text-amber-600" />}
                onClick={() => {
                  onClose();
                  onEdit(user);
                }}
              >
                Chỉnh sửa
              </AdminButton>
            )}
          </div>

          <AdminButton variant="outline" size="sm" onClick={onClose}>
            Đóng
          </AdminButton>
        </div>
      </div>
    </Modal>
  );
}
