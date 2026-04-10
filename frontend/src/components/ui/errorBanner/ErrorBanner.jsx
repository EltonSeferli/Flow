import styles from "./ErrorBanner.module.css";

function ErrorBanner({ message }) {
  if (!message) {
    return null;
  }

  return (
    <p className={styles.error} role="alert" aria-live="polite">
      {message}
    </p>
  );
}

export default ErrorBanner;
