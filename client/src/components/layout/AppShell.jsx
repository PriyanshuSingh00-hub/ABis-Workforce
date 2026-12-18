import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const AppShell = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="erp-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="erp-main-wrap">
        <Topbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="erp-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppShell;
