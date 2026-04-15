import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import LaptopMacRoundedIcon from "@mui/icons-material/LaptopMacRounded";
import LocalAirportRoundedIcon from "@mui/icons-material/LocalAirportRounded";
import SecurityRoundedIcon from "@mui/icons-material/SecurityRounded";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import { financexApi } from "../../api/financexApi";
import { useEffect, useMemo, useState } from "react";
import AddGoalModal from "../../components/ui/addGoalModal/AddGoalModal";
import EditGoalModal from "../../components/ui/editGoalModal/EditGoalModal";
import GoalDetailsModal from "../../components/ui/goalDetailsModal/GoalDetailsModal";
import styles from "./GoalsPage.module.css";

const goalIcons = [
  LaptopMacRoundedIcon,
  LocalAirportRoundedIcon,
  SecurityRoundedIcon,
];
const goalTones = ["blue", "peach", "blue"];
const GOALS_PER_SLIDE = 3;

const formatCompactAmount = (value) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const getGoalIcon = (index) => {
  const Icon = goalIcons[index % goalIcons.length] || goalIcons[0];
  return <Icon sx={{ fontSize: 18 }} />;
};

const mapGoalsWithVisuals = (goals) =>
  goals.map((goal, index) => ({
    ...goal,
    icon: getGoalIcon(index),
    tagTone: goalTones[index % goalTones.length],
  }));

function GoalCard({ goal, onDetails }) {
  const targetAmount = Number(goal.target_amount) || 0;
  const currentAmount = Number(goal.current_amount) || 0;
  const percent =
    goal.progress_percentage !== undefined && goal.progress_percentage !== null
      ? Number(goal.progress_percentage) || 0
      : targetAmount > 0
        ? Math.min(100, Math.round((currentAmount / targetAmount) * 100))
        : 0;

  return (
    <article className={styles.goalCard}>
      <div className={styles.goalTopRow}>
        <span className={styles.goalIcon}>{goal.icon}</span>
        <span className={`${styles.goalTag} ${styles.blue}`}>GOAL</span>
      </div>

      <h3 className={styles.goalTitle}>{goal.title}</h3>
      <p className={styles.goalSubtitle}>
        {goal.description || "Personal goal"}
      </p>

      <div className={styles.progressSection}>
        <p className={styles.progressLabel}>PROGRESS</p>
        <div className={styles.progressValues}>
          <span className={styles.progressPercent}>{percent}%</span>
          <span className={styles.progressAmount}>
            {formatCompactAmount(currentAmount)} /{" "}
            {formatCompactAmount(targetAmount)} AZN
          </span>
        </div>
        <div className={styles.progressTrack}>
          <span
            className={styles.progressFill}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <button type="button" className={styles.detailsBtn} onClick={onDetails}>
        DETAILS <ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />
      </button>
    </article>
  );
}

function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [isCreatingGoal, setIsCreatingGoal] = useState(false);
  const [isGoalDetailsOpen, setIsGoalDetailsOpen] = useState(false);
  const [isGoalDetailsLoading, setIsGoalDetailsLoading] = useState(false);
  const [isEditGoalOpen, setIsEditGoalOpen] = useState(false);
  const [isUpdatingGoal, setIsUpdatingGoal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [trend, setTrend] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadGoals = async () => {
      try {
        setError("");
        setIsLoading(true);

        const [goalsData, monthlySummary, cashFlowTrend] = await Promise.all([
          financexApi.getGoals(),
          financexApi.getMonthlySummary(),
          financexApi.getCashFlowTrend(),
        ]);
        const items = Array.isArray(goalsData) ? goalsData : [];

        setGoals(mapGoalsWithVisuals(items));
        setSummary(monthlySummary || { income: 0, expense: 0 });
        setTrend(
          Array.isArray(cashFlowTrend?.trend) ? cashFlowTrend.trend : [],
        );
      } catch (loadError) {
        setError(loadError.message || "Goals yuklenmedi.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadGoals();
  }, []);

  const totalGoalValue = useMemo(
    () =>
      goals.reduce((sum, goal) => {
        return sum + Number(goal.target_amount || 0);
      }, 0),
    [goals],
  );

  const goalSlides = useMemo(() => {
    const chunks = [];
    for (let index = 0; index < goals.length; index += GOALS_PER_SLIDE) {
      chunks.push(goals.slice(index, index + GOALS_PER_SLIDE));
    }
    return chunks;
  }, [goals]);

  const savingsRate = useMemo(() => {
    const monthlyIncome = Number(summary?.income || 0);
    const monthlyExpense = Number(summary?.expense || 0);
    return Number((monthlyIncome - monthlyExpense).toFixed(2));
  }, [summary?.expense, summary?.income]);

  const previousSavingsRate = useMemo(() => {
    if (!Array.isArray(trend) || trend.length < 2) {
      return 0;
    }

    const previousMonth = trend[trend.length - 2];
    const previousIncome = Number(previousMonth?.income || 0);
    const previousExpense = Number(previousMonth?.expense || 0);

    return Number((previousIncome - previousExpense).toFixed(2));
  }, [trend]);

  const savingsVelocity = useMemo(() => {
    if (previousSavingsRate === 0) {
      return 0;
    }

    const velocity =
      ((savingsRate - previousSavingsRate) / previousSavingsRate) * 100;
    return Number(velocity.toFixed(1));
  }, [previousSavingsRate, savingsRate]);

  const totalGoalNeed = useMemo(() => {
    return goals.reduce((sum, goal) => {
      const targetAmount = Number(goal.target_amount || 0);
      const currentAmount = Number(goal.current_amount || 0);
      const remaining = Math.max(targetAmount - currentAmount, 0);
      return sum + remaining;
    }, 0);
  }, [goals]);

  const predictedCompletionDate = useMemo(() => {
    if (savingsRate <= 0 || totalGoalNeed <= 0) {
      return null;
    }

    const monthsNeeded = totalGoalNeed / savingsRate;
    const wholeMonths = Math.floor(monthsNeeded);
    const fractionalMonths = monthsNeeded - wholeMonths;

    const projectedDate = new Date();
    projectedDate.setMonth(projectedDate.getMonth() + wholeMonths);
    projectedDate.setDate(
      projectedDate.getDate() + Math.round(fractionalMonths * 30),
    );

    return projectedDate;
  }, [savingsRate, totalGoalNeed]);

  const completionPredictionMonths = useMemo(() => {
    if (savingsRate <= 0 || totalGoalNeed <= 0) {
      return null;
    }

    return Number((totalGoalNeed / savingsRate).toFixed(1));
  }, [savingsRate, totalGoalNeed]);

  useEffect(() => {
    if (goalSlides.length === 0) {
      setActiveSlide(0);
      return;
    }

    if (activeSlide > goalSlides.length - 1) {
      setActiveSlide(goalSlides.length - 1);
    }
  }, [activeSlide, goalSlides.length]);

  const formatWholeNumber = (value) => {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleCreateGoal = async (payload, onSuccess) => {
    setIsCreatingGoal(true);

    try {
      setError("");

      const createdGoal = await financexApi.createGoal(payload);
      setGoals((prev) => mapGoalsWithVisuals([createdGoal, ...prev]));
      onSuccess?.();
      setIsAddGoalOpen(false);
    } catch (createError) {
      setError(createError.message || "Goal yaradilarken xeta bas verdi.");
    } finally {
      setIsCreatingGoal(false);
    }
  };

  const handleOpenGoalDetails = async (goal) => {
    try {
      setError("");
      setIsGoalDetailsOpen(true);
      setIsGoalDetailsLoading(true);
      setSelectedGoal(goal);

      const goalDetails = await financexApi.getGoal(goal.id);
      setSelectedGoal(goalDetails);
    } catch (goalDetailsError) {
      setError(goalDetailsError.message || "Goal details yuklenmedi.");
      setIsGoalDetailsOpen(false);
      setSelectedGoal(null);
    } finally {
      setIsGoalDetailsLoading(false);
    }
  };

  const handleUpdateGoal = async (payload, onSuccess) => {
    if (!selectedGoal?.id) {
      return;
    }

    setIsUpdatingGoal(true);

    try {
      setError("");

      const updatedGoal = await financexApi.updateGoal(
        selectedGoal.id,
        payload,
      );
      setGoals((prev) =>
        mapGoalsWithVisuals(
          prev.map((goal) =>
            goal.id === updatedGoal.id ? { ...goal, ...updatedGoal } : goal,
          ),
        ),
      );
      setSelectedGoal((prev) => ({ ...prev, ...updatedGoal }));
      onSuccess?.();
      setIsEditGoalOpen(false);
    } catch (updateError) {
      setError(updateError.message || "Goal yenilenmedi.");
    } finally {
      setIsUpdatingGoal(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.pageHead}>
        <div>
          <p className={styles.kicker}>EXECUTIVE PORTFOLIO</p>
          <h1 className={styles.title}>Financial Goals</h1>
        </div>

        <div className={styles.totalGoals}>
          <p>Total Goals Value</p>
          <strong>{formatWholeNumber(totalGoalValue)} AZN</strong>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className={styles.sliderSection}>
        <div className={styles.sliderHeader}>
          <p className={styles.sliderTitle}>Goal Portfolio</p>

          {goalSlides.length > 1 ? (
            <div className={styles.sliderControls}>
              <button
                type="button"
                className={styles.sliderNavBtn}
                onClick={() => setActiveSlide((prev) => Math.max(prev - 1, 0))}
                disabled={activeSlide === 0}
                aria-label="Previous goals"
              >
                <ChevronLeftRoundedIcon sx={{ fontSize: 20 }} />
              </button>

              <span className={styles.sliderCounter}>
                {activeSlide + 1}/{goalSlides.length}
              </span>

              <button
                type="button"
                className={styles.sliderNavBtn}
                onClick={() =>
                  setActiveSlide((prev) =>
                    Math.min(prev + 1, goalSlides.length - 1),
                  )
                }
                disabled={activeSlide >= goalSlides.length - 1}
                aria-label="Next goals"
              >
                <ChevronRightRoundedIcon sx={{ fontSize: 20 }} />
              </button>
            </div>
          ) : null}
        </div>

        <div className={styles.slideGrid}>
          {(goalSlides[activeSlide] || []).map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onDetails={() => handleOpenGoalDetails(goal)}
            />
          ))}

          {!isLoading && goals.length === 0 ? (
            <article className={styles.emptyCard}>
              <strong>No goals yet</strong>
              <p>Create your first goal to start tracking savings progress.</p>
            </article>
          ) : null}
        </div>
      </div>

      <div className={styles.bottomRow}>
        <button
          type="button"
          className={styles.addGoalCard}
          onClick={() => setIsAddGoalOpen(true)}
        >
          <span className={styles.addIcon}>
            <AddRoundedIcon sx={{ fontSize: 22 }} />
          </span>
          <strong>Define a New Goal</strong>
          <p>Set clear milestones for your future financial success.</p>
        </button>

        <article className={styles.projectionCard}>
          <p className={styles.projectionKicker}>ANNUAL PROJECTION</p>
          <h2 className={styles.projectionTitle}>Wealth Accumulation</h2>
          <p className={styles.projectionText}>
            {predictedCompletionDate
              ? `Based on your current savings rate of ${formatCompactAmount(savingsRate)} AZN/month, you will reach all primary goals by ${predictedCompletionDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}.`
              : "Based on your current savings trend, we need more positive monthly savings data to project a completion date."}
          </p>

          <div className={styles.projectionStats}>
            <div>
              <p className={styles.projectionStatLabel}>SAVINGS VELOCITY</p>
              <p className={styles.projectionStatValue}>
                {savingsVelocity > 0 ? "+" : ""}
                {savingsVelocity.toFixed(1)}%
              </p>
              <p className={styles.projectionStatNote}>
                {formatCompactAmount(savingsRate)} AZN savings rate
              </p>
            </div>

            <div>
              <p className={styles.projectionStatLabel}>
                COMPLETION PREDICTION
              </p>
              <p className={styles.projectionStatValue}>
                {completionPredictionMonths
                  ? `${completionPredictionMonths} mo`
                  : "-"}
              </p>
              <p className={styles.projectionStatNote}>
                {predictedCompletionDate
                  ? predictedCompletionDate.toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                    })
                  : "Need positive savings"}
              </p>
            </div>
          </div>
        </article>
      </div>

      <AddGoalModal
        isOpen={isAddGoalOpen}
        isSubmitting={isCreatingGoal}
        onClose={() => setIsAddGoalOpen(false)}
        onCreate={handleCreateGoal}
      />

      <GoalDetailsModal
        isOpen={isGoalDetailsOpen}
        goal={selectedGoal}
        isLoading={isGoalDetailsLoading}
        onEdit={() => {
          setIsGoalDetailsOpen(false);
          setIsEditGoalOpen(true);
        }}
        onClose={() => {
          setIsGoalDetailsOpen(false);
          setSelectedGoal(null);
        }}
      />

      <EditGoalModal
        isOpen={isEditGoalOpen}
        goal={selectedGoal}
        isSubmitting={isUpdatingGoal}
        onSave={handleUpdateGoal}
        onClose={() => {
          setIsEditGoalOpen(false);
        }}
      />
    </section>
  );
}

export default GoalsPage;
