import { useState } from "react";
import { FaCheckCircle, FaCopy, FaEdit } from "react-icons/fa";
import toast from "react-hot-toast";

import AppImage from "@/components/ui/common/AppImage";
import Tag from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import DetailList, { DetailItem } from "@/components/ui/common/DetailList";
import { formatDateTime } from "@/helpers/dateHelper";
import { upgradeToRescuerAccept } from "@/services/user";
import type { RoleInTeam, UserListResponse, VerifiedStatus } from "@/types/user";
import Button from "@/components/ui/common/Button";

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
        {/* Header Avatar & Quick Badges */}
        <div className="flex items-center gap-3">
          <AppImage
            src={user.avatarUrl}
            alt={user.fullName}
            name={user.fullName}
            variant="avatar"
            size="lg"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Tag tone={roleMeta.tone}>{roleMeta.label}</Tag>
            <Tag tone={verifiedMeta.tone}>{verifiedMeta.label}</Tag>
          </div>
        </div>

        {/* Detailed Information Grid */}
        <DetailList columns={2} divided>
          <DetailItem label="Mã người dùng" emptyText="Chưa có mã">
            {user.code ? (
              <div className="flex items-center gap-1.5">
                <span className="select-all">{user.code}</span>
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={handleCopyId}
                  className="text-slate-400 hover:text-slate-600"
                  title="Sao chép mã người dùng"
                >
                  <FaCopy size={11} />
                </Button>
              </div>
            ) : null}
          </DetailItem>

          <DetailItem
            label="Họ và tên"
            value={user.fullName}
            emptyText="Chưa đặt tên"
          />

          <DetailItem label="Số điện thoại">
            {user.phone ? (
              <a
                href={`tel:${user.phone}`}
                className="text-cyan-700 hover:underline"
              >
                {user.phone}
              </a>
            ) : null}
          </DetailItem>

          <DetailItem
            label="Số CCCD / Định danh"
            value={user.cccdNumber}
            emptyText="Chưa cập nhật"
          />

          <DetailItem
            label="Phân quyền hệ thống"
            value={user.role === "EMPLOYEE" ? "Nhân viên" : "Người dân"}
          />

          <DetailItem
            label="Đội cứu hộ tham gia"
            emptyText="Chưa thuộc đội nào"
          >
            {user.teamName ? (
              <span>
                {user.teamName}
                {user.currentRoleInTeam ? (
                  <span className="text-slate-500"> ({roleMeta.label})</span>
                ) : null}
              </span>
            ) : null}
          </DetailItem>

          <DetailItem label="Trạng thái tài khoản">
            {user.isDeleted ? (
              <Tag tone="danger">Đã vô hiệu hóa / Xóa</Tag>
            ) : user.isValidated ? (
              <Tag tone="success">Đã xác thực OTP / Hoạt động</Tag>
            ) : (
              <Tag tone="warning">Chưa kích hoạt OTP</Tag>
            )}
          </DetailItem>

          <DetailItem
            label="Ngày đăng ký tài khoản"
            value={formatDateTime(user.createdAt)}
          />
        </DetailList>

        {/* Modal Actions */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            {user.verifiedStatus === "PENDING" && (
              <Button
                variant="primary"
                size="sm"
                icon={<FaCheckCircle size={13} />}
                disabled={approving}
                onClick={handleApproveRescuer}
              >
                {approving ? "Đang phê duyệt..." : "Duyệt làm Cứu hộ viên"}
              </Button>
            )}
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                icon={<FaEdit size={13} className="text-amber-600" />}
                onClick={() => {
                  onClose();
                  onEdit(user);
                }}
              >
                Chỉnh sửa
              </Button>
            )}
          </div>

          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
}
