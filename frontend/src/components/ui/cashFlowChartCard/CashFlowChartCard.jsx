import styles from "./CashFlowChartCard.module.css";

const minBarHeight = 6;

function CashFlowChartCard({ trend = [] }) {
  const maxValue = Math.max(
    1,
    ...trend.map((item) => Number(item.income || 0)),
    ...trend.map((item) => Number(item.expense || 0)),
  );

  const getBarHeight = (value) => {
    const numeric = Number(value || 0);
    if (numeric <= 0) {
      return 0;
    }

    return Math.max(minBarHeight, (numeric / maxValue) * 100);
  };

  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <div>
          <h3>Monthly Cash Flow</h3>
          <p>Last 6 months performance</p>
        </div>
        <div className={styles.legend}>
          <span>
            <i className={styles.income} />
            Income
          </span>
          <span>
            <i className={styles.expense} />
            Expenses
          </span>
        </div>
      </div>

      <div className={styles.chart}>
        {trend.map((item) => (
          <div key={item.month_key} className={styles.group}>
            <div className={styles.bars}>
              <span
                className={styles.incomeBar}
                style={{ height: `${getBarHeight(item.income)}%` }}
              />
              <span
                className={styles.expenseBar}
                style={{ height: `${getBarHeight(item.expense)}%` }}
              />
            </div>
            <small>{item.month_label}</small>
          </div>
        ))}
      </div>
    </article>
  );
}

export default CashFlowChartCard;
