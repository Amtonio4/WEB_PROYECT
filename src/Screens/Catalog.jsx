import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { colors } from "../css/theme";
import LogoutButton from "../Components/LogoutButton";
import { apiRequest, getApiErrorMessage } from "../services/api";
import { redirectIfUnauthorized } from "../services/auth";
import { loadSession } from "../services/session";

const categories = [
  "Todos",
  "Fútbol",
  "Básquetbol",
  "Voleibol",
  "Atletismo",
  "Béisbol",
  "Tenis de mesa",
];
const sportColors = {
  Fútbol: colors.green,
  "Básquetbol": "#e6a43b",
  Voleibol: "#8a78c4",
  Atletismo: "#3578a7",
  Béisbol: "#c75d55",
  "Tenis de mesa": "#4c9a8b",
};

function getSportIcon(sport) {
  if (sport === "Fútbol") return "football-outline";
  if (sport === "Básquetbol") return "basketball-outline";
  if (sport === "Atletismo") return "walk-outline";
  if (sport === "Tenis de mesa") return "tennisball-outline";
  return "basketball-outline";
}

export default function Catalog() {
  const navigation = useNavigation();
  const [session, setSession] = useState(null);
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const fetchMaterials = useCallback(
    async (isActive = () => true) => {
      if (!session?.token) return;
      setLoading(true);
      setError("");
      try {
        const result = await apiRequest("/api/sports/items", {
          token: session.token,
          params: {
            disponible: true,
            deporte: category === "Todos" ? undefined : category,
            search: search.trim() || undefined,
          },
        });
        if (!Array.isArray(result)) {
          throw new Error("La API devolvió un catálogo inválido.");
        }
        if (isActive()) {
          setMaterials(
            result.filter(
              (item) => item.cantidadTotal > 0 && item.disponibles > 0,
            ),
          );
        }
      } catch (requestError) {
        if (!isActive()) return;
        const redirected = await redirectIfUnauthorized(requestError, navigation);
        if (isActive() && !redirected) setError(getApiErrorMessage(requestError));
      } finally {
        if (isActive()) setLoading(false);
      }
    },
    [session, category, search, navigation],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const timer = setTimeout(
        () => fetchMaterials(() => active),
        search.trim() ? 250 : 0,
      );
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }, [fetchMaterials, search]),
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.brandRow}>
        <View style={styles.brandIcon}>
          <Ionicons name="basketball" size={16} color={colors.green} />
        </View>
        <Text style={styles.brand}>campus sport</Text>
        <LogoutButton />
      </View>
      <Text style={styles.greeting}>
        Hola, {session?.user?.nombre?.split(" ")[0] || "deportista"}
      </Text>
      <Text style={styles.title}>¿Qué vas a jugar?</Text>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={17} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar material o código"
          placeholderTextColor={colors.subtle}
          style={styles.searchInput}
          autoCapitalize="none"
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
      >
        {categories.map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.category, category === item && styles.categorySelected]}
            onPress={() => setCategory(item)}
          >
            <Text
              style={[
                styles.categoryText,
                category === item && styles.categoryTextSelected,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Solo disponibles</Text>
          <Text style={styles.sectionHint}>Material deportivo listo para usar</Text>
        </View>
        <Text style={styles.countText}>{materials.length} artículos</Text>
      </View>
      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.green} />
          <Text style={styles.emptyText}>Cargando catálogo...</Text>
        </View>
      )}
      {!loading && error ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchMaterials()}
          >
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        !loading &&
        materials.map((item) => {
          const sportColor = sportColors[item.deporte] || colors.green;
          return (
            <View style={styles.itemCard} key={item.id}>
              <View style={styles.itemTop}>
                <View style={styles.itemIcon}>
                  <Ionicons
                    name={getSportIcon(item.deporte)}
                    size={22}
                    color={colors.navy}
                  />
                </View>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemCode}>
                    {item.codigo} · {item.deporte}
                  </Text>
                  <Text style={styles.itemName}>{item.nombre}</Text>
                  <View style={styles.availableRow}>
                    <View style={styles.dot} />
                    <Text style={styles.availableText}>
                      {item.disponibles} disponibles
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.tag,
                    { backgroundColor: `${sportColor}1A` },
                  ]}
                >
                  <Text style={[styles.tagText, { color: sportColor }]}>
                    {item.deporte}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.borrowButton}
                onPress={() => navigation.navigate("Detail", { item })}
                activeOpacity={0.8}
              >
                <Text style={styles.borrowButtonText}>Solicitar</Text>
              </TouchableOpacity>
            </View>
          );
        })
      )}
      {!loading && !error && materials.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={24} color={colors.subtle} />
          <Text style={styles.emptyText}>No encontramos material disponible.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 24 },
  brandRow: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  brandIcon: { width: 25, height: 25, borderRadius: 9, backgroundColor: colors.greenLight, alignItems: "center", justifyContent: "center", marginRight: 7 },
  brand: { color: colors.navy, fontSize: 12, fontWeight: "700" },
  greeting: { color: colors.muted, fontSize: 11, marginBottom: 3 },
  title: { color: colors.navy, fontSize: 23, fontWeight: "800", marginBottom: 16 },
  searchBox: { minHeight: 43, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  searchInput: { flex: 1, color: colors.ink, fontSize: 12, paddingVertical: 9 },
  categories: { gap: 7, paddingVertical: 14 },
  category: { borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 7 },
  categorySelected: { backgroundColor: colors.navy, borderColor: colors.navy },
  categoryText: { color: colors.muted, fontSize: 10, fontWeight: "600" },
  categoryTextSelected: { color: colors.surface },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  sectionTitle: { color: colors.navy, fontSize: 14, fontWeight: "700" },
  sectionHint: { color: colors.muted, fontSize: 10, marginTop: 3 },
  countText: { color: colors.muted, fontSize: 9 },
  itemCard: { backgroundColor: colors.surface, borderRadius: 15, padding: 12, marginBottom: 9, borderWidth: 1, borderColor: "#edf1f4" },
  itemTop: { flexDirection: "row", alignItems: "center" },
  itemIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.blueLight, alignItems: "center", justifyContent: "center", marginRight: 10 },
  itemDetails: { flex: 1 },
  itemCode: { color: colors.muted, fontSize: 8, marginBottom: 3 },
  itemName: { color: colors.navy, fontSize: 12, fontWeight: "700" },
  availableRow: { flexDirection: "row", alignItems: "center", marginTop: 5, gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.green },
  availableText: { color: colors.green, fontSize: 9, fontWeight: "600" },
  tag: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 6, alignSelf: "flex-start", maxWidth: 95 },
  tagText: { fontSize: 8, fontWeight: "700" },
  borrowButton: { backgroundColor: colors.greenLight, alignSelf: "flex-end", borderRadius: 7, paddingHorizontal: 14, paddingVertical: 7, marginTop: 10 },
  borrowButtonText: { color: colors.greenDark, fontSize: 10, fontWeight: "700" },
  emptyState: { backgroundColor: colors.surface, borderRadius: 14, padding: 24, alignItems: "center", gap: 8 },
  loading: { backgroundColor: colors.surface, borderRadius: 14, padding: 24, alignItems: "center", gap: 8 },
  emptyText: { color: colors.muted, fontSize: 12, textAlign: "center" },
  retryButton: { backgroundColor: colors.greenLight, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  retryText: { color: colors.greenDark, fontSize: 10, fontWeight: "700" },
});
