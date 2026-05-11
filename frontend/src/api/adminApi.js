import { getApiBaseUrl } from "./client";
import { AUTH_STORAGE_KEY } from "../constants/auth";

const API_BASE_URL = getApiBaseUrl();
const ADMIN_API = `${API_BASE_URL}/admin`;

const getAuthToken = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        return parsed.token;
      }
    }
  } catch {
    // Ignore parse issues and continue with legacy fallback.
  }

  return localStorage.getItem("token") || "";
};

const request = async (path, options = {}) => {
  const token = getAuthToken();

  try {
    const response = await fetch(`${ADMIN_API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });

    // Try to parse JSON response safely. If server returns HTML (e.g. index.html)
    // or other non-JSON payload, return a structured error instead of throwing
    // an unhandled SyntaxError like: Unexpected token '<'.
    const text = await response.text();
    try {
      const json = text ? JSON.parse(text) : {};
      if (!response.ok) {
        const message =
          json?.message || `Request failed (status: ${response.status})`;
        throw new Error(message);
      }

      return json;
    } catch (err) {
      const message = `Invalid JSON response from server (status: ${response.status}).`;
      throw new Error(message);
    }
  } catch {
    throw new Error(
      "Backend servere qosulmaq olmadi. Serverin islediyine emin olun.",
    );
  }
};

export const adminApi = {
  // Dashboard
  getDashboardStats: async () => {
    return request("/dashboard/stats");
  },

  getSystemActivity: async (days = 30) => {
    return request(`/activity?days=${days}`);
  },

  getSystemLogs: async (page = 1, limit = 10, search = "", level = "") => {
    const params = new URLSearchParams({
      page,
      limit,
      ...(search && { search }),
      ...(level && { level }),
    });

    return request(`/system/logs?${params}`);
  },

  getSystemLogById: async (logId) => {
    return request(`/system/logs/${logId}`);
  },

  broadcastTelegramMessage: async (message) => {
    return request(`/system/telegram/broadcast`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  },

  // Users management
  getAllUsers: async (page = 1, limit = 10, search = "", role = "") => {
    const params = new URLSearchParams({
      page,
      limit,
      ...(search && { search }),
      ...(role && { role }),
    });
    return request(`/users?${params}`);
  },

  getUserDetails: async (userId) => {
    return request(`/users/${userId}`);
  },

  updateUser: async (userId, payload) => {
    return request(`/users/${userId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  updateUserRole: async (userId, role) => {
    return request(`/users/${userId}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    });
  },

  deleteUser: async (userId) => {
    return request(`/users/${userId}`, {
      method: "DELETE",
    });
  },

  createUser: async (payload) => {
    return request(`/users`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // Accounts management
  getAllAccounts: async (page = 1, limit = 10, userId = null) => {
    const params = new URLSearchParams({
      page,
      limit,
      ...(userId && { userId }),
    });
    return request(`/accounts?${params}`);
  },

  updateAccount: async (accountId, payload) => {
    return request(`/accounts/${accountId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteAccount: async (accountId) => {
    return request(`/accounts/${accountId}`, {
      method: "DELETE",
    });
  },

  // Categories
  getCategories: async () => {
    return request(`/categories`);
  },

  createCategory: async (payload) => {
    return request(`/categories`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateCategory: async (id, payload) => {
    return request(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteCategory: async (id) => {
    return request(`/categories/${id}`, {
      method: "DELETE",
    });
  },

  // Currencies
  getCurrencies: async () => {
    return request(`/currencies`);
  },

  getPopularCurrencies: async () => {
    return request(`/currencies/popular`);
  },

  updateCurrency: async (code, payload) => {
    return request(`/currencies/${code}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  fetchCurrenciesFromApi: async () => {
    return request(`/currencies/fetch-from-api`, {
      method: "POST",
    });
  },

  // User Financial Data
  getUserTransactions: async (userId, page = 1, limit = 10) => {
    const params = new URLSearchParams({ page, limit });
    return request(`/users/${userId}/transactions?${params}`);
  },

  getUserRecurringPayments: async (userId, page = 1, limit = 10) => {
    const params = new URLSearchParams({ page, limit });
    return request(`/users/${userId}/recurring-payments?${params}`);
  },

  updateUserRecurringPayment: async (userId, recurringId, payload) => {
    return request(`/users/${userId}/recurring-payments/${recurringId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  updateUserRecurringStatus: async (userId, recurringId, status) => {
    return request(
      `/users/${userId}/recurring-payments/${recurringId}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status }),
      },
    );
  },

  deleteUserRecurringPayment: async (userId, recurringId) => {
    return request(`/users/${userId}/recurring-payments/${recurringId}`, {
      method: "DELETE",
    });
  },

  getUserGoals: async (userId, page = 1, limit = 10) => {
    const params = new URLSearchParams({ page, limit });
    return request(`/users/${userId}/goals?${params}`);
  },

  createUserGoal: async (userId, payload) => {
    return request(`/users/${userId}/goals`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateUserGoal: async (userId, goalId, payload) => {
    return request(`/users/${userId}/goals/${goalId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteUserGoal: async (userId, goalId) => {
    return request(`/users/${userId}/goals/${goalId}`, {
      method: "DELETE",
    });
  },
};
