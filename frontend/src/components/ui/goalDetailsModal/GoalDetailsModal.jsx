import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import Button from "../button/Button";
import styles from "./GoalDetailsModal.module.css";
import { formatCurrency, formatDate } from "../../../utils/format";
import { useTranslate } from "../../../context/TranslateContext";

const formatAmount = (value) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    Number(value) || 0,
  );

function GoalDetailsModal({
  isOpen,
  goal,
  isLoading = false,
  onClose,
  onEdit,
}) {
  const { t } = useTranslate();

  if (!isOpen) {
    return null;
  }

  const targetAmount = Number(goal?.target_amount) || 0;
  const currentAmount = Number(goal?.current_amount) || 0;
  const progressPercentage =
    goal?.progress_percentage !== undefined &&
    goal?.progress_percentage !== null
      ? Number(goal.progress_percentage) || 0
      : targetAmount > 0
        ? Math.min(100, Math.round((currentAmount / targetAmount) * 100))
        : 0;

  const transactions = Array.isArray(goal?.transactions)
    ? goal.transactions
    : [];
  const recurringPayments = Array.isArray(goal?.recurringPayments)
    ? goal.recurringPayments
    : [];

  return (
    <div className={styles.backdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-details-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.head}>
          <div>
            <p className={styles.kicker}>
              {t("components.goalDetails.kicker", "GOAL DETAILS")}
            </p>
            <h2 id="goal-details-title">
              {goal?.title ||
                t("components.goalDetails.titleFallback", "Goal Details")}
            </h2>
            <p className={styles.subtitle}>
              {goal?.description || t("goals.personalGoal", "Personal goal")}
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        {isLoading ? (
          <div className={styles.loadingState}>
            {t("components.goalDetails.loading", "Loading goal details...")}
          </div>
        ) : (
          <div className={styles.content}>
            <div className={styles.summaryGrid}>
              <article className={styles.summaryCard}>
                <CalendarMonthRoundedIcon className={styles.summaryIcon} />
                <span>{t("components.goalDetails.created", "Created")}</span>
                <strong>{formatDate(goal?.createdAt)}</strong>
              </article>

              <article className={styles.summaryCard}>
                <AutorenewRoundedIcon className={styles.summaryIcon} />
                <span>{t("goals.progress", "Progress")}</span>
                <strong>{progressPercentage}%</strong>
              </article>

              <article className={styles.summaryCard}>
                <ReceiptLongRoundedIcon className={styles.summaryIcon} />
                <span>{t("components.goalDetails.saved", "Saved")}</span>
                <strong>
                  {formatAmount(currentAmount)} / {formatAmount(targetAmount)}{" "}
                  AZN
                </strong>
              </article>
            </div>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h3>
                  {t(
                    "components.goalDetails.linkedRecurringPayments",
                    "Linked Recurring Payments",
                  )}
                </h3>
                <span>{recurringPayments.length}</span>
              </div>
              {recurringPayments.length > 0 ? (
                <div className={styles.list}>
                  {recurringPayments.map((item) => (
                    <article key={item.id} className={styles.listItem}>
                      <strong>{item.title}</strong>
                      <span>
                        {formatCurrency(
                          item.amount,
                          item.account?.currency || "AZN",
                        )}{" "}
                        • {formatDate(item.due_date)} • {item.status}
                      </span>
                    </article>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyText}>
                  {t(
                    "components.goalDetails.noRecurringLinked",
                    "No recurring payments linked yet.",
                  )}
                </p>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h3>
                  {t(
                    "components.goalDetails.paymentHistory",
                    "Payment History",
                  )}
                </h3>
                <span>{transactions.length}</span>
              </div>
              {transactions.length > 0 ? (
                <div className={styles.list}>
                  {transactions.map((item) => (
                    <article key={item.id} className={styles.listItem}>
                      <strong>{item.description || item.type}</strong>
                      <span>
                        {formatAmount(item.amount)} AZN •{" "}
                        {formatDate(item.transaction_date)}
                      </span>
                    </article>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyText}>
                  {t(
                    "components.goalDetails.noPaymentHistory",
                    "No payment history for this goal yet.",
                  )}
                </p>
              )}
            </section>

            <div className={styles.actions}>
              {onEdit ? (
                <Button variant="secondary" onClick={onEdit}>
                  {t("components.goalModal.editGoal", "Edit Goal")}
                </Button>
              ) : null}
              <Button onClick={onClose}>{t("common.close", "Close")}</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GoalDetailsModal;
