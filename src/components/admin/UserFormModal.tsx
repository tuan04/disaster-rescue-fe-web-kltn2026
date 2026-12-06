import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FaBirthdayCake,
  FaCheckCircle,
  FaCloudUploadAlt,
  FaEye,
  FaEyeSlash,
  FaIdCard,
  FaLock,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaShieldAlt,
  FaTrash,
  FaUser,
  FaUserPlus,
  FaVenusMars,
} from "react-icons/fa";

import AppImage from "@/components/ui/common/AppImage";
import Button from "@/components/ui/common/Button";
import Modal from "@/components/ui/common/Modal";
import FormField from "@/components/ui/common/FormField";
import Tag from "@/components/ui/common/Tag";
import { formatDateTime } from "@/helpers/dateHelper";
import {
  createUserByAdmin,
  updateUserByAdmin,
  uploadUserAvatar,
} from "@/services/user";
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
  const queryClient = useQueryClient();
  const isEdit = Boolean(user);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states - Basic Info
  const [phone, setPhone] = useState(user?.phone || "");
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [password, setPassword] = useState("11111111");
  const [showPassword, setShowPassword] = useState(false);
  const [sex, setSex] = useState<SexEnum>("MALE");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user?.avatarUrl || null
  );
  const [birthDate, setBirthDate] = useState("");

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Chỉ hỗ trợ ảnh định dạng JPG hoặc PNG");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Kích thước ảnh đại diện tối đa 5 MB");
      e.target.value = "";
      return;
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    setAvatarUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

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
      let finalAvatarUrl = payload.avatarUrl;
      if (avatarFile) {
        finalAvatarUrl = await uploadUserAvatar(avatarFile, user?.id);
      }
      const nextPayload: AdminUserRequest = {
        ...payload,
        avatarUrl: finalAvatarUrl,
      };

      if (isEdit && user) {
        return updateUserByAdmin(user.id, nextPayload);
      }
      return createUserByAdmin(nextPayload);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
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
      {/* SECTION 1: THÔNG TIN CƠ BẢN (phẳng, không khung bao bọc) */}
      <div>
        <div className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
          <FaUser className="text-cyan-700" size={14} />
          <span>Thông tin cá nhân cơ bản</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {isEdit && user && (
            <>
              <FormField
                label="Mã người dùng"
                labelClassName="text-xs font-semibold text-slate-600"
                fieldSize="sm"
                type="text"
                value={user.code || "Chưa có mã"}
                disabled
              />

              <FormField
                label="Ngày đăng ký"
                labelClassName="text-xs font-semibold text-slate-600"
                fieldSize="sm"
                type="text"
                value={formatDateTime(user.createdAt)}
                disabled
              />
            </>
          )}

          {/* Họ và tên */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <FormField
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
          <FormField
            label={
              <>
                Số điện thoại (10 chữ số) <span className="text-rose-500">*</span>
              </>
            }
            labelClassName="text-xs font-semibold text-slate-600"
            fieldSize="sm"
            icon={<FaPhoneAlt size={12} />}
            type="tel"
            required
            placeholder="0912345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
          />

          {/* Mật khẩu (chỉ hiển thị khi tạo mới) */}
          {!isEdit && (
            <FormField
              containerClassName="sm:col-span-2"
              label={
                <>
                  Mật khẩu đăng nhập <span className="text-rose-500">*</span>
                </>
              }
              labelClassName="text-xs font-semibold text-slate-600"
              hint="Mật khẩu tài khoản phải có độ dài từ 8 đến 50 ký tự."
              fieldSize="sm"
              icon={<FaLock size={12} />}
              rightSlot={
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <FaEyeSlash size={14} /> : <FaEye size={14} />}
                </Button>
              }
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              maxLength={50}
              placeholder="Tối thiểu 8 ký tự (VD: 11111111)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            />
          )}

          {/* Giới tính */}
          <FormField
            as="select"
            label={
              <>
                Giới tính <span className="text-rose-500">*</span>
              </>
            }
            labelClassName="text-xs font-semibold text-slate-600"
            fieldSize="sm"
            icon={<FaVenusMars size={12} />}
            value={sex}
            onChange={(e) => setSex(e.target.value as SexEnum)}
            className="text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
          >
            <option value="MALE">Nam</option>
            <option value="FEMALE">Nữ</option>
            <option value="OTHER">Khác</option>
          </FormField>

          {/* Ngày sinh */}
          <FormField
            label="Ngày sinh"
            labelClassName="text-xs font-semibold text-slate-600"
            fieldSize="sm"
            icon={<FaBirthdayCake size={12} />}
            type="date"
            max={todayStr}
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
          />

          {/* Ảnh đại diện: chọn từ máy hoặc nhập URL */}
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Ảnh đại diện
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative h-14 w-14 shrink-0">
                <AppImage
                  src={avatarPreview}
                  alt={fullName || "Ảnh đại diện"}
                  name={fullName}
                  variant="avatar"
                  size="custom"
                  className="h-14 w-14 text-sm shadow-sm"
                />
                {avatarPreview && (
                  <Button
                    variant="unstyled"
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow hover:bg-rose-700"
                    title="Xóa ảnh đại diện"
                    aria-label="Xóa ảnh đại diện"
                  >
                    <FaTrash size={9} />
                  </Button>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50">
                    <FaCloudUploadAlt className="text-cyan-700" size={14} />
                    <span>
                      {avatarFile ? "Đổi ảnh khác" : "Chọn ảnh từ máy"}
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-slate-500">
                    {avatarFile
                      ? avatarFile.name
                      : "Hỗ trợ JPG, PNG (tối đa 5 MB)"}
                  </span>
                </div>

                <FormField
                  fieldSize="sm"
                  type="url"
                  maxLength={255}
                  placeholder="Hoặc dán đường dẫn ảnh trực tiếp (https://...)"
                  value={avatarUrl}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    setAvatarUrl(nextUrl);
                    if (avatarFile) {
                      setAvatarFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }
                    setAvatarPreview(nextUrl.trim() || null);
                  }}
                  className="text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: VAI TRÒ & TRẠNG THÁI (phẳng, chỉ dùng đường kẻ phân tách) */}
      <div className="border-t border-slate-100 pt-4">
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
            <FormField as="select"
              value={role}
              onChange={(e) => setRole(e.target.value as AccountRole)}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-cyan-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            >
              <option value="CITIZEN">Người dân</option>
              <option value="RESCUER">Cứu hộ viên</option>
              <option value="LEADER">Đội trưởng cứu hộ</option>
              <option value="COORDINATOR">Điều phối viên</option>
              <option value="ADMIN">Quản trị viên</option>
            </FormField>
          </div>

          {/* Trạng thái xác thực OTP (validated) */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Kích hoạt OTP <span className="text-rose-500">*</span>
            </label>
            <FormField as="select"
              value={isValidated ? "true" : "false"}
              onChange={(e) => setIsValidated(e.target.value === "true")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            >
              <option value="true">Đã kích hoạt</option>
              <option value="false">Chưa kích hoạt</option>
            </FormField>
          </div>

          {/* Trạng thái khóa / xóa mềm (deleted) */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Trạng thái tài khoản <span className="text-rose-500">*</span>
            </label>
            <FormField as="select"
              value={isDeleted ? "true" : "false"}
              onChange={(e) => setIsDeleted(e.target.value === "true")}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            >
              <option value="false">Bình thường</option>
              <option value="true">Đã khóa</option>
            </FormField>
          </div>
        </div>

        {/* Role info note */}
        <p className="mt-2.5 text-xs text-slate-500">
          {role === "CITIZEN" ? (
            <span>
              Tài khoản <strong>Người dân</strong> có quyền báo cứu hộ SOS và theo dõi thông tin cứu trợ. Không yêu cầu thông tin hồ sơ cứu hộ.
            </span>
          ) : (
            <span>
              Vai trò <strong>{role}</strong> là nhân sự nghiệp vụ cứu hộ. Hệ thống yêu cầu cung cấp hồ sơ cứu trợ (CCCD, trạng thái phê duyệt) bên dưới.
            </span>
          )}
        </p>
      </div>

      {/* SECTION 3: HỒ SƠ TÌNH NGUYỆN VIÊN / CỨU HỘ VIÊN (phẳng) */}
      {isEmployeeRole && (
        <div className="border-t border-slate-100 pt-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <FaIdCard className="text-amber-700" size={14} />
              <span>Hồ sơ cứu hộ viên / Nhân sự nghiệp vụ</span>
            </div>
            <Tag tone="warning">Bắt buộc cho vai trò {role}</Tag>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Số CCCD */}
            <FormField
              label="Số CCCD (12 chữ số)"
              labelClassName="text-xs font-semibold text-slate-600"
              fieldSize="sm"
              icon={<FaIdCard size={12} />}
              type="text"
              maxLength={12}
              placeholder="VD: 001201012345"
              value={cccdNumber}
              onChange={(e) => setCccdNumber(e.target.value.replace(/\D/g, ""))}
              className="text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            />

            {/* Trạng thái duyệt CCCD */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Trạng thái duyệt hồ sơ <span className="text-rose-500">*</span>
              </label>
              <FormField as="select"
                value={verifiedStatus}
                onChange={(e) => setVerifiedStatus(e.target.value as VerifiedStatus)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
              >
                <option value="VERIFIED">Đã xác minh</option>
                <option value="PENDING">Chờ xác minh</option>
                <option value="REJECTED">Từ chối</option>
              </FormField>
            </div>

            {/* Đội cứu hộ (disabled FormField — không cho sửa tại đây) */}
            {isEdit && user?.teamName && (
              <FormField
                containerClassName="sm:col-span-2"
                label="Đội cứu hộ trực thuộc"
                labelClassName="text-xs font-semibold text-slate-600"
                hint="Phân đội được quản lý tại chức năng Điều phối / Quản lý đội cứu hộ."
                fieldSize="sm"
                type="text"
                value={
                  user.teamId
                    ? `${user.teamName} (${user.teamId})`
                    : user.teamName
                }
                disabled
              />
            )}

            {/* Địa chỉ */}
            <FormField
              containerClassName="sm:col-span-2"
              label="Địa chỉ thường trú / Nơi ở hiện tại"
              labelClassName="text-xs font-semibold text-slate-600"
              fieldSize="sm"
              icon={<FaMapMarkerAlt size={12} />}
              type="text"
              maxLength={1000}
              placeholder="VD: 123 Đường Trần Phú, Phường 4, Quận 5, TP.HCM"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="text-slate-800 focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600"
            />

            {/* Mô tả / Kinh nghiệm */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Ghi chú chuyên môn / Kỹ năng cứu nạn
              </label>
              <FormField as="textarea"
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
        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={mutation.isPending}
          onClick={onClose}
        >
          Hủy
        </Button>

        <Button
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
        </Button>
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
