import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../layouts/auth/AuthLayout";
import UserLayout from "../layouts/user/UserLayout";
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
  };

  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const pageName =
    pageTitleMap[normalizedPath] || t("routes.dashboard", "Dashboard");
  return `${pageName} | ${t("common.appName", "FinancePro")}`;
}

function AppRoutes() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslate();

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname, t);
  }, [location.pathname, t]);

  const guardedUserLayout = isAuthenticated ? (
    <UserLayout />
  ) : (
    <Navigate to="/login" replace />
  );

  const guardedAuthLayout = !isAuthenticated ? (
    <AuthLayout />
  ) : (
    <Navigate to="/dashboard" replace />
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
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default AppRoutes;
