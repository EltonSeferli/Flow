import React from "react";
import styles from "./Sidebar.module.css";
import { NavLink } from "react-router-dom";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import MilitaryTechRoundedIcon from "@mui/icons-material/MilitaryTechRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import { useSidebar } from "../../../context/SidebarContext";
import { useAuth } from "../../../context/AuthContext";

const navItems = [
  { label: "Dashboard", to: "/dashboard", icon: DashboardRoundedIcon },

  { label: "Accounts", to: "/accounts", icon: AccountBalanceRoundedIcon },
  { label: "Transactions", to: "/transactions", icon: ReceiptLongRoundedIcon },
  {
    label: "Recurring Payments",
    to: "/recurring-payments",
    icon: AutorenewRoundedIcon,
  },
  { label: "Goals", to: "/goals", icon: MilitaryTechRoundedIcon },
  { label: "Statistics", to: "/statistics", icon: InsightsRoundedIcon },
  { label: "Profile", to: "/profile", icon: PersonRoundedIcon },
];

function Sidebar() {
  const { isOpen, closeSidebar } = useSidebar();
  const { logout } = useAuth();

  return (
    <>
      <aside className={`${styles.sidebar} ${isOpen ? styles.open : ""}`}>
        <div className={styles.brandBlock}>
          <h2 className={styles.brand}>FinanceX</h2>
          <p className={styles.subtitle}>Management System</p>
        </div>

        <nav className={styles.nav}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ""}`.trim()
              }
              onClick={closeSidebar}
            >
              <span className={styles.icon}>
                <item.icon fontSize="small" />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className={styles.logoutBtn}
          onClick={() => {
            closeSidebar();
            logout();
          }}
        >
          <span className={styles.icon}>
            <LogoutRoundedIcon fontSize="small" />
          </span>
          <span>Log out</span>
        </button>
      </aside>

      {isOpen && <div className={styles.backdrop} onClick={closeSidebar} />}
    </>
  );
}

export default Sidebar;
