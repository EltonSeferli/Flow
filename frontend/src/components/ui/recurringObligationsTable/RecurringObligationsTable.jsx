import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import { useEffect, useRef, useState } from "react";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./RecurringObligationsTable.module.css";

function RecurringObligationsTable({ rows, onChangeStatus, onEditPayment }) {
  const { t } = useTranslate();
  const [openMenuRowId, setOpenMenuRowId] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (!menuRef.current) {
        return;
      }

      if (!menuRef.current.contains(event.target)) {
        setOpenMenuRowId(null);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);
    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
    };
  }, []);

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>
                {t(
                  "components.recurringObligations.beneficiaryAndCategory",
                  "Beneficiary & Category",
                )}
              </th>
              <th>{t("components.recurringObligations.cycle", "Cycle")}</th>
              <th>{t("components.addRecordModal.amount", "Amount")}</th>
              <th>{t("components.recurringObligations.status", "Status")}</th>
              <th>{t("components.recurringObligations.actions", "Actions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row.id}
                className={
                  (row.statusRaw || row.status) === "CANCELLED"
                    ? styles.fadedRow
                    : ""
                }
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
                  <div
                    className={styles.menuWrap}
                    ref={openMenuRowId === row.id ? menuRef : null}
                  >
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() =>
                        setOpenMenuRowId((current) =>
                          current === row.id ? null : row.id,
                        )
                      }
                    >
                      <MoreVertRoundedIcon sx={{ fontSize: 16 }} />
                    </button>

                    {openMenuRowId === row.id ? (
                      <div
                        className={`${styles.dropdown} ${index === rows.length - 1 ? styles.dropdownUp : ""}`}
                      >
                        <button
                          type="button"
                          className={styles.menuItem}
                          onClick={() => {
                            setOpenMenuRowId(null);
                            onChangeStatus?.(row);
                          }}
                        >
                          {t(
                            "components.recurringObligations.changeStatus",
                            "Change Status",
                          )}
                        </button>
                        <button
                          type="button"
                          className={styles.menuItem}
                          onClick={() => {
                            setOpenMenuRowId(null);
                            onEditPayment?.(row);
                          }}
                        >
                          {t(
                            "components.recurringObligations.editPayment",
                            "Edit Payment",
                          )}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RecurringObligationsTable;
