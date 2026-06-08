import { useEffect, useState } from "react";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import Button from "../../components/ui/button/Button";
import Input from "../../components/ui/input/Input";
import { financexApi } from "../../api/financexApi";
import { useAuth } from "../../context/AuthContext";
import { useTranslate } from "../../context/TranslateContext";
import styles from "./ProfilePage.module.css";

const initialProfileFormState = {
  full_name: "",
  username: "",
  email: "",
};

const initialPasswordFormState = {
  current_password: "",
  new_password: "",
  confirm_password: "",
  code: "",
};

function ProfilePage({ showTelegramSection = true } = {}) {
  const { user, updateUser } = useAuth();
  const { t } = useTranslate();
  const [profileForm, setProfileForm] = useState(initialProfileFormState);
  const [passwordForm, setPasswordForm] = useState(initialPasswordFormState);
  const [profileError, setProfileError] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const [isPasswordSaving, setIsPasswordSaving] = useState(false);
  const [isPasswordCodeSending, setIsPasswordCodeSending] = useState(false);
  const [passwordCodeExpiresAt, setPasswordCodeExpiresAt] = useState("");
  const [passwordSecondsLeft, setPasswordSecondsLeft] = useState(0);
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
        setProfileError("");
        setUsernameError("");

        const profile = await financexApi.getMyProfile();

        setProfileForm({
          full_name: profile?.full_name || "",
          username: profile?.username || "",
          email: profile?.email || "",
        });

        setTelegramStatus({
          connected: Boolean(
            profile?.telegram_enabled && profile?.telegram_chat_id,
          ),
          telegram_chat_id: profile?.telegram_chat_id || null,
        });

        updateUser(profile || {});
      } catch (loadError) {
        setProfileError(
          loadError.message ||
            t("profile.profileLoadFailed", "Failed to load profile details."),
        );
      } finally {
        setIsLoading(false);
      }
    };

    void loadProfile();
  }, [updateUser]);

  useEffect(() => {
    if (!passwordCodeExpiresAt) {
      setPasswordSecondsLeft(0);
      return undefined;
    }

    const calculateSeconds = () => {
      const diffMs = new Date(passwordCodeExpiresAt).getTime() - Date.now();
      return Math.max(0, Math.ceil(diffMs / 1000));
    };

    setPasswordSecondsLeft(calculateSeconds());

    const timer = window.setInterval(() => {
      setPasswordSecondsLeft(calculateSeconds());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [passwordCodeExpiresAt]);

  useEffect(() => {
    if (
      !showTelegramSection ||
      !isTelegramModalOpen ||
      telegramStatus.connected
    ) {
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

        setProfileSuccess(
          t("profile.telegramEnabled", "Telegram activated ✅"),
        );
        setIsTelegramModalOpen(false);
      } catch {
        // Keep polling silently while modal is open.
      }
    }, 3000);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    isTelegramModalOpen,
    showTelegramSection,
    telegramStatus.connected,
    updateUser,
  ]);

  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;
    setProfileForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (name === "username") {
      setUsernameError("");
    }
  };

  const handlePasswordInputChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileError("");
    setUsernameError("");
    setProfileSuccess("");

    if (!profileForm.full_name.trim()) {
      setProfileError(t("profile.fullNameRequired", "Full name is required."));
      return;
    }

    const payload = {
      full_name: profileForm.full_name.trim(),
      email: profileForm.email.trim(),
    };

    const trimmedUsername = profileForm.username.trim();
    if (trimmedUsername) {
      payload.username = trimmedUsername;
    }

    try {
      setIsProfileSaving(true);
      const updatedProfile = await financexApi.updateMyProfile(payload);

      updateUser(updatedProfile || {});
      setProfileForm((prev) => ({
        ...prev,
        full_name: updatedProfile?.full_name || prev.full_name,
        username: updatedProfile?.username || prev.username,
        email: updatedProfile?.email || prev.email,
      }));

      setTelegramStatus({
        connected: Boolean(
          updatedProfile?.telegram_enabled && updatedProfile?.telegram_chat_id,
        ),
        telegram_chat_id: updatedProfile?.telegram_chat_id || null,
      });

      setProfileSuccess(
        t("profile.profileUpdated", "Profile updated successfully."),
      );
    } catch (saveError) {
      const errorMessage = saveError.message || "";

      if (
        errorMessage.includes("Username already taken") ||
        errorMessage.includes("Username may only contain")
      ) {
        setUsernameError(errorMessage);
        return;
      }

      setProfileError(
        errorMessage ||
          t("profile.profileUpdateFailed", "Profile update failed."),
      );
    } finally {
      setIsProfileSaving(false);
    }
  };

  const handleRequestPasswordCode = async () => {
    setPasswordError("");
    setPasswordSuccess("");

    if (!passwordForm.current_password.trim()) {
      setPasswordError(
        t("profile.currentPasswordRequired", "Current password is required."),
      );
      return;
    }

    if (!passwordForm.new_password.trim()) {
      setPasswordError(
        t("profile.newPasswordRequired", "New password is required."),
      );
      return;
    }

    if (!passwordForm.confirm_password.trim()) {
      setPasswordError(
        t("profile.confirmPasswordRequired", "Confirm password is required."),
      );
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError(
        t(
          "profile.newAndConfirmMustMatch",
          "New password and confirm password must match.",
        ),
      );
      return;
    }

    try {
      setIsPasswordCodeSending(true);
      const response = await financexApi.requestPasswordChangeCode({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
        confirm_password: passwordForm.confirm_password,
      });

      setPasswordCodeExpiresAt(response?.expires_at || "");
      setPasswordForm((prev) => ({ ...prev, code: "" }));
      setPasswordSuccess(
        t("profile.passwordCodeSent", "Verification code sent to email."),
      );
    } catch (requestError) {
      setPasswordError(
        requestError.message ||
          t("profile.passwordCodeSendFailed", "Failed to send code."),
      );
    } finally {
      setIsPasswordCodeSending(false);
    }
  };

  const handleConfirmPasswordChange = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!passwordForm.code.trim() || passwordForm.code.trim().length !== 6) {
      setPasswordError(
        t("profile.enterSixDigitCode", "Enter the 6-digit code from email."),
      );
      return;
    }

    if (passwordSecondsLeft <= 0) {
      setPasswordError(
        t("profile.codeExpired", "Code has expired. Send a new code."),
      );
      return;
    }

    try {
      setIsPasswordSaving(true);
      await financexApi.confirmPasswordChange({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
        confirm_password: passwordForm.confirm_password,
        code: passwordForm.code,
      });

      setPasswordForm(initialPasswordFormState);
      setPasswordCodeExpiresAt("");
      setPasswordSuccess(
        t("profile.passwordUpdated", "Password updated successfully."),
      );
    } catch (confirmError) {
      setPasswordError(
        confirmError.message ||
          t("profile.passwordUpdateFailed", "Password update failed."),
      );
    } finally {
      setIsPasswordSaving(false);
    }
  };

  const handleOpenTelegramModal = async () => {
    try {
      setProfileError("");
      setIsTelegramLinkLoading(true);

      const response = await financexApi.getTelegramConnectLink();
      setTelegramLink(response?.url || "");
      setIsTelegramModalOpen(true);
    } catch (connectError) {
      setProfileError(
        connectError.message ||
          t("profile.telegramLinkFailed", "Failed to get Flow bot link."),
      );
    } finally {
      setIsTelegramLinkLoading(false);
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <div className={styles.cardHead}>
          <h1>{t("profile.accountProfile", "Account Profile")}</h1>
          <p>
            {t(
              "profile.accountProfileDescription",
              "Update profile details, enable Telegram notifications, and set chat id.",
            )}
          </p>
          {user?.role ? (
            <span className={styles.roleBadge}>{user.role}</span>
          ) : null}
        </div>

        <ErrorBanner message={profileError} />

        {profileSuccess ? (
          <p className={styles.success}>{profileSuccess}</p>
        ) : null}

        {isLoading ? (
          <p className={styles.loading}>
            {t("profile.profileLoading", "Loading profile...")}
          </p>
        ) : (
          <form className={styles.form} onSubmit={handleProfileSubmit}>
            <label className={styles.field}>
              <span>{t("profile.fullName", "Full name")}</span>
              <Input
                type="text"
                name="full_name"
                value={profileForm.full_name}
                onChange={handleInputChange}
                autoComplete="name"
              />
            </label>

            <label className={styles.field}>
              <span>{t("profile.username", "Username")}</span>
              <Input
                type="text"
                name="username"
                value={profileForm.username}
                onChange={handleInputChange}
                autoComplete="username"
                aria-invalid={Boolean(usernameError)}
                placeholder={t("profile.usernamePlaceholder", "your_username")}
              />
              {usernameError ? (
                <p className={styles.fieldError}>{usernameError}</p>
              ) : null}
            </label>

            <label className={styles.field}>
              <span>{t("profile.email", "Email")}</span>
              <Input
                type="email"
                name="email"
                value={profileForm.email}
                onChange={handleInputChange}
                autoComplete="email"
              />
            </label>

            {showTelegramSection ? (
              <div className={styles.telegramConnectCard}>
                <div className={styles.telegramInfo}>
                  <p>
                    {t(
                      "profile.telegramNotifications",
                      "Telegram notifications",
                    )}
                  </p>
                  <span>
                    {telegramStatus.connected
                      ? t("profile.telegramEnabled", "Telegram activated ✅")
                      : t(
                          "profile.telegramNotEnabled",
                          "Telegram is not activated yet",
                        )}
                  </span>
                </div>

                <Button
                  type="button"
                  variant={telegramStatus.connected ? "secondary" : "primary"}
                  onClick={handleOpenTelegramModal}
                  disabled={isTelegramLinkLoading}
                >
                  {isTelegramLinkLoading
                    ? t("profile.telegramLinkPreparing", "Preparing link...")
                    : t("profile.telegramActivate", "Activate Telegram")}
                </Button>
              </div>
            ) : null}

            <div className={styles.actions}>
              <Button type="submit" disabled={isProfileSaving}>
                {isProfileSaving
                  ? t("common.saving", "Saving...")
                  : t("profile.saveChanges", "Save changes")}
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className={styles.card}>
        <div className={styles.cardHead}>
          <h1>{t("profile.changePassword", "Change Password")}</h1>
          <p>
            {t(
              "profile.passwordDescription",
              "Enter current password, new password, and verification code. Code will be sent to your email.",
            )}
          </p>
        </div>

        <ErrorBanner message={passwordError} />
        {passwordSuccess ? (
          <p className={styles.success}>{passwordSuccess}</p>
        ) : null}

        <form
          className={styles.passwordForm}
          onSubmit={handleConfirmPasswordChange}
        >
          <label className={styles.field}>
            <span>{t("profile.currentPassword", "Current password")}</span>
            <Input
              type="password"
              name="current_password"
              value={passwordForm.current_password}
              onChange={handlePasswordInputChange}
              autoComplete="current-password"
            />
          </label>

          <label className={styles.field}>
            <span>{t("profile.newPassword", "New password")}</span>
            <Input
              type="password"
              name="new_password"
              value={passwordForm.new_password}
              onChange={handlePasswordInputChange}
              autoComplete="new-password"
            />
          </label>

          <label className={styles.field}>
            <span>{t("profile.confirmPassword", "Confirm password")}</span>
            <Input
              type="password"
              name="confirm_password"
              value={passwordForm.confirm_password}
              onChange={handlePasswordInputChange}
              autoComplete="new-password"
            />
          </label>

          {passwordCodeExpiresAt ? (
            <div className={styles.verificationBanner}>
              <span>
                {t(
                  "profile.verificationCodeActive",
                  "Verification code active",
                )}
              </span>
              <strong>
                {String(Math.floor(passwordSecondsLeft / 60)).padStart(2, "0")}:
                {String(passwordSecondsLeft % 60).padStart(2, "0")}
              </strong>
            </div>
          ) : null}

          <label className={styles.field}>
            <span>
              {t("profile.emailVerificationCode", "Email verification code")}
            </span>
            <Input
              type="text"
              name="code"
              value={passwordForm.code}
              onChange={(event) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  code: event.target.value.replace(/\D/g, ""),
                }))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
            />
          </label>

          <div className={styles.passwordActions}>
            <Button
              type="button"
              variant="secondary"
              onClick={handleRequestPasswordCode}
              disabled={isPasswordCodeSending || isPasswordSaving}
            >
              {isPasswordCodeSending
                ? t("profile.codeSending", "Sending code...")
                : t("profile.sendVerificationCode", "Send verification code")}
            </Button>

            <Button
              type="submit"
              disabled={isPasswordSaving || isPasswordCodeSending}
            >
              {isPasswordSaving
                ? t("profile.updatingPassword", "Updating...")
                : t("profile.updatePassword", "Update password")}
            </Button>
          </div>
        </form>
      </div>

      {showTelegramSection && isTelegramModalOpen ? (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onClick={() => setIsTelegramModalOpen(false)}
        >
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-label={t("profile.telegramActivation", "Telegram activation")}
            onClick={(event) => event.stopPropagation()}
          >
            <h2>{t("profile.telegramActivation", "Telegram activation")}</h2>
            <p>
              {t(
                "profile.telegramActivationDescription",
                "Open the Flow bot in Telegram and press Start. Activation will complete automatically.",
              )}
            </p>

            <div className={styles.modalActions}>
              <a
                className={styles.botLinkBtn}
                href={telegramLink || "#"}
                target="_blank"
                rel="noreferrer"
              >
                {t("profile.openBot", "Open Flow bot")}
              </a>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsTelegramModalOpen(false)}
              >
                {t("common.close", "Close")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ProfilePage;
