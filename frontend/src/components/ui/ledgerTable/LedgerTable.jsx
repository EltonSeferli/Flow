import styles from "./LedgerTable.module.css";
import { useTranslate } from "../../../context/TranslateContext";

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
  const { t } = useTranslate();
  const hasRows = rows.length > 0;
  const startItem = hasRows ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = hasRows
    ? Math.min((currentPage - 1) * pageSize + rows.length, totalItems)
    : 0;

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t("components.ledgerTable.date", "Date")}</th>
              <th>
                {t("components.addRecordModal.description", "Description")}
              </th>
              <th>{t("components.ledgerTable.type", "Type")}</th>
              <th>
                {t("components.addRecordModal.fromAccount", "From Account")}
              </th>
              <th>{t("components.addRecordModal.toAccount", "To Account")}</th>
              <th>{t("components.addRecordModal.category", "Category")}</th>
              <th>{t("components.addRecordModal.amount", "Amount")}</th>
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
                      {row.type === "INCOME"
                        ? t("transactions.typeIncome", "Income")
                        : row.type === "EXPENSE"
                          ? t("transactions.typeExpense", "Expense")
                          : row.type === "TRANSFER"
                            ? t("transactions.typeTransfer", "Transfer")
                            : row.type}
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
                    ? t(
                        "components.ledgerTable.loading",
                        "Loading transactions...",
                      )
                    : t(
                        "components.ledgerTable.empty",
                        "No transactions found.",
                      )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.footer}>
        <p>
          {t("components.ledgerTable.itemsPerPage", "Items per page")}:{" "}
          <strong>{pageSize}</strong>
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
              {t("components.ledgerTable.previous", "Previous")}
            </button>
            <span className={styles.pageLabel}>
              {t("components.ledgerTable.page", "Page")} {currentPage} /{" "}
              {totalPages}
            </span>
            <button
              type="button"
              className={styles.pageButton}
              onClick={() => onPageChange?.(currentPage + 1)}
              disabled={isLoading || currentPage >= totalPages}
            >
              {t("components.ledgerTable.next", "Next")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LedgerTable;
