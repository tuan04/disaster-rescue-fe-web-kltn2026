import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaRedo,
  FaShieldAlt,
} from "react-icons/fa";
import toast from "react-hot-toast";

import Tag from "@/components/ui/common/Tag";
import Modal from "@/components/ui/common/Modal";
import { updateSocialApprovalPolicy } from "@/services/socialFeed";
import type {
  SocialApprovalPolicy,
  UpdateSocialApprovalPolicyRequest,
} from "@/types/socialFeed";
import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";

interface SocialApprovalPolicyModalProps {
  open: boolean;
  policy: SocialApprovalPolicy | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function SocialApprovalPolicyModal({
  open,
  policy,
  onClose,
  onSuccess,
}: SocialApprovalPolicyModalProps) {
  const queryClient = useQueryClient();

  const [enabled, setEnabled] = useState(false);
  const [minConfidencePercent, setMinConfidencePercent] = useState<number>(90);

  // Sync state whenever policy prop updates or modal opens
  useEffect(() => {
    if (policy) {
      setEnabled(Boolean(policy.enabled));
      const percent = Math.round((policy.minConfidence ?? 0.9) * 100);
      setMinConfidencePercent(Math.min(100, Math.max(0, percent)));
    } else {
      setEnabled(false);
      setMinConfidencePercent(90);
    }
  }, [policy, open]);

  const mutation = useMutation({
    mutationFn: (payload: UpdateSocialApprovalPolicyRequest) =>
      updateSocialApprovalPolicy(payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["social-approval-policy"] });
      queryClient.invalidateQueries({ queryKey: ["admin-social-feeds"] });
      toast.success(
        `Đã ${updated.enabled ? "bật" : "tắt"} tự phê duyệt tin MXH (Ngưỡng: ${Math.round(
          updated.minConfidence * 100
        )}%)!`
      );
      onSuccess?.();
      onClose();
    },
    onError: (err: any) => {
      const status = err?.response?.status;
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Có lỗi xảy ra khi cập nhật cấu hình tự phê duyệt";

      if (status === 409) {
        toast.error("Cấu hình đã thay đổi trên máy chủ. Đang tải lại...");
        queryClient.invalidateQueries({ queryKey: ["social-approval-policy"] });
      } else {
        toast.error(message);
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (minConfidencePercent < 0 || minConfidencePercent > 100) {
      toast.error("Ngưỡng tin cậy phải nằm trong khoảng từ 0% đến 100%");
      return;
    }

    const payload: UpdateSocialApprovalPolicyRequest = {
      enabled,
      minConfidence: Number((minConfidencePercent / 100).toFixed(2)),
    };

    mutation.mutate(payload);
  };

  const getConfidenceLevelGuide = (percent: number) => {
    if (percent >= 90) {
      return {
        tone: "success" as const,
        title: "Mức độ an toàn cao (Khuyến nghị)",
        desc: "Hệ thống chỉ tự động duyệt các bài viết có AI đánh giá độ tin cậy rất cao (tọa độ, số điện thoại, ngữ cảnh khẩn cấp rõ ràng). Giảm thiểu tối đa tin giả.",
      };
    }
    if (percent >= 80) {
      return {
        tone: "warning" as const,
        title: "Mức độ cân bằng",
        desc: "Tăng tốc độ tự động tiếp nhận tin cứu hộ, tuy nhiên quản trị viên nên kiểm tra định kỳ các bài viết có ít thông tin định danh.",
      };
    }
    return {
      tone: "danger" as const,
      title: "Mức độ rủi ro cao (Ngưỡng thấp)",
      desc: "Ngưỡng dưới 80% có thể khiến hệ thống tự động phê duyệt tin tức không chính xác hoặc bài đăng chưa được kiểm chứng.",
    };
  };

  const guide = getConfidenceLevelGuide(minConfidencePercent);

  return (
    <Modal
      open={open}
      title="Cấu hình Tự động Phê duyệt Tin MXH"
      size="xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Setting 1: Enable / Disable Toggle */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-800">
                  Trạng thái tự động phê duyệt
                </span>
                <Tag tone={enabled ? "success" : "default"}>
                  {enabled ? "ĐANG BẬT" : "ĐANG TẮT"}
                </Tag>
              </div>
              <p className="text-xs text-slate-500">
                {enabled
                  ? "Hệ thống đang tự động duyệt các tin đạt ngưỡng tin cậy."
                  : "Chế độ tự duyệt đang tắt. Toàn bộ tin tức MXH sẽ cần kiểm tra và duyệt thủ công."}
              </p>
            </div>

            {/* Switch Toggle Button */}
            <Button variant="unstyled"
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => setEnabled((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 ${
                enabled ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  enabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </Button>
          </div>
        </div>

        {/* Setting 2: Min Confidence Threshold */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <FaShieldAlt className="text-cyan-700" size={13} />
                <label className="text-sm font-semibold text-slate-800">
                  Ngưỡng độ tin cậy AI tối thiểu
                </label>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Bài viết có điểm tin cậy AI ≥ giá trị này mới đủ điều kiện tự duyệt.
              </p>
            </div>

            {/* Percentage Display & Input */}
            <div className="flex items-center gap-2">
              <FormField
                type="number"
                min={0}
                max={100}
                step={1}
                value={minConfidencePercent}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    setMinConfidencePercent(Math.min(100, Math.max(0, val)));
                  }
                }}
                className="h-9 w-20 rounded-md border border-slate-300 text-center font-mono text-sm font-bold text-slate-800 focus:border-cyan-600 focus:outline-none focus:ring-1 focus:ring-cyan-600"
              />
              <span className="font-semibold text-slate-600 text-sm">%</span>
              <span className="text-xs text-slate-400 font-mono">
                ({(minConfidencePercent / 100).toFixed(2)})
              </span>
            </div>
          </div>

          {/* Slider */}
          <div className="pt-2">
            <input
              type="range"
              min={50}
              max={100}
              step={1}
              value={minConfidencePercent}
              onChange={(e) => setMinConfidencePercent(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-cyan-700"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-mono text-slate-400">
              <span>50% (Thấp)</span>
              <span>75%</span>
              <span className="font-semibold text-slate-600">90% (Chuẩn)</span>
              <span>100% (Tuyệt đối)</span>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Mức chọn nhanh:</span>
            <Button variant="unstyled"
              type="button"
              onClick={() => setMinConfidencePercent(85)}
              className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                minConfidencePercent === 85
                  ? "border-cyan-600 bg-cyan-50 text-cyan-800"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              85% (Mở rộng)
            </Button>
            <Button variant="unstyled"
              type="button"
              onClick={() => setMinConfidencePercent(90)}
              className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                minConfidencePercent === 90
                  ? "border-cyan-600 bg-cyan-50 text-cyan-800"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              90% (Khuyến nghị chuẩn)
            </Button>
            <Button variant="unstyled"
              type="button"
              onClick={() => setMinConfidencePercent(95)}
              className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                minConfidencePercent === 95
                  ? "border-cyan-600 bg-cyan-50 text-cyan-800"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              95% (Nghiêm ngặt)
            </Button>
          </div>

          {/* Dynamic Guideline / Alert Box */}
          <div
            className={`flex items-start gap-2.5 rounded-md p-3 text-xs border ${
              guide.tone === "success"
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                : guide.tone === "warning"
                ? "border-amber-200 bg-amber-50/70 text-amber-800"
                : "border-rose-200 bg-rose-50/70 text-rose-800"
            }`}
          >
            {guide.tone === "success" ? (
              <FaCheckCircle className="mt-0.5 shrink-0 text-emerald-600" size={13} />
            ) : guide.tone === "warning" ? (
              <FaInfoCircle className="mt-0.5 shrink-0 text-amber-600" size={13} />
            ) : (
              <FaExclamationTriangle className="mt-0.5 shrink-0 text-rose-600" size={13} />
            )}
            <div>
              <p className="font-semibold">{guide.title}</p>
              <p className="mt-0.5 leading-relaxed opacity-90">{guide.desc}</p>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <Button
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Hủy bỏ
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? (
                <FaRedo className="animate-spin" size={13} />
              ) : (
                <FaCheckCircle size={13} />
              )
            }
          >
            {mutation.isPending ? "Đang lưu cấu hình..." : "Lưu cấu hình"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
