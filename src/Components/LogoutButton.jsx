import React, { useState } from "react";
import { Alert, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors } from "../css/theme";
import { clearSession } from "../services/session";

export default function LogoutButton() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);

  const logout = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await clearSession();
      const rootNavigation = navigation.getParent() || navigation;
      rootNavigation.reset({ index: 0, routes: [{ name: "Login" }] });
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
      Alert.alert("Error", error.message || "No se pudo cerrar la sesión. Intenta de nuevo.");
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Cerrar sesión"
      onPress={logout}
      disabled={loading}
      style={{
        minHeight: 34,
        flexDirection: "row",
        alignItems: "center",
        marginLeft: "auto",
        gap: 5,
        paddingHorizontal: 9,
        borderRadius: 10,
        backgroundColor: colors.surface,
        opacity: loading ? 0.6 : 1,
      }}
    >
      <Ionicons name="log-out-outline" size={16} color={colors.muted} />
      <Text style={{ color: colors.muted, fontSize: 9, fontWeight: "600" }}>
        Salir
      </Text>
    </TouchableOpacity>
  );
}
