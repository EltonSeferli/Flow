import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import Header from "../../components/layouts/header/Header";
import LedgerTable from "../../components/ui/ledgerTable/LedgerTable";
import QuickActionsCard from "../../components/ui/quickActionsCard/QuickActionsCard";
import ReconciliationCard from "../../components/ui/reconciliationCard/ReconciliationCard";
import SpendByCategoryCard from "../../components/ui/spendByCategoryCard/SpendByCategoryCard";
import TransactionFilterBar from "../../components/ui/transactionFilterBar/TransactionFilterBar";
import TransactionStatCard from "../../components/ui/transactionStatCard/TransactionStatCard";
import styles from "./TransactionsPage.module.css";

const transactionRows = [
  {
    id: 1,
    date: "Oct 24, 2024",
    description: "AWS Infrastructure Billing",
    type: "Expense",
    from: "Corporate Ops Checking",
    to: "Amazon Web Services",
    category: "IT Services",
    amount: "-$2,450.00",
  },
  {
    id: 2,
    date: "Oct 23, 2024",
    description: "Global Tech Solutions - Q3 Payout",
    type: "Income",
    from: "External Client (Wire)",
    to: "Primary Treasury AC",
    category: "Consulting",
    amount: "+$15,800.00",
  },
  {
    id: 3,
    date: "Oct 22, 2024",
    description: "Internal Sweep Transfer",
    type: "Transfer",
    from: "Payroll Reserve",
    to: "Checking-004",
    category: "Operations",
    amount: "$5,000.00",
  },
  {
    id: 4,
    date: "Oct 21, 2024",
    description: "HQ Lease Payment - Oct",
    type: "Expense",
    from: "Primary Treasury AC",
    to: "Real Estate Holdings LLC",
    category: "Rent",
    amount: "-$8,200.00",
  },
  {
    id: 5,
    date: "Oct 20, 2024",
    description: "Executive Lunch - Client Meeting",
    type: "Expense",
    from: "Amex Corp Card #4410",
    to: "The Capital Grille",
    category: "Meals & Ent.",
    amount: "-$442.80",
  },
  {
    id: 6,
    date: "Oct 19, 2024",
    description: "Investment Dividend Income",
    type: "Income",
    from: "Wealth Management Fund",
    to: "Primary Treasury AC",
    category: "Investments",
    amount: "+$1,245.50",
  },
];

const spendItems = [
  { name: "Operations", value: 42 },
  { name: "Marketing", value: 28 },
  { name: "Other", value: 30 },
];

function TransactionsPage() {
  return (
    <section className={styles.page}>
      <Header
        title="Transactions Ledger"
        searchPlaceholder="Search transactions..."
      />

      <div className={styles.metricsGrid}>
        <TransactionStatCard
          title="Net Liquidity"
          amount="$412,850.00"
          trend="+2.4% vs last month"
          trendType="positive"
          icon={<AccountBalanceWalletRoundedIcon sx={{ fontSize: 16 }} />}
        />
        <TransactionStatCard
          title="Monthly Expenses"
          amount="$18,422.15"
          trend="+12% budget utilization"
          trendType="negative"
          icon={<TrendingDownRoundedIcon sx={{ fontSize: 16 }} />}
        />
        <QuickActionsCard />
      </div>

      <div className={styles.ledgerSection}>
        <TransactionFilterBar />
        <LedgerTable rows={transactionRows} />
      </div>

      <div className={styles.bottomGrid}>
        <SpendByCategoryCard items={spendItems} />
        <ReconciliationCard />
      </div>
    </section>
  );
}

export default TransactionsPage;
