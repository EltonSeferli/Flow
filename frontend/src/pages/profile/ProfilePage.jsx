import { useEffect, useMemo, useState } from "react";
import Header from "../../components/layouts/header/Header";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import Button from "../../components/ui/button/Button";
import { financexApi } from "../../api/financexApi";
import { useAuth } from "../../context/AuthContext";
import styles from "./ProfilePage.module.css";

const initialFormState = {
  full_name: "",
  email: "",
  current_password: "",
  new_password: "",
};

function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(initialFormState);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTelegramModalOpen, setIsTelegramModalOpen] = useState(false);
  const [isTelegramLinkLoading, setIsTelegramLinkLoading] = useState(false);
  const [telegramLink, setTelegramLink] = useState("");
  const [telegramStatus, setTelegramStatus] = useState({
    connected: false,
    telegram_chat_id: null,
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setIsLoading(true);
        setError("");

        const profile = await financexApi.getMyProfile();

        setForm({
          full_name: profile?.full_name || "",
          email: profile?.email || "",
          current_password: "",
          new_password: "",
        });

        setTelegramStatus({
          connected: Boolean(
            profile?.telegram_enabled && profile?.telegram_chat_id,
          ),
          telegram_chat_id: profile?.telegram_chat_id || null,
        });

        updateUser(profile || {});
      } catch (loadError) {
        setError(loadError.message || "Profil melumatlari yuklenmedi.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadProfile();
  }, [updateUser]);

  const hasPasswordChange = useMemo(
    () => Boolean(form.new_password.trim()),
    [form.new_password],
  );

  useEffect(() => {
    if (!isTelegramModalOpen || telegramStatus.connected) {
      return undefined;
    }

    const timer = window.setInterval(async () => {
      try {
        const status = await financexApi.getTelegramConnectStatus();
        const isConnected = Boolean(
          status?.connected ||
          (status?.telegram_enabled && status?.telegram_chat_id),
        );

        if (!isConnected) {
          return;
        }

        setTelegramStatus({
          connected: true,
          telegram_chat_id: status?.telegram_chat_id || null,
        });

        updateUser({
          telegram_enabled: true,
          telegram_chat_id: status?.telegram_chat_id || null,
        });

        setSuccess("Telegram aktiv edildi ✅");
        setIsTelegramModalOpen(false);
      } catch {
        // Keep polling silently while modal is open.
      }
    }, 3000);

    return () => {
      window.clearInterval(timer);
    };
  }, [isTelegramModalOpen, telegramStatus.connected, updateUser]);

  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.full_name.trim()) {
      setError("Ad soyad mutleqdir.");
      return;
    }

    if (!form.email.trim()) {
      setError("Email mutleqdir.");
      return;
    }

    if (hasPasswordChange && !form.current_password.trim()) {
      setError("Yeni sifre ucun cari sifreni daxil edin.");
      return;
    }

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
    };

    if (hasPasswordChange) {
      payload.current_password = form.current_password;
      payload.new_password = form.new_password;
    }

    try {
      setIsSaving(true);
      const updatedProfile = await financexApi.updateMyProfile(payload);

      updateUser(updatedProfile || {});
      setForm((prev) => ({
        ...prev,
        full_name: updatedProfile?.full_name || prev.full_name,
        email: updatedProfile?.email || prev.email,
        current_password: "",
        new_password: "",
      }));

      setTelegramStatus({
        connected: Boolean(
          updatedProfile?.telegram_enabled && updatedProfile?.telegram_chat_id,
        ),
        telegram_chat_id: updatedProfile?.telegram_chat_id || null,
      });

      setSuccess("Profil ugurla yenilendi.");
    } catch (saveError) {
      setError(saveError.message || "Profil yenilenmedi.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenTelegramModal = async () => {
    try {
      setError("");
      setIsTelegramLinkLoading(true);

      const response = await financexApi.getTelegramConnectLink();
      setTelegramLink(response?.url || "");
      setIsTelegramModalOpen(true);
    } catch (connectError) {
      setError(connectError.message || "Telegram bot linki alina bilmedi.");
    } finally {
      setIsTelegramLinkLoading(false);
    }
  };

  return (
    <section className={styles.page}>
      <Header
        title="Profile"
        searchPlaceholder="Search in profile settings..."
      />

      <div className={styles.card}>
        <div className={styles.cardHead}>
          <h1>Account Profile</h1>
          <p>
            Profil melumatlarini yenileyin, Telegram bildirislerini aktiv edin
            ve chat id teyin edin.
          </p>
          {user?.role ? (
            <span className={styles.roleBadge}>{user.role}</span>
          ) : null}
        </div>

        <ErrorBanner message={error} />

        {success ? <p className={styles.success}>{success}</p> : null}

        {isLoading ? (
          <p className={styles.loading}>Profil yuklenir...</p>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.field}>
              <span>Full name</span>
              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleInputChange}
                autoComplete="name"
              />
            </label>

            <label className={styles.field}>
              <span>Email</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleInputChange}
                autoComplete="email"
              />
            </label>

            <div className={styles.telegramConnectCard}>
              <div className={styles.telegramInfo}>
                <p>Telegram notifications</p>
                <span>
                  {telegramStatus.connected
                    ? "Telegram aktiv edildi ✅"
                    : "Telegram hele aktiv deyil"}
                </span>
              </div>

              <Button
                type="button"
                variant={telegramStatus.connected ? "secondary" : "primary"}
                onClick={handleOpenTelegramModal}
                disabled={isTelegramLinkLoading}
              >
                {isTelegramLinkLoading
                  ? "Link hazirlanir..."
                  : "Telegram-i aktiv et"}
              </Button>
            </div>

            <div className={styles.divider} />

            <label className={styles.field}>
              <span>Current password</span>
              <input
                type="password"
                name="current_password"
                value={form.current_password}
                onChange={handleInputChange}
                autoComplete="current-password"
              />
            </label>

            <label className={styles.field}>
              <span>New password</span>
              <input
                type="password"
                name="new_password"
                value={form.new_password}
                onChange={handleInputChange}
                autoComplete="new-password"
              />
            </label>

            <div className={styles.actions}>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        )}
      </div>

      {isTelegramModalOpen ? (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onClick={() => setIsTelegramModalOpen(false)}
        >
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-label="Telegram activation"
            onClick={(event) => event.stopPropagation()}
          >
            <h2>Telegram activation</h2>
            <p>
              Telegram botuna kecin ve <strong>Start</strong> duymesine basin.
              Bundan sonra aktivlesme avtomatik tamamlanacaq.
            </p>

            <div className={styles.modalActions}>
              <a
                className={styles.botLinkBtn}
                href={telegramLink || "#"}
                target="_blank"
                rel="noreferrer"
              >
                Bota Get
              </a>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsTelegramModalOpen(false)}
              >
                Bagla
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ProfilePage;
