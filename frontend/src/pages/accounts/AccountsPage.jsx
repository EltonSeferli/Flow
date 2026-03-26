import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import CreditCardRoundedIcon from "@mui/icons-material/CreditCardRounded";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import Header from "../../components/layouts/header/Header";
import AccountSummaryCard from "../../components/ui/accountSummaryCard/AccountSummaryCard";
import AccountUtilizationCard from "../../components/ui/accountUtilizationCard/AccountUtilizationCard";
import Button from "../../components/ui/button/Button";
import QuickTransferPanel from "../../components/ui/quickTransferPanel/QuickTransferPanel";
import UpgradePlanCard from "../../components/ui/upgradePlanCard/UpgradePlanCard";
import styles from "./AccountsPage.module.css";

const accountCards = [
  {
    id: "bank-main",
    icon: <AccountBalanceRoundedIcon sx={{ fontSize: 16 }} />,
    title: "Pasha Bank - Main",
    accountType: "Bank Account",
    balance: "2,450.00",
  },
  {
    id: "cash-wallet",
    icon: <AccountBalanceWalletRoundedIcon sx={{ fontSize: 16 }} />,
    title: "Cash Wallet",
    accountType: "Cash Asset",
    balance: "842.50",
  },
  {
    id: "business-card",
    icon: <CreditCardRoundedIcon sx={{ fontSize: 16 }} />,
    title: "Business Card",
    accountType: "Credit Line",
    balance: "12,000.00",
  },
];

const utilizationItems = [
  { label: "Pasha Bank", value: 65, color: "#1f2c8b" },
  { label: "Credit Utilization", value: 12, color: "#d53939" },
];

function AccountsPage() {
  return (
    <section className={styles.page}>
      <Header
        title="Financial Accounts"
        searchPlaceholder="Search accounts or data..."
      />

      <div className={styles.hero}>
        <div className={styles.heroText}>
          <h1>Financial Accounts</h1>
          <p>Overview of your organizational capital and liquidity assets.</p>
        </div>

        <Button>
          <AddCircleRoundedIcon sx={{ fontSize: 16 }} />
          Add New Account
        </Button>
      </div>

      <div className={styles.accountsGrid}>
        {accountCards.map((card) => (
          <AccountSummaryCard key={card.id} {...card} />
        ))}
      </div>

      <QuickTransferPanel />

      <div className={styles.bottomGrid}>
        <UpgradePlanCard />
        <AccountUtilizationCard items={utilizationItems} />
      </div>
    </section>
  );
}

export default AccountsPage;
