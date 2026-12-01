import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { colors } from "../css/theme";
import { apiRequest, getApiErrorMessage } from "../services/api";
import { redirectIfUnauthorized } from "../services/auth";
import { loadSession } from "../services/session";

const activities = [
  "Cancha 2 · Entrenamiento",
  "Cancha 1 · Partido",
  "Gimnasio · Práctica",
];

export default function Detail() {
  const navigation = useNavigation();
  const route = useRoute();
  const item = route.params?.item;
  const [session, setSession] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activityIndex, setActivityIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const isAdmin = session?.user?.rol === "ADMIN";

  useEffect(() => {
    let active = true;
    loadSession()
      .then((storedSession) => {
        if (!active) return;
        if (!storedSession?.token) {
          navigation.reset({ index: 0, routes: [{ name: "Login" }] });
          return;
        }
        setSession(storedSession);
      })
      .catch((error) => {
        if (active) Alert.alert("Error", getApiErrorMessage(error));
      })
      .finally(() => {
        if (active) setSessionLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigation]);

  const requestLoan = async () => {
    if (isAdmin) {
      Alert.alert(
        "Acción no permitida",
        "Las cuentas administrador solo pueden gestionar el sistema.",
      );
      return;
    }
    if (loading || !session?.token || !item?.id) return;
    setLoading(true);
    try {
      await apiRequest("/api/sports/loans", {
        method: "POST",
        token: session.token,
        body: {
          itemId: item.id,
          cantidad: quantity,
          canchaOActividad: activities[activityIndex],
        },
      });
      Alert.alert(
        "Solicitud enviada",
        `Tu solicitud de ${item.nombre.toLowerCase()} fue registrada.`,
        [
          {
            text: "Ver préstamos",
            onPress: () => navigation.navigate("Catalog", { screen: "Prestamos" }),
          },
          { text: "Listo", onPress: () => navigation.goBack() },
        ],
      );
    } catch (error) {
      const redirected = await redirectIfUnauthorized(error, navigation);
      if (!redirected) {
        Alert.alert("No se pudo solicitar el material", getApiErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  };

  if (!item) {
    return (
      <View style={styles.invalidItem}>
        <Text style={styles.subtitle}>No se encontró el material solicitado.</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.goBack()}>
          <Text style={styles.primaryButtonText}>Volver al catálogo</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isAdmin) {
    return (
      <View style={styles.invalidItem}>
        <Text style={styles.title}>Acceso restringido</Text>
        <Text style={styles.subtitle}>
          Esta cuenta solo puede administrar el sistema, no solicitar préstamos.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.navigate("Catalog", { screen: "Admin" })}
        >
          <Text style={styles.primaryButtonText}>Ir a administración</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const maxQuantity = Math.min(2, Number(item.disponibles) || 0);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.top}>
        <TouchableOpacity
          style={styles.back}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Volver"
        >
          <Ionicons name="chevron-back" size={19} color={colors.navy} />
        </TouchableOpacity>
        <Text style={styles.eyebrow}>SOLICITAR PRÉSTAMO</Text>
      </View>
      <Text style={styles.title}>¿Qué vas a jugar?</Text>
      <Text style={styles.subtitle}>Lista para tu próximo partido.</Text>
      <View style={styles.itemCard}>
        <View style={styles.itemIcon}>
          <Ionicons name="basketball-outline" size={23} color={colors.green} />
        </View>
        <View style={styles.itemCopy}>
          <Text style={styles.code}>{item.codigo} · {item.deporte}</Text>
          <Text style={styles.itemName}>{item.nombre}</Text>
          <Text style={styles.stock}>
            {item.disponibles} disponibles · Entrega hoy
          </Text>
        </View>
      </View>
      <Text style={styles.label}>Cantidad</Text>
      <View style={styles.quantityRow}>
        <Text style={styles.hint}>Máximo 2 por estudiante</Text>
        <View style={styles.stepper}>
          <TouchableOpacity
            onPress={() => setQuantity((value) => Math.max(1, value - 1))}
            style={styles.stepButton}
            accessibilityLabel="Restar cantidad"
          >
            <Ionicons name="remove" size={17} color={colors.navy} />
          </TouchableOpacity>
          <Text style={styles.quantity}>{quantity}</Text>
          <TouchableOpacity
            onPress={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
            style={[styles.stepButton, styles.stepButtonActive]}
            accessibilityLabel="Aumentar cantidad"
            disabled={quantity >= maxQuantity}
          >
            <Ionicons name="add" size={17} color={colors.surface} />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.label}>Cancha o actividad</Text>
      <TouchableOpacity
        style={styles.selector}
        onPress={() => setActivityIndex((value) => (value + 1) % activities.length)}
      >
        <Text style={styles.selectorText}>{activities[activityIndex]}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.muted} />
      </TouchableOpacity>
      <View style={styles.notice}>
        <Ionicons name="time-outline" size={17} color={colors.green} />
        <Text style={styles.noticeText}>
          Devuelve el material antes de las 20:00 en el módulo de deportes.
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.primaryButton, (loading || sessionLoading || maxQuantity < 1) && styles.buttonDisabled]}
        onPress={requestLoan}
        disabled={loading || sessionLoading || maxQuantity < 1}
        activeOpacity={0.85}
      >
        {loading || sessionLoading ? (
          <ActivityIndicator color={colors.surface} />
        ) : (
          <Text style={styles.primaryButtonText}>
            {maxQuantity < 1 ? "Sin disponibilidad" : "Confirmar préstamo"}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 30 },
  invalidItem: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: colors.background },
  top: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  back: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  eyebrow: { color: colors.muted, fontSize: 9, fontWeight: "700", letterSpacing: 0.6 },
  title: { color: colors.navy, fontSize: 22, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 11, marginTop: 4, marginBottom: 17 },
  itemCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 14, padding: 12, marginBottom: 22, borderWidth: 1, borderColor: colors.border },
  itemIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.greenLight, alignItems: "center", justifyContent: "center", marginRight: 10 },
  itemCopy: { flex: 1 },
  code: { color: colors.muted, fontSize: 8, marginBottom: 3 },
  itemName: { color: colors.navy, fontSize: 13, fontWeight: "700" },
  stock: { color: colors.green, fontSize: 9, marginTop: 4 },
  label: { color: colors.navy, fontSize: 12, fontWeight: "700", marginBottom: 8 },
  quantityRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 21 },
  hint: { color: colors.muted, fontSize: 10 },
  stepper: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 9, borderWidth: 1, borderColor: colors.border },
  stepButton: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  stepButtonActive: { backgroundColor: colors.navy, borderTopRightRadius: 8, borderBottomRightRadius: 8 },
  quantity: { minWidth: 28, textAlign: "center", color: colors.ink, fontSize: 12, fontWeight: "700" },
  selector: { minHeight: 44, backgroundColor: colors.surface, borderRadius: 11, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 15 },
  selectorText: { color: colors.ink, fontSize: 11 },
  notice: { flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: colors.greenLight, borderRadius: 10, padding: 11, marginBottom: 18 },
  noticeText: { flex: 1, color: colors.greenDark, fontSize: 10, lineHeight: 15 },
  primaryButton: { minHeight: 46, backgroundColor: colors.green, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  primaryButtonText: { color: colors.surface, fontSize: 12, fontWeight: "700" },
  buttonDisabled: { opacity: 0.6 },
});
