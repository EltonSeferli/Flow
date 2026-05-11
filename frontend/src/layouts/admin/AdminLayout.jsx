import { Outlet } from "react-router-dom";
import { useSidebar } from "../../context/SidebarContext";
import Sidebar, {
  buildAdminNavItems,
} from "../../components/layouts/sidebar/Sidebar";
import Header from "../../components/layouts/header/Header";
import { useTranslate } from "../../context/TranslateContext";
import styles from "./AdminLayout.module.css";

function AdminLayout() {
  const { toggleSidebar } = useSidebar();
  const { t } = useTranslate();

  return (
    <div className={styles.appLayout}>
      <Sidebar navItems={buildAdminNavItems(t)} />
      <main className={styles.appContent}>
        <Header
          title={t("admin.panelTitle", "Admin Panel")}
          userRole={t("admin.panelRole", "Admin")}
          profilePath="/admin/profile"
          onMenuToggle={toggleSidebar}
        />
        <div className={styles.pageContent}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AdminLayout;
