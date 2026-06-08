import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import IconButton from "@mui/material/IconButton";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { adminApi } from "../../api/adminApi";
import { useTranslate } from "../../context/TranslateContext";
import {
  formatCurrency,
  formatDate,
  formatStatusLabel,
} from "../../utils/format";
import AccountSummaryCard from "../../components/ui/accountSummaryCard/AccountSummaryCard";
import AddRecurringPaymentModal from "../../components/ui/addRecurringPaymentModal/AddRecurringPaymentModal";
import ChangeRecurringStatusModal from "../../components/ui/changeRecurringStatusModal/ChangeRecurringStatusModal";
import EditAccountModal from "../../components/ui/editAccountModal/EditAccountModal";
import ConfirmModal from "../../components/ui/confirmModal/ConfirmModal";
import RecurringObligationsTable from "../../components/ui/recurringObligationsTable/RecurringObligationsTable";
import GoalDetailsModal from "../../components/ui/goalDetailsModal/GoalDetailsModal";
import EditGoalModal from "../../components/ui/editGoalModal/EditGoalModal";
import Button from "../../components/ui/button/Button";
import styles from "./AdminUserDetails.module.css";

export default function AdminUserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslate();

  // User data
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Accounts
  const [accounts, setAccounts] = useState([]);
  const [accountsSliderIndex, setAccountsSliderIndex] = useState(0);
  const [accountsCardsPerView, setAccountsCardsPerView] = useState(3);

  // Transactions
  const [transactions, setTransactions] = useState([]);
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionTotal, setTransactionTotal] = useState(0);
  const [transactionPages, setTransactionPages] = useState(1);
  const [transactionsLoading, setTransactionsLoading] = useState(false);

  // Recurring Payments
  const [recurringPayments, setRecurringPayments] = useState([]);
  const [recurringPage, setRecurringPage] = useState(1);
  const [recurringTotal, setRecurringTotal] = useState(0);
  const [recurringPages, setRecurringPages] = useState(1);
  const [recurringLoading, setRecurringLoading] = useState(false);
  const [recurringEditModalOpen, setRecurringEditModalOpen] = useState(false);
  const [recurringEditError, setRecurringEditError] = useState("");
  const [recurringIsSaving, setRecurringIsSaving] = useState(false);
  const [recurringIsDeleting, setRecurringIsDeleting] = useState(false);
  const [recurringDeleteConfirmOpen, setRecurringDeleteConfirmOpen] =
    useState(false);
  const [editingRecurringId, setEditingRecurringId] = useState(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [statusIsSaving, setStatusIsSaving] = useState(false);
  const [statusRecurringId, setStatusRecurringId] = useState(null);

  // Goals
  const [goals, setGoals] = useState([]);
  const [goalsPage, setGoalsPage] = useState(1);
  const [goalsTotal, setGoalsTotal] = useState(0);
  const [goalsPages, setGoalsPages] = useState(1);
  const [goalsLoading, setGoalsLoading] = useState(false);
  const [goalEditModalOpen, setGoalEditModalOpen] = useState(false);
  const [goalEditError, setGoalEditError] = useState("");
  const [goalIsSaving, setGoalIsSaving] = useState(false);
  const [goalIsDeleting, setGoalIsDeleting] = useState(false);
  const [goalDeleteConfirmOpen, setGoalDeleteConfirmOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalEditForm, setGoalEditForm] = useState({
    title: "",
    description: "",
    target_amount: "",
    current_amount: "",
  });
  const [goalDetailsOpen, setGoalDetailsOpen] = useState(false);
  const [viewingGoal, setViewingGoal] = useState(null);

  // Modals
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: "",
    username: "",
    email: "",
    role: "USER",
    password: "",
  });
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Account Edit Modal
  const [showEditAccountModal, setShowEditAccountModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [accountEditForm, setAccountEditForm] = useState({
    name: "",
    type: "BANK",
    balance: "",
    currency: "AZN",
  });
  const [accountEditError, setAccountEditError] = useState("");
  const [isSavingAccount, setIsSavingAccount] = useState(false);

  // Responsive accounts slider
  useEffect(() => {
    const updateCardsPerView = () => {
      if (window.innerWidth <= 900) {
        setAccountsCardsPerView(1);
        return;
      }
      if (window.innerWidth <= 1260) {
        setAccountsCardsPerView(2);
        return;
      }
      setAccountsCardsPerView(3);
    };

    updateCardsPerView();
    window.addEventListener("resize", updateCardsPerView);
    return () => window.removeEventListener("resize", updateCardsPerView);
  }, []);

  // Load all user data
  useEffect(() => {
    loadUserData();
  }, [id]);

  // Load transactions when page changes
  useEffect(() => {
    if (user?.id) loadTransactions(transactionPage);
  }, [transactionPage, user?.id]);

  // Load recurring when page changes
  useEffect(() => {
    if (user?.id) loadRecurringPayments(recurringPage);
  }, [recurringPage, user?.id]);

  // Load goals when page changes
  useEffect(() => {
    if (user?.id) loadGoals(goalsPage);
  }, [goalsPage, user?.id]);

  const loadUserData = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getUserDetails(id);
      if (!res.ok) throw new Error(res.message || "Failed to load user");

      setUser(res.data.user);
      setEditForm({
        full_name: res.data.user.full_name || "",
        username: res.data.user.username || "",
        email: res.data.user.email || "",
        role: res.data.user.role || "USER",
        password: "",
      });

      // Load accounts
      const accRes = await adminApi.getAllAccounts(1, 50, id);
      if (accRes.ok) setAccounts(accRes.data.accounts || []);

      // Load transactions
      await loadTransactions(1);
      // Load recurring payments
      await loadRecurringPayments(1);
      // Load goals
      await loadGoals(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = async (page) => {
    try {
      setTransactionsLoading(true);
      const res = await adminApi.getUserTransactions(id, page, 10);
      if (res.ok) {
        setTransactions(res.data.transactions || []);
        setTransactionTotal(res.data.pagination?.total || 0);
        setTransactionPages(res.data.pagination?.pages || 1);
        setTransactionPage(page);
      } else {
        console.error("Failed to load transactions:", res.message);
      }
    } catch (err) {
      console.error("Transaction loading error:", err.message);
    } finally {
      setTransactionsLoading(false);
    }
  };

  const loadRecurringPayments = async (page) => {
    try {
      setRecurringLoading(true);
      const res = await adminApi.getUserRecurringPayments(
        user?.id || id,
        page,
        10,
      );
      if (res.ok) {
        setRecurringPayments(res.data.recurringPayments || []);
        setRecurringTotal(res.data.pagination?.total || 0);
        setRecurringPages(res.data.pagination?.pages || 1);
        setRecurringPage(page);
      } else {
        console.error("Failed to load recurring payments:", res.message);
      }
    } catch (err) {
      console.error("Recurring loading error:", err.message);
    } finally {
      setRecurringLoading(false);
    }
  };

  const loadGoals = async (page) => {
    try {
      setGoalsLoading(true);
      const res = await adminApi.getUserGoals(user?.id || id, page, 10);
      if (res.ok) {
        setGoals(res.data.goals || []);
        setGoalsTotal(res.data.pagination?.total || 0);
        setGoalsPages(res.data.pagination?.pages || 1);
        setGoalsPage(page);
      } else {
        console.error("Failed to load goals:", res.message);
      }
    } catch (err) {
      console.error("Goals loading error:", err.message);
    } finally {
      setGoalsLoading(false);
    }
  };

  const handleEditSave = async () => {
    setEditError("");
    if (!editForm.full_name?.trim() || !editForm.email?.trim()) {
      setEditError(t("admin.requiredFields", "All fields are required"));
      return;
    }

    try {
      setIsSavingEdit(true);
      const payload = {
        full_name: editForm.full_name,
        username: editForm.username,
        email: editForm.email,
        role: editForm.role,
      };
      if (editForm.password?.trim()) {
        payload.password = editForm.password;
      }

      const res = await adminApi.updateUser(id, payload);
      if (!res.ok) {
        setEditError(res.message || "Failed to update user");
      } else {
        setUser(res.data.user);
        setEditForm((prev) => ({
          ...prev,
          full_name: res.data.user.full_name || prev.full_name,
          username: res.data.user.username || prev.username,
          email: res.data.user.email || prev.email,
          role: res.data.user.role || prev.role,
          password: "",
        }));
        setShowEditModal(false);
      }
    } catch (err) {
      setEditError(err.message || "Failed to update user");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteUser = async () => {
    try {
      setIsDeleting(true);
      const res = await adminApi.deleteUser(id);
      if (!res.ok) {
        setError(res.message || "Failed to delete user");
      } else {
        navigate("/admin/users");
      }
    } catch (err) {
      setError(err.message || "Failed to delete user");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleEditAccount = (account) => {
    setSelectedAccount(account);
    setAccountEditForm({
      name: account.name || "",
      type: account.type || "BANK",
      balance: String(account.balance || ""),
      currency: account.currency || "AZN",
    });
    setAccountEditError("");
    setShowEditAccountModal(true);
  };

  const handleAccountEditChange = (e) => {
    const { name, value } = e.target;
    setAccountEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAccountEditSave = async () => {
    setAccountEditError("");
    if (!accountEditForm.name?.trim()) {
      setAccountEditError(
        t("accounts.nameRequired", "Account name is required"),
      );
      return;
    }

    try {
      setIsSavingAccount(true);
      const res = await adminApi.updateAccount(selectedAccount.id, {
        name: accountEditForm.name,
        type: accountEditForm.type,
        balance: Number(accountEditForm.balance) || 0,
        currency: accountEditForm.currency,
      });

      if (!res.ok) {
        setAccountEditError(res.message || "Failed to update account");
      } else {
        setAccounts((prev) =>
          prev.map((acc) =>
            acc.id === selectedAccount.id
              ? {
                  ...acc,
                  ...accountEditForm,
                  balance: Number(accountEditForm.balance),
                }
              : acc,
          ),
        );
        setShowEditAccountModal(false);
      }
    } catch (err) {
      setAccountEditError(err.message || "Failed to update account");
    } finally {
      setIsSavingAccount(false);
    }
  };

  const handleAccountDelete = async () => {
    try {
      setIsSavingAccount(true);
      const res = await adminApi.deleteAccount(selectedAccount.id);

      if (!res.ok) {
        setAccountEditError(res.message || "Failed to delete account");
      } else {
        setAccounts((prev) =>
          prev.filter((acc) => acc.id !== selectedAccount.id),
        );
        setShowEditAccountModal(false);
      }
    } catch (err) {
      setAccountEditError(err.message || "Failed to delete account");
    } finally {
      setIsSavingAccount(false);
    }
  };

  const recurringRows = useMemo(
    () =>
      (recurringPayments || []).map((item, index) => ({
        id: item.id,
        icon: ["🏠", "📶", "☁️", "💪"][index % 4],
        name: item.title,
        description: `${item.account?.name || t("recurring.unknownAccount", "Unknown account")} • ${t("recurring.duePrefix", "Due")} ${formatDate(item.due_date)}${item.goal?.title ? ` • ${t("recurring.goalPrefix", "Goal")} ${item.goal.title}` : ""}`,
        cycle:
          item.frequency === "ONE_TIME"
            ? t("recurring.oneTime", "One Time")
            : t("recurring.monthly", "Monthly"),
        amount: formatCurrency(item.amount, item.account?.currency || "AZN"),
        status: formatStatusLabel(item.status),
        statusRaw: item.status,
        statusLabel: formatStatusLabel(item.status),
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

  const handleOpenRecurringStatusModal = (row) => {
    setStatusError("");
    setStatusRecurringId(row.id);
    setStatusModalOpen(true);
  };

  const handleRecurringStatusChange = async (status, onSuccess) => {
    setStatusError("");

    if (!statusRecurringId) {
      setStatusError(
        t("recurring.statusNotFound", "Payment not found for status update."),
      );
      return;
    }

    setStatusIsSaving(true);

    try {
      await adminApi.updateUserRecurringStatus(
        user?.id || id,
        statusRecurringId,
        status,
      );
      await loadRecurringPayments(recurringPage);
      onSuccess?.();
      setStatusModalOpen(false);
      setStatusRecurringId(null);
    } catch (updateStatusError) {
      setStatusError(
        updateStatusError.message ||
          t("recurring.statusUpdateFailed", "Status update failed."),
      );
    } finally {
      setStatusIsSaving(false);
    }
  };

  const handleOpenRecurringEdit = (row) => {
    setEditingRecurringId(row.id);
    setRecurringEditError("");
    setRecurringDeleteConfirmOpen(false);
    setRecurringEditModalOpen(true);
  };

  const handleEditRecurringPayment = async (payload, onSuccess) => {
    setRecurringEditError("");

    if (!editingRecurringId) {
      setRecurringEditError(
        t(
          "recurring.updateMissing",
          "Recurring payment to edit was not found.",
        ),
      );
      return;
    }

    if (!payload.title) {
      setRecurringEditError(
        t("recurring.titleRequired", "Payment title is required."),
      );
      return;
    }

    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      setRecurringEditError(
        t(
          "recurring.amountMustBePositive",
          "Amount must be a positive numeric value.",
        ),
      );
      return;
    }

    if (!payload.account_id) {
      setRecurringEditError(
        t("recurring.accountRequired", "Account selection is required."),
      );
      return;
    }

    if (!payload.due_date) {
      setRecurringEditError(
        t("recurring.dueDateRequired", "Due date is required."),
      );
      return;
    }

    if (
      !payload.frequency ||
      !["MONTHLY", "ONE_TIME"].includes(payload.frequency)
    ) {
      setRecurringEditError(
        t("recurring.paymentTypeRequired", "Payment type is required."),
      );
      return;
    }

    setRecurringIsSaving(true);

    try {
      await adminApi.updateUserRecurringPayment(
        user?.id || id,
        editingRecurringId,
        payload,
      );
      await loadRecurringPayments(recurringPage);
      onSuccess?.();
      setRecurringEditModalOpen(false);
      setEditingRecurringId(null);
    } catch (updateError) {
      setRecurringEditError(
        updateError?.message ||
          t("recurring.updateFailed", "Failed to update recurring payment."),
      );
    } finally {
      setRecurringIsSaving(false);
    }
  };

  const handleDeleteRecurringPayment = async () => {
    setRecurringEditError("");
    if (!editingRecurringId) {
      setRecurringEditError(
        t(
          "recurring.deleteMissing",
          "Recurring payment to delete was not found.",
        ),
      );
      return;
    }

    setRecurringDeleteConfirmOpen(true);
  };

  const handleConfirmDeleteRecurringPayment = async () => {
    if (!editingRecurringId) {
      return;
    }

    setRecurringIsDeleting(true);

    try {
      await adminApi.deleteUserRecurringPayment(
        user?.id || id,
        editingRecurringId,
      );
      await loadRecurringPayments(recurringPage);
      setRecurringEditModalOpen(false);
      setEditingRecurringId(null);
      setRecurringDeleteConfirmOpen(false);
    } catch (deleteError) {
      setRecurringEditError(
        deleteError?.message ||
          t("recurring.deleteFailed", "Failed to delete recurring payment."),
      );
    } finally {
      setRecurringIsDeleting(false);
    }
  };

  const handleOpenGoalEdit = (goal) => {
    setEditingGoalId(goal.id);
    setGoalEditForm({
      title: goal.title || "",
      description: goal.description || "",
      target_amount: goal.target_amount?.toString() || "",
      current_amount: goal.current_amount?.toString() || "",
    });
    setGoalEditError("");
    setGoalDeleteConfirmOpen(false);
    setGoalEditModalOpen(true);
  };

  const handleEditGoal = async (payload, onSuccess) => {
    setGoalEditError("");

    if (!editingGoalId) {
      setGoalEditError(t("goals.updateMissing", "Goal to edit was not found."));
      return;
    }

    if (!payload.title) {
      setGoalEditError(t("goals.titleRequired", "Goal title is required."));
      return;
    }

    if (!Number.isFinite(payload.target_amount) || payload.target_amount <= 0) {
      setGoalEditError(
        t("goals.targetAmountPositive", "Target amount must be positive."),
      );
      return;
    }

    if (
      !Number.isFinite(payload.current_amount) ||
      payload.current_amount < 0
    ) {
      setGoalEditError(
        t(
          "goals.currentAmountNonnegative",
          "Current amount must be non-negative.",
        ),
      );
      return;
    }

    if (payload.current_amount > payload.target_amount) {
      setGoalEditError(
        t("goals.currentExceedsTarget", "Current amount cannot exceed target."),
      );
      return;
    }

    setGoalIsSaving(true);

    try {
      await adminApi.updateUserGoal(user?.id || id, editingGoalId, payload);
      await loadGoals(goalsPage);
      onSuccess?.();
      setGoalEditModalOpen(false);
      setEditingGoalId(null);
    } catch (updateError) {
      setGoalEditError(
        updateError?.message ||
          t("goals.updateFailed", "Failed to update goal."),
      );
    } finally {
      setGoalIsSaving(false);
    }
  };

  const handleDeleteGoal = async () => {
    setGoalEditError("");
    if (!editingGoalId) {
      setGoalEditError(
        t("goals.deleteMissing", "Goal to delete was not found."),
      );
      return;
    }

    setGoalDeleteConfirmOpen(true);
  };

  const handleConfirmDeleteGoal = async () => {
    if (!editingGoalId) {
      return;
    }

    setGoalIsDeleting(true);

    try {
      await adminApi.deleteUserGoal(user?.id || id, editingGoalId);
      await loadGoals(goalsPage);
      setGoalEditModalOpen(false);
      setEditingGoalId(null);
      setGoalDeleteConfirmOpen(false);
    } catch (deleteError) {
      setGoalEditError(
        deleteError?.message ||
          t("goals.deleteFailed", "Failed to delete goal."),
      );
    } finally {
      setGoalIsDeleting(false);
    }
  };

  const accountCards = useMemo(() => {
    return accounts.map((account) => (
      <AccountSummaryCard
        key={account.id}
        title={account.name}
        accountType={account.type || "BANK"}
        balance={formatCurrency(account.balance, account.currency)}
        currency={account.currency}
        onDetailsClick={() => handleEditAccount(account)}
      />
    ));
  }, [accounts]);

  const visibleAccountCards = accountCards.slice(
    accountsSliderIndex,
    accountsSliderIndex + accountsCardsPerView,
  );

  const handleAccountsNext = () => {
    if (accountsSliderIndex + accountsCardsPerView < accountCards.length) {
      setAccountsSliderIndex(accountsSliderIndex + 1);
    }
  };

  const handleAccountsPrev = () => {
    if (accountsSliderIndex > 0) {
      setAccountsSliderIndex(accountsSliderIndex - 1);
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>{t("common.loading", "Loading...")}</div>
    );
  }

  if (error && !user) {
    return <div className={styles.error}>{error}</div>;
  }

  if (!user) {
    return (
      <div className={styles.empty}>
        {t("admin.userNotFound", "User not found")}
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Error Banner */}
      {error && <div className={styles.errorBanner}>{error}</div>}

      {/* Hero Section */}
      <div className={styles.heroSection}>
        <div className={styles.heroContent}>
          <h1>{user.full_name}</h1>
          <p className={styles.heroSubtitle}>{user.email}</p>
          <p className={styles.heroMeta}>
            {t("admin.role", "Role")}: <strong>{user.role}</strong> •{" "}
            {t("admin.joined", "Joined")}: {formatDate(user.created_at)}
          </p>
        </div>
        <div className={styles.heroActions}>
          <IconButton
            onClick={() => setShowEditModal(true)}
            title={t("admin.edit", "Edit")}
            className={styles.actionBtn}
          >
            <EditRoundedIcon />
          </IconButton>
          <IconButton
            onClick={() => setShowDeleteConfirm(true)}
            title={t("admin.delete", "Delete")}
            className={styles.actionBtn}
          >
            <DeleteOutlineRoundedIcon />
          </IconButton>
        </div>
      </div>

      {/* Accounts Section */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2>
            {t("admin.accounts", "Accounts")} ({accounts.length})
          </h2>
          {accounts.length > 0 && (
            <div className={styles.sliderControls}>
              <IconButton
                onClick={handleAccountsPrev}
                disabled={accountsSliderIndex === 0}
                size="small"
              >
                <ChevronLeftRoundedIcon />
              </IconButton>
              <span className={styles.sliderInfo}>
                {accountsSliderIndex + 1}-
                {Math.min(
                  accountsSliderIndex + accountsCardsPerView,
                  accountCards.length,
                )}{" "}
                of {accountCards.length}
              </span>
              <IconButton
                onClick={handleAccountsNext}
                disabled={
                  accountsSliderIndex + accountsCardsPerView >=
                  accountCards.length
                }
                size="small"
              >
                <ChevronRightRoundedIcon />
              </IconButton>
            </div>
          )}
        </div>
        <div className={styles.accountsSlider}>
          {visibleAccountCards.length > 0 ? (
            visibleAccountCards
          ) : (
            <p className={styles.empty}>
              {t("admin.noAccounts", "No accounts found")}
            </p>
          )}
        </div>
      </section>

      {/* Transactions Section */}
      <section className={styles.section}>
        <h2>{t("admin.transactions", "Transactions")}</h2>
        {transactionsLoading ? (
          <p className={styles.loading}>{t("common.loading", "Loading...")}</p>
        ) : transactions.length > 0 ? (
          <>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t("transactions.date", "Date")}</th>
                    <th>{t("transactions.description", "Description")}</th>
                    <th>{t("transactions.type", "Type")}</th>
                    <th>{t("transactions.amount", "Amount")}</th>
                    <th>{t("transactions.account", "Account")}</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>{formatDate(tx.transactionDate)}</td>
                      <td>{tx.description}</td>
                      <td>
                        <span
                          className={`${styles.badge} ${styles[tx.type?.toLowerCase()]}`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className={styles.amount}>
                        <span
                          className={
                            tx.type === "EXPENSE"
                              ? styles.expense
                              : styles.income
                          }
                        >
                          {formatCurrency(tx.amount, "AZN")}
                        </span>
                      </td>
                      <td>{tx.fromAccount?.name || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {transactionPages > 1 && (
              <div className={styles.pagination}>
                <button
                  onClick={() =>
                    setTransactionPage(Math.max(1, transactionPage - 1))
                  }
                  disabled={transactionPage === 1}
                  className={styles.paginationBtn}
                >
                  {t("common.previous", "Previous")}
                </button>
                <span>
                  {t("common.page", "Page")} {transactionPage}{" "}
                  {t("common.of", "of")} {transactionPages}
                </span>
                <button
                  onClick={() =>
                    setTransactionPage(
                      Math.min(transactionPages, transactionPage + 1),
                    )
                  }
                  disabled={transactionPage === transactionPages}
                  className={styles.paginationBtn}
                >
                  {t("common.next", "Next")}
                </button>
              </div>
            )}
          </>
        ) : (
          <p className={styles.empty}>
            {t("admin.noTransactions", "No transactions found")}
          </p>
        )}
      </section>

      {/* Recurring Payments Section */}
      <section className={styles.section}>
        <h2>{t("admin.recurringPayments", "Recurring Payments")}</h2>
        {recurringLoading ? (
          <p className={styles.loading}>{t("common.loading", "Loading...")}</p>
        ) : recurringRows.length > 0 ? (
          <>
            <RecurringObligationsTable
              rows={recurringRows}
              onChangeStatus={handleOpenRecurringStatusModal}
              onEditPayment={handleOpenRecurringEdit}
            />
            {recurringPages > 1 && (
              <div className={styles.pagination}>
                <button
                  onClick={() =>
                    setRecurringPage(Math.max(1, recurringPage - 1))
                  }
                  disabled={recurringPage === 1}
                  className={styles.paginationBtn}
                >
                  {t("common.previous", "Previous")}
                </button>
                <span>
                  {t("common.page", "Page")} {recurringPage}{" "}
                  {t("common.of", "of")} {recurringPages}
                </span>
                <button
                  onClick={() =>
                    setRecurringPage(
                      Math.min(recurringPages, recurringPage + 1),
                    )
                  }
                  disabled={recurringPage === recurringPages}
                  className={styles.paginationBtn}
                >
                  {t("common.next", "Next")}
                </button>
              </div>
            )}
          </>
        ) : (
          <p className={styles.empty}>
            {t("admin.noRecurringPayments", "No recurring payments found")}
          </p>
        )}
      </section>

      {/* Goals Section */}
      <section className={styles.section}>
        <h2>{t("admin.goals", "Goals")}</h2>
        {goalsLoading ? (
          <p className={styles.loading}>{t("common.loading", "Loading...")}</p>
        ) : goals.length > 0 ? (
          <>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t("goals.name", "Name")}</th>
                    <th>{t("goals.targetAmount", "Target Amount")}</th>
                    <th>{t("goals.currentAmount", "Current Amount")}</th>
                    <th>{t("goals.progress", "Progress")}</th>
                    <th>{t("common.actions", "Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {goals.map((goal) => {
                    const progress = goal.target_amount
                      ? Math.round(
                          (goal.current_amount / goal.target_amount) * 100,
                        )
                      : 0;
                    return (
                      <tr key={goal.id}>
                        <td>{goal.title}</td>
                        <td>{formatCurrency(goal.target_amount, "AZN")}</td>
                        <td>{formatCurrency(goal.current_amount, "AZN")}</td>
                        <td>
                          <div className={styles.progressBar}>
                            <div
                              className={styles.progressFill}
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                            <span className={styles.progressText}>
                              {progress}%
                            </span>
                          </div>
                        </td>
                        <td>
                          <IconButton
                            size="small"
                            onClick={() => {
                              setViewingGoal(goal);
                              setGoalDetailsOpen(true);
                            }}
                            title={t("common.info", "View Details")}
                          >
                            <InfoOutlinedIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditingGoalId(goal.id);
                              setGoalDeleteConfirmOpen(true);
                            }}
                            title={t("common.delete", "Delete")}
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {goalsPages > 1 && (
              <div className={styles.pagination}>
                <button
                  onClick={() => setGoalsPage(Math.max(1, goalsPage - 1))}
                  disabled={goalsPage === 1}
                  className={styles.paginationBtn}
                >
                  {t("common.previous", "Previous")}
                </button>
                <span>
                  {t("common.page", "Page")} {goalsPage} {t("common.of", "of")}{" "}
                  {goalsPages}
                </span>
                <button
                  onClick={() =>
                    setGoalsPage(Math.min(goalsPages, goalsPage + 1))
                  }
                  disabled={goalsPage === goalsPages}
                  className={styles.paginationBtn}
                >
                  {t("common.next", "Next")}
                </button>
              </div>
            )}
          </>
        ) : (
          <p className={styles.empty}>{t("admin.noGoals", "No goals found")}</p>
        )}
      </section>

      {/* Edit User Modal */}
      {showEditModal && (
        <div
          className={styles.modalOverlay}
          onClick={() => setShowEditModal(false)}
        >
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>{t("admin.editUser", "Edit User")}</h2>

            {editError && <div className={styles.modalError}>{editError}</div>}

            <div className={styles.formGroup}>
              <label>{t("admin.fullName", "Full Name")}</label>
              <input
                type="text"
                value={editForm.full_name}
                onChange={(e) =>
                  setEditForm({ ...editForm, full_name: e.target.value })
                }
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroup}>
              <label>{t("admin.username", "Username")}</label>
              <input
                type="text"
                value={editForm.username}
                onChange={(e) =>
                  setEditForm({ ...editForm, username: e.target.value })
                }
                className={styles.formInput}
                placeholder={t("profile.usernamePlaceholder", "your_username")}
              />
            </div>

            <div className={styles.formGroup}>
              <label>{t("admin.email", "Email")}</label>
              <input
                type="email"
                value={editForm.email}
                onChange={(e) =>
                  setEditForm({ ...editForm, email: e.target.value })
                }
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroup}>
              <label>{t("admin.role", "Role")}</label>
              <select
                value={editForm.role}
                onChange={(e) =>
                  setEditForm({ ...editForm, role: e.target.value })
                }
                className={styles.formInput}
              >
                <option value="USER">{t("admin.user", "User")}</option>
                <option value="ADMIN">{t("admin.admin", "Admin")}</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label>
                {t("admin.newPassword", "New Password (leave empty to keep)")}
              </label>
              <input
                type="password"
                value={editForm.password}
                onChange={(e) =>
                  setEditForm({ ...editForm, password: e.target.value })
                }
                className={styles.formInput}
                placeholder={t("admin.optional", "Optional")}
              />
            </div>

            <div className={styles.modalActions}>
              <Button
                type="button"
                onClick={handleEditSave}
                disabled={isSavingEdit}
                variant="primary"
              >
                {isSavingEdit
                  ? t("common.saving", "Saving...")
                  : t("common.save", "Save")}
              </Button>
              <Button
                type="button"
                onClick={() => setShowEditModal(false)}
                variant="secondary"
              >
                {t("common.cancel", "Cancel")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title={t("admin.deleteUser", "Delete User")}
        message={t(
          "admin.deleteUserConfirm",
          `Are you sure you want to delete ${user.full_name}? This action cannot be undone.`,
        )}
        confirmLabel={t("common.delete", "Delete")}
        cancelLabel={t("common.cancel", "Cancel")}
        variant="danger"
        onConfirm={handleDeleteUser}
        onCancel={() => setShowDeleteConfirm(false)}
        isLoading={isDeleting}
      />

      <AddRecurringPaymentModal
        key={`admin-edit-recurring-${editingRecurringId || "none"}-${recurringEditModalOpen ? "open" : "closed"}`}
        isOpen={recurringEditModalOpen}
        title={t("recurring.editTitle", "Edit Recurring Payment")}
        description={t(
          "recurring.editDescription",
          "Update recurring payment details and due date.",
        )}
        submitLabel={t("recurring.saveChanges", "Save Changes")}
        accounts={accounts}
        goals={goals}
        initialValues={
          recurringRows.find((row) => row.id === editingRecurringId)
            ? {
                title:
                  recurringRows.find((row) => row.id === editingRecurringId)
                    ?.titleRaw || "",
                amount:
                  recurringRows.find((row) => row.id === editingRecurringId)
                    ?.amountRaw ?? "",
                due_date:
                  recurringRows.find((row) => row.id === editingRecurringId)
                    ?.dueDateRaw || "",
                account_id:
                  recurringRows.find((row) => row.id === editingRecurringId)
                    ?.accountIdRaw || "",
                goal_id:
                  recurringRows.find((row) => row.id === editingRecurringId)
                    ?.goalIdRaw || "",
                frequency:
                  recurringRows.find((row) => row.id === editingRecurringId)
                    ?.frequencyRaw || "MONTHLY",
              }
            : undefined
        }
        error={recurringEditError}
        isSubmitting={recurringIsSaving}
        isDeleting={recurringIsDeleting}
        deleteLabel={t("recurring.deletePayment", "Delete Payment")}
        onClose={() => {
          setRecurringEditModalOpen(false);
          setEditingRecurringId(null);
          setRecurringEditError("");
          setRecurringDeleteConfirmOpen(false);
        }}
        onCreate={handleEditRecurringPayment}
        onDelete={handleDeleteRecurringPayment}
      />

      <ConfirmModal
        isOpen={recurringDeleteConfirmOpen}
        title={t("recurring.confirmDeleteTitle", "Delete Payment")}
        message={t(
          "recurring.confirmDeleteMessage",
          "Delete this recurring payment? This action cannot be undone.",
        )}
        confirmLabel={t("confirm.delete", "Delete")}
        cancelLabel={t("confirm.cancel", "Cancel")}
        variant="danger"
        isLoading={recurringIsDeleting}
        onCancel={() => setRecurringDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDeleteRecurringPayment}
      />

      <ChangeRecurringStatusModal
        isOpen={statusModalOpen}
        payment={recurringRows.find((row) => row.id === statusRecurringId)}
        error={statusError}
        isSubmitting={statusIsSaving}
        onClose={() => {
          setStatusModalOpen(false);
          setStatusRecurringId(null);
          setStatusError("");
        }}
        onSubmit={handleRecurringStatusChange}
      />

      {/* Edit Account Modal */}
      <EditAccountModal
        isOpen={showEditAccountModal}
        formState={accountEditForm}
        error={accountEditError}
        isSaving={isSavingAccount}
        onChange={handleAccountEditChange}
        onClose={() => setShowEditAccountModal(false)}
        onSave={handleAccountEditSave}
        onDelete={handleAccountDelete}
      />

      <EditGoalModal
        isOpen={goalEditModalOpen && Boolean(editingGoalId)}
        formState={goalEditForm}
        error={goalEditError}
        isSaving={goalIsSaving}
        onChange={setGoalEditForm}
        onClose={() => {
          if (!goalIsSaving && !goalIsDeleting) {
            setGoalEditModalOpen(false);
            setGoalEditError("");
          }
        }}
        onSave={(payload) =>
          handleEditGoal(payload, () => {
            /* onSuccess handled inside handleEditGoal */
          })
        }
        onDelete={handleDeleteGoal}
      />

      <ConfirmModal
        isOpen={goalDeleteConfirmOpen}
        title={t("admin.deleteGoal", "Delete Goal")}
        message={t(
          "admin.deleteGoalConfirm",
          "Are you sure you want to delete this goal? This action cannot be undone.",
        )}
        isSubmitting={goalIsDeleting}
        onConfirm={handleConfirmDeleteGoal}
        onCancel={() => {
          setGoalDeleteConfirmOpen(false);
          setEditingGoalId(null);
        }}
      />

      <GoalDetailsModal
        isOpen={goalDetailsOpen}
        goal={viewingGoal}
        onClose={() => {
          setGoalDetailsOpen(false);
          setViewingGoal(null);
        }}
        onEdit={() => {
          if (viewingGoal) {
            handleOpenGoalEdit(viewingGoal);
            setGoalDetailsOpen(false);
            setViewingGoal(null);
          }
        }}
      />
    </div>
  );
}
