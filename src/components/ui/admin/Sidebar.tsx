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
  { key: "social-feeds", label: "Tin mạng xã hội", path: "/admin/social-feeds", icon: FaRss },
  { key: "zones", label: "Quản lý khu vực", path: "/admin/zones", icon: FaLayerGroup },
  { key: "strategic-points", label: "Điểm chiến lược", path: "/admin/strategic-points", icon: FaMapMarkedAlt },
  { key: "warehouses", label: "Quản lý kho cứu trợ", path: "/admin/warehouses", icon: FaWarehouse },
  { key: "items", label: "Danh mục vật tư", path: "/admin/items", icon: FaBoxes },
  { key: "campaigns", label: "Quản lý chiến dịch", path: "/admin/campaigns", icon: FaFlag },
  { key: "rescue-teams", label: "Quản lý đội cứu hộ", path: "/admin/rescue-teams", icon: FaHandsHelping },
  { key: "users", label: "Quản lý người dùng", path: "/admin/users", icon: FaUsers },
  { key: "reports", label: "Yêu cầu cứu hộ SOS", path: "/admin/reports", icon: FaFileAlt },
  { key: "home", label: "Về trang chủ", path: "/", icon: FaHome },
];

export default function Sidebar({ collapsed }: SidebarProps) {
  return (
    <aside
      className={`flex h-full shrink-0 flex-col overflow-hidden bg-primary text-white transition-all duration-200 ${
        collapsed ? "w-20" : "w-60"
      }`}
    >
      <div className="flex h-16 shrink-0 items-center justify-center border-b border-white/10 px-4">
        <span className="whitespace-nowrap text-title-sm font-bold text-secondary">
          {collapsed ? "SOS" : "SOS Admin Panel"}
        </span>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.key}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `flex h-11 shrink-0 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                  isActive ? "bg-secondary text-primary" : "text-white/75 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon className="shrink-0 text-base" />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
