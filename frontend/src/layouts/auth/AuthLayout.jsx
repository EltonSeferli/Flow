import { Outlet } from "react-router-dom";
import styles from "./AuthLayout.module.css";

function AuthLayout() {
  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <Outlet />
      </div>
    </div>
  );
}

export default AuthLayout;
