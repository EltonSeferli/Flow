import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import { useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import { useSidebar } from "../../../context/SidebarContext";
import { useAuth } from "../../../context/AuthContext";
import NotificationCenter from "./NotificationCenter";

function Header({
  title = "Dashboard Overview",
  searchPlaceholder = "Search accounts or data...",
  userName,
  userRole = "Premium User",
}) {
  const { toggleSidebar } = useSidebar();
  const { user } = useAuth();
  const navigate = useNavigate();
  const resolvedName = userName || user?.full_name || "FinanceX User";
  const resolvedRole = user?.role || userRole;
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
        aria-label="Toggle menu"
      >
        <MenuRoundedIcon sx={{ fontSize: 20 }} />
      </button>

      <h2 className={styles.pageTitle}>{title}</h2>

      <label className={styles.searchWrap}>
        <SearchRoundedIcon sx={{ fontSize: 18 }} />
        <input
          type="search"
          placeholder={searchPlaceholder}
          className={styles.searchInput}
        />
      </label>

      <div className={styles.accountActions}>
        <NotificationCenter />

        <button
          type="button"
          className={styles.profileButton}
          onClick={() => navigate("/profile")}
          aria-label="Open profile page"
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
