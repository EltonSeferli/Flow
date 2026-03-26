import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import styles from "./Header.module.css";
import { useSidebar } from "../../../context/SidebarContext";

function Header({
  title = "Dashboard Overview",
  searchPlaceholder = "Search accounts or data...",
  userName = "Anar Mammadov",
  userRole = "Premium User",
}) {
  const { toggleSidebar } = useSidebar();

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

      <button type="button" className={styles.notificationBtn}>
        <NotificationsNoneRoundedIcon sx={{ fontSize: 20 }} />
      </button>

      <div className={styles.profile}>
        <div className={styles.profileText}>
          <strong>{userName}</strong>
          <span>{userRole}</span>
        </div>
        <span className={styles.avatar}>AM</span>
      </div>
    </header>
  );
}

export default Header;
