import { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "@/components/ui/admin/Header";
import Sidebar from "@/components/ui/admin/Sidebar";

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="relative flex h-screen overflow-hidden bg-background">
      <Sidebar collapsed={collapsed} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header collapsed={collapsed} onToggleSidebar={() => setCollapsed((value) => !value)} />

        <main className="relative min-h-0 min-w-0 flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
