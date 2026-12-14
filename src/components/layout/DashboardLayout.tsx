import { ReactNode, useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden bg-dashboard-wavy p-2 sm:p-3 lg:p-4 gap-0">
      {/* Decorative blobs sit behind everything */}
      <Sidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden pl-0 lg:pl-4 relative z-10">
        <Topbar onOpenMobileMenu={() => setMobileNavOpen(true)} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden pt-2 sm:pt-3 lg:pt-4 pb-4 pr-0 sm:pr-1 lg:pr-2 custom-scrollbar">
          <div className="page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
