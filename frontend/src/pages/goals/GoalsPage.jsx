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
import Header from "../../components/layouts/header/Header";
import AddGoalModal from "../../components/ui/addGoalModal/AddGoalModal";
import EditGoalModal from "../../components/ui/editGoalModal/EditGoalModal";
import ConfirmModal from "../../components/ui/confirmModal/ConfirmModal";
import GoalDetailsModal from "../../components/ui/goalDetailsModal/GoalDetailsModal";
import GoalsEmptyState from "../../components/ui/goalsEmptyState/GoalsEmptyState";
import { useTranslate } from "../../context/TranslateContext";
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

function GoalCard({ goal, onDetails, t }) {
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
        <span className={`${styles.goalTag} ${styles.blue}`}>
          {t("goals.goalLabel", "GOAL")}
        </span>
      </div>

      <h3 className={styles.goalTitle}>{goal.title}</h3>
      <p className={styles.goalSubtitle}>
        {goal.description || t("goals.personalGoal", "Personal goal")}
      </p>

      <div className={styles.progressSection}>
        <p className={styles.progressLabel}>
          {t("goals.progress", "PROGRESS")}
        </p>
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
        {t("goals.details", "DETAILS")}{" "}
        <ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />
      </button>
    </article>
  );
}

function GoalsPage() {
  const { t, language } = useTranslate();
  const [goals, setGoals] = useState([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [isCreatingGoal, setIsCreatingGoal] = useState(false);
  const [isGoalDetailsOpen, setIsGoalDetailsOpen] = useState(false);
  const [isGoalDetailsLoading, setIsGoalDetailsLoading] = useState(false);
  const [isEditGoalOpen, setIsEditGoalOpen] = useState(false);
  const [isUpdatingGoal, setIsUpdatingGoal] = useState(false);
  const [isDeletingGoal, setIsDeletingGoal] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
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
        setError(
          loadError.message || t("goals.loadFailed", "Goals failed to load."),
        );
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

  const showEmptyState = !isLoading && goals.length === 0;

  const handleCreateGoal = async (payload, onSuccess) => {
    setIsCreatingGoal(true);

    try {
      setError("");

      const createdGoal = await financexApi.createGoal(payload);
      setGoals((prev) => mapGoalsWithVisuals([createdGoal, ...prev]));
      onSuccess?.();
      setIsAddGoalOpen(false);
    } catch (createError) {
      setError(
        createError.message ||
          t("goals.createFailed", "Failed to create goal."),
      );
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
      setError(
        goalDetailsError.message ||
          t("goals.detailsLoadFailed", "Failed to load goal details."),
      );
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
      setError(
        updateError.message ||
          t("goals.updateFailed", "Failed to update goal."),
      );
    } finally {
      setIsUpdatingGoal(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (!selectedGoal?.id) {
      return;
    }

    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDeleteGoal = async () => {
    if (!selectedGoal?.id) {
      return;
    }

    setIsDeletingGoal(true);

    try {
      setError("");
      await financexApi.deleteGoal(selectedGoal.id);
      setGoals((prev) => prev.filter((goal) => goal.id !== selectedGoal.id));
      setSelectedGoal(null);
      setIsEditGoalOpen(false);
      setIsDeleteConfirmOpen(false);
    } catch (deleteError) {
      setError(
        deleteError.message ||
          t("goals.deleteFailed", "Failed to delete goal."),
      );
    } finally {
      setIsDeletingGoal(false);
    }
  };

  return (
    <section className={styles.page}>
      <Header
        title={t("goals.pageTitle", "Goals")}
        searchPlaceholder={t("goals.searchPlaceholder", "Search goals...")}
      />

      {!showEmptyState ? (
        <div className={styles.topStatsRow}>
          <div className={styles.heroText}>
            <h1>{t("goals.heroTitle", "Financial Goals")}</h1>
            <p>
              {t(
                "goals.heroSubtitle",
                "Review and manage your personal goal portfolio. Progress updates indicate your savings momentum.",
              )}
            </p>
          </div>

          <div className={styles.totalGoals}>
            <p>{t("goals.totalGoalsValue", "Total Goals Value")}</p>
            <strong>{formatWholeNumber(totalGoalValue)} AZN</strong>
          </div>
        </div>
      ) : null}

      <ErrorBanner message={error} />
      {showEmptyState ? (
        <GoalsEmptyState onAddGoal={() => setIsAddGoalOpen(true)} t={t} />
      ) : (
        <>
          <div className={styles.sliderSection}>
            <div className={styles.sliderHeader}>
              <p className={styles.sliderTitle}>
                {t("goals.portfolio", "Goal Portfolio")}
              </p>

              {goalSlides.length > 1 ? (
                <div className={styles.sliderControls}>
                  <button
                    type="button"
                    className={styles.sliderNavBtn}
                    onClick={() =>
                      setActiveSlide((prev) => Math.max(prev - 1, 0))
                    }
                    disabled={activeSlide === 0}
                    aria-label={t("goals.previousGoals", "Previous goals")}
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
                    aria-label={t("goals.nextGoals", "Next goals")}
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
                  t={t}
                  onDetails={() => handleOpenGoalDetails(goal)}
                />
              ))}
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
              <strong>{t("goals.defineNewGoal", "Define a New Goal")}</strong>
              <p>
                {t(
                  "goals.defineNewGoalDescription",
                  "Set clear milestones for your future financial success.",
                )}
              </p>
            </button>

            <article className={styles.projectionCard}>
              <p className={styles.projectionKicker}>
                {t("goals.annualProjection", "ANNUAL PROJECTION")}
              </p>
              <h2 className={styles.projectionTitle}>
                {t("goals.wealthAccumulation", "Wealth Accumulation")}
              </h2>
              <p className={styles.projectionText}>
                {predictedCompletionDate
                  ? t(
                      "goals.projectionWithDate",
                      "Based on your current savings rate of {rate} AZN/month, you will reach all primary goals by {date}.",
                      {
                        rate: formatCompactAmount(savingsRate),
                        date: predictedCompletionDate.toLocaleDateString(
                          language === "ru"
                            ? "ru-RU"
                            : language === "en"
                              ? "en-US"
                              : "az-Latn-AZ",
                          {
                            month: "long",
                            year: "numeric",
                          },
                        ),
                      },
                    )
                  : t(
                      "goals.projectionNeedMoreData",
                      "Based on your current savings trend, we need more positive monthly savings data to project a completion date.",
                    )}
              </p>

              <div className={styles.projectionStats}>
                <div>
                  <p className={styles.projectionStatLabel}>
                    {t("goals.savingsVelocity", "SAVINGS VELOCITY")}
                  </p>
                  <p className={styles.projectionStatValue}>
                    {savingsVelocity > 0 ? "+" : ""}
                    {savingsVelocity.toFixed(1)}%
                  </p>
                  <p className={styles.projectionStatNote}>
                    {t("goals.savingsRate", "{rate} AZN savings rate", {
                      rate: formatCompactAmount(savingsRate),
                    })}
                  </p>
                </div>

                <div>
                  <p className={styles.projectionStatLabel}>
                    {t("goals.completionPrediction", "COMPLETION PREDICTION")}
                  </p>
                  <p className={styles.projectionStatValue}>
                    {completionPredictionMonths
                      ? `${completionPredictionMonths} ${t("goals.monthShort", "mo")}`
                      : "-"}
                  </p>
                  <p className={styles.projectionStatNote}>
                    {predictedCompletionDate
                      ? predictedCompletionDate.toLocaleDateString(
                          language === "ru"
                            ? "ru-RU"
                            : language === "en"
                              ? "en-US"
                              : "az-Latn-AZ",
                          {
                            month: "long",
                            year: "numeric",
                          },
                        )
                      : t("goals.needPositiveSavings", "Need positive savings")}
                  </p>
                </div>
              </div>
            </article>
          </div>
        </>
      )}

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
        isDeleting={isDeletingGoal}
        onSave={handleUpdateGoal}
        onDelete={handleDeleteGoal}
        onClose={() => {
          setIsEditGoalOpen(false);
          setIsDeleteConfirmOpen(false);
        }}
      />

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title={t("goals.deleteTitle", "Delete Goal")}
        message={t(
          "goals.deleteMessage",
          'Delete "{name}"? This action cannot be undone.',
          {
            name:
              selectedGoal?.title || t("goals.deleteFallbackName", "this goal"),
          },
        )}
        confirmLabel={t("confirm.delete", "Delete")}
        cancelLabel={t("confirm.cancel", "Cancel")}
        variant="danger"
        isLoading={isDeletingGoal}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDeleteGoal}
      />
    </section>
  );
}

export default GoalsPage;
