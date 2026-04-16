import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import { formatCurrency } from "../../../utils/format";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./ExpenditureDistributionCard.module.css";

const palette = ["#1b2b98", "#7d8893", "#b4c8d6", "#8a8d96", "#d3dde5"];

const buildConicGradient = (segments = []) => {
  if (!segments.length) {
    return "conic-gradient(#d3dde5 0 100%)";
  }

  let cursor = 0;
  const parts = segments.map((item, index) => {
    const safePercent = Math.max(0, Number(item.percentage || 0));
    const start = cursor;
    const end = cursor + safePercent;
    cursor = end;

    return `${palette[index % palette.length]} ${start}% ${end}%`;
  });

  if (cursor < 100) {
    parts.push(`#d3dde5 ${cursor}% 100%`);
  }

  return `conic-gradient(${parts.join(", ")})`;
};

function ExpenditureDistributionCard({ segments = [], totalExpense = 0 }) {
  const { t } = useTranslate();
  const donutStyle = {
    background: buildConicGradient(segments),
  };

  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <div>
          <h3>
            {t(
              "components.expenditureDistribution.title",
              "Expenditure Distribution",
            )}
          </h3>
          <p>
            {t(
              "components.expenditureDistribution.subtitle",
              "Categorized by primary cost centers",
            )}
          </p>
        </div>
        <button type="button" className={styles.menuBtn}>
          <MoreVertRoundedIcon sx={{ fontSize: 18 }} />
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.donutWrap}>
          <div className={styles.donut} style={donutStyle}>
            <div className={styles.center}>
              <strong>{formatCurrency(totalExpense, "AZN")}</strong>
              <span>
                {t("components.expenditureDistribution.totalExp", "Total Exp")}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.legend}>
          {segments.length === 0 && (
            <div className={styles.legendRow}>
              <span>
                {t(
                  "components.expenditureDistribution.noExpenseData",
                  "No expense data",
                )}
              </span>
              <strong>0%</strong>
            </div>
          )}
          {segments.map((item) => (
            <div key={item.category_id} className={styles.legendRow}>
              <span>{item.category_name}</span>
              <strong>{Math.round(Number(item.percentage || 0))}%</strong>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

export default ExpenditureDistributionCard;
