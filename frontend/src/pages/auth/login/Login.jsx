import { Link } from "react-router-dom";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import { financexApi } from "../../../api/financexApi";
import { useAuth } from "../../../context/AuthContext";
import ErrorBanner from "../../../components/ui/errorBanner/ErrorBanner";
import styles from "./Login.module.css";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formState, setFormState] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { id, value } = event.target;
    setFormState((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formState.email || !formState.password) {
      setError("Email ve sifre mutleqdir.");
      return;
    }

    setIsSubmitting(true);

    try {
      const authData = await financexApi.login({
        email: formState.email,
        password: formState.password,
      });

      login(authData);
      navigate("/dashboard", { replace: true });
    } catch (submitError) {
      setError(submitError.message || "Daxil olma ugursuz oldu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={styles.authWrapper}>
      <div className={styles.header}>
        <p className={styles.brand}>FinancePro</p>
        <h1 className={styles.title}>Sign in to FinancePro</h1>
        <p className={styles.subtitle}>
          Access your enterprise wealth management dashboard
        </p>
      </div>

      <form className={styles.card} onSubmit={handleSubmit}>
        <label className={styles.label} htmlFor="email">
          Email Address
        </label>
        <input
          id="email"
          className={styles.input}
          type="email"
          placeholder="name@company.com"
          value={formState.email}
          onChange={handleChange}
          required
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
          value={formState.password}
          onChange={handleChange}
          required
        />

        <ErrorBanner message={error} />

        <button
          className={styles.submitBtn}
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Signing In..." : "Sign In"}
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
