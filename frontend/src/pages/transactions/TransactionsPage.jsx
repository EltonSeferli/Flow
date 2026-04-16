import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "../../components/layouts/header/Header";
import AddRecordModal from "../../components/ui/addRecordModal/AddRecordModal";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import LedgerTable from "../../components/ui/ledgerTable/LedgerTable";
import QuickActionsCard from "../../components/ui/quickActionsCard/QuickActionsCard";
import ReconciliationCard from "../../components/ui/reconciliationCard/ReconciliationCard";
import SpendByCategoryCard from "../../components/ui/spendByCategoryCard/SpendByCategoryCard";
import TransactionReceiptModal from "../../components/ui/transactionReceiptModal/TransactionReceiptModal";
import TransactionFilterBar from "../../components/ui/transactionFilterBar/TransactionFilterBar";
import TransactionStatCard from "../../components/ui/transactionStatCard/TransactionStatCard";
import { financexApi } from "../../api/financexApi";
import { useTranslate } from "../../context/TranslateContext";
import { formatCurrency, formatDate } from "../../utils/format";
import styles from "./TransactionsPage.module.css";

const TRANSACTIONS_PAGE_SIZE = 10;
const initialFilters = {
  type: "",
  categoryId: "",
  accountId: "",
};

function TransactionsPage() {
  const { t } = useTranslate();
  const [transactions, setTransactions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isTransactionsLoading, setIsTransactionsLoading] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);
  const [recurringPayments, setRecurringPayments] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [spendItems, setSpendItems] = useState([]);
  const [error, setError] = useState("");
  const [isAddRecordOpen, setIsAddRecordOpen] = useState(false);
  const [addRecordError, setAddRecordError] = useState("");
  const [isAddingRecord, setIsAddingRecord] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  const loadTransactionsData = useCallback(
    async (page = 1, activeFilters = initialFilters) => {
      try {
        setError("");
        setIsTransactionsLoading(true);

        const [
          transactionsResponse,
          accountsData,
          categoriesData,
          goalsData,
          recurringData,
          monthlySummary,
          breakdown,
        ] = await Promise.all([
          financexApi.getTransactions({
            page,
            limit: TRANSACTIONS_PAGE_SIZE,
            type: activeFilters.type || undefined,
            categoryId: activeFilters.categoryId || undefined,
            accountId: activeFilters.accountId || undefined,
          }),
          financexApi.getAccounts(),
          financexApi.getCategories(),
          financexApi.getGoals(),
          financexApi.getRecurringPayments(),
          financexApi.getMonthlySummary(),
          financexApi.getCategoryBreakdown("EXPENSE"),
        ]);

        const paginatedItems =
          transactionsResponse?.items ||
          (Array.isArray(transactionsResponse) ? transactionsResponse : []);
        const pagination = transactionsResponse?.pagination || {};

        setTransactions(paginatedItems);
        setCurrentPage(Number(pagination.page) || page);
        setTotalItems(Number(pagination.totalItems) || paginatedItems.length);
        setTotalPages(Number(pagination.totalPages) || 1);
        setAccounts(accountsData || []);
        setCategories(Array.isArray(categoriesData) ? categoriesData : []);
        setGoals(Array.isArray(goalsData) ? goalsData : []);
        setRecurringPayments(Array.isArray(recurringData) ? recurringData : []);
        console.log("Categories loaded:", categoriesData);
        setSummary(monthlySummary || { income: 0, expense: 0 });
        setSpendItems(
          (breakdown?.breakdown || []).map((item) => ({
            name: item.category_name,
            value: Math.round(item.percentage),
          })),
        );
      } catch (loadError) {
        setError(
          loadError.message ||
            t("transactions.loadFailed", "Failed to load transactions list."),
        );
        console.error("Data loading error:", loadError);
      } finally {
        setIsTransactionsLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    void loadTransactionsData(1, filters);
  }, [filters, loadTransactionsData]);

  const transactionRows = useMemo(
    () =>
      (transactions || []).map((item) => {
        const currency =
          item.fromAccount?.currency || item.toAccount?.currency || "AZN";

        return {
          id: item.id,
          date: formatDate(item.transaction_date),
          description: item.description || item.type,
          type:
            item.type === "INCOME"
              ? t("transactions.typeIncome", "Income")
              : item.type === "EXPENSE"
                ? t("transactions.typeExpense", "Expense")
                : t("transactions.typeTransfer", "Transfer"),
          from: item.fromAccount?.name || "-",
          to: item.toAccount?.name || "-",
          category: item.category?.name || item.type,
          amount: `${item.type === "EXPENSE" ? "-" : "+"}${formatCurrency(item.amount, currency)}`,
        };
      }),
    [transactions, t],
  );

  const handleExportTransactions = useCallback(async () => {
    try {
      setError("");
      setIsExporting(true);

      const { blob, filename } = await financexApi.exportTransactions({
        type: filters.type || undefined,
        categoryId: filters.categoryId || undefined,
        accountId: filters.accountId || undefined,
      });

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = filename || "transactions-export.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (exportError) {
      setError(
        exportError.message ||
          t("transactions.exportFailed", "Excel export failed."),
      );
    } finally {
      setIsExporting(false);
    }
  }, [filters, t]);

  const visibleStartItem = transactionRows.length
    ? (currentPage - 1) * TRANSACTIONS_PAGE_SIZE + 1
    : 0;
  const visibleEndItem = transactionRows.length
    ? Math.min(visibleStartItem + transactionRows.length - 1, totalItems)
    : 0;

  const handleCreateTransaction = async (payload, onSuccess) => {
    setAddRecordError("");

    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      setAddRecordError(
        t(
          "transactions.amountMustBePositive",
          "Amount must be a positive numeric value.",
        ),
      );
      return;
    }

    if (payload.type === "INCOME" && !payload.to_account_id) {
      setAddRecordError(
        t(
          "transactions.incomeToAccountRequired",
          "To Account is required for INCOME.",
        ),
      );
      return;
    }

    if (payload.type === "EXPENSE" && !payload.from_account_id) {
      setAddRecordError(
        t(
          "transactions.expenseFromAccountRequired",
          "From Account is required for EXPENSE.",
        ),
      );
      return;
    }

    if (
      payload.type === "TRANSFER" &&
      (!payload.from_account_id || !payload.to_account_id)
    ) {
      setAddRecordError(
        t(
          "transactions.transferBothAccountsRequired",
          "Both From and To Account are required for TRANSFER.",
        ),
      );
      return;
    }

    if (
      payload.type === "TRANSFER" &&
      String(payload.from_account_id) === String(payload.to_account_id)
    ) {
      setAddRecordError(
        t(
          "transactions.transferAccountsMustDiffer",
          "From and To Account cannot be the same.",
        ),
      );
      return;
    }

    setIsAddingRecord(true);

    try {
      await financexApi.createTransaction(payload);
      await loadTransactionsData(currentPage, filters);
      onSuccess?.();
      setIsAddRecordOpen(false);
    } catch (createError) {
      setAddRecordError(
        createError.message ||
          t("transactions.createFailed", "Failed to create transaction."),
      );
    } finally {
      setIsAddingRecord(false);
    }
  };

  return (
    <section className={styles.page}>
      <Header
        title={t("transactions.pageTitle", "Transactions Ledger")}
        searchPlaceholder={t(
          "transactions.searchPlaceholder",
          "Search transactions...",
        )}
      />

      <div className={styles.metricsGrid}>
        <TransactionStatCard
          title={t("transactions.monthlyIncomes", "Monthly Incomes")}
          amount={formatCurrency(summary.income, "AZN")}
          trend={t("transactions.currentMonth", "Current month")}
          trendType="positive"
          icon={<AccountBalanceWalletRoundedIcon sx={{ fontSize: 16 }} />}
        />
        <TransactionStatCard
          title={t("transactions.monthlyExpenses", "Monthly Expenses")}
          amount={formatCurrency(summary.expense, "AZN")}
          trend={t("transactions.currentMonth", "Current month")}
          trendType="negative"
          icon={<TrendingDownRoundedIcon sx={{ fontSize: 16 }} />}
        />
        <QuickActionsCard
          onNewRecord={() => {
            setAddRecordError("");
            setIsAddRecordOpen(true);
          }}
          onExport={handleExportTransactions}
          isExporting={isExporting}
        />
      </div>

      <ErrorBanner message={error} />

      <div className={styles.ledgerSection}>
        <TransactionFilterBar
          startItem={visibleStartItem}
          endItem={visibleEndItem}
          totalItems={totalItems}
          filters={filters}
          categories={categories}
          accounts={accounts}
          onChange={(nextFilters) => {
            setFilters(nextFilters);
            setCurrentPage(1);
          }}
        />
        <LedgerTable
          rows={transactionRows}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={TRANSACTIONS_PAGE_SIZE}
          isLoading={isTransactionsLoading}
          onRowClick={(row) => {
            setSelectedTransaction(row);
            setIsReceiptOpen(true);
          }}
          onPageChange={(nextPage) => {
            if (
              nextPage === currentPage ||
              nextPage < 1 ||
              nextPage > totalPages
            ) {
              return;
            }

            void loadTransactionsData(nextPage, filters);
          }}
        />
      </div>

      <div className={styles.bottomGrid}>
        <SpendByCategoryCard items={spendItems} />
        <ReconciliationCard payments={recurringPayments} />
      </div>

      <AddRecordModal
        isOpen={isAddRecordOpen}
        accounts={accounts}
        categories={categories}
        goals={goals}
        onClose={() => {
          setIsAddRecordOpen(false);
          setAddRecordError("");
        }}
        onCreate={handleCreateTransaction}
        isSubmitting={isAddingRecord}
        error={addRecordError}
      />

      <TransactionReceiptModal
        isOpen={isReceiptOpen}
        transaction={selectedTransaction}
        onClose={() => {
          setIsReceiptOpen(false);
          setSelectedTransaction(null);
        }}
      />
    </section>
  );
}

export default TransactionsPage;
