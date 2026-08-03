import * as SecureStore from "expo-secure-store";

export const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (() => { throw new Error("EXPO_PUBLIC_API_URL is not set. Create a .env file — see .env.example"); })();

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
  await SecureStore.setItemAsync(TOKENS.ACCESS, access);
  await SecureStore.setItemAsync(TOKENS.REFRESH, refresh);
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
  const method = options.method ?? "GET";
  console.log(`[API] ${method} ${path}`);
  if (options.body) console.log(`[API] Body:`, options.body);

  const token = await getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  try {
    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
    console.log(`[API] ${method} ${path} → ${res.status}`);

    // Handle token refresh on 401
    if (res.status === 401 && retry) {
      console.log(`[API] 401 on ${path} — attempting token refresh`);
      const refreshed = await refreshTokens();
      if (refreshed) {
        console.log(`[API] Token refreshed — retrying ${path}`);
        return apiFetch(path, options, false);
      }
      // Could not refresh — caller must handle
      throw new Error("SESSION_EXPIRED");
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      console.error(`[API] ERROR ${method} ${path}:`, body);
      throw new Error(body?.message ?? `API error ${res.status}`);
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const data = await res.json();
      console.log(`[API] ${method} ${path} response:`, JSON.stringify(data).slice(0, 500));
      return data;
    }
    // For binary responses (CSV)
    console.log(`[API] ${method} ${path} → binary response`);
    return res.blob();
  } catch (err) {
    console.error(`[API] FETCH FAILED ${method} ${path}:`, err);
    throw err;
  }
}

// ---------- Multipart Upload ----------
export async function apiUpload(
  path: string,
  formData: FormData,
): Promise<any> {
  console.log(`[API] UPLOAD POST ${path}`);
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers,
      body: formData,
    });
    console.log(`[API] UPLOAD POST ${path} → ${res.status}`);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      console.error(`[API] UPLOAD ERROR ${path}:`, body);
      throw new Error(body?.message ?? `Upload error ${res.status}`);
    }
    const data = await res.json();
    console.log(`[API] UPLOAD POST ${path} response:`, data);
    return data;
  } catch (err) {
    console.error(`[API] UPLOAD FAILED ${path}:`, err);
    throw err;
  }
}

// ---------- Token Refresh ----------
async function refreshTokens(): Promise<boolean> {
  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return false;

    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return false;

    const data = await res.json();
    await storeTokens(data.accessToken, data.refreshToken);
    return true;
  } catch {
    return false;
  }
}
