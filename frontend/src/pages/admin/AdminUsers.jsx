import { useState, useEffect } from "react";
import IconButton from "@mui/material/IconButton";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import FirstPageRoundedIcon from "@mui/icons-material/FirstPageRounded";
import LastPageRoundedIcon from "@mui/icons-material/LastPageRounded";
import NavigateBeforeRoundedIcon from "@mui/icons-material/NavigateBeforeRounded";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import { adminApi } from "../../api/adminApi";
import TransactionStatCard from "../../components/ui/transactionStatCard/TransactionStatCard";
import QuickActionsCard from "../../components/ui/quickActionsCard/QuickActionsCard";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import { useTranslate } from "../../context/TranslateContext";
import ConfirmModal from "../../components/ui/confirmModal/ConfirmModal";
import styles from "./AdminUsers.module.css";
import { useNavigate } from "react-router-dom";
import Button from "../../components/ui/button/Button";

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [newRole, setNewRole] = useState("");
  const [stats, setStats] = useState({});
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "USER",
  });
  const [createUserError, setCreateUserError] = useState("");
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { t } = useTranslate();

  useEffect(() => {
    loadUsers();
  }, [page, search, roleFilter, pageSize]);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await adminApi.getDashboardStats();
        if (res.ok) setStats(res.data.stats || {});
      } catch (err) {
        // ignore stats errors for now
      }
    };

    void loadStats();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAllUsers(
        page,
        pageSize,
        search,
        roleFilter,
      );

      if (res.ok) {
        setUsers(res.data.users);
        setPagination(res.data.pagination);
      } else {
        setError(
          res.message ||
            t("admin.users.loadUsersFailed", "Failed to load users"),
        );
      }
    } catch (err) {
      setError(
        err.message || t("admin.users.loadUsersFailed", "Failed to load users"),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async () => {
    if (!selectedUser || !newRole) return;

    try {
      const res = await adminApi.updateUserRole(selectedUser.id, newRole);

      if (res.ok) {
        loadUsers();
        setShowRoleModal(false);
        setSelectedUser(null);
        setNewRole("");
      } else {
        setError(
          res.message ||
            t("admin.users.roleUpdateFailed", "Failed to update role"),
        );
      }
    } catch (err) {
      setError(
        err.message ||
          t("admin.users.roleUpdateFailed", "Failed to update role"),
      );
    }
  };

  const handleDeleteUser = (userId) => {
    const userToRemove = users.find((u) => u.id === userId);
    if (userToRemove) {
      setUserToDelete(userToRemove);
      setShowDeleteConfirmModal(true);
    }
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;

    setIsDeleting(true);
    try {
      const res = await adminApi.deleteUser(userToDelete.id);

      if (res.ok) {
        setShowDeleteConfirmModal(false);
        setUserToDelete(null);
        loadUsers();
      } else {
        setError(res.message || "Failed to delete user");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const openRoleModal = (user) => {
    setSelectedUser(user);
    setNewRole(user.role);
    setShowRoleModal(true);
  };

  const handleCreateUser = async () => {
    setCreateUserError("");

    if (!createUserForm.full_name?.trim()) {
      setCreateUserError(t("admin.fullNameRequired", "Full name is required"));
      return;
    }
    if (!createUserForm.email?.trim()) {
      setCreateUserError(t("admin.emailRequired", "Email is required"));
      return;
    }
    if (
      !createUserForm.password?.trim() ||
      createUserForm.password.length < 6
    ) {
      setCreateUserError(
        t("admin.passwordMinLength", "Password must be at least 6 characters"),
      );
      return;
    }
    if (!["USER", "ADMIN"].includes(createUserForm.role)) {
      setCreateUserError(t("admin.invalidRole", "Invalid role selected"));
      return;
    }

    setIsCreatingUser(true);

    try {
      const res = await adminApi.createUser({
        full_name: createUserForm.full_name,
        email: createUserForm.email,
        password: createUserForm.password,
        role: createUserForm.role,
      });

      if (res.ok) {
        setShowCreateUserModal(false);
        setCreateUserForm({
          full_name: "",
          email: "",
          password: "",
          role: "USER",
        });
        await loadUsers();
      } else {
        setCreateUserError(
          res.message || t("admin.createUserFailed", "Failed to create user"),
        );
      }
    } catch (err) {
      setCreateUserError(
        err.message || t("admin.createUserFailed", "Failed to create user"),
      );
    } finally {
      setIsCreatingUser(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.heroRow}>
        <div className={styles.heroText}>
          <h1>{t("admin.users.title", "Users")}</h1>
          <p>
            {t("admin.users.subtitle", "Search, filter, and manage users.")}
          </p>
        </div>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <div className={styles.metricsGrid}>
        <TransactionStatCard
          title={t("admin.totalUsers", "Total Users")}
          amount={stats.totalUsers ?? "--"}
          trend={t("admin.usersSinceLastMonth", "+% users since last month")}
          trendType="positive"
          icon={<PeopleRoundedIcon sx={{ fontSize: 16 }} />}
        />

        <TransactionStatCard
          title={t("admin.totalAdmins", "Total Admins")}
          amount={stats.totalAdmins ?? "--"}
          trend={t("admin.adminsNote", "Administrators")}
          icon={<AdminPanelSettingsRoundedIcon sx={{ fontSize: 16 }} />}
        />

        <QuickActionsCard
          onNewRecord={() => {
            setCreateUserForm({
              full_name: "",
              email: "",
              password: "",
              role: "USER",
            });
            setCreateUserError("");
            setShowCreateUserModal(true);
          }}
          onExport={() => {
            /* TODO: export users */
          }}
        />
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <input
          type="text"
          placeholder={t(
            "admin.users.searchPlaceholder",
            "Search by name or email...",
          )}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className={styles.filterInput}
        />

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className={styles.filterSelect}
        >
          <option value="">{t("admin.allRoles", "All Roles")}</option>
          <option value="USER">{t("admin.users.roleUser", "User")}</option>
          <option value="ADMIN">{t("admin.users.roleAdmin", "Admin")}</option>
        </select>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className={styles.loading}>
          {t("common.loading", "Loading...")}
        </div>
      ) : (
        <>
          <div className={styles.tableCard}>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t("admin.users.name", "Name")}</th>
                    <th>{t("admin.users.email", "Email")}</th>
                    <th>{t("admin.users.role", "Role")}</th>
                    <th>{t("admin.users.joined", "Joined")}</th>
                    <th>{t("common.actions", "Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td
                        className={styles.nameCell}
                        onClick={() => navigate(`/admin/users/${user.id}`)}
                        style={{
                          cursor: "pointer",
                          color: "var(--color-primary)",
                        }}
                      >
                        {user.full_name}
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <span
                          className={`${styles.badge} ${styles[`role_${user.role.toLowerCase()}`]}`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td>{new Date(user.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className={styles.actions}>
                          <IconButton
                            size="small"
                            aria-label={`edit-${user.id}`}
                            className={styles.iconBtn}
                            onClick={() => openRoleModal(user)}
                          >
                            <EditRoundedIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            aria-label={`delete-${user.id}`}
                            className={styles.iconBtn}
                            onClick={() => handleDeleteUser(user.id)}
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div
            className={styles.pagination}
            role="navigation"
            aria-label={t("admin.users.pagination", "User list pagination")}
          >
            <div className={styles.paginationControls}>
              <Button
                size="sm"
                onClick={() => setPage(1)}
                disabled={page === 1}
                className={styles.paginationBtn}
                aria-label={t("admin.users.firstPage", "First page")}
              >
                <FirstPageRoundedIcon fontSize="small" />
              </Button>

              <Button
                size="sm"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className={styles.paginationBtn}
                aria-label={t("admin.users.previousPage", "Previous page")}
              >
                <NavigateBeforeRoundedIcon fontSize="small" />
              </Button>

              <div className={styles.pageJump}>
                <label className={styles.pageSummary}>
                  {t(
                    "admin.users.showingRecords",
                    "Showing {start}-{end} of {total} records",
                    {
                      start: Math.min(
                        (pagination.page - 1) * pagination.limit + 1 || 0,
                        pagination.total || 0,
                      ),
                      end: Math.min(
                        (pagination.page || 1) * pagination.limit,
                        pagination.total || 0,
                      ),
                      total: pagination.total || 0,
                    },
                  )}
                </label>
                <input
                  type="number"
                  min={1}
                  max={pagination.pages || 1}
                  value={page}
                  onChange={(e) =>
                    setPage(
                      Math.max(
                        1,
                        Math.min(
                          Number(e.target.value || 1),
                          pagination.pages || 1,
                        ),
                      ),
                    )
                  }
                  className={styles.pageInput}
                  aria-label={t("admin.users.pageNumber", "Page number")}
                />
              </div>

              <Button
                size="sm"
                onClick={() =>
                  setPage(Math.min(pagination.pages || 1, page + 1))
                }
                disabled={page === pagination.pages}
                className={styles.paginationBtn}
                aria-label={t("admin.users.nextPage", "Next page")}
              >
                <NavigateNextRoundedIcon fontSize="small" />
              </Button>

              <Button
                size="sm"
                onClick={() => setPage(pagination.pages || 1)}
                disabled={page === pagination.pages}
                className={styles.paginationBtn}
                aria-label={t("admin.users.lastPage", "Last page")}
              >
                <LastPageRoundedIcon fontSize="small" />
              </Button>
            </div>

            <div className={styles.paginationExtras}>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className={styles.pageSizeSelect}
                aria-label={t("admin.users.rowsPerPage", "Rows per page")}
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>
          </div>
        </>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h2>{t("admin.users.createUserTitle", "Create New User")}</h2>
            {createUserError && (
              <div className={styles.modalError}>{createUserError}</div>
            )}

            <div className={styles.formGroup}>
              <label>{t("admin.fullName", "Full Name")}</label>
              <input
                type="text"
                placeholder={t("admin.fullNamePlaceholder", "John Doe")}
                value={createUserForm.full_name}
                onChange={(e) =>
                  setCreateUserForm({
                    ...createUserForm,
                    full_name: e.target.value,
                  })
                }
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroup}>
              <label>{t("admin.email", "Email")}</label>
              <input
                type="email"
                placeholder={t("admin.emailPlaceholder", "john@example.com")}
                value={createUserForm.email}
                onChange={(e) =>
                  setCreateUserForm({
                    ...createUserForm,
                    email: e.target.value,
                  })
                }
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroup}>
              <label>{t("admin.password", "Password")}</label>
              <input
                type="password"
                placeholder={t("admin.passwordPlaceholder", "Min 6 characters")}
                value={createUserForm.password}
                onChange={(e) =>
                  setCreateUserForm({
                    ...createUserForm,
                    password: e.target.value,
                  })
                }
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroup}>
              <label>{t("admin.role", "Role")}</label>
              <select
                value={createUserForm.role}
                onChange={(e) =>
                  setCreateUserForm({ ...createUserForm, role: e.target.value })
                }
                className={styles.formSelect}
              >
                <option value="USER">{t("admin.roleUser", "User")}</option>
                <option value="ADMIN">{t("admin.roleAdmin", "Admin")}</option>
              </select>
            </div>

            <div className={styles.modalButtons}>
              <Button
                onClick={handleCreateUser}
                disabled={isCreatingUser}
                className={styles.btnPrimary}
                variant="primary"
              >
                {isCreatingUser
                  ? t("admin.creating", "Creating...")
                  : t("admin.create", "Create")}
              </Button>
              <Button
                onClick={() => {
                  setShowCreateUserModal(false);
                  setCreateUserForm({
                    full_name: "",
                    email: "",
                    password: "",
                    role: "USER",
                  });
                  setCreateUserError("");
                }}
                disabled={isCreatingUser}
                className={styles.btnSecondary}
                variant="secondary"
              >
                {t("admin.cancel", "Cancel")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Change Role Modal */}
      {showRoleModal && selectedUser && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h2>{t("admin.users.changeRole", "Change User Role")}</h2>
            <p>
              {t("admin.users.user", "User")}: {selectedUser.full_name}
            </p>

            <div className={styles.formGroup}>
              <label>{t("admin.users.newRole", "New Role")}</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className={styles.formSelect}
              >
                <option value="USER">
                  {t("admin.users.roleUser", "User")}
                </option>
                <option value="ADMIN">
                  {t("admin.users.roleAdmin", "Admin")}
                </option>
              </select>
            </div>

            <div className={styles.modalButtons}>
              <Button
                onClick={handleRoleChange}
                className={styles.btnPrimary}
                variant="primary"
              >
                {t("common.update", "Update")}
              </Button>
              <Button
                onClick={() => {
                  setShowRoleModal(false);
                  setSelectedUser(null);
                }}
                className={styles.btnSecondary}
                variant="secondary"
              >
                {t("common.cancel", "Cancel")}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={showDeleteConfirmModal}
        title={t("admin.deleteUser", "Delete User")}
        message={`${t("admin.deleteUserConfirm", "Are you sure you want to delete this user?")}\n\n${userToDelete?.full_name} (${userToDelete?.email})`}
        confirmLabel={t("admin.delete", "Delete")}
        cancelLabel={t("admin.cancel", "Cancel")}
        onConfirm={confirmDeleteUser}
        onCancel={() => {
          setShowDeleteConfirmModal(false);
          setUserToDelete(null);
        }}
        isLoading={isDeleting}
        variant="danger"
      />
    </div>
  );
}
