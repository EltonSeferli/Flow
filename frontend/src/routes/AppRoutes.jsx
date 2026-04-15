import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../layouts/auth/AuthLayout";
import UserLayout from "../layouts/user/UserLayout";
import Login from "../pages/auth/login/Login";
import Register from "../pages/auth/register/Register";
import AccountsPage from "../pages/accounts/AccountsPage";
import AddAccountPage from "../pages/accounts/AddAccountPage";
import DashboardPage from "../pages/dashboard/DashboardPage";
import GoalsPage from "../pages/goals/GoalsPage";
import RecurringPaymentsPage from "../pages/recurringPayments/RecurringPaymentsPage";
import StatisticsPage from "../pages/statistics/StatisticsPage";
import TransactionsPage from "../pages/transactions/TransactionsPage";
import ProfilePage from "../pages/profile/ProfilePage";

const pageTitleMap = {
  "/login": "Sign In",
  "/register": "Register",
  "/dashboard": "Dashboard",
  "/goals": "Goals",
  "/accounts": "Accounts",
  "/accounts/new": "Add Account",
  "/transactions": "Transactions",
  "/recurring-payments": "Recurring Payments",
  "/statistics": "Statistics",
  "/profile": "Profile",
};

function getDocumentTitle(pathname) {
  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const pageName = pageTitleMap[normalizedPath] || "Dashboard";
  return `${pageName} | FinancePro`;
}

function AppRoutes() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname);
  }, [location.pathname]);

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
        <Route path="accounts/new" element={<AddAccountPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="recurring-payments" element={<RecurringPaymentsPage />} />
        <Route path="statistics" element={<StatisticsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default AppRoutes;
