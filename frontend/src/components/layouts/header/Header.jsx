import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import { useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import Select from "../../ui/select/Select";
import { SidebarContext } from "../../../context/SidebarContext";
import { useAuth } from "../../../context/AuthContext";
import { useTranslate } from "../../../context/TranslateContext";
import NotificationCenter from "./NotificationCenter";
import { useContext } from "react";

function Header({
  title,
  userName,
  userRole,
  profilePath = "/profile",
  onMenuToggle,
}) {
  const sidebarContext = useContext(SidebarContext);
  const { user } = useAuth();
  const { language, setLanguage, t } = useTranslate();
  const navigate = useNavigate();
  const handleMenuToggle = onMenuToggle || sidebarContext?.toggleSidebar;
  const resolvedTitle =
    title || t("header.dashboardOverview", "Dashboard Overview");
  const resolvedName =
    userName || user?.full_name || t("header.financexUser", "Flow User");
  const resolvedRole =
    user?.role || userRole || t("header.premiumUser", "Premium User");
  const displayRole =
    resolvedRole && resolvedRole.toUpperCase() === resolvedRole
      ? resolvedRole
          .toLowerCase()
          .replace(/^./, (character) => character.toUpperCase())
      : resolvedRole;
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
        onClick={handleMenuToggle}
        aria-label={t("header.toggleMenu", "Toggle menu")}
        disabled={!handleMenuToggle}
      >
        <MenuRoundedIcon sx={{ fontSize: 20 }} />
      </button>

      <h2 className={styles.pageTitle}>{resolvedTitle}</h2>

      <div className={styles.accountActions}>
        <Select
          variant="bare"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          aria-label={t("header.language", "Language")}
          className={styles.languageSelect}
        >
          <option value="az">{t("common.az", "AZ")}</option>
          <option value="en">{t("common.en", "EN")}</option>
          <option value="ru">{t("common.ru", "RU")}</option>
        </Select>

        <NotificationCenter />

        <button
          type="button"
          className={styles.profileButton}
          onClick={() => navigate(profilePath)}
          aria-label={t("header.openProfile", "Open profile page")}
        >
          <div className={styles.profileText}>
            <strong>{resolvedName}</strong>
            <span>{displayRole}</span>
          </div>
          <span className={styles.avatar}>{initials || "FX"}</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
