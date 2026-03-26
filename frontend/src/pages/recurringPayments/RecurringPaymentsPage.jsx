import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import WifiRoundedIcon from "@mui/icons-material/WifiRounded";
import CloudRoundedIcon from "@mui/icons-material/CloudRounded";
import FitnessCenterRoundedIcon from "@mui/icons-material/FitnessCenterRounded";
import Header from "../../components/layouts/header/Header";
import Button from "../../components/ui/button/Button";
import CalendarPreviewCard from "../../components/ui/calendarPreviewCard/CalendarPreviewCard";
import OptimizationInsightCard from "../../components/ui/optimizationInsightCard/OptimizationInsightCard";
import RecurringMetricCard from "../../components/ui/recurringMetricCard/RecurringMetricCard";
import RecurringObligationsTable from "../../components/ui/recurringObligationsTable/RecurringObligationsTable";
import styles from "./RecurringPaymentsPage.module.css";

const metrics = [
  { id: 1, label: "Upcoming Total", value: "$3,420.00", subText: "/ month" },
  { id: 2, label: "Active Recurring", value: "12", subText: "subscriptions" },
  { id: 3, label: "Next Due Date", value: "Oct 28", subText: "Rent Payment" },
];

const recurringRows = [
  {
    id: 1,
    icon: <HomeRoundedIcon sx={{ fontSize: 16 }} />,
    name: "Corporate Housing Ltd.",
    description: "Rent & Utilities • Due Oct 28",
    cycle: "Monthly",
    amount: "$2,400.00",
    status: "Pending",
  },
  {
    id: 2,
    icon: <WifiRoundedIcon sx={{ fontSize: 16 }} />,
    name: "FiberLink Solutions",
    description: "Broadband Internet • Paid Oct 12",
    cycle: "Monthly",
    amount: "$85.00",
    status: "Completed",
  },
  {
    id: 3,
    icon: <CloudRoundedIcon sx={{ fontSize: 16 }} />,
    name: "CloudVault Pro",
    description: "Storage Subscription • Due Oct 25",
    cycle: "Monthly",
    amount: "$12.99",
    status: "Pending",
  },
  {
    id: 4,
    icon: <FitnessCenterRoundedIcon sx={{ fontSize: 16 }} />,
    name: "Legacy Fitness Club",
    description: "Gym Membership • Terminated Sept 30",
    cycle: "Monthly",
    amount: "$65.00",
    status: "Cancelled",
  },
];

function RecurringPaymentsPage() {
  return (
    <section className={styles.page}>
      <Header
        title="System / Recurring Payments"
        searchPlaceholder="Search schedules..."
      />

      <div className={styles.hero}>
        <div className={styles.heroText}>
          <h1>Scheduled Obligations</h1>
          <p>
            Review and manage your automated financial commitments. Tonal
            transitions indicate payment priority and chronological order.
          </p>
        </div>

        <div className={styles.heroActions}>
          <Button variant="secondary">Export Report</Button>
          <Button>+ New Schedule</Button>
        </div>
      </div>

      <div className={styles.metricsGrid}>
        {metrics.map((metric) => (
          <RecurringMetricCard key={metric.id} {...metric} />
        ))}
      </div>

      <RecurringObligationsTable rows={recurringRows} />

      <div className={styles.bottomGrid}>
        <OptimizationInsightCard />
        <CalendarPreviewCard />
      </div>
    </section>
  );
}

export default RecurringPaymentsPage;
