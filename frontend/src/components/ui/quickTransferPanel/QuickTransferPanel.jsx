import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import Button from "../button/Button";
import styles from "./QuickTransferPanel.module.css";

function QuickTransferPanel() {
  return (
    <section className={styles.panel}>
      <div className={styles.titleRow}>
        <span className={styles.iconWrap}>
          <SwapHorizRoundedIcon sx={{ fontSize: 16 }} />
        </span>
        <h3>Quick Transfer between Accounts</h3>
      </div>

      <div className={styles.formGrid}>
        <label className={styles.field}>
          <span>From Account</span>
          <button type="button" className={styles.selectBtn}>
            Pasha Bank - Main
            <KeyboardArrowDownRoundedIcon sx={{ fontSize: 16 }} />
          </button>
        </label>

        <div className={styles.arrow}>→</div>

        <label className={styles.field}>
          <span>To Account</span>
          <button type="button" className={styles.selectBtn}>
            Select Destination
            <KeyboardArrowDownRoundedIcon sx={{ fontSize: 16 }} />
          </button>
        </label>

        <label className={styles.field}>
          <span>Amount (AZN)</span>
          <input type="number" placeholder="0.00" className={styles.input} />
        </label>
      </div>

      <div className={styles.actions}>
        <Button>Confirm Transfer</Button>
      </div>
    </section>
  );
}

export default QuickTransferPanel;
