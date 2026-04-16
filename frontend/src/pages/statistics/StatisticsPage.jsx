import { useEffect, useMemo, useState } from "react";
import Header from "../../components/layouts/header/Header";
import CashFlowChartCard from "../../components/ui/cashFlowChartCard/CashFlowChartCard";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import ExpenditureDistributionCard from "../../components/ui/expenditureDistributionCard/ExpenditureDistributionCard";
import FinancialHealthSummaryCard from "../../components/ui/financialHealthSummaryCard/FinancialHealthSummaryCard";
import HistoricalDeltaTable from "../../components/ui/historicalDeltaTable/HistoricalDeltaTable";
import MiniStatCard from "../../components/ui/miniStatCard/MiniStatCard";
import { financexApi } from "../../api/financexApi";
import { useTranslate } from "../../context/TranslateContext";
import { formatCurrency } from "../../utils/format";
import styles from "./StatisticsPage.module.css";

function StatisticsPage() {
  const { t } = useTranslate();
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [expenseBreakdown, setExpenseBreakdown] = useState([]);
  const [incomeBreakdown, setIncomeBreakdown] = useState([]);
  const [cashFlowTrend, setCashFlowTrend] = useState([]);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStatisticsData = async () => {
      try {
        setError("");

        const [
          monthlySummary,
          expenseData,
          incomeData,
          cashFlowData,
          accountsData,
        ] = await Promise.all([
          financexApi.getMonthlySummary(),
          financexApi.getCategoryBreakdown("EXPENSE"),
          financexApi.getCategoryBreakdown("INCOME"),
          financexApi.getCashFlowTrend(),
          financexApi.getAccounts(),
        ]);

        setSummary(monthlySummary || { income: 0, expense: 0 });
        setExpenseBreakdown(
          [...(expenseData?.breakdown || [])].sort(
            (a, b) => Number(b.total_amount) - Number(a.total_amount),
          ),
        );
        setIncomeBreakdown(
          [...(incomeData?.breakdown || [])].sort(
            (a, b) => Number(b.total_amount) - Number(a.total_amount),
          ),
        );
        setExpenseTotal(Number(expenseData?.total_amount || 0));
        setCashFlowTrend(cashFlowData?.trend || []);
        setAccounts(accountsData || []);
      } catch (loadError) {
        setError(
          loadError.message ||
            t("statistics.loadFailed", "Statistics data failed to load."),
        );
      }
    };

    void loadStatisticsData();
  }, []);

  const deltaRows = useMemo(() => {
    return cashFlowTrend
      .slice()
      .reverse()
      .map((item) => {
        const income = Number(item.income || 0);
        const expense = Number(item.expense || 0);
        const margin = income - expense;

        return {
          id: item.month_key,
          period: item.month_label,
          revenue: formatCurrency(income, "AZN"),
          cost: formatCurrency(expense, "AZN"),
          margin: `${margin >= 0 ? "+" : ""}${formatCurrency(margin, "AZN")}`,
          status:
            item.month_key ===
            cashFlowTrend[cashFlowTrend.length - 1]?.month_key
              ? t("statistics.live", "Live")
              : t("statistics.closed", "Closed"),
        };
      });
  }, [cashFlowTrend, t]);

  const totalAccountBalance = accounts.reduce(
    (sum, account) => sum + Number(account.balance || 0),
    0,
  );
  const expenseToIncomePercent =
    Number(summary.income) === 0
      ? 0
      : Math.round((Number(summary.expense) / Number(summary.income)) * 100);

  const handleExportStatistics = async () => {
    try {
      setError("");
      setIsExporting(true);

      const { blob, filename } = await financexApi.exportStatistics();

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = filename || "statistics-export.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (exportError) {
      setError(
        exportError.message ||
          t("statistics.exportFailed", "Excel export failed."),
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section className={styles.page}>
      <Header
        title={t("statistics.pageTitle", "Statistics & Analytics")}
        searchPlaceholder={t(
          "statistics.searchPlaceholder",
          "Search report...",
        )}
      />

      <FinancialHealthSummaryCard
        availableBalance={formatCurrency(totalAccountBalance, "AZN")}
        availableBalanceValue={totalAccountBalance}
        monthlyIncome={formatCurrency(summary.income, "AZN")}
        pendingDebts={formatCurrency(summary.expense, "AZN")}
        ratioValue={expenseToIncomePercent}
        ratioLabel={t(
          "statistics.ratioLabel",
          "{value}% expense to income ratio",
          {
            value: expenseToIncomePercent,
          },
        )}
      />

      <ErrorBanner message={error} />

      <div className={styles.chartsGrid}>
        <CashFlowChartCard trend={cashFlowTrend} />
        <ExpenditureDistributionCard
          totalExpense={expenseTotal}
          segments={expenseBreakdown}
        />
      </div>

      <div className={styles.miniStatsGrid}>
        <MiniStatCard
          title={t("statistics.totalAccountBalance", "Total Account Balance")}
          value={formatCurrency(totalAccountBalance, "AZN")}
          accent="primary"
        />
        <MiniStatCard
          title={t("statistics.topIncomeCategory", "Top Income Category")}
          value={
            incomeBreakdown[0]?.category_name ||
            t("statistics.notAvailable", "N/A")
          }
          badge={
            incomeBreakdown[0]
              ? `${Math.round(incomeBreakdown[0].percentage)}%`
              : undefined
          }
        />
        <MiniStatCard
          title={t("statistics.topExpenseCategory", "Top Expense Category")}
          value={
            expenseBreakdown[0]?.category_name ||
            t("statistics.notAvailable", "N/A")
          }
          badge={
            expenseBreakdown[0]
              ? `${Math.round(expenseBreakdown[0].percentage)}%`
              : undefined
          }
        />
      </div>

      <HistoricalDeltaTable
        rows={deltaRows}
        onDownload={handleExportStatistics}
        isDownloading={isExporting}
      />
    </section>
  );
}

export default StatisticsPage;
