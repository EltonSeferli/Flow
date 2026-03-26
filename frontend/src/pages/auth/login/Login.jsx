import { Link } from "react-router-dom";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import styles from "./Login.module.css";

function Login() {
  return (
    <section className={styles.authWrapper}>
      <div className={styles.header}>
        <p className={styles.brand}>FinancePro</p>
        <h1 className={styles.title}>Sign in to FinancePro</h1>
        <p className={styles.subtitle}>
          Access your enterprise wealth management dashboard
        </p>
      </div>

      <form className={styles.card}>
        <label className={styles.label} htmlFor="email">
          Email Address
        </label>
        <input
          id="email"
          className={styles.input}
          type="email"
          placeholder="name@company.com"
        />

        <div className={styles.passwordRow}>
          <label className={styles.label} htmlFor="password">
            Password
          </label>
          <button type="button" className={styles.textButton}>
            Forgot Password?
          </button>
        </div>
        <input
          id="password"
          className={styles.input}
          type="password"
          placeholder="••••••••"
        />

        <button className={styles.submitBtn} type="submit">
          Sign In
        </button>

        <p className={styles.footerText}>
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </p>
      </form>

      <div className={styles.encryptionText}>
        <LockRoundedIcon sx={{ fontSize: 14 }} />
        <span>Enterprise-grade AES-256 Encryption</span>
      </div>
    </section>
  );
}

export default Login;
