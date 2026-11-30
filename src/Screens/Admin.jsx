import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors } from "../css/theme";
import LogoutButton from "../Components/LogoutButton";
import { apiRequest, getApiErrorMessage } from "../services/api";
import { redirectIfUnauthorized, restoreSession } from "../services/auth";

const sports = [
  "Fútbol",
  "Básquetbol",
  "Voleibol",
  "Atletismo",
  "Béisbol",
  "Tenis de mesa",
];
const itemConditions = ["NUEVO", "BUENO", "DESGASTADO"];
const returnConditions = [
  { value: "BUENO", label: "BUENO" },
  { value: "DANADO", label: "DAÑADO" },
];
const emptyForm = {
  code: "",
  name: "",
  quantity: "",
  sport: sports[0],
  condition: itemConditions[0],
};

async function fetchAdminData(token) {
  const [items, loans, users] = await Promise.all([
    apiRequest("/api/sports/items", { token }),
    apiRequest("/api/sports/loans", { token }),
    apiRequest("/api/users", { token }),
  ]);
  if (!Array.isArray(items) || !Array.isArray(loans) || !Array.isArray(users)) {
    throw new Error("La API devolvió datos de administración inválidos.");
  }
  return { items, loans, users };
}

function getLoanItemName(loan) {
  if (typeof loan.item === "string") return loan.item;
  return loan.item?.nombre || "Material deportivo";
}

function getLoanUserName(loan) {
  if (typeof loan.usuario === "string") return loan.usuario;
  return loan.usuario?.nombre || "Usuario";
}

export default function Admin() {
  const navigation = useNavigation();
  const scrollRef = useRef(null);
  const sectionOffsets = useRef({});
  const [activeSection, setActiveSection] = useState("Inventario");
  const [session, setSession] = useState(null);
  const [items, setItems] = useState([]);
  const [loans, setLoans] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingItem, setEditingItem] = useState(null);
  const [returnCondition, setReturnCondition] = useState("BUENO");
  const [returnNotes, setReturnNotes] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingItem, setSavingItem] = useState(false);
  const [returningLoanId, setReturningLoanId] = useState(null);
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    restoreSession()
      .then((storedSession) => {
        if (!active) return;
        if (!storedSession || storedSession.user?.rol !== "ADMIN") {
          const rootNavigation = navigation.getParent() || navigation;
          rootNavigation.reset({ index: 0, routes: [{ name: "Login" }] });
          return;
        }
        setSession(storedSession);
      })
      .catch((sessionError) => {
        if (active) {
          setError(getApiErrorMessage(sessionError));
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
        return fetchAdminData(session.token);
      })
      .then((data) => {
        if (data === null) return;
        if (!active) return;
        setItems(data.items);
        setLoans(data.loans);
        setUsers(data.users);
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

  const refreshData = async () => {
    const data = await fetchAdminData(session.token);
    setItems(data.items);
    setLoans(data.loans);
    setUsers(data.users);
  };

  const saveItem = async () => {
    if (savingItem) return;
    if (!form.code.trim() || !form.name.trim() || !form.quantity.trim()) {
      Alert.alert(
        "Faltan datos",
        "Completa el código, la cantidad y el nombre del material.",
      );
      return;
    }

    const quantity = Number(form.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      Alert.alert("Cantidad inválida", "Ingresa una cantidad entera mayor a cero.");
      return;
    }

    setSavingItem(true);
    const body = {
      codigo: form.code.trim().toUpperCase(),
      nombre: form.name.trim(),
      deporte: form.sport,
      estadoFisico: form.condition,
      cantidadTotal: quantity,
    };

    try {
      await apiRequest(
        editingItem
          ? `/api/sports/items/${encodeURIComponent(editingItem.id)}`
          : "/api/sports/items",
        {
          method: editingItem ? "PATCH" : "POST",
          token: session.token,
          body,
        },
      );
      setForm(emptyForm);
      setEditingItem(null);
      try {
        await refreshData();
        Alert.alert(
          editingItem ? "Material actualizado" : "Material agregado",
          "El inventario se actualizó correctamente.",
        );
      } catch (refreshError) {
        const redirected = await redirectIfUnauthorized(refreshError, navigation);
        if (!redirected) {
          setError(`Se guardó el material, pero no se pudo actualizar la lista. ${getApiErrorMessage(refreshError)}`);
        }
      }
    } catch (requestError) {
      const redirected = await redirectIfUnauthorized(requestError, navigation);
      if (!redirected) {
        Alert.alert("No se pudo guardar el material", getApiErrorMessage(requestError));
      }
    } finally {
      setSavingItem(false);
    }
  };

  const editItem = (item) => {
    setEditingItem(item);
    setForm({
      code: item.codigo,
      name: item.nombre,
      quantity: String(item.cantidadTotal),
      sport: item.deporte,
      condition: item.estadoFisico,
    });
    selectSection("Inventario");
  };

  const receiveLoan = async (loan) => {
    if (returningLoanId) return;
    setReturningLoanId(loan.loanId);
    try {
      await apiRequest(
        `/api/sports/loans/${encodeURIComponent(loan.loanId)}/return`,
        {
          method: "PATCH",
          token: session.token,
          body: {
            estadoDevolucion: returnCondition,
            notas: returnNotes.trim() || undefined,
          },
        },
      );
      setReturnNotes("");
      try {
        await refreshData();
        Alert.alert("Recepción registrada", "El préstamo se marcó como finalizado.");
      } catch (refreshError) {
        const redirected = await redirectIfUnauthorized(refreshError, navigation);
        if (!redirected) {
          setError(`Se recibió el material, pero no se pudo actualizar la lista. ${getApiErrorMessage(refreshError)}`);
        }
      }
    } catch (requestError) {
      const redirected = await redirectIfUnauthorized(requestError, navigation);
      if (!redirected) {
        Alert.alert("No se pudo registrar la recepción", getApiErrorMessage(requestError));
      }
    } finally {
      setReturningLoanId(null);
    }
  };

  const changeUserRole = async (user, makeAdmin) => {
    const role = makeAdmin ? "ADMIN" : "USER";
    if (user.id === session.user.id && role !== "ADMIN") {
      Alert.alert("Acción no permitida", "No puedes quitarte tu propio rol de administrador.");
      return;
    }
    if (updatingUserId) return;
    setUpdatingUserId(user.id);
    try {
      const result = await apiRequest(
        `/api/users/${encodeURIComponent(user.id)}/role`,
        {
          method: "PATCH",
          token: session.token,
          body: { rol: role },
        },
      );
      if (!result?.user) {
        throw new Error("La API no devolvió el usuario actualizado.");
      }
      setUsers((currentUsers) =>
        currentUsers.map((currentUser) =>
          currentUser.id === result.user.id ? result.user : currentUser,
        ),
      );
    } catch (requestError) {
      const redirected = await redirectIfUnauthorized(requestError, navigation);
      if (!redirected) {
        Alert.alert("No se pudo actualizar el rol", getApiErrorMessage(requestError));
      }
    } finally {
      setUpdatingUserId(null);
    }
  };

  const selectSection = (section) => {
    setActiveSection(section);
    const offset = sectionOffsets.current[section];
    if (typeof offset === "number" && scrollRef.current) {
      scrollRef.current.scrollTo({ y: offset, animated: true });
    }
  };

  const activeLoans = loans.filter((loan) => loan.estatus === "ACTIVO");
  const matchingUsers = users.filter((user) => {
    const query = userSearch.trim().toLowerCase();
    return (
      !query ||
      [user.nombre, user.matricula, user.email]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    );
  });

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>GESTIÓN DEPORTIVA</Text>
          <Text style={styles.title}>Panel admin</Text>
        </View>
        <View style={styles.headerActions}>
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>ADMIN</Text>
          </View>
          <LogoutButton />
        </View>
      </View>
      <View style={styles.tabs}>
        {["Inventario", "Recepción", "Usuarios"].map((section) => (
          <TouchableOpacity
            key={section}
            onPress={() => selectSection(section)}
            style={[styles.tab, activeSection === section && styles.tabActive]}
          >
            <Text style={[styles.tabText, activeSection === section && styles.tabTextActive]}>
              {section}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.green} />
          <Text style={styles.noUser}>Cargando administración...</Text>
        </View>
      )}
      {!loading && error ? (
        <View style={styles.errorCard}>
          <Text style={styles.noUser}>{error}</Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setReloadKey((value) => value + 1)}
          >
            <Text style={styles.primaryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        !loading && (
          <>
            <View
              onLayout={({ nativeEvent }) => {
                sectionOffsets.current.Inventario = nativeEvent.layout.y;
              }}
            >
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Inventario</Text>
                  <Text style={styles.sectionHint}>
                    {items.length} artículos ·{" "}
                    {items.reduce((sum, item) => sum + item.disponibles, 0)} disponibles
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => {
                    setEditingItem(null);
                    setForm(emptyForm);
                    selectSection("Inventario");
                  }}
                  accessibilityLabel="Agregar material"
                >
                  <Ionicons name="add" size={20} color={colors.surface} />
                </TouchableOpacity>
              </View>
              {items.map((item) => (
                <View style={styles.inventoryCard} key={item.id}>
                  <View style={styles.inventoryIcon}>
                    <Ionicons name="basketball-outline" size={18} color={colors.navy} />
                  </View>
                  <View style={styles.inventoryCopy}>
                    <Text style={styles.itemCode}>
                      {item.codigo} · {item.deporte}
                    </Text>
                    <Text style={styles.itemName}>{item.nombre}</Text>
                    <Text style={styles.stockText}>
                      {item.disponibles} de {item.cantidadTotal} disponibles · {item.estadoFisico}
                    </Text>
                  </View>
                  <TouchableOpacity
                    accessibilityLabel={`Editar ${item.nombre}`}
                    onPress={() => editItem(item)}
                  >
                    <Ionicons name="create-outline" size={17} color={colors.muted} />
                  </TouchableOpacity>
                </View>
              ))}

              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>
                    {editingItem ? "Editar material" : "Agregar material"}
                  </Text>
                  <Text style={styles.sectionHint}>
                    Registra o actualiza el equipo deportivo
                  </Text>
                </View>
                {editingItem && (
                  <TouchableOpacity
                    onPress={() => {
                      setEditingItem(null);
                      setForm(emptyForm);
                    }}
                  >
                    <Text style={styles.cancelText}>Cancelar</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.formCard}>
                <View style={styles.formRow}>
                  <View style={styles.formHalf}>
                    <Text style={styles.label}>Código</Text>
                    <TextInput
                      value={form.code}
                      onChangeText={(code) => setForm((value) => ({ ...value, code }))}
                      placeholder="DEP-04"
                      placeholderTextColor={colors.subtle}
                      style={styles.input}
                      autoCapitalize="characters"
                    />
                  </View>
                  <View style={styles.formHalf}>
                    <Text style={styles.label}>Cantidad total</Text>
                    <TextInput
                      value={form.quantity}
                      onChangeText={(quantity) =>
                        setForm((value) => ({ ...value, quantity }))
                      }
                      placeholder="10"
                      placeholderTextColor={colors.subtle}
                      style={styles.input}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
                <Text style={styles.label}>Nombre</Text>
                <TextInput
                  value={form.name}
                  onChangeText={(name) => setForm((value) => ({ ...value, name }))}
                  placeholder="Nombre del material"
                  placeholderTextColor={colors.subtle}
                  style={styles.input}
                />
                <View style={styles.formRow}>
                  <View style={styles.formHalf}>
                    <Text style={styles.label}>Deporte</Text>
                    <TouchableOpacity
                      style={styles.select}
                      onPress={() =>
                        setForm((value) => ({
                          ...value,
                          sport: sports[(sports.indexOf(value.sport) + 1) % sports.length],
                        }))
                      }
                    >
                      <Text style={styles.selectText}>{form.sport}</Text>
                      <Ionicons name="chevron-down" size={14} color={colors.muted} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.formHalf}>
                    <Text style={styles.label}>Estado físico</Text>
                    <TouchableOpacity
                      style={styles.select}
                      onPress={() =>
                        setForm((value) => ({
                          ...value,
                          condition:
                            itemConditions[
                              (itemConditions.indexOf(value.condition) + 1) %
                                itemConditions.length
                            ],
                        }))
                      }
                    >
                      <Text style={styles.selectText}>{form.condition}</Text>
                      <Ionicons name="chevron-down" size={14} color={colors.muted} />
                    </TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.primaryButton, savingItem && styles.buttonDisabled]}
                  onPress={saveItem}
                  disabled={savingItem}
                >
                  {savingItem ? (
                    <ActivityIndicator color={colors.surface} />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {editingItem ? "Guardar cambios" : "Guardar material"}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.divider} />
            <View
              onLayout={({ nativeEvent }) => {
                sectionOffsets.current.Recepción = nativeEvent.layout.y;
              }}
            >
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Recepción</Text>
                  <Text style={styles.sectionHint}>
                    {activeLoans.length} préstamos pendientes de recibir
                  </Text>
                </View>
              </View>
              {activeLoans.map((loan) => (
                <View style={styles.receiptCard} key={loan.loanId}>
                  <View style={styles.receiptHead}>
                    <View style={styles.receiptIdentity}>
                      <Text style={styles.itemName}>{getLoanUserName(loan)}</Text>
                      <Text style={styles.receiptMeta}>
                        {loan.matricula || "Matrícula no disponible"} ·{" "}
                        {loan.horaSalida || "Salida sin fecha"}
                      </Text>
                    </View>
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>ACTIVO</Text>
                    </View>
                  </View>
                  <Text style={styles.receiptItem}>
                    {loan.cantidad} × {getLoanItemName(loan)}
                  </Text>
                  <Text style={styles.receiptMeta}>
                    {loan.codigo} · {loan.canchaOActividad || "Actividad no indicada"}
                  </Text>
                  <Text style={[styles.label, styles.conditionLabel]}>
                    Estado al recibir
                  </Text>
                  <View style={styles.conditions}>
                    {returnConditions.map(({ value, label }) => (
                      <TouchableOpacity
                        key={value}
                        onPress={() => setReturnCondition(value)}
                        style={[
                          styles.condition,
                          returnCondition === value &&
                            (value === "BUENO"
                              ? styles.conditionGood
                              : styles.conditionDamaged),
                        ]}
                      >
                        <Ionicons
                          name={value === "BUENO" ? "checkmark" : "warning-outline"}
                          size={13}
                          color={
                            returnCondition === value
                              ? value === "BUENO"
                                ? colors.greenDark
                                : colors.red
                              : colors.muted
                          }
                        />
                        <Text
                          style={[
                            styles.conditionText,
                            returnCondition === value &&
                              (value === "BUENO"
                                ? styles.goodText
                                : styles.damagedText),
                          ]}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    value={returnNotes}
                    onChangeText={setReturnNotes}
                    placeholder="Notas (opcional)"
                    placeholderTextColor={colors.subtle}
                    style={styles.notes}
                  />
                  <TouchableOpacity
                    style={[
                      styles.primaryButton,
                      returningLoanId === loan.loanId && styles.buttonDisabled,
                    ]}
                    onPress={() => receiveLoan(loan)}
                    disabled={returningLoanId === loan.loanId}
                  >
                    {returningLoanId === loan.loanId ? (
                      <ActivityIndicator color={colors.surface} />
                    ) : (
                      <Text style={styles.primaryButtonText}>Recibir material</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ))}
              {activeLoans.length === 0 && (
                <Text style={styles.noUser}>No hay préstamos pendientes de recibir.</Text>
              )}
            </View>

            <View style={styles.divider} />
            <View
              onLayout={({ nativeEvent }) => {
                sectionOffsets.current.Usuarios = nativeEvent.layout.y;
              }}
            >
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Usuarios</Text>
                  <Text style={styles.sectionHint}>
                    Gestiona el acceso de tu comunidad
                  </Text>
                </View>
              </View>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={15} color={colors.muted} />
                <TextInput
                  value={userSearch}
                  onChangeText={setUserSearch}
                  placeholder="Buscar por nombre, matrícula o correo"
                  placeholderTextColor={colors.subtle}
                  style={styles.searchInput}
                />
              </View>
              {matchingUsers.map((user) => {
                const isAdmin = user.rol === "ADMIN";
                return (
                  <View style={styles.userCard} key={user.id}>
                    <View style={styles.userAvatar}>
                      <Ionicons name="person-outline" size={17} color={colors.navy} />
                    </View>
                    <View style={styles.userDetails}>
                      <Text style={styles.itemName}>{user.nombre}</Text>
                      <Text style={styles.receiptMeta}>
                        {user.matricula || user.email}
                      </Text>
                      <View style={styles.roleRow}>
                        <Text style={styles.roleLabel}>
                          {user.activo ? "Cuenta activa" : "Cuenta inactiva"}
                        </Text>
                        <Text style={[styles.roleValue, isAdmin && styles.roleValueActive]}>
                          {isAdmin ? "ADMIN" : "USUARIO"}
                        </Text>
                        {updatingUserId === user.id ? (
                          <ActivityIndicator size="small" color={colors.green} />
                        ) : (
                          <Switch
                            value={isAdmin}
                            onValueChange={(value) => changeUserRole(user, value)}
                            disabled={user.id === session?.user?.id}
                            trackColor={{ false: "#d8e1e7", true: "#a7e0d1" }}
                            thumbColor={isAdmin ? colors.green : "#ffffff"}
                          />
                        )}
                      </View>
                    </View>
                  </View>
                );
              })}
              {matchingUsers.length === 0 && (
                <Text style={styles.noUser}>No se encontraron usuarios.</Text>
              )}
            </View>
          </>
        )
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 26 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
  headerActions: { alignItems: "flex-end", gap: 6 },
  eyebrow: { color: colors.muted, fontSize: 8, fontWeight: "700", letterSpacing: 0.6 },
  title: { color: colors.navy, fontSize: 21, fontWeight: "800", marginTop: 3 },
  adminBadge: { backgroundColor: colors.greenLight, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  adminBadgeText: { color: colors.greenDark, fontSize: 8, fontWeight: "800" },
  tabs: { backgroundColor: colors.surface, borderRadius: 10, padding: 3, flexDirection: "row", marginBottom: 17 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 8 },
  tabActive: { backgroundColor: colors.blueLight },
  tabText: { color: colors.muted, fontSize: 9, fontWeight: "600" },
  tabTextActive: { color: colors.navy },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 9 },
  sectionTitle: { color: colors.navy, fontSize: 14, fontWeight: "800" },
  sectionHint: { color: colors.muted, fontSize: 9, marginTop: 3 },
  addButton: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.green, alignItems: "center", justifyContent: "center" },
  inventoryCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 11, padding: 10, marginBottom: 7, borderWidth: 1, borderColor: "#edf1f4" },
  inventoryIcon: { width: 33, height: 33, borderRadius: 10, backgroundColor: colors.blueLight, alignItems: "center", justifyContent: "center", marginRight: 9 },
  inventoryCopy: { flex: 1 },
  itemCode: { color: colors.muted, fontSize: 7, marginBottom: 3 },
  itemName: { color: colors.navy, fontSize: 10, fontWeight: "700" },
  stockText: { color: colors.green, fontSize: 8, marginTop: 3 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 15 },
  formCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 11, borderWidth: 1, borderColor: "#edf1f4" },
  formRow: { flexDirection: "row", gap: 8 },
  formHalf: { flex: 1 },
  label: { color: colors.muted, fontSize: 8, fontWeight: "600", marginBottom: 5, marginTop: 7 },
  input: { height: 35, borderRadius: 8, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 9, color: colors.ink, fontSize: 9, marginBottom: 7 },
  select: { height: 35, borderRadius: 8, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 9, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 7 },
  selectText: { color: colors.muted, fontSize: 9 },
  primaryButton: { minHeight: 35, backgroundColor: colors.green, borderRadius: 8, alignItems: "center", justifyContent: "center", marginTop: 5, paddingHorizontal: 10 },
  primaryButtonText: { color: colors.surface, fontSize: 9, fontWeight: "700" },
  buttonDisabled: { opacity: 0.6 },
  cancelText: { color: colors.greenDark, fontSize: 9, fontWeight: "700" },
  receiptCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#edf1f4", marginBottom: 9 },
  receiptHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  receiptIdentity: { flex: 1, paddingRight: 8 },
  receiptMeta: { color: colors.muted, fontSize: 8, marginTop: 3 },
  activeBadge: { backgroundColor: colors.greenLight, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 5 },
  activeBadgeText: { color: colors.greenDark, fontSize: 7, fontWeight: "700" },
  receiptItem: { color: colors.navy, fontSize: 10, fontWeight: "700", marginTop: 11 },
  conditionLabel: { marginTop: 12 },
  conditions: { flexDirection: "row", gap: 7 },
  condition: { flex: 1, height: 31, backgroundColor: colors.background, borderRadius: 7, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  conditionGood: { backgroundColor: colors.greenLight },
  conditionDamaged: { backgroundColor: "#fbefef" },
  conditionText: { color: colors.muted, fontSize: 8, fontWeight: "700" },
  goodText: { color: colors.greenDark },
  damagedText: { color: colors.red },
  notes: { height: 32, borderWidth: 1, borderColor: colors.border, borderRadius: 7, paddingHorizontal: 9, fontSize: 8, color: colors.ink, marginTop: 7 },
  searchBox: { minHeight: 35, backgroundColor: colors.surface, borderRadius: 9, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 8 },
  searchInput: { flex: 1, color: colors.ink, fontSize: 9, paddingVertical: 6 },
  userCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 11, flexDirection: "row", borderWidth: 1, borderColor: "#edf1f4", marginBottom: 8 },
  userAvatar: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.blueLight, alignItems: "center", justifyContent: "center", marginRight: 9 },
  userDetails: { flex: 1 },
  roleRow: { flexDirection: "row", alignItems: "center", marginTop: 10, gap: 7 },
  roleLabel: { color: colors.muted, fontSize: 8, flex: 1 },
  roleValue: { color: colors.muted, fontSize: 7, fontWeight: "800" },
  roleValueActive: { color: colors.green },
  noUser: { color: colors.muted, fontSize: 10, textAlign: "center", padding: 14 },
  loading: { backgroundColor: colors.surface, borderRadius: 12, alignItems: "center", padding: 22, gap: 8 },
  errorCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 12 },
});
