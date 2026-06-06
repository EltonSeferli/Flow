import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { financexApi } from "../../../api/financexApi";
import { useAuth } from "../../../context/AuthContext";
import { useTranslate } from "../../../context/TranslateContext";
import ErrorBanner from "../../../components/ui/errorBanner/ErrorBanner";
import Input from "../../../components/ui/input/Input";
import styles from "./Register.module.css";

function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useTranslate();
  const [formState, setFormState] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [verificationCode, setVerificationCode] = useState("");
  const [registerStep, setRegisterStep] = useState("details");
  const [pendingEmail, setPendingEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isVerificationStep = registerStep === "verification";
  const isCodeExpired = isVerificationStep && secondsLeft <= 0;

  const formattedTimeLeft = useMemo(() => {
    const safeSeconds = Math.max(0, secondsLeft);
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }, [secondsLeft]);

  useEffect(() => {
    if (!expiresAt) {
      setSecondsLeft(0);
      return;
    }

    const calculateSeconds = () => {
      const diffMs = new Date(expiresAt).getTime() - Date.now();
      return Math.max(0, Math.ceil(diffMs / 1000));
    };

    setSecondsLeft(calculateSeconds());

    const timer = window.setInterval(() => {
      setSecondsLeft(calculateSeconds());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [expiresAt]);

  const handleChange = (event) => {
    const { id, value } = event.target;
    const sanitized =
      id === "username" ? value.replace(/[^a-zA-Z0-9_]/g, "") : value;
    setFormState((prev) => ({ ...prev, [id]: sanitized }));
  };

  const submitRegisterRequest = async () => {
    const response = await financexApi.register({
      full_name: formState.fullName,
      username: formState.username,
      email: formState.email,
      password: formState.password,
    });

    setPendingEmail(response?.email || formState.email);
    setExpiresAt(response?.expires_at || "");
    setVerificationCode("");
    setRegisterStep("verification");
  };

  const handleRegisterDetailsSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formState.fullName || !formState.email || !formState.password) {
      setError(
        t(
          "auth.registerRequiredError",
          "Full name, email, and password are required.",
        ),
      );
      return;
    }

    if (
      !formState.username ||
      formState.username.length < 3 ||
      !/^[a-zA-Z0-9_]+$/.test(formState.username)
    ) {
      setError(
        t(
          "auth.usernameInvalid",
          "Username must be at least 3 characters (letters, numbers, underscores only).",
        ),
      );
      return;
    }

    if (formState.password.length < 6) {
      setError(
        t("auth.passwordMinLength", "Password must be at least 6 characters."),
      );
      return;
    }

    if (formState.password !== formState.confirmPassword) {
      setError(t("auth.passwordsDoNotMatch", "Passwords do not match."));
      return;
    }

    setIsSubmitting(true);

    try {
      await submitRegisterRequest();
    } catch (submitError) {
      setError(
        submitError.message || t("auth.registerFailed", "Registration failed."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyRegisterCode = async (event) => {
    event.preventDefault();
    setError("");

    if (!verificationCode || verificationCode.length !== 6) {
      setError(
        t("auth.sixDigitRequired", "Enter the 6-digit code from email."),
      );
      return;
    }

    if (isCodeExpired) {
      setError(t("auth.codeExpired", "Code has expired. Request a new code."));
      return;
    }

    setIsSubmitting(true);

    try {
      const authData = await financexApi.verifyRegisterCode({
        email: pendingEmail,
        code: verificationCode,
      });

      login(authData);
      navigate("/dashboard", { replace: true });
    } catch (verifyError) {
      setError(
        verifyError.message ||
          t("auth.verifyFailed", "Code verification failed."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    setError("");
    setIsSubmitting(true);

    try {
      await submitRegisterRequest();
    } catch (submitError) {
      setError(
        submitError.message || t("auth.resendFailed", "Failed to resend code."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToDetails = () => {
    setRegisterStep("details");
    setVerificationCode("");
    setExpiresAt("");
    setError("");
  };

  return (
    <section className={styles.authWrapper}>
      <div className={styles.header}>
        <p className={styles.brand}>{t("common.appName", "Flow")}</p>
        <h1 className={styles.title}>
          {isVerificationStep
            ? t("auth.emailVerification", "Email verification")
            : t("auth.createAccountTitle", "Create your Flow account")}
        </h1>
        <p className={styles.subtitle}>
          {isVerificationStep
            ? t("auth.codeSentToEmail", "A 6-digit code was sent to {email}.", {
                email: pendingEmail,
              })
            : t(
                "auth.registerSubtitle",
                "Start managing your finances in one place",
              )}
        </p>
      </div>

      {!isVerificationStep ? (
        <form className={styles.card} onSubmit={handleRegisterDetailsSubmit}>
          <label className={styles.label} htmlFor="fullName">
            {t("auth.fullName", "Full Name")}
          </label>
          <Input
            id="fullName"
            className={styles.input}
            type="text"
            placeholder="Anar Mammadov"
            value={formState.fullName}
            onChange={handleChange}
            required
          />

          <label className={styles.label} htmlFor="username">
            {t("auth.username", "USERNAME")}
          </label>
          <Input
            id="username"
            className={styles.input}
            type="text"
            autoComplete="username"
            placeholder={t("auth.usernamePlaceholder", "your_username")}
            value={formState.username}
            onChange={handleChange}
            pattern="[a-zA-Z0-9_]+"
            minLength={3}
            maxLength={64}
            title={t(
              "auth.usernameHint",
              "Letters, numbers, and underscores only (min 3 characters)",
            )}
            required
          />

          <label className={styles.label} htmlFor="email">
            {t("auth.emailAddress", "Email Address")}
          </label>
          <Input
            id="email"
            className={styles.input}
            type="email"
            placeholder="name@company.com"
            value={formState.email}
            onChange={handleChange}
            required
          />

          <label className={styles.label} htmlFor="password">
            {t("auth.password", "Password")}
          </label>
          <Input
            id="password"
            className={styles.input}
            type="password"
            placeholder="••••••••"
            value={formState.password}
            onChange={handleChange}
            required
          />

          <label className={styles.label} htmlFor="confirmPassword">
            {t("auth.confirmPassword", "Confirm Password")}
          </label>
          <Input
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
            {isSubmitting
              ? t("auth.sendingCode", "Sending code...")
              : t("auth.registerAndSendCode", "Register and send code")}
          </button>

          <p className={styles.footerText}>
            {t("auth.alreadyHaveAccount", "Already have an account?")}{" "}
            <Link to="/login">{t("auth.signIn", "Sign In")}</Link>
          </p>
        </form>
      ) : (
        <form className={styles.card} onSubmit={handleVerifyRegisterCode}>
          <div className={styles.codeMetaRow}>
            <p className={styles.codeMetaText}>
              {t("auth.codeValidity", "Code validity")}
            </p>
            <p className={styles.timer}>{formattedTimeLeft}</p>
          </div>

          <label className={styles.label} htmlFor="verificationCode">
            {t("auth.sixDigitCode", "6 Digit Code")}
          </label>
          <Input
            id="verificationCode"
            className={styles.input}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={6}
            value={verificationCode}
            onChange={(event) =>
              setVerificationCode(event.target.value.replace(/\D/g, ""))
            }
            required
          />

          <ErrorBanner message={error} />

          <button
            className={styles.submitBtn}
            type="submit"
            disabled={isSubmitting || isCodeExpired}
          >
            {isSubmitting
              ? t("auth.verifying", "Verifying...")
              : t(
                  "auth.verifyAndCompleteRegister",
                  "Verify and complete register",
                )}
          </button>

          <div className={styles.actionsRow}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleResendCode}
              disabled={isSubmitting}
            >
              {t("auth.resendCode", "Resend code")}
            </button>

            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleBackToDetails}
              disabled={isSubmitting}
            >
              {t("auth.backToDetails", "Back to details")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default Register;
