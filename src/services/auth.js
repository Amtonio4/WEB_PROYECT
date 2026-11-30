import { apiRequest } from "./api";
import { clearSession, loadSession, saveSession } from "./session";

export async function login(email, password) {
  const result = await apiRequest("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });

  if (!result?.token || !result.user) {
    throw new Error("La API no devolvió una sesión válida.");
  }

  await saveSession({ token: result.token, user: result.user });
  return result.user;
}

export async function registerUser({ nombre, matricula, email, password }) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: { nombre, matricula, email, password },
  });
}

export async function restoreSession() {
  const session = await loadSession();
  if (!session?.token) {
    return null;
  }

  try {
    const result = await apiRequest("/api/auth/me", { token: session.token });
    if (!result?.user) {
      throw new Error("La API no devolvió el usuario de la sesión.");
    }
    await saveSession({ token: session.token, user: result.user });
    return { ...session, user: result.user };
  } catch (error) {
    if (error?.status === 401) {
      await clearSession();
      return null;
    }
    throw error;
  }
}

export async function redirectIfUnauthorized(error, navigation) {
  if (error?.status !== 401) {
    return false;
  }

  await clearSession();
  const rootNavigation = navigation.getParent() || navigation;
  rootNavigation.reset({ index: 0, routes: [{ name: "Login" }] });
  return true;
}
