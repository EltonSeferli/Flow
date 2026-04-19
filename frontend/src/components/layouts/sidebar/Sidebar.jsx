import React from "react";
import { useState } from "react";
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
import CurrencyExchangeRoundedIcon from "@mui/icons-material/CurrencyExchangeRounded";
import { useSidebar } from "../../../context/SidebarContext";
import { useAuth } from "../../../context/AuthContext";
import { useTranslate } from "../../../context/TranslateContext";
import ConfirmModal from "../../ui/confirmModal/ConfirmModal";

function Sidebar() {
  const { isOpen, closeSidebar } = useSidebar();
  const { logout } = useAuth();
  const { t } = useTranslate();
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  const navItems = [
    {
      label: t("sidebar.dashboard", "Dashboard"),
      to: "/dashboard",
      icon: DashboardRoundedIcon,
    },
    {
      label: t("sidebar.accounts", "Accounts"),
      to: "/accounts",
      icon: AccountBalanceRoundedIcon,
    },
    {
      label: t("sidebar.transactions", "Transactions"),
      to: "/transactions",
      icon: ReceiptLongRoundedIcon,
    },
    {
      label: t("sidebar.recurringPayments", "Recurring Payments"),
      to: "/recurring-payments",
      icon: AutorenewRoundedIcon,
    },
    {
      label: t("sidebar.goals", "Goals"),
      to: "/goals",
      icon: MilitaryTechRoundedIcon,
    },
    {
      label: t("sidebar.statistics", "Statistics"),
      to: "/statistics",
      icon: InsightsRoundedIcon,
    },
    {
      label: t("sidebar.exchange", "Exchange"),
      to: "/exchange",
      icon: CurrencyExchangeRoundedIcon,
    },
  ];

  return (
    <>
      <aside className={`${styles.sidebar} ${isOpen ? styles.open : ""}`}>
        <div className={styles.brandBlock}>
          <h2 className={styles.brand}>{t("common.appName", "FinancePro")}</h2>
          <p className={styles.subtitle}>
            {t("sidebar.managementSystem", "Management System")}
          </p>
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
            setIsLogoutConfirmOpen(true);
          }}
        >
          <span className={styles.icon}>
            <LogoutRoundedIcon fontSize="small" />
          </span>
          <span>{t("sidebar.logout", "Log out")}</span>
        </button>
      </aside>

      {isOpen && <div className={styles.backdrop} onClick={closeSidebar} />}

      <ConfirmModal
        isOpen={isLogoutConfirmOpen}
        title={t("sidebar.logoutTitle", "Log out")}
        message={t(
          "sidebar.logoutMessage",
          "Are you sure you want to log out?",
        )}
        confirmLabel={t("sidebar.logoutConfirm", "Yes, log out")}
        cancelLabel={t("sidebar.logoutCancel", "Cancel")}
        variant="danger"
        onCancel={() => setIsLogoutConfirmOpen(false)}
        onConfirm={() => {
          setIsLogoutConfirmOpen(false);
          logout();
        }}
      />
    </>
  );
}

export default Sidebar;
