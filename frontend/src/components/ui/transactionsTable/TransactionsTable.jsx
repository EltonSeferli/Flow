import styles from "./TransactionsTable.module.css";
import { useTranslate } from "../../../context/TranslateContext";

function TransactionsTable({ rows }) {
  const { t } = useTranslate();

  return (
    <div className={styles.tableCard}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>{t("components.addRecordModal.description", "Description")}</th>
            <th>{t("accounts.title", "Account")}</th>
            <th>{t("components.ledgerTable.date", "Date")}</th>
            <th>{t("components.addRecordModal.category", "Category")}</th>
            <th>{t("components.addRecordModal.amount", "Amount")}</th>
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
    </div>
  );
}

export default TransactionsTable;
