import styles from "./CashFlowChartCard.module.css";

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN"];
const incomeBars = [72, 86, 62, 92, 78, 98];
const expenseBars = [46, 52, 56, 41, 50, 37];

function CashFlowChartCard() {
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <div>
          <h3>Monthly Cash Flow</h3>
          <p>Performance comparison: H1 2024</p>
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
        {months.map((month, index) => (
          <div key={month} className={styles.group}>
            <div className={styles.bars}>
              <span
                className={styles.incomeBar}
                style={{ height: `${incomeBars[index]}%` }}
              />
              <span
                className={styles.expenseBar}
                style={{ height: `${expenseBars[index]}%` }}
              />
            </div>
            <small>{month}</small>
          </div>
        ))}
      </div>
    </article>
  );
}

export default CashFlowChartCard;
