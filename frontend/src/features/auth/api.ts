import { api, publicPost, tokenStorage } from "@/lib/api-client";

/** Mirrors backend `UserSerializer`. */
export type User = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
};

export async function login(username: string, password: string): Promise<User> {
  const tokens = await publicPost<{ access: string; refresh: string }>("/auth/token/", {
    username,
    password,
  });
  tokenStorage.set(tokens.access, tokens.refresh);
  return getCurrentUser();
}

export function getCurrentUser(): Promise<User> {
  return api.get<User>("/auth/me/");
}

export function logout() {
  tokenStorage.clear();
}

export function hasStoredSession(): boolean {
  return Boolean(tokenStorage.getAccess() || tokenStorage.getRefresh());
}
