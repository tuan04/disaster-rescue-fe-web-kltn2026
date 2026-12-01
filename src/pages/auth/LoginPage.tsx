import { useState, type ChangeEvent, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaLock, FaPhoneAlt } from "react-icons/fa";
import { toast } from "react-hot-toast";

import Button from "@/components/ui/common/Button";
import FormField from "@/components/ui/common/FormField";
import { loginApi } from "@/services/auth";
import { login } from "@/store/authSlice";
import type { AppDispatch, RootState } from "@/store/store";

export default function LoginPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Nếu người dùng đã đăng nhập thì tự động chuyển hướng
  if (isAuthenticated) {
    const isAdmin = user?.role === "ADMIN" || user?.role === "COORDINATOR";
    return <Navigate to={isAdmin ? "/admin" : "/"} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (!phone.trim()) {
      setErrorMessage("Vui lòng nhập số điện thoại");
      return;
    }
    if (!password) {
      setErrorMessage("Vui lòng nhập mật khẩu");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = await loginApi({
        phoneNumber: phone.trim(),
        password,
      });

      const accessToken = payload?.accessToken;
      const userInfo = payload?.userInfoResponse;

      if (!accessToken) {
        throw new Error("Không nhận được token xác thực từ server.");
      }

      dispatch(
        login({
          accessToken,
          user: userInfo,
        })
      );

      toast.success("Đăng nhập thành công!");

      const isAdmin = userInfo?.role === "ADMIN" || userInfo?.role === "COORDINATOR";
      navigate(isAdmin ? "/admin" : "/", { replace: true });
    } catch (error: unknown) {
      const axiosMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      const message =
        axiosMessage ||
        (error instanceof Error ? error.message : "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.");

      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0d1424] via-[#132038] to-[#132f44] px-6 py-10">
      {/* Background decorative shapes giống bố cục mẫu */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[32rem] w-[32rem] rounded-full bg-secondary/10 blur-3xl" />
        <div className="absolute -bottom-36 -left-16 h-96 w-96 rounded-full bg-gradient-to-tr from-secondary/20 via-cyan-500/10 to-transparent" />
        <div className="absolute -right-28 top-1/4 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Cột trái: Lời chào & giới thiệu hệ thống */}
        <div className="text-center lg:col-span-6 lg:text-left">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            XIN CHÀO
          </h1>
          <p className="mt-3 text-lg font-semibold text-secondary sm:text-xl">
            Trang quản lý hệ thống Vùng an toàn
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-300 lg:mx-0">
            Hệ thống điều phối cứu hộ cứu nạn, giám sát điểm chiến lược, quản lý
            kho vật tư và tiếp nhận yêu cầu hỗ trợ khẩn cấp theo thời gian thực.
          </p>
        </div>

        {/* Cột phải: Ô đăng nhập chệch sang một bên */}
        <div className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto lg:mr-0">
          <div className="rounded-2xl border border-slate-700/80 bg-slate-900/75 p-8 shadow-2xl backdrop-blur-xl">
            {/* Header đơn giản chỉ để Đăng nhập */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                Đăng nhập
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Đăng nhập tài khoản điều phối và cứu hộ
              </p>
            </div>

            {/* Form */}
            <form className="space-y-4" onSubmit={handleSubmit}>
              {/* Phone Field */}
              <FormField
                id="phone"
                label="Số điện thoại"
                labelClassName="text-xs font-medium text-slate-300"
                icon={<FaPhoneAlt size={14} />}
                type="tel"
                autoComplete="tel"
                required
                placeholder="Nhập số điện thoại"
                value={phone}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
                disabled={isSubmitting}
                className="h-10 rounded-lg border-slate-700 bg-slate-950/70 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-secondary focus:ring-1 focus:ring-secondary disabled:bg-slate-900/50 disabled:text-slate-400"
              />

              {/* Password Field */}
              <FormField
                id="password"
                label="Mật khẩu"
                labelClassName="text-xs font-medium text-slate-300"
                icon={<FaLock size={14} />}
                rightSlot={
                  <Button
                    variant="unstyled"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="flex items-center text-slate-400 hover:text-slate-200"
                    tabIndex={-1}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
                  </Button>
                }
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                disabled={isSubmitting}
                className="h-10 rounded-lg border-slate-700 bg-slate-950/70 pl-10 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-secondary focus:ring-1 focus:ring-secondary disabled:bg-slate-900/50 disabled:text-slate-400"
              />

              {/* Error Message */}
              {errorMessage ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-400">
                  {errorMessage}
                </div>
              ) : null}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-secondary font-semibold text-primary hover:bg-secondary/90"
              >
                {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
              </Button>
            </form>

            {/* Footer Link */}
            <div className="mt-6 border-t border-slate-700/60 pt-4 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-secondary"
              >
                <span>← Quay về bản đồ cứu hộ</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
