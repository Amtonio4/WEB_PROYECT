import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { getApiErrorMessage } from "../services/api";
import { login, restoreSession } from "../services/auth";
import styles from "../css/loginStyles";

function Login() {
  const navigation = useNavigation();
  const [formData, setFormData] = useState({
    correo: "",
    password: "",
  });
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    restoreSession()
      .then((session) => {
        if (active && session) {
          navigation.replace("Catalog", { user: session.user });
        }
      })
      .catch((error) => {
        if (active) {
          Alert.alert("No se pudo validar la sesión", getApiErrorMessage(error));
        }
      });

    return () => {
      active = false;
    };
  }, [navigation]);

  const handleChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    if (loading) return;
    if (!formData.correo.trim() || !formData.password.trim()) {
      Alert.alert(
        "Campos obligatorios",
        "Por favor complete los campos obligatorios",
      );
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(formData.correo.trim())) {
      Alert.alert("Correo inválido", "Ingresa un correo institucional válido");
      return;
    }

    setLoading(true);
    try {
      const user = await login(formData.correo.trim(), formData.password);
      navigation.replace("Catalog", { user });
    } catch (error) {
      const message =
        error?.status === 401
          ? "El correo o la contraseña no son correctos."
          : getApiErrorMessage(error);
      Alert.alert("No se pudo iniciar sesión", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            {/* Marca */}
            <View style={styles.brandRow}>
              <View style={styles.logo}>
                <Ionicons name="basketball-outline" size={20} color="#008f72" />
              </View>
              <View>
                <Text style={styles.brandName}>PrestamosUTR</Text>
                <Text style={styles.brandSub}>Deporte universitario</Text>
              </View>
            </View>

            {/* Encabezado */}
            <Text style={styles.eyebrow}>PRÉSTAMO DE MATERIAL</Text>
            <View style={styles.hero}>
              <View style={styles.heroCopy}>
                <Text style={styles.heroTitle}>Menos espera.</Text>
                <Text style={styles.heroTitle}>Más juego.</Text>
                <Text style={styles.heroCaption}>El deporte te pasa a ti.</Text>
              </View>
              <Ionicons name="basketball-outline" size={42} color="#50bda5" />
            </View>
            <Text style={styles.title}>¡Qué bueno verte!</Text>
            <Text style={styles.subtitle}>
              Entra en tu cuenta universitaria.
            </Text>

            {/* Correo institucional */}
            <View style={styles.group}>
              <Text style={styles.label}>Correo institucional</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color="#a3b0bd"
                  style={styles.icon}
                />
                <TextInput
                  style={styles.input}
                  value={formData.correo}
                  onChangeText={(text) => handleChange("correo", text)}
                  placeholder="nombre@universidad.edu"
                  placeholderTextColor="#a3b0bd"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                />
              </View>
            </View>

            {/* Contraseña */}
            <View style={styles.group}>
              <Text style={styles.label}>Contraseña</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color="#a3b0bd"
                  style={styles.icon}
                />
                <TextInput
                  style={styles.input}
                  value={formData.password}
                  onChangeText={(text) => handleChange("password", text)}
                  placeholder="••••••••"
                  placeholderTextColor="#a3b0bd"
                  secureTextEntry={!mostrarPassword}
                  autoCapitalize="none"
                  autoComplete="current-password"
                />
                <TouchableOpacity
                  onPress={() => setMostrarPassword((visible) => !visible)}
                  accessibilityLabel={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  <Ionicons name={mostrarPassword ? "eye-off-outline" : "eye-outline"} size={18} color="#a3b0bd" />
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.forgot}
                onPress={() => Alert.alert("Recuperar contraseña", "Contacta con administración para restablecer tu acceso.")}
              >
                <Text style={styles.linkAction}>¿Olvidaste tu contraseña?</Text>
              </TouchableOpacity>
            </View>

            {/* Botón */}
            <TouchableOpacity
              style={styles.button}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>
                {loading ? "Conectando..." : "Entrar"}
              </Text>
            </TouchableOpacity>

            {/* Ir a registro */}
            <View style={styles.linkRow}>
              <Text style={styles.linkText}>¿Aún no tienes cuenta? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("Register")}>
                <Text style={styles.linkAction}>Crear cuenta</Text>
              </TouchableOpacity>
            </View>

            {/* Pie */}
            <View style={styles.footer}>
              <Ionicons
                name="shield-checkmark-outline"
                size={14}
                color="#94a3b8"
              />
              <Text style={styles.footerText}>
                Acceso seguro para tu comunidad
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default Login;
