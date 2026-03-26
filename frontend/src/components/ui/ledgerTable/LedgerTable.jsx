import styles from "./LedgerTable.module.css";

function LedgerTable({ rows }) {
  return (
    <div className={styles.tableCard}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Type</th>
            <th>From Account</th>
            <th>To Account</th>
            <th>Category</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className={styles.dateCell}>{row.date}</td>
              <td className={styles.descCell}>{row.description}</td>
              <td>
                <span
                  className={`${styles.tag} ${styles[row.type.toLowerCase()]}`}
                >
                  {row.type}
                </span>
              </td>
              <td>{row.from}</td>
              <td>{row.to}</td>
              <td>
                <span className={styles.category}>{row.category}</span>
              </td>
              <td
                className={
                  row.amount.startsWith("+") ? styles.positive : styles.negative
                }
              >
                {row.amount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={styles.footer}>
        <p>
          Items per page: <strong>20</strong>
        </p>
        <p>1-10 of 1,240</p>
      </div>
    </div>
  );
}

export default LedgerTable;
