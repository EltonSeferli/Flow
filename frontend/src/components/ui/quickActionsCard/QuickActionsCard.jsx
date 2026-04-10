import AddCircleOutlineRoundedIcon from "@mui/icons-material/AddCircleOutlineRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import Button from "../button/Button";
import styles from "./QuickActionsCard.module.css";

function QuickActionsCard({ onNewRecord, onExport, isExporting = false }) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>Quick Actions</h3>
      <div className={styles.actions}>
        <Button size="sm" className={styles.primaryBtn} onClick={onNewRecord}>
          <AddCircleOutlineRoundedIcon sx={{ fontSize: 14 }} />
          New Record
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className={styles.secondaryBtn}
          onClick={onExport}
          disabled={isExporting}
        >
          <DownloadRoundedIcon sx={{ fontSize: 14 }} />
          {isExporting ? "Exporting..." : "Export"}
        </Button>
      </div>
    </article>
  );
}

export default QuickActionsCard;
