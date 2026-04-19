import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import DirectionsCarFilledRoundedIcon from "@mui/icons-material/DirectionsCarFilledRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import Button from "../button/Button";
import styles from "./GoalsEmptyState.module.css";

function GoalsEmptyState({ onAddGoal, t }) {
  return (
    <section className={styles.emptyState}>
      <span className={styles.emptyIllustration}>
        <DescriptionOutlinedIcon sx={{ fontSize: 66 }} />
        <span className={styles.emptyPlusBadge}>
          <AddRoundedIcon sx={{ fontSize: 22 }} />
        </span>
      </span>

      <h2>{t("goals.noGoals", "You do not have financial goals yet")}</h2>
      <p>
        {t(
          "goals.noGoalsDescription",
          "Start planning your future now. Add your first goal and track your savings.",
        )}
      </p>

      <Button onClick={onAddGoal}>
        {t("goals.addNewGoalAction", "+ Add New Goal")}
      </Button>

      <div className={styles.emptyExamples}>
        <span>
          <HomeRoundedIcon sx={{ fontSize: 14 }} />
          {t("goals.emptyExampleHome", "House Purchase")}
        </span>
        <span>
          <DirectionsCarFilledRoundedIcon sx={{ fontSize: 14 }} />
          {t("goals.emptyExampleCar", "Car")}
        </span>
        <span>
          <SchoolRoundedIcon sx={{ fontSize: 14 }} />
          {t("goals.emptyExampleEducation", "Education")}
        </span>
      </div>
    </section>
  );
}

export default GoalsEmptyState;
