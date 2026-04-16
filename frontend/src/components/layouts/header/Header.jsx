import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import { useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import { useSidebar } from "../../../context/SidebarContext";
import { useAuth } from "../../../context/AuthContext";
import { useTranslate } from "../../../context/TranslateContext";
import NotificationCenter from "./NotificationCenter";

function Header({ title, searchPlaceholder, userName, userRole }) {
  const { toggleSidebar } = useSidebar();
  const { user } = useAuth();
  const { language, setLanguage, t } = useTranslate();
  const navigate = useNavigate();
  const resolvedTitle =
    title || t("header.dashboardOverview", "Dashboard Overview");
  const resolvedSearchPlaceholder =
    searchPlaceholder ||
    t("header.searchAccounts", "Search accounts or data...");
  const resolvedName =
    userName || user?.full_name || t("header.financexUser", "FinanceX User");
  const resolvedRole =
    user?.role || userRole || t("header.premiumUser", "Premium User");
  const initials = resolvedName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.menuToggle}
        onClick={toggleSidebar}
        aria-label={t("header.toggleMenu", "Toggle menu")}
      >
        <MenuRoundedIcon sx={{ fontSize: 20 }} />
      </button>

      <h2 className={styles.pageTitle}>{resolvedTitle}</h2>

      <label className={styles.searchWrap}>
        <SearchRoundedIcon sx={{ fontSize: 18 }} />
        <input
          type="search"
          placeholder={resolvedSearchPlaceholder}
          className={styles.searchInput}
        />
      </label>

      <div className={styles.accountActions}>
        <label className={styles.languageWrap}>
          <select
            className={styles.languageSelect}
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            aria-label={t("header.language", "Language")}
          >
            <option value="az">{t("common.az", "AZ")}</option>
            <option value="en">{t("common.en", "EN")}</option>
            <option value="ru">{t("common.ru", "RU")}</option>
          </select>
        </label>

        <NotificationCenter />

        <button
          type="button"
          className={styles.profileButton}
          onClick={() => navigate("/profile")}
          aria-label={t("header.openProfile", "Open profile page")}
        >
          <div className={styles.profileText}>
            <strong>{resolvedName}</strong>
            <span>{resolvedRole}</span>
          </div>
          <span className={styles.avatar}>{initials || "FX"}</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
