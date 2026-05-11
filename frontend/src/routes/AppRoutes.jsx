import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../layouts/auth/AuthLayout";
import UserLayout from "../layouts/user/UserLayout";
import AdminLayout from "../layouts/admin/AdminLayout";
import Login from "../pages/auth/login/Login";
import Register from "../pages/auth/register/Register";
import AccountsPage from "../pages/accounts/AccountsPage";
import DashboardPage from "../pages/dashboard/DashboardPage";
import GoalsPage from "../pages/goals/GoalsPage";
import RecurringPaymentsPage from "../pages/recurringPayments/RecurringPaymentsPage";
import StatisticsPage from "../pages/statistics/StatisticsPage";
import TransactionsPage from "../pages/transactions/TransactionsPage";
import ProfilePage from "../pages/profile/ProfilePage";
import ExchangePage from "../pages/exchange/ExchangePage";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminUserDetails from "../pages/admin/AdminUserDetails";
import AdminProfilePage from "../pages/profile/AdminProfilePage";
import CurrencyControl from "../pages/admin/CurrencyControl";
import SystemNotifications from "../pages/admin/SystemNotifications";
import CategoriesPage from "../pages/admin/CategoriesPage";
import { useTranslate } from "../context/TranslateContext";

function getDocumentTitle(pathname, t) {
  const pageTitleMap = {
    "/login": t("routes.login", "Sign In"),
    "/register": t("routes.register", "Register"),
    "/dashboard": t("routes.dashboard", "Dashboard"),
    "/goals": t("routes.goals", "Goals"),
    "/accounts": t("routes.accounts", "Accounts"),
    "/transactions": t("routes.transactions", "Transactions"),
    "/recurring-payments": t("routes.recurringPayments", "Recurring Payments"),
    "/statistics": t("routes.statistics", "Statistics"),
    "/profile": t("routes.profile", "Profile"),
    "/exchange": t("routes.exchange", "Exchange"),
    "/admin/users": t("admin.users", "Users"),
    "/admin/profile": t("routes.profile", "Profile"),
    "/admin/categories": t("admin.categories", "Categories"),
    "/admin/currencies": t("admin.currencies", "Currencies"),
    "/admin/system-notifications": t(
      "admin.systemNotifications",
      "System Notifications",
    ),
  };

  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const pageName =
    pageTitleMap[normalizedPath] || t("routes.dashboard", "Dashboard");
  return `${pageName} | ${t("common.appName", "Flow")}`;
}

function AppRoutes() {
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const { t } = useTranslate();

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname, t);
  }, [location.pathname, t]);

  // User routes: only for authenticated non-admin users
  const guardedUserLayout =
    isAuthenticated && user?.role !== "ADMIN" ? (
      <UserLayout />
    ) : isAuthenticated && user?.role === "ADMIN" ? (
      <Navigate to="/admin/users" replace />
    ) : (
      <Navigate to="/login" replace />
    );

  // Auth routes: redirect authenticated users to their respective dashboards
  const guardedAuthLayout = !isAuthenticated ? (
    <AuthLayout />
  ) : user?.role === "ADMIN" ? (
    <Navigate to="/admin/users" replace />
  ) : (
    <Navigate to="/dashboard" replace />
  );

  // Admin routes: only for authenticated admin users
  const guardedAdminLayout =
    isAuthenticated && user?.role === "ADMIN" ? (
      <AdminLayout />
    ) : isAuthenticated && user?.role === "USER" ? (
      <Navigate to="/dashboard" replace />
    ) : (
      <Navigate to="/login" replace />
    );

  return (
    <Routes>
      <Route element={guardedAuthLayout}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route path="/" element={guardedUserLayout}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="goals" element={<GoalsPage />} />
        <Route path="accounts" element={<AccountsPage />} />
        <Route
          path="accounts/new"
          element={<Navigate to="/accounts" replace />}
        />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="recurring-payments" element={<RecurringPaymentsPage />} />
        <Route path="statistics" element={<StatisticsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="exchange" element={<ExchangePage />} />
      </Route>

      <Route path="/admin" element={guardedAdminLayout}>
        <Route index element={<Navigate to="users" replace />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="users/:id" element={<AdminUserDetails />} />
        <Route path="profile" element={<AdminProfilePage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="currencies" element={<CurrencyControl />} />
        <Route path="system-notifications" element={<SystemNotifications />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default AppRoutes;
