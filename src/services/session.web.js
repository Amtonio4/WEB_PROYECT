import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSION_KEY = "PrestamosUTR_api_session";
const LEGACY_SESSION_KEY = "sesion_estadia";

export async function loadSession() {
  const value = await AsyncStorage.getItem(SESSION_KEY);
  return value ? JSON.parse(value) : null;
}

export async function saveSession(session) {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY);
}

export async function clearSession() {
  await AsyncStorage.multiRemove([SESSION_KEY, LEGACY_SESSION_KEY]);
}
