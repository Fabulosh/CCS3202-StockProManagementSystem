import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { Toasts } from "../components/ui";

export default function MainLayout() {
  return (
    <div className="flex h-screen bg-slate-100 text-slate-900">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1200px] px-8 py-7">
          <Outlet />
        </div>
      </main>
      <Toasts />
    </div>
  );
}
