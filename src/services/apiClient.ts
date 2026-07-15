import * as SecureStore from "expo-secure-store";

export const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

console.log("[apiClient] BASE_URL =", BASE_URL);

const TOKENS = {
  ACCESS: "accessToken",
  REFRESH: "refreshToken",
} as const;

// ---------- Token Storage ----------
export async function getAccessToken() {
  return SecureStore.getItemAsync(TOKENS.ACCESS);
}

export async function getRefreshToken() {
  return SecureStore.getItemAsync(TOKENS.REFRESH);
}

export async function storeTokens(access: string, refresh: string) {
  console.log("[apiClient] storeTokens: storing access & refresh tokens");
  await SecureStore.setItemAsync(TOKENS.ACCESS, access);
  await SecureStore.setItemAsync(TOKENS.REFRESH, refresh);
  console.log("[apiClient] storeTokens: tokens stored successfully");
}

export async function clearTokens() {
  await SecureStore.deleteItemAsync(TOKENS.ACCESS);
  await SecureStore.deleteItemAsync(TOKENS.REFRESH);
}

// ---------- Base Fetch Wrapper ----------
export async function apiFetch(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<any> {
  const fullUrl = `${BASE_URL}${path}`;
  console.log(`[apiClient] apiFetch → ${options.method ?? "GET"} ${fullUrl}`);

  const token = await getAccessToken();
  console.log(`[apiClient] apiFetch: access token present = ${!!token}`);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  console.log("[apiClient] apiFetch: sending request...");
  let res: Response;
  try {
    res = await fetch(fullUrl, { ...options, headers });
  } catch (networkErr: any) {
    console.error("[apiClient] apiFetch: NETWORK ERROR (fetch threw)", networkErr?.message ?? networkErr);
    throw networkErr;
  }

  console.log(`[apiClient] apiFetch: response status = ${res.status} ${res.statusText}`);

  // Handle token refresh on 401
  if (res.status === 401 && retry) {
    console.warn("[apiClient] apiFetch: 401 Unauthorized — attempting token refresh...");
    const refreshed = await refreshTokens();
    if (refreshed) {
      console.log("[apiClient] apiFetch: token refreshed — retrying request");
      return apiFetch(path, options, false);
    }
    console.error("[apiClient] apiFetch: token refresh failed — SESSION_EXPIRED");
    throw new Error("SESSION_EXPIRED");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    console.error(`[apiClient] apiFetch: request failed (${res.status})`, body);
    throw new Error(body?.message ?? `API error ${res.status}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const json = await res.json();
    console.log("[apiClient] apiFetch: response JSON keys =", Object.keys(json ?? {}));
    return json;
  }
  // For binary responses (CSV)
  return res.blob();
}

// ---------- Multipart Upload ----------
export async function apiUpload(
  path: string,
  formData: FormData,
): Promise<any> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message ?? `Upload error ${res.status}`);
  }
  return res.json();
}

// ---------- Token Refresh ----------
async function refreshTokens(): Promise<boolean> {
  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      console.warn("[apiClient] refreshTokens: no refresh token stored");
      return false;
    }

    console.log("[apiClient] refreshTokens: calling /auth/refresh...");
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    console.log(`[apiClient] refreshTokens: response status = ${res.status}`);
    if (!res.ok) return false;

    const data = await res.json();
    await storeTokens(data.accessToken, data.refreshToken);
    console.log("[apiClient] refreshTokens: token refresh successful");
    return true;
  } catch (e: any) {
    console.error("[apiClient] refreshTokens: error", e?.message ?? e);
    return false;
  }
}
