import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const SESSION_KEY = "PrestamosUTR_api_session";
const LEGACY_SESSION_KEY = "sesion_estadia";

export async function loadSession() {
  const value = await SecureStore.getItemAsync(SESSION_KEY);
  return value ? JSON.parse(value) : null;
}

export async function saveSession(session) {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY);
}

export async function clearSession() {
  await SecureStore.deleteItemAsync(SESSION_KEY);
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY);
}
