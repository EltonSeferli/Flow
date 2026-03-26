import Header from "../../components/layouts/header/Header";
import CashFlowChartCard from "../../components/ui/cashFlowChartCard/CashFlowChartCard";
import ExpenditureDistributionCard from "../../components/ui/expenditureDistributionCard/ExpenditureDistributionCard";
import FinancialHealthSummaryCard from "../../components/ui/financialHealthSummaryCard/FinancialHealthSummaryCard";
import HistoricalDeltaTable from "../../components/ui/historicalDeltaTable/HistoricalDeltaTable";
import MiniStatCard from "../../components/ui/miniStatCard/MiniStatCard";
import styles from "./StatisticsPage.module.css";

const deltaRows = [
  {
    period: "Q4 - 2023",
    revenue: "$428,500",
    cost: "$310,200",
    margin: "+$118,300",
    status: "Audited",
  },
  {
    period: "Q3 - 2023",
    revenue: "$395,000",
    cost: "$315,400",
    margin: "+$79,600",
    status: "Audited",
  },
  {
    period: "Q2 - 2023",
    revenue: "$410,200",
    cost: "$290,100",
    margin: "+$120,100",
    status: "Audited",
  },
];

function StatisticsPage() {
  return (
    <section className={styles.page}>
      <Header
        title="Statistics & Analytics"
        searchPlaceholder="Search report..."
      />

      <FinancialHealthSummaryCard />

      <div className={styles.chartsGrid}>
        <CashFlowChartCard />
        <ExpenditureDistributionCard />
      </div>

      <div className={styles.miniStatsGrid}>
        <MiniStatCard
          title="Liquid Assets"
          value="$85,420.00"
          accent="primary"
        />
        <MiniStatCard title="Investments" value="$45,210.00" badge="+12.4%" />
        <MiniStatCard title="Emergency Reserve" value="$12,220.00" />
      </div>

      <HistoricalDeltaTable rows={deltaRows} />
    </section>
  );
}

export default StatisticsPage;
