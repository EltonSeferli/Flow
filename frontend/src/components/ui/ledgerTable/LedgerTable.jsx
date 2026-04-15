import styles from "./LedgerTable.module.css";

function LedgerTable({
  rows,
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  isLoading = false,
  onPageChange,
  onRowClick,
}) {
  const hasRows = rows.length > 0;
  const startItem = hasRows ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = hasRows
    ? Math.min((currentPage - 1) * pageSize + rows.length, totalItems)
    : 0;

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
          {hasRows ? (
            rows.map((row) => (
              <tr
                key={row.id}
                className={styles.clickableRow}
                onClick={() => onRowClick?.(row)}
              >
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
                    row.amount.startsWith("+")
                      ? styles.positive
                      : styles.negative
                  }
                >
                  {row.amount}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={7} className={styles.emptyCell}>
                {isLoading
                  ? "Loading transactions..."
                  : "No transactions found."}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className={styles.footer}>
        <p>
          Items per page: <strong>{pageSize}</strong>
        </p>
        <div className={styles.footerRight}>
          <p>
            {startItem}-{endItem} of {totalItems}
          </p>
          <div className={styles.paginationControls}>
            <button
              type="button"
              className={styles.pageButton}
              onClick={() => onPageChange?.(currentPage - 1)}
              disabled={isLoading || currentPage <= 1}
            >
              Previous
            </button>
            <span className={styles.pageLabel}>
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              className={styles.pageButton}
              onClick={() => onPageChange?.(currentPage + 1)}
              disabled={isLoading || currentPage >= totalPages}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LedgerTable;
