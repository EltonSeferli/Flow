import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import SavingsRoundedIcon from "@mui/icons-material/SavingsRounded";
import Header from "../../components/layouts/header/Header";
import Button from "../../components/ui/button/Button";
import PromoCard from "../../components/ui/promoCard/PromoCard";
import TransactionsTable from "../../components/ui/transactionsTable/TransactionsTable";
import WalletCard from "../../components/ui/walletCard/WalletCard";
import styles from "./DashboardPage.module.css";

const walletCards = [
  {
    id: "cash",
    icon: <AccountBalanceWalletRoundedIcon sx={{ fontSize: 18 }} />,
    title: "Cash",
    amount: "1,500.00 AZN",
    note: "+12% from last month",
    tone: "neutral",
  },
  {
    id: "bank1",
    icon: <AccountBalanceRoundedIcon sx={{ fontSize: 18 }} />,
    title: "Bank-1 (International)",
    amount: "12,840.50 AZN",
    note: "Last sync 2 hours ago",
    tone: "info",
  },
  {
    id: "bank2",
    icon: <SavingsRoundedIcon sx={{ fontSize: 18 }} />,
    title: "Bank-2 (Savings)",
    amount: "45,000.00 AZN",
    note: "Fixed-term deposit",
    tone: "primary",
  },
];

const transactions = [
  {
    id: 1,
    description: "Supermarket Bravo",
    account: "Bank-1",
    date: "Oct 24, 2023",
    category: "Groceries",
    amount: "-42.50 AZN",
  },
  {
    id: 2,
    description: "Monthly Salary",
    account: "Bank-1",
    date: "Oct 22, 2023",
    category: "Income",
    amount: "+3,200.00 AZN",
  },
  {
    id: 3,
    description: "Gas Station (SOCAR)",
    account: "Cash",
    date: "Oct 21, 2023",
    category: "Transport",
    amount: "-25.00 AZN",
  },
  {
    id: 4,
    description: "Netflix Subscription",
    account: "Bank-1",
    date: "Oct 20, 2023",
    category: "Media",
    amount: "-18.99 AZN",
  },
];

function DashboardPage() {
  return (
    <section className={styles.page}>
      <Header />

      <div className={styles.heroRow}>
        <div className={styles.heroText}>
          <h1>Good morning, Anar.</h1>
          <p>Here is what&apos;s happening with your finances today.</p>
        </div>
        <div className={styles.heroActions}>
          <Button variant="secondary">Reports</Button>
          <Button>+ New Transaction</Button>
        </div>
      </div>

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
        <TransactionsTable rows={transactions} />
      </div>

      <div className={styles.bottomGrid}>
        <PromoCard />
        <article className={styles.insightCard}>
          <h4>Smart Budgeting</h4>
          <p>You have 2 budgets at risk this week.</p>
          <button type="button" className={styles.insightLink}>
            Review Now
          </button>
        </article>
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
