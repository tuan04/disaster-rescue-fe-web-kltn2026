import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaBirthdayCake,
  FaCheckCircle,
  FaEye,
  FaEyeSlash,
  FaIdCard,
  FaLock,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaShieldAlt,
  FaUser,
  FaUserPlus,
  FaUsers,
  FaVenusMars,
} from "react-icons/fa";

import { AdminButton } from "@/components/ui/admin/AdminUi";
import Modal from "@/components/ui/common/Modal";
import { createUserByAdmin, updateUserByAdmin } from "@/services/user";
import type {
  AccountRole,
  AdminUserRequest,
  SexEnum,
  UserListResponse,
  VerifiedStatus,
} from "@/types/user";

interface UserFormModalProps {
  open: boolean;
  user: UserListResponse | null;
  onClose: () => void;
  onSuccess?: () => void;
}

interface UserFormContentProps {
  user: UserListResponse | null;
  onClose: () => void;
  onSuccess?: () => void;
}

function UserFormContent({ user, onClose, onSuccess }: UserFormContentProps) {
  const isEdit = Boolean(user);

  // Form states - Basic Info
  const [phone, setPhone] = useState(user?.phone || "");
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [password, setPassword] = useState("11111111");
  const [showPassword, setShowPassword] = useState(false);
  const [sex, setSex] = useState<SexEnum>("MALE");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [birthDate, setBirthDate] = useState("");

  // Role & Status
  const [role, setRole] = useState<AccountRole>(() => {
    if (user?.currentRoleInTeam) {
      return user.currentRoleInTeam as AccountRole;
    }
    if (user?.role === "EMPLOYEE") {
      return "RESCUER";
    }
    return "CITIZEN";
  });
  const [isValidated, setIsValidated] = useState(user?.isValidated ?? true);
  const [isDeleted, setIsDeleted] = useState(user?.isDeleted ?? false);

  // Volunteer Profile (for RESCUER, LEADER, COORDINATOR, ADMIN)
  const [cccdNumber, setCccdNumber] = useState(user?.cccdNumber || "");
  const [description, setDescription] = useState(user?.description ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [verifiedStatus, setVerifiedStatus] = useState<VerifiedStatus>(
    user?.verifiedStatus || "VERIFIED"
  );

  const isEmployeeRole = role !== "CITIZEN";

  // Mutation for creating/updating
  const mutation = useMutation({
    mutationFn: async (payload: AdminUserRequest) => {
      if (isEdit && user) {
        return updateUserByAdmin(user.id, payload);
      }
      return createUserByAdmin(payload);
    },
    onSuccess: (res) => {
      toast.success(
        isEdit
          ? `Cập nhật người dùng "${res.fullName || res.phone}" thành công!`
          : `Tạo người dùng "${res.fullName || res.phone}" thành công!`
      );
      onSuccess?.();
      onClose();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        (isEdit
          ? "Có lỗi xảy ra khi cập nhật người dùng"
          : "Có lỗi xảy ra khi tạo người dùng");
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validations
    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      toast.error("Vui lòng nhập số điện thoại");
      return;
    }
    const phoneRegex = /^0[35789][0-9]{8}$/;
    if (!phoneRegex.test(cleanPhone)) {
      toast.error(
        "Số điện thoại không hợp lệ (Phải gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09)"
      );
      return;
    }

    const cleanFullName = fullName.trim();
    if (!cleanFullName) {
      toast.error("Vui lòng nhập họ và tên người dùng");
      return;
    }

    const cleanPassword = password.trim();
    if (!isEdit) {
      if (!cleanPassword) {
        toast.error("Vui lòng nhập mật khẩu cho tài khoản mới");
        return;
      }
      if (cleanPassword.length < 8 || cleanPassword.length > 50) {
        toast.error("Mật khẩu phải từ 8 đến 50 ký tự");
        return;
      }
    }

    if (birthDate) {
      const selected = new Date(birthDate);
      const today = new Date();
      if (selected >= today) {
        toast.error("Ngày sinh phải trong quá khứ");
        return;
      }
    }

    // CCCD validation if provided
    const cleanCccd = cccdNumber.trim();
    if (cleanCccd && !/^[0-9]{12}$/.test(cleanCccd)) {
      toast.error("Số CCCD phải gồm đúng 12 chữ số");
      return;
    }

    // Construct volunteerProfile (không cho phép tạo hay thay đổi đội cứu hộ qua form này)
    let volunteerProfilePayload = null;
    if (isEmployeeRole) {
      volunteerProfilePayload = {
        cccdNumber: cleanCccd || null,
        description: description.trim() || null,
        address: address.trim() || null,
        verifiedStatus,
      };
    }

    const payload: AdminUserRequest = {
      phone: cleanPhone,
      fullName: cleanFullName,
      password: isEdit ? undefined : cleanPassword,
      sex,
      avatarUrl: avatarUrl.trim() || null,
      birthDate: birthDate || null,
      role,
      deleted: isDeleted,
      validated: isValidated,
      volunteerProfile: volunteerProfilePayload,
    };

    mutation.mutate(payload);
  };

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 text-sm text-slate-700">
      {/* Read-only banner if editing */}
      {isEdit && user && (
        <div className="flex flex-wrap items-center justify-between rounded-lg border border-cyan-100 bg-cyan-50/70 p-3 text-xs text-cyan-900">
          <div>
            <span className="font-semibold">Mã người dùng: </span>
            <span className="font-mono text-cyan-800 select-all">{user.code || "Chưa có mã"}</span>
          </div>
          <div className="text-slate-500">
            Đăng ký: {new Date(user.createdAt).toLocaleDateString("vi-VN")}
          </div>
        </div>
      )}

      {/* SECTION 1: THÔNG TIN CƠ BẢN */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
        <div className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
          <FaUser className="text-cyan-700" size={14} />
          <span>Thông tin cá nhân cơ bản</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Họ và tên */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="VD: Nguyễn Văn A"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            />
          </div>

          {/* Số điện thoại */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Số điện thoại (10 chữ số) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <FaPhoneAlt
                size={12}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="tel"
                required
                placeholder="0912345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 font-mono text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              />
            </div>
          </div>

          {/* Mật khẩu (chỉ hiển thị khi tạo mới) */}
          {!isEdit && (
            <div className="sm:col-span-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-600">
                  Mật khẩu đăng nhập <span className="text-rose-500">*</span>
                </label>
              </div>

              <div className="relative">
                <FaLock
                  size={12}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={50}
                  placeholder="Tối thiểu 8 ký tự (VD: 11111111)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-10 font-mono text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                >
                  {showPassword ? <FaEyeSlash size={14} /> : <FaEye size={14} />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Mật khẩu tài khoản phải có độ dài từ 8 đến 50 ký tự.
              </p>
            </div>
          )}

          {/* Giới tính */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Giới tính <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <FaVenusMars
                size={12}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as SexEnum)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
                <option value="OTHER">Khác</option>
              </select>
            </div>
          </div>

          {/* Ngày sinh */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Ngày sinh
            </label>
            <div className="relative">
              <FaBirthdayCake
                size={12}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="date"
                max={todayStr}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              />
            </div>
          </div>

          {/* Avatar URL */}
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Đường dẫn ảnh đại diện
            </label>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-500 shadow-sm">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar Preview"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                ) : (
                  <span>{fullName ? fullName.slice(-1).toUpperCase() : "U"}</span>
                )}
              </div>
              <input
                type="url"
                maxLength={255}
                placeholder="https://example.com/avatar.jpg"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="h-9 flex-1 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: VAI TRÒ & TRẠNG THÁI */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
        <div className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
          <FaShieldAlt className="text-cyan-700" size={14} />
          <span>Phân quyền & Trạng thái hoạt động</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Vai trò */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Vai trò tài khoản <span className="text-rose-500">*</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AccountRole)}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-cyan-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            >
              <option value="CITIZEN">Người dân</option>
              <option value="RESCUER">Cứu hộ viên</option>
              <option value="LEADER">Đội trưởng cứu hộ</option>
              <option value="COORDINATOR">Điều phối viên</option>
              <option value="ADMIN">Quản trị viên</option>
            </select>
          </div>

          {/* Trạng thái xác thực OTP (validated) */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Kích hoạt OTP <span className="text-rose-500">*</span>
            </label>
            <select
              value={isValidated ? "true" : "false"}
              onChange={(e) => setIsValidated(e.target.value === "true")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            >
              <option value="true">Đã kích hoạt</option>
              <option value="false">Chưa kích hoạt</option>
            </select>
          </div>

          {/* Trạng thái khóa / xóa mềm (deleted) */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Trạng thái tài khoản <span className="text-rose-500">*</span>
            </label>
            <select
              value={isDeleted ? "true" : "false"}
              onChange={(e) => setIsDeleted(e.target.value === "true")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            >
              <option value="false">Bình thường</option>
              <option value="true">Đã khóa</option>
            </select>
          </div>
        </div>

        {/* Role info alert */}
        <div className="mt-3 rounded-md border border-slate-200 bg-white p-2.5 text-xs text-slate-600">
          {role === "CITIZEN" ? (
            <span className="text-slate-600">
              Tài khoản <strong>Người dân</strong> có quyền báo cứu hộ SOS và theo dõi thông tin cứu trợ. Không yêu cầu thông tin hồ sơ cứu hộ.
            </span>
          ) : (
            <span className="text-cyan-800">
              Vai trò <strong>{role}</strong> là nhân sự nghiệp vụ cứu hộ. Hệ thống yêu cầu cung cấp hồ sơ cứu trợ (CCCD, trạng thái phê duyệt) bên dưới.
            </span>
          )}
        </div>
      </div>

      {/* SECTION 3: HỒ SƠ TÌNH NGUYỆN VIÊN / CỨU HỘ VIÊN */}
      {isEmployeeRole && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-amber-900">
              <FaIdCard className="text-amber-700" size={14} />
              <span>Hồ sơ cứu hộ viên / Nhân sự nghiệp vụ</span>
            </div>
            <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              Bắt buộc cho vai trò {role}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Số CCCD */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Số CCCD (12 chữ số)
              </label>
              <div className="relative">
                <FaIdCard
                  size={12}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  maxLength={12}
                  placeholder="VD: 001201012345"
                  value={cccdNumber}
                  onChange={(e) => setCccdNumber(e.target.value.replace(/\D/g, ""))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 font-mono text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>
            </div>

            {/* Trạng thái duyệt CCCD */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái duyệt hồ sơ <span className="text-rose-500">*</span>
              </label>
              <select
                value={verifiedStatus}
                onChange={(e) => setVerifiedStatus(e.target.value as VerifiedStatus)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="VERIFIED">Đã xác minh</option>
                <option value="PENDING">Chờ xác minh</option>
                <option value="REJECTED">Từ chối</option>
              </select>
            </div>

            {/* Đội cứu hộ (Chỉ hiển thị thông tin nếu đã thuộc đội, không cho tạo hoặc sửa tại đây) */}
            {isEdit && user?.teamName && (
              <div className="sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold text-slate-600">
                  Đội cứu hộ trực thuộc
                </span>
                <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
                  <FaUsers size={14} className="text-cyan-700" />
                  <span className="font-semibold text-slate-800">{user.teamName}</span>
                  {user.teamId && (
                    <span className="font-mono text-xs text-slate-400">({user.teamId})</span>
                  )}
                  <span className="ml-auto text-[11px] text-slate-400 italic">
                    (Phân đội được quản lý bởi chức năng Điều phối / Đội cứu hộ)
                  </span>
                </div>
              </div>
            )}

            {/* Địa chỉ */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Địa chỉ thường trú / Nơi ở hiện tại
              </label>
              <div className="relative">
                <FaMapMarkerAlt
                  size={12}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  maxLength={1000}
                  placeholder="VD: 123 Đường Trần Phú, Phường 4, Quận 5, TP.HCM"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>
            </div>

            {/* Mô tả / Kinh nghiệm */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Ghi chú chuyên môn / Kỹ năng cứu nạn
              </label>
              <textarea
                rows={2}
                maxLength={2000}
                placeholder="Kỹ năng bơi lội, sơ cấp cứu, lái ca-nô, bằng lái xe tải..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* FOOTER ACTIONS */}
      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
        <AdminButton
          type="button"
          variant="outline"
          size="md"
          disabled={mutation.isPending}
          onClick={onClose}
        >
          Hủy
        </AdminButton>

        <AdminButton
          type="submit"
          variant="primary"
          size="md"
          disabled={mutation.isPending}
          icon={
            mutation.isPending ? (
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : isEdit ? (
              <FaCheckCircle size={14} />
            ) : (
              <FaUserPlus size={14} />
            )
          }
        >
          {mutation.isPending
            ? isEdit
              ? "Đang lưu..."
              : "Đang tạo..."
            : isEdit
            ? "Lưu thay đổi"
            : "Tạo người dùng"}
        </AdminButton>
      </div>
    </form>
  );
}

export default function UserFormModal({
  open,
  user,
  onClose,
  onSuccess,
}: UserFormModalProps) {
  if (!open) return null;

  return (
    <Modal
      open={open}
      title={user ? `Cập nhật người dùng: ${user.fullName || user.phone}` : "Thêm người dùng mới"}
      size="2xl"
      onClose={onClose}
    >
      <UserFormContent
        key={user?.id ?? "create-new-user"}
        user={user}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Modal>
  );
}
