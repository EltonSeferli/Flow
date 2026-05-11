import { Outlet } from "react-router-dom";

import styles from "./UserLayout.module.css";
import { useSidebar } from "../../context/SidebarContext";
import Header from "../../components/layouts/header/Header";
import Sidebar from "../../components/layouts/sidebar/Sidebar";

function UserLayout() {
  const { toggleSidebar } = useSidebar();

  return (
    <div className={styles.appLayout}>
      <Sidebar />
      <main className={styles.appContent}>
        <Header
          title="User Paneli"
          userRole="User"
          onMenuToggle={toggleSidebar}
        />
        <div className={styles.pageContent}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default UserLayout;
