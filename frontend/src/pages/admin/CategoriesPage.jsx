import { useEffect, useMemo, useState } from "react";
import AddCircleOutlineRoundedIcon from "@mui/icons-material/AddCircleOutlineRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import { adminApi } from "../../api/adminApi";
import { useTranslate } from "../../context/TranslateContext";
import TransactionStatCard from "../../components/ui/transactionStatCard/TransactionStatCard";
import IconButton from "@mui/material/IconButton";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import Button from "../../components/ui/button/Button";
import styles from "./CategoriesPage.module.css";

const emptyForm = {
  name: "",
  type: "EXPENSE",
};

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

export default function CategoriesPage() {
  const { t } = useTranslate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    void loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await adminApi.getCategories();

      if (!res.ok) {
        setError(
          res.message ||
            t(
              "admin.categories.loadCategoriesFailed",
              "Failed to load categories",
            ),
        );
        return;
      }

      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(
        err.message ||
          t(
            "admin.categories.loadCategoriesFailed",
            "Failed to load categories",
          ),
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !normalizedSearch ||
        `${category.name} ${category.type}`
          .toLowerCase()
          .includes(normalizedSearch);
      const matchesType = !typeFilter || category.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [categories, search, typeFilter]);

  const stats = useMemo(() => {
    const income = categories.filter((category) => category.type === "INCOME");
    const expense = categories.filter(
      (category) => category.type === "EXPENSE",
    );

    return {
      total: categories.length,
      income: income.length,
      expense: expense.length,
    };
  }, [categories]);

  const openCreateModal = () => {
    setForm(emptyForm);
    setFormError("");
    setShowCreateModal(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setForm({ name: category.name || "", type: category.type || "EXPENSE" });
    setFormError("");
    setShowEditModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setForm(emptyForm);
    setFormError("");
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setEditingCategory(null);
    setForm(emptyForm);
    setFormError("");
  };

  const handleCreateCategory = async () => {
    const name = form.name.trim();
    const type = String(form.type || "").toUpperCase();

    if (!name) {
      setFormError(
        t("admin.categoryNameRequired", "Category name is required"),
      );
      return;
    }

    if (!["INCOME", "EXPENSE"].includes(type)) {
      setFormError(t("admin.invalidCategoryType", "Invalid category type"));
      return;
    }

    try {
      setIsCreating(true);
      setFormError("");

      const res = await adminApi.createCategory({ name, type });

      if (!res.ok) {
        setFormError(
          res.message ||
            t(
              "admin.categories.createCategoryFailed",
              "Failed to create category",
            ),
        );
        return;
      }

      closeCreateModal();
      await loadCategories();
    } catch (err) {
      setFormError(
        err.message ||
          t(
            "admin.categories.createCategoryFailed",
            "Failed to create category",
          ),
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateCategory = async () => {
    if (!editingCategory) return;

    const name = form.name.trim();
    const type = String(form.type || "").toUpperCase();

    if (!name) {
      setFormError(
        t("admin.categoryNameRequired", "Category name is required"),
      );
      return;
    }

    if (!["INCOME", "EXPENSE"].includes(type)) {
      setFormError(t("admin.invalidCategoryType", "Invalid category type"));
      return;
    }

    try {
      setIsUpdating(true);
      setFormError("");

      const res = await adminApi.updateCategory(editingCategory.id, {
        name,
        type,
      });

      if (!res.ok) {
        setFormError(
          res.message ||
            t(
              "admin.categories.updateCategoryFailed",
              "Failed to update category",
            ),
        );
        return;
      }

      closeEditModal();
      await loadCategories();
    } catch (err) {
      setFormError(
        err.message ||
          t(
            "admin.categories.updateCategoryFailed",
            "Failed to update category",
          ),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const openDeleteConfirm = (category) => {
    setDeletingCategoryId(category.id);
    setShowDeleteConfirm(true);
  };

  const handleDeleteCategory = async () => {
    if (!deletingCategoryId) return;

    try {
      setIsDeleting(true);
      setError("");

      const res = await adminApi.deleteCategory(deletingCategoryId);

      if (!res.ok) {
        setError(
          res.message ||
            t(
              "admin.categories.deleteCategoryFailed",
              "Failed to delete category",
            ),
        );
        return;
      }

      setShowDeleteConfirm(false);
      setDeletingCategoryId(null);
      await loadCategories();
    } catch (err) {
      setError(
        err.message ||
          t(
            "admin.categories.deleteCategoryFailed",
            "Failed to delete category",
          ),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.heroRow}>
        <div className={styles.heroText}>
          <h1>{t("admin.categories.title", "Categories")}</h1>
          <p>
            {t(
              "admin.categories.subtitle",
              "Manage shared categories used across the platform.",
            )}
          </p>
        </div>

        <Button
          type="button"
          className={styles.addBtn}
          onClick={openCreateModal}
        >
          <AddCircleOutlineRoundedIcon sx={{ fontSize: 18 }} />
          <span>{t("admin.categories.newCategory", "New Category")}</span>
        </Button>
      </div>

      {error ? <div className={styles.errorBanner}>{error}</div> : null}

      <div className={styles.metricsGrid}>
        <TransactionStatCard
          title={t("admin.categories.totalCategories", "Total Categories")}
          amount={stats.total}
          trend={t(
            "admin.categories.categoriesOverview",
            "All system categories",
          )}
          trendType="positive"
          icon={<CategoryRoundedIcon sx={{ fontSize: 16 }} />}
        />

        <TransactionStatCard
          title={t("admin.categories.incomeCategories", "Income Categories")}
          amount={stats.income}
          trend={t("admin.categories.incomeCategoriesNote", "Income rules")}
          trendType="positive"
          icon={<ArrowDownwardRoundedIcon sx={{ fontSize: 16 }} />}
        />

        <TransactionStatCard
          title={t("admin.categories.expenseCategories", "Expense Categories")}
          amount={stats.expense}
          trend={t("admin.categories.expenseCategoriesNote", "Expense rules")}
          trendType="positive"
          icon={<ArrowUpwardRoundedIcon sx={{ fontSize: 16 }} />}
        />
      </div>

      <div className={styles.filters}>
        <input
          type="text"
          placeholder={t(
            "admin.categories.searchCategories",
            "Search categories...",
          )}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.filterInput}
        />

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={styles.filterSelect}
        >
          <option value="">{t("common.all", "All")}</option>
          <option value="INCOME">{t("dashboard.income", "Income")}</option>
          <option value="EXPENSE">{t("dashboard.expense", "Expense")}</option>
        </select>
      </div>

      {loading ? (
        <div className={styles.loading}>
          {t("common.loading", "Loading...")}
        </div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t("admin.categories.name", "Name")}</th>
                  <th>{t("admin.categories.type", "Type")}</th>
                  <th>{t("admin.categories.scope", "Scope")}</th>
                  <th>{t("admin.categories.createdAt", "Created At")}</th>
                  <th>{t("common.actions", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((category) => (
                    <tr key={category.id}>
                      <td className={styles.nameCell}>{category.name}</td>
                      <td>
                        <span
                          className={`${styles.badge} ${
                            category.type === "INCOME"
                              ? styles.badgeIncome
                              : styles.badgeExpense
                          }`}
                        >
                          {category.type}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`${styles.badge} ${styles.badgeSystem}`}
                        >
                          {t("admin.categories.systemScope", "System")}
                        </span>
                      </td>
                      <td>
                        {formatDate(category.createdAt || category.created_at)}
                      </td>
                      <td>
                        <IconButton
                          size="small"
                          aria-label={`edit-${category.id}`}
                          className={styles.iconBtn}
                          onClick={() => openEditModal(category)}
                          disableRipple
                        >
                          <EditRoundedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          aria-label={`delete-${category.id}`}
                          className={styles.iconBtn}
                          onClick={() => openDeleteConfirm(category)}
                          disableRipple
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className={styles.emptyCell}>
                      {t(
                        "admin.categories.noCategoriesFound",
                        "No categories found",
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h2>{t("admin.categories.createCategory", "Create Category")}</h2>

            {formError ? (
              <div className={styles.modalError}>{formError}</div>
            ) : null}

            <div className={styles.formGroup}>
              <label>
                {t("admin.categories.categoryName", "Category Name")}
              </label>
              <input
                type="text"
                placeholder={t(
                  "admin.categories.categoryNamePlaceholder",
                  "Transport",
                )}
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroup}>
              <label>
                {t("admin.categories.categoryType", "Category Type")}
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, type: e.target.value }))
                }
                className={styles.formSelect}
              >
                <option value="EXPENSE">
                  {t("dashboard.expense", "Expense")}
                </option>
                <option value="INCOME">
                  {t("dashboard.income", "Income")}
                </option>
              </select>
            </div>

            <div className={styles.modalButtons}>
              <Button
                type="button"
                onClick={handleCreateCategory}
                disabled={isCreating}
                className={styles.btnPrimary}
                variant="primary"
              >
                {isCreating
                  ? t("admin.creating", "Creating...")
                  : t("admin.create", "Create")}
              </Button>

              <Button
                type="button"
                onClick={closeCreateModal}
                disabled={isCreating}
                className={styles.btnSecondary}
                variant="secondary"
              >
                {t("admin.cancel", "Cancel")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h2>{t("admin.categories.editCategory", "Edit Category")}</h2>

            {formError ? (
              <div className={styles.modalError}>{formError}</div>
            ) : null}

            <div className={styles.formGroup}>
              <label>
                {t("admin.categories.categoryName", "Category Name")}
              </label>
              <input
                type="text"
                placeholder={t(
                  "admin.categories.categoryNamePlaceholder",
                  "Transport",
                )}
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroup}>
              <label>
                {t("admin.categories.categoryType", "Category Type")}
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, type: e.target.value }))
                }
                className={styles.formSelect}
              >
                <option value="EXPENSE">
                  {t("dashboard.expense", "Expense")}
                </option>
                <option value="INCOME">
                  {t("dashboard.income", "Income")}
                </option>
              </select>
            </div>

            <div className={styles.modalButtons}>
              <Button
                type="button"
                onClick={handleUpdateCategory}
                disabled={isUpdating}
                className={styles.btnPrimary}
                variant="primary"
              >
                {isUpdating
                  ? t("admin.updating", "Updating...")
                  : t("admin.update", "Update")}
              </Button>

              <Button
                type="button"
                onClick={closeEditModal}
                disabled={isUpdating}
                className={styles.btnSecondary}
                variant="secondary"
              >
                {t("admin.cancel", "Cancel")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h2>{t("admin.categories.deleteCategory", "Delete Category")}</h2>

            <p>
              {t(
                "admin.categories.deleteConfirmMessage",
                "Are you sure you want to delete this category? This action cannot be undone.",
              )}
            </p>

            <div className={styles.modalButtons}>
              <Button
                type="button"
                onClick={handleDeleteCategory}
                disabled={isDeleting}
                className={styles.btnPrimary}
                variant="primary"
              >
                {isDeleting
                  ? t("admin.deleting", "Deleting...")
                  : t("admin.delete", "Delete")}
              </Button>

              <Button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className={styles.btnSecondary}
                variant="secondary"
              >
                {t("admin.cancel", "Cancel")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
