import { Alert, Platform } from "react-native";
/** Cross-platform confirmation (Alert.alert has no buttons on react-native-web). */
export function confirmAction(title: string, message: string, okLabel: string, cancelLabel: string, onOk: () => void, destructive = true) {
  if (Platform.OS === "web") { if (typeof window !== "undefined" && window.confirm(`${title}\n\n${message}`)) onOk(); return; }
  Alert.alert(title, message, [{ text: cancelLabel, style: "cancel" }, { text: okLabel, style: destructive ? "destructive" : "default", onPress: onOk }]);
}
