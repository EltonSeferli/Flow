import Button from "../button/Button";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./PromoCard.module.css";

function PromoCard() {
  const { t } = useTranslate();

  return (
    <article className={styles.promoCard}>
      <h3>
        {t("components.promo.title", "Grow your savings with fixed deposits")}
      </h3>
      <p>
        {t(
          "components.promo.description",
          "Earn up to 6.5% APY with our premium investment accounts. Start planning your future today.",
        )}
      </p>
      <Button variant="secondary" size="md">
        {t("components.promo.exploreInvestments", "Explore Investments")}
      </Button>
    </article>
  );
}

export default PromoCard;
