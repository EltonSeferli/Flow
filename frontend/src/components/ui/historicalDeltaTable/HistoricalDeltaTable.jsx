import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./HistoricalDeltaTable.module.css";

function HistoricalDeltaTable({ rows, onDownload, isDownloading = false }) {
  const { t } = useTranslate();

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h3>
          {t("components.historicalDelta.title", "Historical Delta Analysis")}
        </h3>
        <button
          type="button"
          onClick={onDownload}
          disabled={isDownloading}
          aria-label={t(
            "components.historicalDelta.downloadExcel",
            "Download Excel",
          )}
        >
          {isDownloading ? (
            t("recurring.exporting", "Exporting...")
          ) : (
            <>
              <DownloadRoundedIcon sx={{ fontSize: 18 }} />
              <span>
                {t(
                  "components.historicalDelta.downloadExcel",
                  "Download Excel",
                )}
              </span>
            </>
          )}
        </button>
      </div>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>
                {t(
                  "components.historicalDelta.reportingPeriod",
                  "Reporting Period",
                )}
              </th>
              <th>
                {t("components.historicalDelta.grossRevenue", "Gross Revenue")}
              </th>
              <th>
                {t(
                  "components.historicalDelta.operatingCost",
                  "Operating Cost",
                )}
              </th>
              <th>{t("components.historicalDelta.netMargin", "Net Margin")}</th>
              <th>{t("components.historicalDelta.status", "Status")}</th>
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
      </div>
    </section>
  );
}

export default HistoricalDeltaTable;
