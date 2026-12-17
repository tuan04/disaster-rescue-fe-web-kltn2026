import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaBell, FaKey, FaSignOutAlt, FaUserCircle } from "react-icons/fa";
import { FiSidebar } from "react-icons/fi";
import AccountProfileModal from "@/components/admin/AccountProfileModal";
import ChangePasswordModal from "@/components/admin/ChangePasswordModal";
import NotificationModal from "@/components/admin/NotificationModal";
import AppImage from "../common/AppImage";
import Button from "../common/Button";
import Popover from "../common/Popover";
import { logoutApi } from "@/services/auth";
import { getNotifications } from "@/services/notification";
import { getMyProfile } from "@/services/user";
import { logout } from "@/store/authSlice";
import type { AppDispatch, RootState } from "@/store/store";

type HeaderProps = {
  collapsed: boolean;
  onToggleSidebar: () => void;
};

export default function Header({ collapsed, onToggleSidebar }: HeaderProps) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [notificationModalOpen, setNotificationModalOpen] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const queryClient = useQueryClient();

  const { isAuthenticated, user: authUser } = useSelector(
    (state: RootState) => state.auth
  );

  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });

  const { data: notificationPreview } = useQuery({
    queryKey: ["notifications", 0, 10],
    queryFn: () => getNotifications(0, 10),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });

  const unreadNotifications = (notificationPreview?.content ?? []).filter(
    (item) => !item.isRead
  ).length;

  const displayName =
    profile?.fullName?.trim() || authUser?.fullName?.trim() || "Tài khoản";

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch (error) {
      console.error("Lỗi khi đăng xuất:", error);
    } finally {
      queryClient.removeQueries({ queryKey: ["my-profile"] });
      dispatch(logout());
      setAccountOpen(false);
      navigate("/", { replace: true });
    }
  };

  const accountItems = [
    {
      label: "Tài khoản",
      icon: <FaUserCircle />,
      onClick: () => {
        setAccountOpen(false);
        setProfileModalOpen(true);
      },
    },
    {
      label: "Đổi mật khẩu",
      icon: <FaKey />,
      onClick: () => {
        setAccountOpen(false);
        setChangePasswordModalOpen(true);
      },
    },
    {
      label: "Thông báo",
      icon: <FaBell />,
      onClick: () => {
        setAccountOpen(false);
        setNotificationModalOpen(true);
      },
    },
    {
      label: "Đăng xuất",
      icon: <FaSignOutAlt />,
      onClick: handleLogout,
    },
  ];

  return (
    <>
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-surface px-6">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar}
          className="text-primary hover:bg-slate-100"
          aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
        >
          <FiSidebar size={18} />
        </Button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setNotificationModalOpen(true)}
            className="relative text-primary hover:bg-slate-100"
            aria-label="Mở thông báo"
            title="Thông báo"
          >
            <FaBell size={16} />
            {unreadNotifications > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {unreadNotifications > 9 ? "9+" : unreadNotifications}
              </span>
            )}
          </Button>

          <Popover
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            className="w-64 p-2"
            trigger={
              <Button
                variant="ghost"
                className="gap-2.5 px-2 text-primary hover:bg-slate-100"
                onClick={() => setAccountOpen((value) => !value)}
              >
                <AppImage
                  src={profile?.avatarUrl}
                  alt={displayName}
                  name={displayName}
                  variant="avatar"
                  size="sm"
                />
                <span className="hidden max-w-[180px] truncate text-sm font-medium text-text sm:inline">
                  {displayName}
                </span>
              </Button>
            }
          >
            <div className="flex flex-col py-1">
              {accountItems.map((item) => (
                <Button
                  key={item.label}
                  type="button"
                  variant="ghost"
                  className="w-full justify-start gap-3 px-3 text-left text-sm font-medium text-text hover:bg-slate-100"
                  onClick={item.onClick}
                >
                  <span className="text-primary">{item.icon}</span>
                  {item.label}
                </Button>
              ))}
            </div>
          </Popover>
        </div>
      </header>

      <NotificationModal
        open={notificationModalOpen}
        onClose={() => setNotificationModalOpen(false)}
      />

      <AccountProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profile={profile}
        fallbackName={authUser?.fullName}
        fallbackPhone={authUser?.phone}
        isLoading={isProfileLoading}
        isError={isProfileError}
        onRetry={() => refetchProfile()}
      />

      <ChangePasswordModal
        open={changePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
      />
    </>
  );
}
