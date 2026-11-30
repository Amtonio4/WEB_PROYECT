import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors } from "../css/theme";
import LogoutButton from "../Components/LogoutButton";
import { apiRequest, getApiErrorMessage } from "../services/api";
import { redirectIfUnauthorized } from "../services/auth";
import { loadSession } from "../services/session";

const filters = [
  { label: "Todos", value: "" },
  { label: "Activos", value: "ACTIVO" },
  { label: "Finalizados", value: "FINALIZADO" },
];

function formatDate(value) {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
}

export default function Loans() {
  const navigation = useNavigation();
  const [session, setSession] = useState(null);
  const [loans, setLoans] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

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
      .catch((loadError) => {
        if (active) {
          setError(getApiErrorMessage(loadError));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [navigation]);

  useEffect(() => {
    if (!session?.token) return undefined;
    let active = true;

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        setError("");
        return apiRequest("/api/sports/loans", { token: session.token });
      })
      .then((result) => {
        if (result === null) return;
        if (!Array.isArray(result)) {
          throw new Error("La API devolvió una lista de préstamos inválida.");
        }
        if (active) setLoans(result);
      })
      .catch(async (requestError) => {
        if (!active) return;
        const redirected = await redirectIfUnauthorized(requestError, navigation);
        if (active && !redirected) setError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session, reloadKey, navigation]);

  const activeLoans = loans.filter((loan) => loan.estatus === "ACTIVO").length;
  const visibleLoans = filter
    ? loans.filter((loan) => loan.estatus === filter)
    : loans;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.heading}>
        <View>
          <Text style={styles.eyebrow}>TU ACTIVIDAD</Text>
          <Text style={styles.title}>Mis préstamos</Text>
        </View>
        <LogoutButton />
      </View>
      <View style={styles.summary}>
        <View style={styles.summaryIcon}>
          <Ionicons name="reader-outline" size={18} color="#77d1bd" />
        </View>
        <View style={styles.summaryCopy}>
          <Text style={styles.summaryTitle}>
            Tienes {activeLoans} préstamos activos
          </Text>
          <Text style={styles.summaryText}>¡A jugar! Cuida el material.</Text>
        </View>
      </View>
      <View style={styles.filters}>
        {filters.map((item) => {
          const label =
            item.value === ""
              ? `Todos (${loans.length})`
              : item.value === "ACTIVO"
                ? `Activos (${activeLoans})`
                : `Finalizados (${loans.length - activeLoans})`;
          return (
            <TouchableOpacity
              key={item.value || "all"}
              onPress={() => setFilter(item.value)}
              style={[styles.filter, filter === item.value && styles.filterActive]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item.value && styles.filterTextActive,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {loading && (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.green} />
          <Text style={styles.emptyText}>Cargando préstamos...</Text>
        </View>
      )}
      {!loading && error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => setReloadKey((value) => value + 1)}
          >
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        !loading &&
        visibleLoans.map((loan) => {
          const isActive = loan.estatus === "ACTIVO";
          return (
            <View style={styles.loanCard} key={loan.loanId}>
              <View style={styles.loanHeader}>
                <View
                  style={[
                    styles.status,
                    isActive ? styles.statusActive : styles.statusDone,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      isActive ? styles.statusTextActive : styles.statusTextDone,
                    ]}
                  >
                    {loan.estatus}
                  </Text>
                </View>
                <Text style={styles.time}>{formatDate(loan.horaSalida)}</Text>
              </View>
              <View style={styles.loanMain}>
                <View style={styles.ballIcon}>
                  <Ionicons
                    name={loan.deporte === "Fútbol" ? "football-outline" : "basketball-outline"}
                    size={19}
                    color={colors.navy}
                  />
                </View>
                <View style={styles.loanCopy}>
                  <Text style={styles.loanName}>
                    {loan.item || "Material deportivo"}
                  </Text>
                  <Text style={styles.loanCode}>
                    {loan.codigo} · {loan.deporte}
                  </Text>
                </View>
              </View>
              <View style={styles.details}>
                <View style={styles.detailItem}>
                  <Ionicons name="cube-outline" size={13} color={colors.muted} />
                  <Text style={styles.detailText}>
                    {loan.cantidad} {loan.cantidad === 1 ? "pieza" : "piezas"}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="location-outline" size={13} color={colors.muted} />
                  <Text style={styles.detailText}>
                    {loan.canchaOActividad || "Actividad no indicada"}
                  </Text>
                </View>
              </View>
              <View style={[styles.dueNotice, !isActive && styles.dueNoticeDone]}>
                <Ionicons
                  name={isActive ? "time-outline" : "checkmark-circle-outline"}
                  size={14}
                  color={isActive ? colors.green : colors.greenDark}
                />
                <Text style={styles.dueText}>
                  {isActive
                    ? `Devolución pendiente${loan.horaDevolucion ? ` · ${formatDate(loan.horaDevolucion)}` : ""}`
                    : `Devuelto · ${loan.estadoDevolucion || "Sin observaciones"}`}
                </Text>
              </View>
            </View>
          );
        })
      )}
      {!loading && !error && visibleLoans.length === 0 && (
        <View style={styles.empty}>
          <Ionicons name="file-tray-outline" size={25} color={colors.subtle} />
          <Text style={styles.emptyText}>No hay préstamos en esta sección.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 24 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eyebrow: { color: colors.muted, fontSize: 9, fontWeight: "700", letterSpacing: 0.6, marginTop: 4 },
  title: { color: colors.navy, fontSize: 22, fontWeight: "800", marginTop: 4, marginBottom: 15 },
  summary: { backgroundColor: colors.navy, borderRadius: 13, padding: 13, flexDirection: "row", alignItems: "center", marginBottom: 14 },
  summaryIcon: { width: 31, height: 31, borderRadius: 9, backgroundColor: "#244a5e", alignItems: "center", justifyContent: "center", marginRight: 10 },
  summaryCopy: { flex: 1 },
  summaryTitle: { color: colors.surface, fontSize: 12, fontWeight: "700" },
  summaryText: { color: "#b9cad5", fontSize: 9, marginTop: 4 },
  filters: { flexDirection: "row", gap: 7, marginBottom: 13 },
  filter: { backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7, borderWidth: 1, borderColor: colors.border },
  filterActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  filterText: { color: colors.muted, fontSize: 9, fontWeight: "600" },
  filterTextActive: { color: colors.surface },
  loanCard: { backgroundColor: colors.surface, padding: 13, borderRadius: 14, marginBottom: 10, borderWidth: 1, borderColor: "#edf1f4" },
  loanHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 11 },
  status: { borderRadius: 5, paddingHorizontal: 7, paddingVertical: 4 },
  statusActive: { backgroundColor: colors.greenLight },
  statusDone: { backgroundColor: colors.blueLight },
  statusText: { fontSize: 8, fontWeight: "700" },
  statusTextActive: { color: colors.greenDark },
  statusTextDone: { color: colors.muted },
  time: { color: colors.muted, fontSize: 8 },
  loanMain: { flexDirection: "row", alignItems: "center" },
  ballIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.blueLight, alignItems: "center", justifyContent: "center", marginRight: 9 },
  loanCopy: { flex: 1 },
  loanName: { color: colors.navy, fontSize: 12, fontWeight: "700" },
  loanCode: { color: colors.muted, fontSize: 9, marginTop: 3 },
  details: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 10 },
  detailItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  detailText: { color: colors.muted, fontSize: 9 },
  dueNotice: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.greenLight, borderRadius: 8, padding: 8, marginTop: 10 },
  dueNoticeDone: { backgroundColor: "#f0f5f7" },
  dueText: { color: colors.greenDark, fontSize: 9, flex: 1 },
  empty: { backgroundColor: colors.surface, borderRadius: 13, alignItems: "center", padding: 22, gap: 8 },
  emptyText: { color: colors.muted, fontSize: 11, textAlign: "center" },
  retryButton: { backgroundColor: colors.greenLight, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  retryText: { color: colors.greenDark, fontSize: 10, fontWeight: "700" },
});
