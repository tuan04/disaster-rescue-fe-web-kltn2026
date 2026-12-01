import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FaCamera,
  FaChevronLeft,
  FaCloudUploadAlt,
  FaCopy,
  FaPencilAlt,
  FaRedo,
} from "react-icons/fa";
import toast from "react-hot-toast";

import AppImage from "@/components/ui/common/AppImage";
import Button from "@/components/ui/common/Button";
import DetailList, { DetailItem } from "@/components/ui/common/DetailList";
import FormField from "@/components/ui/common/FormField";
import Modal from "@/components/ui/common/Modal";
import Tag from "@/components/ui/common/Tag";
import {
  getRoleMeta,
  getVerifiedStatusMeta,
} from "@/components/admin/UserDetailModal";
import { formatDateOnly } from "@/helpers/dateHelper";
import { updateMyProfile } from "@/services/user";
import type { SexEnum, UserProfileResponse } from "@/types/user";

interface AccountProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile?: UserProfileResponse | null;
  fallbackName?: string | null;
  fallbackPhone?: string | null;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const sexLabels: Record<SexEnum, string> = {
  MALE: "Nam",
  FEMALE: "Nữ",
  OTHER: "Khác",
};

const sexOptions: { value: SexEnum; label: string }[] = [
  { value: "MALE", label: "Nam" },
  { value: "FEMALE", label: "Nữ" },
  { value: "OTHER", label: "Khác" },
];

export default function AccountProfileModal({
  open,
  onClose,
  profile,
  fallbackName,
  fallbackPhone,
  isLoading = false,
  isError = false,
  onRetry,
}: AccountProfileModalProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<"view" | "edit">("view");
  const [fullName, setFullName] = useState("");
  const [sex, setSex] = useState<SexEnum>("MALE");
  const [birthDate, setBirthDate] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const displayName =
    profile?.fullName?.trim() || fallbackName?.trim() || "Chưa cập nhật họ tên";
  const displayPhone = profile?.phone || fallbackPhone || "";

  const volunteer = profile?.volunteerProfile;
  const roleMeta = getRoleMeta(
    volunteer?.currentRoleInTeam,
    profile?.role || undefined
  );
  const verifiedMeta = volunteer?.verifiedStatus
    ? getVerifiedStatusMeta(volunteer.verifiedStatus)
    : null;

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const syncFormFromProfile = () => {
    setFullName(profile?.fullName?.trim() || fallbackName?.trim() || "");
    setSex(profile?.sex || "MALE");
    setBirthDate(profile?.birthDate ? profile.birthDate.slice(0, 10) : "");
    setAvatarFile(null);
    setAvatarPreview(profile?.avatarUrl || null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleOpenEdit = () => {
    syncFormFromProfile();
    setMode("edit");
  };

  const handleBackToView = () => {
    setMode("view");
    setAvatarFile(null);
    setAvatarPreview(profile?.avatarUrl || null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    setMode("view");
    setAvatarFile(null);
    setAvatarPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onClose();
  };

  const handleCopyCode = () => {
    if (!profile?.code) return;
    navigator.clipboard.writeText(profile.code);
    toast.success("Đã sao chép mã người dùng!");
  };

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

    if (mode === "view") {
      setFullName(profile?.fullName?.trim() || fallbackName?.trim() || "");
      setSex(profile?.sex || "MALE");
      setBirthDate(profile?.birthDate ? profile.birthDate.slice(0, 10) : "");
      setMode("edit");
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const updateMutation = useMutation({
    mutationFn: updateMyProfile,
    onSuccess: (updatedProfile) => {
      queryClient.setQueryData(["my-profile"], updatedProfile);
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Cập nhật thông tin tài khoản thành công!");
      setAvatarFile(null);
      setAvatarPreview(updatedProfile.avatarUrl || null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setMode("view");
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        (err instanceof Error ? err.message : null) ||
        "Có lỗi xảy ra khi cập nhật thông tin tài khoản";
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = fullName.trim();
    if (!cleanName) {
      toast.error("Họ và tên không được để trống");
      return;
    }

    if (birthDate) {
      const selected = new Date(birthDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selected >= today) {
        toast.error("Ngày sinh phải trước ngày hiện tại");
        return;
      }
    }

    updateMutation.mutate({
      fullName: cleanName,
      sex,
      birthDate: birthDate || undefined,
      avatar: avatarFile,
    });
  };

  const yesterdayStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split("T")[0];
  })();

  const isEditMode = mode === "edit";

  return (
    <Modal
      open={open}
      title={isEditMode ? "Cập nhật thông tin cá nhân" : "Thông tin tài khoản"}
      headerLeft={
        isEditMode ? (
          <Button
            type="button"
            variant="unstyled"
            onClick={handleBackToView}
            className="-ml-1.5 flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Quay lại thông tin tài khoản"
            title="Quay lại"
          >
            <FaChevronLeft size={14} />
          </Button>
        ) : undefined
      }
      size="md"
      onClose={handleClose}
    >
      {/* Hidden input dùng chung cho chọn ảnh đại diện */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png"
        onChange={handleAvatarFileChange}
        className="hidden"
      />

      {isLoading && !profile ? (
        <div className="flex items-center justify-center py-10 text-sm text-slate-500">
          Đang tải thông tin tài khoản...
        </div>
      ) : isError && !profile ? (
        <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
          <p className="text-sm text-slate-600">
            Không thể tải thông tin tài khoản lúc này.
          </p>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={<FaRedo size={12} />}
              onClick={onRetry}
            >
              Thử lại
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden">
          <div
            className={`flex w-[200%] items-start transition-transform duration-300 ease-in-out ${
              isEditMode ? "-translate-x-1/2" : "translate-x-0"
            }`}
          >
            {/* PANEL 1: XEM THÔNG TIN TÀI KHOẢN */}
            <div className="w-1/2 shrink-0 pr-0.5" inert={isEditMode || undefined}>
              <div className="flex flex-col gap-5">
                {/* Identity header: Avatar + Tên + Mã người dùng + Vai trò (không lặp lại ở dưới) */}
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <AppImage
                      src={profile?.avatarUrl}
                      alt={displayName}
                      name={displayName}
                      variant="avatar"
                      size="xl"
                    />
                    <Button
                      type="button"
                      variant="unstyled"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-cyan-700"
                      title="Đổi ảnh đại diện"
                      aria-label="Đổi ảnh đại diện"
                    >
                      <FaCamera size={11} />
                    </Button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-base font-semibold text-slate-900">
                        {displayName}
                      </h3>
                      <Button
                        type="button"
                        variant="unstyled"
                        onClick={handleOpenEdit}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                        title="Chỉnh sửa thông tin"
                        aria-label="Chỉnh sửa thông tin"
                      >
                        <FaPencilAlt size={11} />
                      </Button>
                    </div>

                    {profile?.code && (
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="select-all">{profile.code}</span>
                        <Button
                          type="button"
                          variant="unstyled"
                          onClick={handleCopyCode}
                          className="text-slate-400 transition-colors hover:text-cyan-700"
                          title="Sao chép mã người dùng"
                          aria-label="Sao chép mã người dùng"
                        >
                          <FaCopy size={11} />
                        </Button>
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Tag tone={roleMeta.tone}>{roleMeta.label}</Tag>
                      {verifiedMeta && (
                        <Tag tone={verifiedMeta.tone}>{verifiedMeta.label}</Tag>
                      )}
                    </div>
                  </div>
                </div>

                {/* Thông tin cá nhân (chỉ hiển thị các trường chưa có ở phần trên) */}
                <div className="border-t border-slate-100 pt-4">
                  <p className="mb-3 text-sm font-semibold text-slate-900">
                    Thông tin cá nhân
                  </p>
                  <DetailList columns={2} divided>
                    <DetailItem label="Giới tính" emptyText="Chưa cập nhật">
                      {profile?.sex ? sexLabels[profile.sex] : null}
                    </DetailItem>

                    <DetailItem label="Ngày sinh" emptyText="Chưa cập nhật">
                      {profile?.birthDate
                        ? formatDateOnly(profile.birthDate)
                        : null}
                    </DetailItem>

                    <DetailItem label="Số điện thoại" emptyText="Chưa cập nhật">
                      {displayPhone ? (
                        <a
                          href={`tel:${displayPhone}`}
                          className="text-cyan-700 hover:underline"
                        >
                          {displayPhone}
                        </a>
                      ) : null}
                    </DetailItem>

                    {volunteer && (
                      <DetailItem
                        label="Số CCCD"
                        value={volunteer.cccdNumber}
                        emptyText="Chưa cung cấp"
                      />
                    )}

                    {volunteer?.teamName && (
                      <DetailItem
                        label="Đội trực thuộc"
                        value={volunteer.teamName}
                        span={2}
                      />
                    )}

                    {volunteer?.description && (
                      <DetailItem
                        label="Mô tả hồ sơ"
                        value={volunteer.description}
                        span={2}
                      />
                    )}
                  </DetailList>
                </div>

                {/* Nút Cập nhật kiểu Zalo ở dưới cùng */}
                <div className="border-t border-slate-100 pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full justify-center gap-2 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                    icon={<FaPencilAlt size={13} />}
                    onClick={handleOpenEdit}
                  >
                    Cập nhật
                  </Button>
                </div>
              </div>
            </div>

            {/* PANEL 2: CẬP NHẬT THÔNG TIN CÁ NHÂN (trượt sang) */}
            <div className="w-1/2 shrink-0 pl-0.5" inert={!isEditMode || undefined}>
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {/* Ảnh đại diện */}
                <div className="flex items-center gap-4">
                  <AppImage
                    src={avatarPreview}
                    alt={fullName || displayName}
                    name={fullName || displayName}
                    variant="avatar"
                    size="xl"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={<FaCloudUploadAlt size={14} className="text-cyan-700" />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {avatarFile ? "Đổi ảnh khác" : "Chọn ảnh đại diện"}
                    </Button>
                    <p className="truncate text-xs text-slate-500">
                      {avatarFile
                        ? avatarFile.name
                        : "Hỗ trợ JPG, PNG (tối đa 5 MB)"}
                    </p>
                  </div>
                </div>

                {/* Tên hiển thị */}
                <FormField
                  label="Tên hiển thị"
                  labelClassName="text-xs font-semibold text-slate-700"
                  fieldSize="sm"
                  type="text"
                  required
                  maxLength={100}
                  placeholder="Nhập họ và tên"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />

                {/* Giới tính */}
                <div>
                  <span className="mb-2 block text-xs font-semibold text-slate-700">
                    Giới tính
                  </span>
                  <div className="flex flex-wrap items-center gap-6">
                    {sexOptions.map((option) => (
                      <label
                        key={option.value}
                        className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-800"
                      >
                        <input
                          type="radio"
                          name="account-sex"
                          value={option.value}
                          checked={sex === option.value}
                          onChange={() => setSex(option.value)}
                          className="h-4 w-4 accent-cyan-700"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Ngày sinh */}
                <FormField
                  label="Ngày sinh"
                  labelClassName="text-xs font-semibold text-slate-700"
                  fieldSize="sm"
                  type="date"
                  max={yesterdayStr}
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />

                {/* Footer hành động */}
                <div className="mt-1 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleBackToView}
                    disabled={updateMutation.isPending}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? "Đang cập nhật..." : "Cập nhật"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
