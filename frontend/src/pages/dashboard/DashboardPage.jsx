import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import SavingsRoundedIcon from "@mui/icons-material/SavingsRounded";
import { useEffect, useMemo, useState } from "react";
import Header from "../../components/layouts/header/Header";
import Button from "../../components/ui/button/Button";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import TransactionsTable from "../../components/ui/transactionsTable/TransactionsTable";
import WalletCard from "../../components/ui/walletCard/WalletCard";
import { financexApi } from "../../api/financexApi";
import { formatCurrency, formatDate } from "../../utils/format";
import styles from "./DashboardPage.module.css";

function DashboardPage() {
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setError("");

        const [accountsData, transactionsData, monthlySummary] =
          await Promise.all([
            financexApi.getAccounts(),
            financexApi.getTransactions({ page: 1, limit: 6 }),
            financexApi.getMonthlySummary(),
          ]);

        const transactionItems =
          transactionsData?.items ||
          (Array.isArray(transactionsData) ? transactionsData : []);

        setAccounts(accountsData || []);
        setTransactions(transactionItems.slice(0, 6));
        setSummary(monthlySummary || { income: 0, expense: 0 });
      } catch (loadError) {
        setError(loadError.message || "Dashboard datasi yuklenmedi.");
      }
    };

    void loadDashboardData();
  }, []);

  const walletCards = useMemo(() => {
    const iconByType = {
      CASH: <AccountBalanceWalletRoundedIcon sx={{ fontSize: 18 }} />,
      BANK: <AccountBalanceRoundedIcon sx={{ fontSize: 18 }} />,
      CREDIT: <SavingsRoundedIcon sx={{ fontSize: 18 }} />,
    };

    return (accounts || []).slice(0, 3).map((account, index) => ({
      id: account.id,
      icon: iconByType[account.type] || iconByType.CASH,
      title: account.name,
      amount: `${formatCurrency(account.balance, account.currency)} ${account.currency}`,
      note: `${account.type} account`,
      tone: ["neutral", "info", "primary"][index % 3],
    }));
  }, [accounts]);

  const transactionRows = useMemo(
    () =>
      (transactions || []).map((item) => {
        const currency =
          item.fromAccount?.currency || item.toAccount?.currency || "AZN";
        const sign = item.type === "EXPENSE" ? "-" : "+";

        return {
          id: item.id,
          description: item.description || item.type,
          account: item.fromAccount?.name || item.toAccount?.name || "-",
          date: formatDate(item.transaction_date),
          category: item.category?.name || item.type,
          amount: `${sign}${formatCurrency(item.amount, currency)}`,
        };
      }),
    [transactions],
  );

  return (
    <section className={styles.page}>
      <Header />

      <div className={styles.heroRow}>
        <div className={styles.heroText}>
          <h1>Good morning, Anar.</h1>
          <p>Here is what&apos;s happening with your finances today.</p>
        </div>
        <div className={styles.heroActions}>
          <Button variant="secondary">
            Income: {formatCurrency(summary.income, "AZN")}
          </Button>
          <Button>Expense: {formatCurrency(summary.expense, "AZN")}</Button>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div>
        <p className={styles.sectionTitle}>Wallet Overview</p>
        <div className={styles.walletGrid}>
          {walletCards.map((card) => (
            <WalletCard key={card.id} {...card} />
          ))}
        </div>
      </div>

      <div>
        <div className={styles.transactionsHead}>
          <p className={styles.sectionTitle}>Recent Transactions</p>
          <button type="button" className={styles.linkBtn}>
            View All
          </button>
        </div>
        <TransactionsTable rows={transactionRows} />
      </div>

      <footer className={styles.footer}>
        <span>© 2023 Project: FinancePro. All rights reserved.</span>
        <div className={styles.footerLinks}>
          <span>Support</span>
          <span>Privacy Policy</span>
          <span>API Status</span>
        </div>
      </footer>
    </section>
  );
}

export default DashboardPage;
