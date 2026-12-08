import type { RootState } from "@/store/store";
import { useSelector } from "react-redux";
import { NavLink } from "react-router-dom";
import {
  FaBoxes,
  FaFlag,
  FaFileAlt,
  FaHandsHelping,
  FaHome,
  FaLayerGroup,
  FaMapMarkedAlt,
  FaRss,
  FaTachometerAlt,
  FaUsers,
  FaWarehouse,
} from "react-icons/fa";

type SidebarProps = {
  collapsed: boolean;
};

const navItems = [
  { key: "dashboard", label: "Tổng quan", path: "/admin", icon: FaTachometerAlt, end: true },
  { key: "social-feeds", label: "Tin mạng xã hội", path: "/admin/social-feeds", icon: FaRss, adminOnly: true },
  { key: "zones", label: "Quản lý khu vực", path: "/admin/zones", icon: FaLayerGroup, adminOnly: true },
  { key: "strategic-points", label: "Điểm chiến lược", path: "/admin/strategic-points", icon: FaMapMarkedAlt },
  { key: "warehouses", label: "Quản lý kho cứu trợ", path: "/admin/warehouses", icon: FaWarehouse },
  { key: "items", label: "Danh mục vật tư", path: "/admin/items", icon: FaBoxes, adminOnly: true },
  { key: "campaigns", label: "Quản lý chiến dịch", path: "/admin/campaigns", icon: FaFlag, adminOnly: true },
  { key: "rescue-teams", label: "Quản lý đội cứu hộ", path: "/admin/rescue-teams", icon: FaHandsHelping },
  { key: "users", label: "Quản lý người dùng", path: "/admin/users", icon: FaUsers, adminOnly: true },
  { key: "reports", label: "Yêu cầu cứu hộ SOS", path: "/admin/reports", icon: FaFileAlt },
  { key: "home", label: "Về trang chủ", path: "/", icon: FaHome },
];

export default function Sidebar({ collapsed }: SidebarProps) {
  const userRole = useSelector((state: RootState) => state.auth.user?.role);
  const visibleNavItems = navItems.filter(
    (item) => !item.adminOnly || userRole === "ADMIN",
  );

  return (
    <aside
      className={`flex h-full shrink-0 flex-col overflow-hidden bg-gradient-to-b from-[#171d2f] via-[#1a253b] to-[#1e3247] text-white transition-all duration-200 ${
        collapsed ? "w-20" : "w-60"
      }`}
    >
      <div className="flex h-16 shrink-0 items-center justify-center border-b border-white/10 px-4">
        <span className="whitespace-nowrap text-title-sm font-bold tracking-tight text-secondary">
          {collapsed ? "VAT" : "Vùng an toàn"}
        </span>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto py-2">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.key}
              to={item.path}
              end={item.end}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `group relative flex h-11 w-full shrink-0 items-center overflow-hidden rounded-none text-sm font-medium transition-colors duration-200 ${
                  collapsed ? "justify-center px-0" : "gap-3 px-5"
                } ${
                  isActive
                    ? "text-white font-semibold"
                    : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Nền loang từ trong tâm ra 2 viền khi chọn */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 origin-center bg-[radial-gradient(ellipse_85%_120%_at_50%_50%,rgba(16,180,192,0.42)_0%,rgba(16,180,192,0.22)_65%,rgba(16,180,192,0.12)_100%)] transition-all duration-300 ease-out ${
                      isActive ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                    }`}
                  />

                  {/* Vạch nhấn cạnh trái mở từ giữa ra */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-center bg-secondary transition-transform duration-300 ease-out ${
                      isActive ? "scale-y-100" : "scale-y-0"
                    }`}
                  />

                  <Icon
                    className={`relative z-10 shrink-0 text-base transition-colors duration-200 ${
                      isActive
                        ? "text-secondary"
                        : "text-white/70 group-hover:text-white"
                    }`}
                  />
                  {!collapsed ? (
                    <span className="relative z-10 truncate">{item.label}</span>
                  ) : null}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
