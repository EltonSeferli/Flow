import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import CreditCardRoundedIcon from "@mui/icons-material/CreditCardRounded";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useEffect, useMemo, useState } from "react";
import Header from "../../components/layouts/header/Header";
import AccountSummaryCard from "../../components/ui/accountSummaryCard/AccountSummaryCard";
import AccountUtilizationCard from "../../components/ui/accountUtilizationCard/AccountUtilizationCard";
import Button from "../../components/ui/button/Button";
import AddAccountModal from "../../components/ui/addAccountModal/AddAccountModal";
import EditAccountModal from "../../components/ui/editAccountModal/EditAccountModal";
import ConfirmModal from "../../components/ui/confirmModal/ConfirmModal";
import ErrorBanner from "../../components/ui/errorBanner/ErrorBanner";
import QuickTransferPanel from "../../components/ui/quickTransferPanel/QuickTransferPanel";
import UpgradePlanCard from "../../components/ui/upgradePlanCard/UpgradePlanCard";
import { financexApi } from "../../api/financexApi";
import { useTranslate } from "../../context/TranslateContext";
import styles from "./AccountsPage.module.css";

function AccountsPage() {
  const { t } = useTranslate();
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState("");
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    type: "BANK",
    currency: "AZN",
    balance: "0",
  });
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [sliderIndex, setSliderIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(3);

  useEffect(() => {
    const updateCardsPerView = () => {
      if (window.innerWidth <= 900) {
        setCardsPerView(1);
        return;
      }

      if (window.innerWidth <= 1260) {
        setCardsPerView(2);
        return;
      }

      setCardsPerView(3);
    };

    updateCardsPerView();
    window.addEventListener("resize", updateCardsPerView);
    return () => {
      window.removeEventListener("resize", updateCardsPerView);
    };
  }, []);

  const loadAccounts = async () => {
    try {
      setError("");
      const data = await financexApi.getAccounts();
      setAccounts(data || []);
    } catch (loadError) {
      setError(
        loadError.message ||
          t("accounts.loadFailed", "Accounts failed to load."),
      );
    }
  };

  useEffect(() => {
    void loadAccounts();
  }, []);

  const accountCards = useMemo(() => {
    const iconByType = {
      BANK: <AccountBalanceRoundedIcon sx={{ fontSize: 16 }} />,
      CASH: <AccountBalanceWalletRoundedIcon sx={{ fontSize: 16 }} />,
      CREDIT: <CreditCardRoundedIcon sx={{ fontSize: 16 }} />,
    };

    return (accounts || []).map((account) => ({
      id: account.id,
      account,
      icon: iconByType[account.type] || iconByType.CASH,
      title: account.name,
      accountType: account.type,
      balance: Number(account.balance || 0).toFixed(2),
      currency: account.currency || "AZN",
    }));
  }, [accounts]);

  const maxSliderIndex = Math.max(0, accountCards.length - cardsPerView);

  useEffect(() => {
    setSliderIndex((current) => Math.min(current, maxSliderIndex));
  }, [maxSliderIndex]);

  const handleSliderPrev = () => {
    setSliderIndex((current) => Math.max(0, current - cardsPerView));
  };

  const handleSliderNext = () => {
    setSliderIndex((current) =>
      Math.min(maxSliderIndex, current + cardsPerView),
    );
  };

  const openEditModal = (account) => {
    setSelectedAccount(account);
    setEditForm({
      name: account.name || "",
      type: account.type || "BANK",
      currency: account.currency || "AZN",
      balance: String(account.balance ?? 0),
    });
    setEditError("");
    setIsEditOpen(true);
  };

  const closeEditModal = () => {
    setIsEditOpen(false);
    setSelectedAccount(null);
    setEditError("");
    setIsDeleteConfirmOpen(false);
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSave = async () => {
    if (!selectedAccount) {
      return;
    }

    const parsedBalance = Number(editForm.balance);
    if (!Number.isFinite(parsedBalance)) {
      setEditError(
        t("accounts.balanceMustBeNumeric", "Balance must be numeric."),
      );
      return;
    }

    if (!editForm.name.trim()) {
      setEditError(
        t("accounts.accountNameRequired", "Account name is required."),
      );
      return;
    }

    setIsSavingEdit(true);
    setEditError("");

    try {
      await financexApi.updateAccount(selectedAccount.id, {
        name: editForm.name.trim(),
        type: editForm.type,
        currency: editForm.currency,
        balance: parsedBalance,
      });

      await loadAccounts();
      closeEditModal();
    } catch (saveError) {
      setEditError(
        saveError.message ||
          t("accounts.accountUpdateFailed", "Account update failed."),
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!selectedAccount) {
      return;
    }

    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDeleteAccount = async () => {
    if (!selectedAccount) {
      return;
    }

    setIsSavingEdit(true);
    setEditError("");

    try {
      await financexApi.deleteAccount(selectedAccount.id);
      await loadAccounts();
      closeEditModal();
    } catch (deleteError) {
      setEditError(
        deleteError.message ||
          t("accounts.accountDeleteFailed", "Account deletion failed."),
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const utilizationItems = useMemo(() => {
    const total = (accounts || []).reduce(
      (sum, account) => sum + Number(account.balance || 0),
      0,
    );

    if (total === 0) {
      return [];
    }

    return (accounts || []).slice(0, 3).map((account, index) => ({
      label: account.name,
      value: Math.max(
        1,
        Math.round((Number(account.balance || 0) / total) * 100),
      ),
      color: ["#1f2c8b", "#d53939", "#008a5a"][index % 3],
    }));
  }, [accounts]);

  return (
    <section className={styles.page}>
      <Header
        title={t("accounts.title", "Financial Accounts")}
        searchPlaceholder={t(
          "accounts.searchPlaceholder",
          "Search accounts or data...",
        )}
      />

      <div className={styles.hero}>
        <div className={styles.heroText}>
          <h1>{t("accounts.heroTitle", "Financial Accounts")}</h1>
          <p>
            {t(
              "accounts.heroSubtitle",
              "Overview of your organizational capital and liquidity assets.",
            )}
          </p>
        </div>

        <Button onClick={() => setIsAddOpen(true)}>
          <AddCircleRoundedIcon sx={{ fontSize: 16 }} />
          {t("accounts.addNewAccount", "Add New Account")}
        </Button>
      </div>

      <ErrorBanner message={error} />

      <div className={styles.sliderHead}>
        <p className={styles.sliderCounter}>
          {accountCards.length === 0
            ? "0 / 0"
            : `${Math.floor(sliderIndex / cardsPerView) + 1} / ${Math.ceil(accountCards.length / cardsPerView)}`}
        </p>
        <div className={styles.sliderControls}>
          <button
            type="button"
            className={styles.sliderBtn}
            onClick={handleSliderPrev}
            disabled={sliderIndex === 0}
          >
            <ChevronLeftRoundedIcon sx={{ fontSize: 18 }} />
          </button>
          <button
            type="button"
            className={styles.sliderBtn}
            onClick={handleSliderNext}
            disabled={sliderIndex >= maxSliderIndex}
          >
            <ChevronRightRoundedIcon sx={{ fontSize: 18 }} />
          </button>
        </div>
      </div>

      <div className={styles.accountsSlider}>
        <div
          className={styles.accountsTrack}
          style={{
            transform: `translateX(calc(-${sliderIndex} * ((100% - ${cardsPerView - 1} * var(--space-4)) / ${cardsPerView} + var(--space-4))))`,
          }}
        >
          {accountCards.map((card) => (
            <div key={card.id} className={styles.slideItem}>
              <AccountSummaryCard
                {...card}
                onDetailsClick={() => openEditModal(card.account)}
              />
            </div>
          ))}
        </div>
      </div>

      <QuickTransferPanel
        accounts={accounts}
        onTransferSuccess={loadAccounts}
      />

      <div className={styles.bottomGrid}>
        <UpgradePlanCard />
        <AccountUtilizationCard items={utilizationItems} />
      </div>

      <EditAccountModal
        isOpen={isEditOpen}
        formState={editForm}
        error={editError}
        isSaving={isSavingEdit}
        onChange={handleEditChange}
        onClose={closeEditModal}
        onSave={handleEditSave}
        onDelete={handleDeleteAccount}
      />

      <AddAccountModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCreated={loadAccounts}
        selectedAccount={null}
      />

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title={t("accounts.deleteAccountTitle", "Delete Account")}
        message={t(
          "accounts.deleteAccountMessage",
          'Delete "{name}"? This action cannot be undone.',
          {
            name:
              selectedAccount?.name ||
              t("accounts.accountFallbackName", "this account"),
          },
        )}
        confirmLabel={t("confirm.delete", "Delete")}
        cancelLabel={t("confirm.cancel", "Cancel")}
        variant="danger"
        isLoading={isSavingEdit}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDeleteAccount}
      />
    </section>
  );
}

export default AccountsPage;
