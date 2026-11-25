import { useState, type ChangeEvent, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaLock, FaPhoneAlt, FaShieldAlt } from "react-icons/fa";
import { toast } from "react-hot-toast";

import Button from "@/components/ui/common/Button";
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
    <div className="relative flex min-h-screen w-full items-center justify-center bg-slate-900 p-4">
      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800 bg-slate-800/90 p-8 shadow-2xl backdrop-blur-xl">
        {/* Header Logo */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-400 ring-1 ring-cyan-500/30">
            <FaShieldAlt size={28} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">HỆ THỐNG CỨU HỘ THẢM HỌA</h1>
          <p className="mt-1 text-sm text-slate-400">Đăng nhập tài khoản điều phối và cứu hộ</p>
        </div>

        {/* Form */}
        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Phone Field */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300" htmlFor="phone">
              Số điện thoại
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <FaPhoneAlt size={14} />
              </span>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                required
                placeholder="Nhập số điện thoại"
                value={phone}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-slate-700 bg-slate-900/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 transition-colors focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:opacity-50"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300" htmlFor="password">
              Mật khẩu
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <FaLock size={14} />
              </span>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-slate-700 bg-slate-900/80 py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 transition-colors focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-200"
                tabIndex={-1}
              >
                {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
              </button>
            </div>
          </div>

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
            className="w-full rounded-lg bg-cyan-500 font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-50"
          >
            {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
        </form>

        {/* Footer Link */}
        <div className="mt-6 border-t border-slate-700/60 pt-4 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors hover:text-cyan-400"
          >
            <span>← Quay về bản đồ cứu hộ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
