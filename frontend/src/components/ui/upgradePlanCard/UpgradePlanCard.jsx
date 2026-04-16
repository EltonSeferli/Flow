import Button from "../button/Button";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./UpgradePlanCard.module.css";

function UpgradePlanCard() {
  const navigate = useNavigate();
  const { t } = useTranslate();

  return (
    <article className={styles.card}>
      <h3>
        {t(
          "components.upgradePlan.title",
          "Open analytics and manage your finances with confidence.",
        )}
      </h3>
      <p>
        {t(
          "components.upgradePlan.description",
          "See income and expense trends, category distribution, and account balance movement in one place.",
        )}
      </p>
      <Button
        variant="secondary"
        size="sm"
        className={styles.planBtn}
        onClick={() => navigate("/statistics")}
      >
        {t("components.upgradePlan.goToStatistics", "Go to Statistics")}
      </Button>
    </article>
  );
}

export default UpgradePlanCard;
