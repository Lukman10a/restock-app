import { apiFetch, clearTokens, storeTokens } from "./apiClient";

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type UserProfile = {
  id: string;
  fullName: string;
  email: string;
};

export async function login(
  email: string,
  password: string,
): Promise<{ user: UserProfile; tokens: AuthTokens }> {
  console.log("[authService] login: called with email =", email);
  let data: any;
  try {
    data = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  } catch (e: any) {
    console.error("[authService] login: apiFetch threw →", e?.message ?? e);
    throw e;
  }

  console.log("[authService] login: raw response keys =", Object.keys(data ?? {}));
  console.log("[authService] login: accessToken present =", !!data?.accessToken);
  console.log("[authService] login: refreshToken present =", !!data?.refreshToken);
  console.log("[authService] login: user =", data?.user);

  await storeTokens(data.accessToken, data.refreshToken);
  console.log("[authService] login: tokens stored — login complete");
  return { user: data.user, tokens: data };
}

export async function signup(
  fullName: string,
  email: string,
  password: string,
): Promise<{ user: UserProfile; tokens: AuthTokens }> {
  console.log("[authService] signup: called with fullName =", fullName, "| email =", email);
  let data: any;
  try {
    data = await apiFetch("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password }),
    });
  } catch (e: any) {
    console.error("[authService] signup: apiFetch threw →", e?.message ?? e);
    throw e;
  }

  console.log("[authService] signup: raw response keys =", Object.keys(data ?? {}));
  console.log("[authService] signup: accessToken present =", !!data?.accessToken);
  console.log("[authService] signup: refreshToken present =", !!data?.refreshToken);
  console.log("[authService] signup: user =", data?.user);

  await storeTokens(data.accessToken, data.refreshToken);
  console.log("[authService] signup: tokens stored — signup complete");
  return { user: data.user, tokens: data };
}

export async function logout() {
  await clearTokens();
}
