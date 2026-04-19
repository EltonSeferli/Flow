import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import SavingsRoundedIcon from "@mui/icons-material/SavingsRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import QueryStatsRoundedIcon from "@mui/icons-material/QueryStatsRounded";
import AutoGraphRoundedIcon from "@mui/icons-material/AutoGraphRounded";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../../components/layouts/header/Header";
import Button from "../../components/ui/button/Button";
import AddAccountModal from "../../components/ui/addAccountModal/AddAccountModal";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import TransactionsTable from "../../components/ui/transactionsTable/TransactionsTable";
import WalletCard from "../../components/ui/walletCard/WalletCard";
import { financexApi } from "../../api/financexApi";
import { useAuth } from "../../context/AuthContext";
import { useTranslate } from "../../context/TranslateContext";
import { formatCurrency, formatDate } from "../../utils/format";
import styles from "./DashboardPage.module.css";

function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslate();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [error, setError] = useState("");
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);

  const displayName = useMemo(() => {
    const rawName = String(user?.full_name || "").trim();
    if (!rawName) {
      return t("dashboard.fallbackUser", "user");
    }

    return rawName.split(" ").filter(Boolean)[0] || rawName;
  }, [t, user?.full_name]);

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
      setError(
        loadError.message ||
          t("dashboard.loadFailed", "Dashboard data failed to load."),
      );
    }
  };

  useEffect(() => {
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
      note: t("dashboard.accountNote", "{type} account", {
        type: account.type,
      }),
      tone: ["neutral", "info", "primary"][index % 3],
    }));
  }, [accounts, t]);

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

  const isDashboardEmpty =
    walletCards.length === 0 && transactionRows.length === 0;

  return (
    <section className={styles.page}>
      <Header />

      {!isDashboardEmpty ? (
        <div className={styles.heroRow}>
          <div className={styles.heroText}>
            <h1>
              {t("dashboard.welcome", "Welcome, {name}.", {
                name: displayName,
              })}
            </h1>
            <p>
              {t(
                "dashboard.heroSubtitle",
                "Your most important financial indicators are here today.",
              )}
            </p>
          </div>
          <div className={styles.heroActions}>
            <div className={styles.metricPill}>
              <span>{t("dashboard.income", "Income")}</span>
              <strong>{formatCurrency(summary.income, "AZN")}</strong>
            </div>
            <div className={`${styles.metricPill} ${styles.metricPillPrimary}`}>
              <span>{t("dashboard.expense", "Expense")}</span>
              <strong>{formatCurrency(summary.expense, "AZN")}</strong>
            </div>
          </div>
        </div>
      ) : null}

      <ErrorBanner message={error} />

      {isDashboardEmpty ? (
        <section className={styles.emptyCenterWrap}>
          <div className={styles.emptyIllustration} aria-hidden="true">
            <span className={styles.emptyIllustrationBack} />
            <span className={styles.emptyIllustrationFront}>
              <AccountBalanceWalletRoundedIcon sx={{ fontSize: 44 }} />
            </span>
          </div>

          <article className={styles.emptyStateCard}>
            <h2>
              {t("dashboard.emptyTitle", "Welcome to your finance world!")}
            </h2>
            <p>
              {t(
                "dashboard.emptyDescription",
                "There is no data to show yet. Add accounts or create transactions to start managing your finances.",
              )}
            </p>

            <div className={styles.emptyStateActions}>
              <Button onClick={() => setIsAddAccountOpen(true)}>
                {t("dashboard.createFirstAccount", "+ Create First Account")}
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate("/transactions")}
              >
                {t("dashboard.followGuide", "View guide")}
              </Button>
            </div>

            <div className={styles.emptyHighlights}>
              <div className={styles.emptyHighlightItem}>
                <span>
                  <VerifiedUserRoundedIcon sx={{ fontSize: 18 }} />
                </span>
                <p>{t("dashboard.secureBanking", "Secure banking")}</p>
              </div>
              <div className={styles.emptyHighlightItem}>
                <span>
                  <QueryStatsRoundedIcon sx={{ fontSize: 18 }} />
                </span>
                <p>{t("dashboard.preciseReporting", "Accurate reporting")}</p>
              </div>
              <div className={styles.emptyHighlightItem}>
                <span>
                  <AutoGraphRoundedIcon sx={{ fontSize: 18 }} />
                </span>
                <p>{t("dashboard.futurePlanning", "Future planning")}</p>
              </div>
            </div>
          </article>
        </section>
      ) : null}

      {!isDashboardEmpty ? (
        <>
          <div>
            <p className={styles.sectionTitle}>
              {t("dashboard.walletOverview", "Wallet Overview")}
            </p>
            <div className={styles.walletGrid}>
              {walletCards.map((card) => (
                <WalletCard key={card.id} {...card} />
              ))}
            </div>
          </div>

          <div>
            <div className={styles.transactionsHead}>
              <p className={styles.sectionTitle}>
                {t("dashboard.recentTransactions", "Recent Transactions")}
              </p>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => navigate("/transactions")}
              >
                {t("dashboard.viewAll", "View All")}
              </button>
            </div>
            <TransactionsTable rows={transactionRows} />
          </div>
        </>
      ) : null}

      <footer className={styles.footer}>
        <span>
          {t(
            "dashboard.footerRights",
            "© 2023 Project: FinancePro. All rights reserved.",
          )}
        </span>
        <div className={styles.footerLinks}>
          <span>{t("dashboard.support", "Support")}</span>
          <span>{t("dashboard.privacy", "Privacy Policy")}</span>
          <span>{t("dashboard.apiStatus", "API Status")}</span>
        </div>
      </footer>

      <AddAccountModal
        isOpen={isAddAccountOpen}
        onClose={() => setIsAddAccountOpen(false)}
        onCreated={loadDashboardData}
        selectedAccount={null}
      />
    </section>
  );
}

export default DashboardPage;
