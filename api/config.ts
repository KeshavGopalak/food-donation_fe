const PRODUCTION_API_URL = "https://food-donation-be.onrender.com";

function getApiBaseUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  const isLocalUrl = configuredUrl
    ? /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configuredUrl)
    : false;

  if (process.env.NODE_ENV === "production" && isLocalUrl) {
    return PRODUCTION_API_URL;
  }

  return configuredUrl || PRODUCTION_API_URL;
}

export const API_BASE_URL = getApiBaseUrl();

export function getAuthToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("authToken");
}

export function getAuthHeaders(headers?: HeadersInit): Headers {
  const result = new Headers(headers);
  const token = getAuthToken();
  if (token) result.set("Authorization", `Bearer ${token}`);
  return result;
}
