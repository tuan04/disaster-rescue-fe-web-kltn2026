import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { FaEye, FaEyeSlash, FaLock } from "react-icons/fa";
import toast from "react-hot-toast";

import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import Modal from "@/components/ui/common/Modal";
import { changeMyPassword } from "@/services/user";

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

interface FieldErrors {
  oldPassword?: string;
  newPassword?: string;
  confirmNewPassword?: string;
}

function getApiErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string; details?: Record<string, string> } };
    message?: string;
  };
  const details = err?.response?.data?.details;
  if (details && typeof details === "object") {
    const firstDetail = Object.values(details).find(Boolean);
    if (firstDetail) return firstDetail;
  }
  return err?.response?.data?.message || err?.message || "Đổi mật khẩu thất bại. Vui lòng thử lại.";
}

export default function ChangePasswordModal({
  open,
  onClose,
}: ChangePasswordModalProps) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const resetForm = () => {
    setOldPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setShowOld(false);
    setShowNew(false);
    setShowConfirm(false);
    setErrors({});
  };

  const handleClose = () => {
    if (mutation.isPending) return;
    resetForm();
    onClose();
  };

  const mutation = useMutation({
    mutationFn: changeMyPassword,
    onSuccess: (message) => {
      toast.success(message || "Đổi mật khẩu thành công");
      resetForm();
      onClose();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {};
    if (!oldPassword.trim()) {
      nextErrors.oldPassword = "Vui lòng nhập mật khẩu hiện tại";
    }
    if (!newPassword.trim()) {
      nextErrors.newPassword = "Vui lòng nhập mật khẩu mới";
    } else if (newPassword.length < 8 || newPassword.length > 50) {
      nextErrors.newPassword = "Mật khẩu mới phải từ 8 đến 50 ký tự";
    } else if (newPassword === oldPassword) {
      nextErrors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại";
    }
    if (!confirmNewPassword.trim()) {
      nextErrors.confirmNewPassword = "Vui lòng xác nhận mật khẩu mới";
    } else if (confirmNewPassword !== newPassword) {
      nextErrors.confirmNewPassword = "Xác nhận mật khẩu mới không khớp";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    mutation.mutate({
      oldPassword,
      newPassword,
      confirmNewPassword,
    });
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Đổi mật khẩu"
      subtitle="Cập nhật mật khẩu mới cho tài khoản của bạn"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          name="oldPassword"
          label="Mật khẩu hiện tại"
          type={showOld ? "text" : "password"}
          placeholder="Nhập mật khẩu hiện tại"
          autoComplete="current-password"
          value={oldPassword}
          onChange={(e) => {
            setOldPassword(e.target.value);
            if (errors.oldPassword) {
              setErrors((prev) => ({ ...prev, oldPassword: undefined }));
            }
          }}
          error={errors.oldPassword}
          disabled={mutation.isPending}
          icon={<FaLock size={13} />}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowOld((v) => !v)}
              className="text-slate-400 transition-colors hover:text-slate-600"
              aria-label={showOld ? "Ẩn mật khẩu hiện tại" : "Hiện mật khẩu hiện tại"}
            >
              {showOld ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
            </button>
          }
        />

        <FormField
          name="newPassword"
          label="Mật khẩu mới"
          type={showNew ? "text" : "password"}
          placeholder="Nhập mật khẩu mới (8–50 ký tự)"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (errors.newPassword) {
              setErrors((prev) => ({ ...prev, newPassword: undefined }));
            }
          }}
          error={errors.newPassword}
          disabled={mutation.isPending}
          icon={<FaLock size={13} />}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="text-slate-400 transition-colors hover:text-slate-600"
              aria-label={showNew ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
            >
              {showNew ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
            </button>
          }
        />

        <FormField
          name="confirmNewPassword"
          label="Xác nhận mật khẩu mới"
          type={showConfirm ? "text" : "password"}
          placeholder="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          value={confirmNewPassword}
          onChange={(e) => {
            setConfirmNewPassword(e.target.value);
            if (errors.confirmNewPassword) {
              setErrors((prev) => ({ ...prev, confirmNewPassword: undefined }));
            }
          }}
          error={errors.confirmNewPassword}
          disabled={mutation.isPending}
          icon={<FaLock size={13} />}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="text-slate-400 transition-colors hover:text-slate-600"
              aria-label={showConfirm ? "Ẩn xác nhận mật khẩu" : "Hiện xác nhận mật khẩu"}
            >
              {showConfirm ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
            </button>
          }
        />

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={mutation.isPending}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
