import styles from "./TransactionsTable.module.css";

function TransactionsTable({ rows }) {
  return (
    <div className={styles.tableCard}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Description</th>
            <th>Account</th>
            <th>Date</th>
            <th>Category</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className={styles.descCell}>{row.description}</td>
              <td>{row.account}</td>
              <td>{row.date}</td>
              <td>
                <span className={styles.tag}>{row.category}</span>
              </td>
              <td className={row.amount.startsWith("+") ? styles.positive : styles.negative}>
                {row.amount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default TransactionsTable;
