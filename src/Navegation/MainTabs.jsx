import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import Catalog from "../Screens/Catalog";
import Loans from "../Screens/Loans";
import Admin from "../Screens/Admin";
import styles from "../css/tabsStyles";
import { colors } from "../css/theme";

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, nameActive, focused, color, badge }) => (
  <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
    <Ionicons name={focused ? nameActive : name} size={22} color={color} />
    {badge && <View style={styles.badge} />}
  </View>
);

export default function MainTabs({ route }) {
  const isAdmin = route?.params?.user?.rol === "ADMIN";

  return (
    <Tab.Navigator
      initialRouteName={isAdmin ? "Admin" : "Inventario"}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
        tabBarStyle: {
          height: 68,
          paddingTop: 6,
          paddingBottom: 8,
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
      }}
    >
      {!isAdmin && (
        <Tab.Screen
          name="Inventario"
          component={Catalog}
          options={{
            title: "Explorar",
            tabBarLabel: "Explorar",
            tabBarIcon: ({ focused, color }) => (
              <TabIcon
                name="earth-outline"
                nameActive="earth"
                focused={focused}
                color={color}
              />
            ),
          }}
        />
      )}
      {!isAdmin && (
        <Tab.Screen
          name="Prestamos"
          component={Loans}
          options={{
            title: "Mis préstamos",
            tabBarLabel: "Préstamos",
            tabBarIcon: ({ focused, color }) => (
              <TabIcon
                name="bag-outline"
                nameActive="bag"
                focused={focused}
                color={color}
              />
            ),
          }}
        />
      )}
      {isAdmin && (
        <Tab.Screen
          name="Admin"
          component={Admin}
          options={{
            title: "Administración",
            tabBarLabel: "Admin",
            tabBarIcon: ({ focused, color }) => (
              <TabIcon
                name="shield-checkmark-outline"
                nameActive="shield-checkmark"
                focused={focused}
                color={color}
              />
            ),
          }}
        />
      )}
    </Tab.Navigator>
  );
}
