import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import styles from "./RecurringObligationsTable.module.css";

function RecurringObligationsTable({ rows }) {
  return (
    <div className={styles.tableCard}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Beneficiary & Category</th>
            <th>Cycle</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className={row.status === "Cancelled" ? styles.fadedRow : ""}
            >
              <td>
                <div className={styles.nameCell}>
                  <span className={styles.iconWrap}>{row.icon}</span>
                  <div>
                    <strong>{row.name}</strong>
                    <p>{row.description}</p>
                  </div>
                </div>
              </td>
              <td>{row.cycle}</td>
              <td className={styles.amount}>{row.amount}</td>
              <td>
                <span
                  className={`${styles.tag} ${styles[row.status.toLowerCase()]}`}
                >
                  {row.status}
                </span>
              </td>
              <td>
                {row.status === "Cancelled" ? (
                  <button type="button" className={styles.actionBtn}>
                    <ReplayRoundedIcon sx={{ fontSize: 16 }} />
                  </button>
                ) : (
                  <button type="button" className={styles.actionBtn}>
                    <MoreVertRoundedIcon sx={{ fontSize: 16 }} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default RecurringObligationsTable;
