import { AUTH_STORAGE_KEY } from "../constants/auth";
import ERRORS from "../i18n/errors";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://financex.corex.az/api";

const getStoredAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getApiBaseUrl = () => API_BASE_URL;

const LANGUAGE_STORAGE_KEY = "financex_language";

const getPreferredLanguage = () => {
  try {
    const lang = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (lang && ERRORS[lang]) return lang;
  } catch {}
  return "en";
};

const normalizeErrorMessage = (response, payload) => {
  const lang = getPreferredLanguage();
  const msgs = ERRORS[lang] || ERRORS.en;

  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    return payload.errors[0];
  }

  if (payload?.message && typeof payload.message === "string") {
    return payload.message;
  }

  if (response.status === 401) {
    return msgs.tryAgainLater === undefined
      ? "Session expired. Please sign in again."
      : msgs.tryAgainLater;
  }

  if (response.status === 403) {
    return msgs.permissionDenied;
  }

  if (response.status === 404) {
    return msgs.notFound;
  }

  if (response.status >= 500) {
    return msgs.tryAgainLater;
  }

  return msgs.tryAgainLater;
};

const normalizeFetchFailure = (error) => {
  const lang = getPreferredLanguage();
  const msgs = ERRORS[lang] || ERRORS.en;

  if (error?.name === "AbortError") {
    return msgs.timeout;
  }

  return msgs.networkFailure;
};

export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    withAuth = true,
    signal,
  } = options;

  const auth = getStoredAuth();
  const token = auth?.token;

  const requestHeaders = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (withAuth && token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    throw new Error(normalizeFetchFailure(error));
  }

  const responseJson = await response.json().catch(() => ({}));

  if (!response.ok || responseJson?.ok === false) {
    throw new Error(normalizeErrorMessage(response, responseJson));
  }

  return responseJson?.data;
}

const extractFilename = (contentDisposition = "") => {
  const headerValue = String(contentDisposition || "");
  const match = headerValue.match(
    /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i,
  );
  const rawName = match?.[1] || match?.[2];

  if (!rawName) {
    return null;
  }

  try {
    return decodeURIComponent(rawName);
  } catch {
    return rawName;
  }
};

export async function apiDownload(path, options = {}) {
  const { method = "GET", headers = {}, withAuth = true, signal } = options;

  const auth = getStoredAuth();
  const token = auth?.token;

  const requestHeaders = {
    ...headers,
  };

  if (withAuth && token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      signal,
    });
  } catch (error) {
    throw new Error(normalizeFetchFailure(error));
  }

  if (!response.ok) {
    const responseJson = await response.json().catch(() => ({}));
    throw new Error(normalizeErrorMessage(response, responseJson));
  }

  const blob = await response.blob();

  return {
    blob,
    filename: extractFilename(response.headers.get("content-disposition")),
  };
}
