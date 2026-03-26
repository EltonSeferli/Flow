import styles from "./CalendarPreviewCard.module.css";

function CalendarPreviewCard() {
  const days = [23, 24, 25, 26, 27, 28, 29];

  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <h3>Calendar Preview</h3>
        <span>October 2023</span>
      </div>

      <div className={styles.weekDays}>
        <span>M</span>
        <span>T</span>
        <span>W</span>
        <span>T</span>
        <span>F</span>
        <span>S</span>
        <span>S</span>
      </div>

      <div className={styles.daysRow}>
        {days.map((day) => (
          <span key={day} className={day === 28 ? styles.activeDay : ""}>
            {day}
          </span>
        ))}
      </div>

      <div className={styles.alertBox}>
        <p className={styles.alertTitle}>Large Transaction Warning</p>
        <p className={styles.alertText}>
          Rent payment on Oct 28 will exceed 30% of current balance.
        </p>
      </div>
    </article>
  );
}

export default CalendarPreviewCard;
