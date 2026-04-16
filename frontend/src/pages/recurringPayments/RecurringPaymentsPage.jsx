import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import WifiRoundedIcon from "@mui/icons-material/WifiRounded";
import CloudRoundedIcon from "@mui/icons-material/CloudRounded";
import FitnessCenterRoundedIcon from "@mui/icons-material/FitnessCenterRounded";
import { useEffect, useMemo, useState } from "react";
import Header from "../../components/layouts/header/Header";
import AddRecurringPaymentModal from "../../components/ui/addRecurringPaymentModal/AddRecurringPaymentModal";
import Button from "../../components/ui/button/Button";
import CalendarPreviewCard from "../../components/ui/calendarPreviewCard/CalendarPreviewCard";
import ChangeRecurringStatusModal from "../../components/ui/changeRecurringStatusModal/ChangeRecurringStatusModal";
import ConfirmModal from "../../components/ui/confirmModal/ConfirmModal";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import OptimizationInsightCard from "../../components/ui/optimizationInsightCard/OptimizationInsightCard";
import RecurringBurdenInsightCard from "../../components/ui/recurringBurdenInsightCard/RecurringBurdenInsightCard";
import RecurringMetricCard from "../../components/ui/recurringMetricCard/RecurringMetricCard";
import RecurringObligationsTable from "../../components/ui/recurringObligationsTable/RecurringObligationsTable";
import { financexApi } from "../../api/financexApi";
import {
  formatCurrency,
  formatDate,
  formatStatusLabel,
} from "../../utils/format";
import { useTranslate } from "../../context/TranslateContext";
import styles from "./RecurringPaymentsPage.module.css";

const ICON_BY_INDEX = [
  <HomeRoundedIcon sx={{ fontSize: 16 }} />,
  <WifiRoundedIcon sx={{ fontSize: 16 }} />,
  <CloudRoundedIcon sx={{ fontSize: 16 }} />,
  <FitnessCenterRoundedIcon sx={{ fontSize: 16 }} />,
];

function RecurringPaymentsPage() {
  const { t } = useTranslate();
  const [recurringPayments, setRecurringPayments] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [error, setError] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addError, setAddError] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editError, setEditError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [editingRecurringId, setEditingRecurringId] = useState(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);
  const [statusRecurringId, setStatusRecurringId] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const loadRecurringPayments = async () => {
    try {
      setError("");
      const [paymentsData, accountsData, goalsData, monthlySummary] =
        await Promise.all([
          financexApi.getRecurringPayments(),
          financexApi.getAccounts(),
          financexApi.getGoals(),
          financexApi.getMonthlySummary(),
        ]);

      const data = paymentsData;
      setRecurringPayments(data || []);
      setAccounts(accountsData || []);
      setGoals(Array.isArray(goalsData) ? goalsData : []);
      setSummary(monthlySummary || { income: 0, expense: 0 });
    } catch (loadError) {
      setError(
        loadError.message ||
          t("recurring.loadFailed", "Recurring payments failed to load."),
      );
    }
  };

  useEffect(() => {
    void loadRecurringPayments();
  }, []);

  const monthlyBurden = useMemo(() => {
    return (recurringPayments || [])
      .filter((item) => item.status === "PENDING")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }, [recurringPayments]);

  const burdenPercent = useMemo(() => {
    const income = Number(summary.income || 0);
    if (income === 0) return 0;
    return (monthlyBurden / income) * 100;
  }, [monthlyBurden, summary.income]);

  const metrics = useMemo(() => {
    const pending = (recurringPayments || []).filter(
      (item) => item.status === "PENDING",
    );

    const upcomingTotal = pending.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0,
    );

    const nearestDue = pending
      .slice()
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))[0];

    return [
      {
        id: 1,
        label: t("recurring.upcomingTotal", "Upcoming Total"),
        value: formatCurrency(upcomingTotal, "AZN"),
        subText: "/ month",
      },
      {
        id: 2,
        label: t("recurring.activeRecurring", "Active Recurring"),
        value: String(pending.length),
        subText: t("recurring.schedules", "schedules"),
      },
      {
        id: 3,
        label: t("recurring.nextDueDate", "Next Due Date"),
        value: nearestDue ? formatDate(nearestDue.due_date) : "-",
        subText: nearestDue
          ? nearestDue.title
          : t("recurring.noPendingSchedule", "No pending schedule"),
      },
    ];
  }, [recurringPayments, t]);

  const recurringRows = useMemo(
    () =>
      (recurringPayments || [])
        .filter((item) => item.status === "PENDING")
        .map((item, index) => ({
          id: item.id,
          icon: ICON_BY_INDEX[index % ICON_BY_INDEX.length],
          name: item.title,
          description: `${item.account?.name || t("recurring.unknownAccount", "Unknown account")} • ${t("recurring.duePrefix", "Due")} ${formatDate(item.due_date)}${item.goal?.title ? ` • ${t("recurring.goalPrefix", "Goal")} ${item.goal.title}` : ""}`,
          cycle:
            item.frequency === "ONE_TIME"
              ? t("recurring.oneTime", "One Time")
              : t("recurring.monthly", "Monthly"),
          amount: formatCurrency(item.amount, item.account?.currency || "AZN"),
          status: formatStatusLabel(item.status),
          statusRaw: item.status,
          titleRaw: item.title,
          amountRaw: Number(item.amount),
          dueDateRaw: item.due_date,
          accountIdRaw: item.account_id,
          goalIdRaw: item.goal_id || "",
          goalTitleRaw: item.goal?.title || "",
          frequencyRaw: item.frequency || "MONTHLY",
        })),
    [recurringPayments, t],
  );

  const handleOpenStatusModal = (row) => {
    setStatusError("");
    setStatusRecurringId(row.id);
    setIsStatusModalOpen(true);
  };

  const handleStatusChange = async (status, onSuccess) => {
    setStatusError("");

    if (!statusRecurringId) {
      setStatusError(
        t("recurring.statusNotFound", "Payment not found for status update."),
      );
      return;
    }

    setIsStatusUpdating(true);

    try {
      await financexApi.updateRecurringStatus(statusRecurringId, status);
      await loadRecurringPayments();
      onSuccess?.();
      setIsStatusModalOpen(false);
      setStatusRecurringId(null);
    } catch (updateStatusError) {
      setStatusError(
        updateStatusError.message ||
          t("recurring.statusUpdateFailed", "Status update failed."),
      );
    } finally {
      setIsStatusUpdating(false);
    }
  };

  const handleCreateRecurringPayment = async (payload, onSuccess) => {
    setAddError("");

    if (!payload.title) {
      setAddError(t("recurring.titleRequired", "Payment title is required."));
      return;
    }

    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      setAddError(
        t(
          "recurring.amountMustBePositive",
          "Amount must be a positive numeric value.",
        ),
      );
      return;
    }

    if (!payload.account_id) {
      setAddError(
        t("recurring.accountRequired", "Account selection is required."),
      );
      return;
    }

    if (payload.goal_id) {
      const goalExists = (goals || []).some(
        (goal) => String(goal.id) === String(payload.goal_id),
      );

      if (!goalExists) {
        setAddError(
          t("recurring.goalNotFound", "Selected goal does not exist."),
        );
        return;
      }
    }

    const accountExists = (accounts || []).some(
      (account) => Number(account.id) === Number(payload.account_id),
    );
    if (!accountExists) {
      setAddError(
        t(
          "recurring.accountNotFound",
          "Selected account does not exist. Refresh and try again.",
        ),
      );
      return;
    }

    if (!payload.due_date) {
      setAddError(t("recurring.dueDateRequired", "Due date is required."));
      return;
    }

    if (!["MONTHLY", "ONE_TIME"].includes(payload.frequency)) {
      setAddError(
        t("recurring.paymentTypeRequired", "Payment type is required."),
      );
      return;
    }

    setIsAdding(true);

    try {
      await financexApi.createRecurringPayment(payload);
      await loadRecurringPayments();
      onSuccess?.();
      setIsAddOpen(false);
    } catch (createError) {
      const message =
        createError?.message ||
        t("recurring.createFailed", "Failed to create recurring payment.");

      if (message.includes("status: 404")) {
        setAddError(
          t(
            "recurring.endpointMissingCreate",
            "Recurring payment endpoint not found. Restart backend and try again.",
          ),
        );
      } else {
        setAddError(message);
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleOpenEditPayment = (row) => {
    setEditError("");
    setEditingRecurringId(row.id);
    setIsEditOpen(true);
  };

  const handleEditRecurringPayment = async (payload, onSuccess) => {
    setEditError("");

    if (!editingRecurringId) {
      setEditError(
        t(
          "recurring.updateMissing",
          "Recurring payment to edit was not found.",
        ),
      );
      return;
    }

    if (!payload.title) {
      setEditError(t("recurring.titleRequired", "Payment title is required."));
      return;
    }

    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      setEditError(
        t(
          "recurring.amountMustBePositive",
          "Amount must be a positive numeric value.",
        ),
      );
      return;
    }

    if (!payload.account_id) {
      setEditError(
        t("recurring.accountRequired", "Account selection is required."),
      );
      return;
    }

    if (payload.goal_id) {
      const goalExists = (goals || []).some(
        (goal) => String(goal.id) === String(payload.goal_id),
      );

      if (!goalExists) {
        setEditError(
          t("recurring.goalNotFound", "Selected goal does not exist."),
        );
        return;
      }
    }

    if (!payload.due_date) {
      setEditError(t("recurring.dueDateRequired", "Due date is required."));
      return;
    }

    if (!["MONTHLY", "ONE_TIME"].includes(payload.frequency)) {
      setEditError(
        t("recurring.paymentTypeRequired", "Payment type is required."),
      );
      return;
    }

    setIsEditing(true);

    try {
      await financexApi.updateRecurringPayment(editingRecurringId, payload);
      await loadRecurringPayments();
      onSuccess?.();
      setIsEditOpen(false);
      setEditingRecurringId(null);
    } catch (updateError) {
      setEditError(
        updateError?.message ||
          t("recurring.updateFailed", "Failed to update recurring payment."),
      );
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteRecurringPayment = async () => {
    setEditError("");

    if (!editingRecurringId) {
      setEditError(
        t(
          "recurring.deleteMissing",
          "Recurring payment to delete was not found.",
        ),
      );
      return;
    }

    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDeleteRecurringPayment = async () => {
    if (!editingRecurringId) {
      return;
    }

    setIsDeleting(true);

    try {
      await financexApi.deleteRecurringPayment(editingRecurringId);
      await loadRecurringPayments();
      setIsEditOpen(false);
      setEditingRecurringId(null);
      setIsDeleteConfirmOpen(false);
    } catch (deleteError) {
      const message =
        deleteError?.message ||
        t("recurring.deleteFailed", "Failed to delete recurring payment.");

      if (message.includes("status: 404")) {
        setEditError(
          t(
            "recurring.endpointMissingDelete",
            "Delete endpoint not found. Restart backend and try again.",
          ),
        );
        return;
      }

      setEditError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportRecurringPayments = async () => {
    try {
      setError("");
      setIsExporting(true);

      const { blob, filename } = await financexApi.exportRecurringPayments();

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = filename || "recurring-payments.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (exportError) {
      setError(
        exportError.message ||
          t("recurring.exportFailed", "Recurring export failed."),
      );
    } finally {
      setIsExporting(false);
    }
  };

  const editingRecurring = recurringRows.find(
    (row) => row.id === editingRecurringId,
  );

  const statusRecurring = recurringRows.find(
    (row) => row.id === statusRecurringId,
  );

  return (
    <section className={styles.page}>
      <Header
        title={t("recurring.pageTitle", "System / Recurring Payments")}
        searchPlaceholder={t(
          "recurring.searchPlaceholder",
          "Search schedules...",
        )}
      />

      <div className={styles.hero}>
        <div className={styles.heroText}>
          <h1>{t("recurring.heroTitle", "Scheduled Obligations")}</h1>
          <p>
            {t(
              "recurring.heroSubtitle",
              "Review and manage your automated financial commitments.",
            )}
          </p>
        </div>

        <div className={styles.heroActions}>
          <Button
            variant="secondary"
            onClick={handleExportRecurringPayments}
            disabled={isExporting}
          >
            {isExporting
              ? t("recurring.exporting", "Exporting...")
              : t("recurring.exportReport", "Export Report")}
          </Button>
          <Button
            onClick={() => {
              setAddError("");
              setIsAddOpen(true);
            }}
          >
            {t("recurring.addPayment", "Add Payment")}
          </Button>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className={styles.metricsGrid}>
        {metrics.map((metric) => (
          <RecurringMetricCard key={metric.id} {...metric} />
        ))}
      </div>

      <RecurringObligationsTable
        rows={recurringRows}
        onChangeStatus={handleOpenStatusModal}
        onEditPayment={handleOpenEditPayment}
      />

      <div className={styles.bottomGrid}>
        <RecurringBurdenInsightCard
          burdenPercent={burdenPercent}
          monthlyIncome={Number(summary.income || 0)}
          monthlyBurden={monthlyBurden}
        />
        <CalendarPreviewCard payments={recurringPayments} />
      </div>

      <AddRecurringPaymentModal
        key={`add-recurring-${isAddOpen ? "open" : "closed"}`}
        isOpen={isAddOpen}
        accounts={accounts}
        goals={goals}
        error={addError}
        isSubmitting={isAdding}
        onClose={() => {
          setIsAddOpen(false);
          setAddError("");
        }}
        onCreate={handleCreateRecurringPayment}
      />

      <AddRecurringPaymentModal
        key={`edit-recurring-${editingRecurringId || "none"}-${isEditOpen ? "open" : "closed"}`}
        isOpen={isEditOpen}
        title={t("recurring.editTitle", "Edit Recurring Payment")}
        description={t(
          "recurring.editDescription",
          "Update recurring payment details and due date.",
        )}
        submitLabel={t("recurring.saveChanges", "Save Changes")}
        accounts={accounts}
        goals={goals}
        initialValues={{
          title: editingRecurring?.titleRaw || "",
          amount: editingRecurring?.amountRaw ?? "",
          due_date: editingRecurring?.dueDateRaw || "",
          account_id: editingRecurring?.accountIdRaw || "",
          goal_id: editingRecurring?.goalIdRaw || "",
          frequency: editingRecurring?.frequencyRaw || "MONTHLY",
        }}
        error={editError}
        isSubmitting={isEditing}
        isDeleting={isDeleting}
        deleteLabel={t("recurring.deletePayment", "Delete Payment")}
        onClose={() => {
          setIsEditOpen(false);
          setEditingRecurringId(null);
          setEditError("");
          setIsDeleteConfirmOpen(false);
        }}
        onCreate={handleEditRecurringPayment}
        onDelete={handleDeleteRecurringPayment}
      />

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title={t("recurring.confirmDeleteTitle", "Delete Payment")}
        message={t(
          "recurring.confirmDeleteMessage",
          "Delete this recurring payment? This action cannot be undone.",
        )}
        confirmLabel={t("confirm.delete", "Delete")}
        cancelLabel={t("confirm.cancel", "Cancel")}
        variant="danger"
        isLoading={isDeleting}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDeleteRecurringPayment}
      />

      <ChangeRecurringStatusModal
        isOpen={isStatusModalOpen}
        payment={statusRecurring}
        error={statusError}
        isSubmitting={isStatusUpdating}
        onClose={() => {
          setIsStatusModalOpen(false);
          setStatusRecurringId(null);
          setStatusError("");
        }}
        onSubmit={handleStatusChange}
      />
    </section>
  );
}

export default RecurringPaymentsPage;
