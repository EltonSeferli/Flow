import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import AuthLayout from "../layouts/auth/AuthLayout";
import UserLayout from "../layouts/user/UserLayout";
import Login from "../pages/auth/login/Login";
import Register from "../pages/auth/register/Register";
import AccountsPage from "../pages/accounts/AccountsPage";
import DashboardPage from "../pages/dashboard/DashboardPage";
import RecurringPaymentsPage from "../pages/recurringPayments/RecurringPaymentsPage";
import StatisticsPage from "../pages/statistics/StatisticsPage";
import TransactionsPage from "../pages/transactions/TransactionsPage";

const pageTitleMap = {
  "/login": "Sign In",
  "/register": "Register",
  "/dashboard": "Dashboard",
  "/accounts": "Accounts",
  "/transactions": "Transactions",
  "/recurring-payments": "Recurring Payments",
  "/statistics": "Statistics",
};

function getDocumentTitle(pathname) {
  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const pageName = pageTitleMap[normalizedPath] || "Dashboard";
  return `${pageName} | FinancePro`;
}

function AppRoutes() {
  const location = useLocation();

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname);
  }, [location.pathname]);

  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route path="/" element={<UserLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="accounts" element={<AccountsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="recurring-payments" element={<RecurringPaymentsPage />} />
        <Route path="statistics" element={<StatisticsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default AppRoutes;
