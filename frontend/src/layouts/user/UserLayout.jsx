import { Outlet } from "react-router-dom";
import Sidebar from "../../components/layouts/sidebar/Sidebar";
import styles from "./UserLayout.module.css";

function UserLayout() {
  return (
    <div className={styles.appLayout}>
      <Sidebar />
      <main className={styles.appContent}>
        <Outlet />
      </main>
    </div>
  );
}

export default UserLayout;
