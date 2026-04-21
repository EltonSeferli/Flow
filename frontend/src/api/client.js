import { AUTH_STORAGE_KEY } from "../constants/auth";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5006/api";

const getStoredAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getApiBaseUrl = () => API_BASE_URL;

const normalizeErrorMessage = (response, payload) => {
  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    return payload.errors[0];
  }

  if (payload?.message && typeof payload.message === "string") {
    return payload.message;
  }

  if (response.status === 401) {
    return "Sessiya bitib ve ya token yanlishdir. Zəhmət olmasa yeniden daxil olun.";
  }

  if (response.status === 403) {
    return "Bu emeliyyat ucun icazeniz yoxdur.";
  }

  if (response.status === 404) {
    return `Sorgu ugursuz oldu (status: ${response.status})`;
  }

  if (response.status >= 500) {
    return "Server xetasi bas verdi. Bir az sonra yeniden cehd edin.";
  }

  return `Sorgu ugursuz oldu (status: ${response.status})`;
};

const normalizeFetchFailure = (error) => {
  if (error?.name === "AbortError") {
    return "Sorgu vaxt asimina dusdu. Yeniden cehd edin.";
  }

  return "Backend servere qosulmaq olmadi. Serverin islediyine emin olun (http://localhost:5050).";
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
