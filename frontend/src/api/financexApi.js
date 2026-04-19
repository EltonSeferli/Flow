import { apiDownload, apiRequest } from "./client";

export const financexApi = {
  register: (payload) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  verifyRegisterCode: (payload) =>
    apiRequest("/auth/register/verify", {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  login: (payload) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  verifyLoginCode: (payload) =>
    apiRequest("/auth/login/verify", {
      method: "POST",
      body: payload,
      withAuth: false,
    }),

  getMyProfile: () => apiRequest("/auth/me"),

  getTelegramConnectStatus: () => apiRequest("/auth/telegram/connect-status"),

  getTelegramConnectLink: () =>
    apiRequest("/auth/telegram/connect-link", {
      method: "POST",
    }),

  updateMyProfile: (payload) =>
    apiRequest("/auth/me", {
      method: "PATCH",
      body: payload,
    }),

  requestPasswordChangeCode: (payload) =>
    apiRequest("/auth/me/password/request-code", {
      method: "POST",
      body: payload,
    }),

  confirmPasswordChange: (payload) =>
    apiRequest("/auth/me/password/confirm", {
      method: "POST",
      body: payload,
    }),

  getAccounts: () => apiRequest("/accounts"),

  getCurrencies: () => apiRequest("/currencies"),

  getPopularCurrencies: () => apiRequest("/popularCurrencies"),

  convertCurrency: (payload) =>
    apiRequest("/currencies/convert", {
      method: "POST",
      body: payload,
    }),

  createAccount: (payload) =>
    apiRequest("/accounts", {
      method: "POST",
      body: payload,
    }),

  updateAccount: (id, payload) =>
    apiRequest(`/accounts/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  deleteAccount: (id) =>
    apiRequest(`/accounts/${id}`, {
      method: "DELETE",
    }),

  getTransactions: ({ page, limit, type, categoryId, accountId } = {}) => {
    const params = new URLSearchParams();

    if (page) {
      params.set("page", String(page));
    }

    if (limit) {
      params.set("limit", String(limit));
    }

    if (type) {
      params.set("type", String(type));
    }

    if (categoryId) {
      params.set("category_id", String(categoryId));
    }

    if (accountId) {
      params.set("account_id", String(accountId));
    }

    const query = params.toString();
    return apiRequest(`/transactions${query ? `?${query}` : ""}`);
  },

  createTransaction: (payload) =>
    apiRequest("/transactions", {
      method: "POST",
      body: payload,
    }),

  getRecurringPayments: () => apiRequest("/recurring"),

  exportRecurringPayments: () => apiDownload("/recurring/export"),

  createRecurringPayment: (payload) =>
    apiRequest("/recurring", {
      method: "POST",
      body: payload,
    }),

  updateRecurringPayment: (id, payload) =>
    apiRequest(`/recurring/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  deleteRecurringPayment: (id) =>
    apiRequest(`/recurring/${id}`, {
      method: "DELETE",
    }),

  getGoals: () => apiRequest("/goals"),

  getGoal: (id) => apiRequest(`/goals/${id}`),

  createGoal: (payload) =>
    apiRequest("/goals", {
      method: "POST",
      body: payload,
    }),

  updateGoal: (id, payload) =>
    apiRequest(`/goals/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  deleteGoal: (id) =>
    apiRequest(`/goals/${id}`, {
      method: "DELETE",
    }),

  updateRecurringStatus: (id, status) =>
    apiRequest(`/recurring/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),

  exportTransactions: ({ type, categoryId, accountId } = {}) => {
    const params = new URLSearchParams();

    if (type) {
      params.set("type", String(type));
    }

    if (categoryId) {
      params.set("category_id", String(categoryId));
    }

    if (accountId) {
      params.set("account_id", String(accountId));
    }

    const query = params.toString();
    return apiDownload(`/transactions/export${query ? `?${query}` : ""}`);
  },

  getMonthlySummary: () => apiRequest("/stats/monthly-summary"),

  getCashFlowTrend: () => apiRequest("/stats/cash-flow-trend"),

  getNotifications: () => apiRequest("/stats/notifications"),

  markNotificationAsRead: (id) =>
    apiRequest(`/stats/notifications/${id}/read`, {
      method: "PATCH",
    }),

  markAllNotificationsAsRead: () =>
    apiRequest("/stats/notifications/read-all", {
      method: "PATCH",
    }),

  exportStatistics: () => apiDownload("/stats/export"),

  getCategoryBreakdown: (type = "EXPENSE") =>
    apiRequest(`/stats/category-breakdown?type=${type}`),

  getCategories: (type) => {
    const query = type ? `?type=${type}` : "";
    return apiRequest(`/categories${query}`);
  },
};
