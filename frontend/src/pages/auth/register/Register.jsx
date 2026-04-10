import { Link } from "react-router-dom";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { financexApi } from "../../../api/financexApi";
import { useAuth } from "../../../context/AuthContext";
import ErrorBanner from "../../../components/ui/errorBanner/ErrorBanner";
import styles from "./Register.module.css";

function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formState, setFormState] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { id, value } = event.target;
    setFormState((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formState.fullName || !formState.email || !formState.password) {
      setError("Ad soyad, email ve sifre mutleqdir.");
      return;
    }

    if (formState.password.length < 6) {
      setError("Sifre minimum 6 simvol olmalidir.");
      return;
    }

    if (formState.password !== formState.confirmPassword) {
      setError("Sifreler ust-uste dusmur.");
      return;
    }

    setIsSubmitting(true);

    try {
      const authData = await financexApi.register({
        full_name: formState.fullName,
        email: formState.email,
        password: formState.password,
      });

      login(authData);
      navigate("/dashboard", { replace: true });
    } catch (submitError) {
      setError(submitError.message || "Qeydiyyat ugursuz oldu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={styles.authWrapper}>
      <div className={styles.header}>
        <p className={styles.brand}>FinancePro</p>
        <h1 className={styles.title}>Create your FinancePro account</h1>
        <p className={styles.subtitle}>
          Start managing your finances in one place
        </p>
      </div>

      <form className={styles.card} onSubmit={handleSubmit}>
        <label className={styles.label} htmlFor="fullName">
          Full Name
        </label>
        <input
          id="fullName"
          className={styles.input}
          type="text"
          placeholder="Anar Mammadov"
          value={formState.fullName}
          onChange={handleChange}
          required
        />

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

        <label className={styles.label} htmlFor="password">
          Password
        </label>
        <input
          id="password"
          className={styles.input}
          type="password"
          placeholder="••••••••"
          value={formState.password}
          onChange={handleChange}
          required
        />

        <label className={styles.label} htmlFor="confirmPassword">
          Confirm Password
        </label>
        <input
          id="confirmPassword"
          className={styles.input}
          type="password"
          placeholder="••••••••"
          value={formState.confirmPassword}
          onChange={handleChange}
          required
        />

        <ErrorBanner message={error} />

        <button
          className={styles.submitBtn}
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Registering..." : "Register"}
        </button>

        <p className={styles.footerText}>
          Already have an account? <Link to="/login">Sign In</Link>
        </p>
      </form>
    </section>
  );
}

export default Register;
