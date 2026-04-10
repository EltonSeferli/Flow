import Button from "../button/Button";
import { useNavigate } from "react-router-dom";
import styles from "./UpgradePlanCard.module.css";

function UpgradePlanCard() {
  const navigate = useNavigate();

  return (
    <article className={styles.card}>
      <h3>Open analytics and manage your finances with confidence.</h3>
      <p>
        See income and expense trends, category distribution, and account
        balance movement in one place.
      </p>
      <Button
        variant="secondary"
        size="sm"
        className={styles.planBtn}
        onClick={() => navigate("/statistics")}
      >
        Go to Statistics
      </Button>
    </article>
  );
}

export default UpgradePlanCard;
