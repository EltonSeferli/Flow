import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import { financexApi } from "../../../api/financexApi";
import { useAuth } from "../../../context/AuthContext";
import { useTranslate } from "../../../context/TranslateContext";
import ErrorBanner from "../../../components/ui/errorBanner/ErrorBanner";
import Input from "../../../components/ui/input/Input";
import styles from "./Login.module.css";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useTranslate();
  const [formState, setFormState] = useState({ email: "", password: "" });
  const [verificationCode, setVerificationCode] = useState("");
  const [loginStep, setLoginStep] = useState("credentials");
  const [pendingEmail, setPendingEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isVerificationStep = loginStep === "verification";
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
    setFormState((prev) => ({ ...prev, [id]: value }));
  };

  const sendVerificationCode = async () => {
    const response = await financexApi.login({
      email: formState.email,
      password: formState.password,
    });

    setPendingEmail(response?.email || formState.email);
    setExpiresAt(response?.expires_at || "");
    setVerificationCode("");
    setLoginStep("verification");
  };

  const handleCredentialsSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formState.email || !formState.password) {
      setError(
        t(
          "auth.loginRequiredError",
          "Name or email address and password are required.",
        ),
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await sendVerificationCode();
    } catch (submitError) {
      setError(
        submitError.message || t("auth.codeSendFailed", "Failed to send code."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerificationSubmit = async (event) => {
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
      const authData = await financexApi.verifyLoginCode({
        email: pendingEmail,
        code: verificationCode,
      });

      login(authData);

      // Redirect to admin users page if user is admin
      const redirectPath =
        authData?.user?.role === "ADMIN" ? "/admin/users" : "/dashboard";
      navigate(redirectPath, { replace: true });
    } catch (submitError) {
      setError(
        submitError.message ||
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
      await sendVerificationCode();
    } catch (submitError) {
      setError(
        submitError.message || t("auth.resendFailed", "Failed to resend code."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const goBackToCredentials = () => {
    setLoginStep("credentials");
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
            : t("auth.signInTitle", "Sign in to Flow")}
        </h1>
        <p className={styles.subtitle}>
          {isVerificationStep
            ? t("auth.codeSentToEmail", "A 6-digit code was sent to {email}.", {
                email: pendingEmail,
              })
            : t("auth.loginSubtitle", "Access your finance dashboard")}
        </p>
      </div>

      {!isVerificationStep ? (
        <form className={styles.card} onSubmit={handleCredentialsSubmit}>
          <label className={styles.label} htmlFor="email">
            {t("auth.nameOrEmailAddress", "Name or email address")}
          </label>
          <Input
            id="email"
            className={styles.input}
            type="text"
            autoComplete="username"
            placeholder={t(
              "auth.nameOrEmailAddressPlaceholder",
              "name or email address",
            )}
            value={formState.email}
            onChange={handleChange}
            required
          />

          <div className={styles.passwordRow}>
            <label className={styles.label} htmlFor="password">
              {t("auth.password", "Password")}
            </label>
            <button type="button" className={styles.textButton}>
              {t("auth.forgotPassword", "Forgot Password?")}
            </button>
          </div>
          <Input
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
            {isSubmitting
              ? t("auth.sendingCode", "Sending code...")
              : t("auth.sendCode", "Send verification code")}
          </button>

          <p className={styles.footerText}>
            {t("auth.noAccount", "Don't have an account?")}{" "}
            <Link to="/register">{t("auth.register", "Register")}</Link>
          </p>
        </form>
      ) : (
        <form className={styles.card} onSubmit={handleVerificationSubmit}>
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
              : t("auth.verifyAndSignIn", "Verify and sign in")}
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
              onClick={goBackToCredentials}
              disabled={isSubmitting}
            >
              {t("auth.changeCredentials", "Change email/password")}
            </button>
          </div>
        </form>
      )}

      <div className={styles.encryptionText}>
        <LockRoundedIcon sx={{ fontSize: 14 }} />
        <span>
          {t("auth.encryptionText", "Enterprise-grade AES-256 Encryption")}
        </span>
      </div>
    </section>
  );
}

export default Login;
