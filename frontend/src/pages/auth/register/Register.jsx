import { Link } from "react-router-dom";
import styles from "./Register.module.css";

function Register() {
  return (
    <section className={styles.authWrapper}>
      <div className={styles.header}>
        <p className={styles.brand}>FinancePro</p>
        <h1 className={styles.title}>Create your FinancePro account</h1>
        <p className={styles.subtitle}>
          Start managing your finances in one place
        </p>
      </div>

      <form className={styles.card}>
        <label className={styles.label} htmlFor="fullName">
          Full Name
        </label>
        <input
          id="fullName"
          className={styles.input}
          type="text"
          placeholder="Anar Mammadov"
        />

        <label className={styles.label} htmlFor="email">
          Email Address
        </label>
        <input
          id="email"
          className={styles.input}
          type="email"
          placeholder="name@company.com"
        />

        <label className={styles.label} htmlFor="password">
          Password
        </label>
        <input
          id="password"
          className={styles.input}
          type="password"
          placeholder="••••••••"
        />

        <label className={styles.label} htmlFor="confirmPassword">
          Confirm Password
        </label>
        <input
          id="confirmPassword"
          className={styles.input}
          type="password"
          placeholder="••••••••"
        />

        <button className={styles.submitBtn} type="submit">
          Register
        </button>

        <p className={styles.footerText}>
          Already have an account? <Link to="/login">Sign In</Link>
        </p>
      </form>
    </section>
  );
}

export default Register;
