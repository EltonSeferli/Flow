import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import styles from "./HistoricalDeltaTable.module.css";

function HistoricalDeltaTable({ rows, onDownload, isDownloading = false }) {
  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h3>Historical Delta Analysis</h3>
        <button
          type="button"
          onClick={onDownload}
          disabled={isDownloading}
          aria-label="Download Excel"
        >
          {isDownloading ? (
            "Exporting..."
          ) : (
            <>
              <DownloadRoundedIcon sx={{ fontSize: 18 }} />
              <span>Download Excel</span>
            </>
          )}
        </button>
      </div>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Reporting Period</th>
            <th>Gross Revenue</th>
            <th>Operating Cost</th>
            <th>Net Margin</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id || row.period}>
              <td>{row.period}</td>
              <td>{row.revenue}</td>
              <td>{row.cost}</td>
              <td className={styles.margin}>{row.margin}</td>
              <td>
                <span className={styles.badge}>{row.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default HistoricalDeltaTable;
