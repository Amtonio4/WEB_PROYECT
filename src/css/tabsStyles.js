import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  iconWrap: {
    width: 42,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapActive: {
    backgroundColor: "#e3f5ef",
  },
  badge: {
    position: "absolute",
    top: 3,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#e6a43b",
  },
});

export default styles;
