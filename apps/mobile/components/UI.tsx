import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, type TextInputProps, type ViewStyle } from "react-native";
import { useNavigation } from "expo-router";
import { useLibrary } from "../lib/library";

export const palette = {
  dark: { bg: "#0b1020", panel: "#121a2e", panel2: "#18223a", line: "#283450", text: "#e8ecf7", muted: "#9aa8c4", accent: "#9a8cff", onAccent: "#0b1020", teal: "#65d8cf", danger: "#ff8a8a" },
  light: { bg: "#f6f7fb", panel: "#ffffff", panel2: "#eef1f9", line: "#dce2ee", text: "#172036", muted: "#566179", accent: "#5a4bd0", onAccent: "#ffffff", teal: "#087f78", danger: "#b3261e" },
};
export type Colors = typeof palette.dark;
export function useColors(): Colors { const { dark } = useLibrary(); return dark ? palette.dark : palette.light; }
function useStyles() {
  const c = useColors();
  return useMemo(() => StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg }, content: { padding: 16, paddingBottom: 40, gap: 12 },
    h1: { fontSize: 28, fontWeight: "800", color: c.text }, h2: { fontSize: 18, fontWeight: "700", color: c.text }, h3: { fontSize: 15, fontWeight: "700", color: c.text },
    label: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, color: c.teal }, muted: { fontSize: 13, lineHeight: 19, color: c.muted }, body: { fontSize: 14, lineHeight: 21, color: c.text },
    panel: { backgroundColor: c.panel, borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 14, gap: 8 },
    btn: { minHeight: 44, paddingHorizontal: 16, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: c.accent },
    btnSecondary: { backgroundColor: c.panel2, borderWidth: 1, borderColor: c.line }, btnDanger: { backgroundColor: "transparent", borderWidth: 1, borderColor: c.danger },
    btnText: { fontSize: 14, fontWeight: "700", color: c.onAccent }, btnTextAlt: { color: c.text }, btnTextDanger: { color: c.danger },
    chip: { minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.panel2, justifyContent: "center" },
    chipOn: { backgroundColor: c.accent, borderColor: c.accent }, chipText: { fontSize: 13, color: c.text, fontWeight: "600" }, chipTextOn: { color: c.onAccent },
    input: { minHeight: 44, borderWidth: 1, borderColor: c.line, backgroundColor: c.panel2, color: c.text, borderRadius: 11, paddingHorizontal: 12, fontSize: 15 },
    row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }, notice: { borderWidth: 1, borderColor: c.line, backgroundColor: c.panel2, borderRadius: 12, padding: 12 },
    error: { color: c.danger, fontSize: 13 },
  }), [c]);
}
export const useUI = () => { const s = useStyles(); const c = useColors(); return { s, c }; };

function useIsFocused() {
  const nav = useNavigation(); const [f, setF] = React.useState(() => nav.isFocused());
  React.useEffect(() => { const a = nav.addListener("focus", () => setF(true)); const b = nav.addListener("blur", () => setF(false)); setF(nav.isFocused()); return () => { a(); b(); }; }, [nav]);
  return f;
}
/** Inactive tab screens stay mounted by the navigator; render nothing for them so hidden controls are never reachable by keyboard or screen readers. */
export const Screen = ({ children }: { children: React.ReactNode }) => { const { s } = useUI(); const focused = useIsFocused(); if (!focused) return null; return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>; };
export const H1 = ({ children }: { children: React.ReactNode }) => { const { s } = useUI(); return <Text accessibilityRole="header" style={s.h1}>{children}</Text>; };
export const H2 = ({ children }: { children: React.ReactNode }) => { const { s } = useUI(); return <Text accessibilityRole="header" style={s.h2}>{children}</Text>; };
export const Label = ({ children }: { children: React.ReactNode }) => { const { s } = useUI(); return <Text style={s.label}>{children}</Text>; };
export const Muted = ({ children, style }: { children: React.ReactNode; style?: object }) => { const { s } = useUI(); return <Text style={[s.muted, style]}>{children}</Text>; };
export const Body = ({ children }: { children: React.ReactNode }) => { const { s } = useUI(); return <Text style={s.body}>{children}</Text>; };
export const Panel = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => { const { s } = useUI(); return <View style={[s.panel, style]}>{children}</View>; };
export const Row = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => { const { s } = useUI(); return <View style={[s.row, style]}>{children}</View>; };
export function Btn({ title, onPress, variant = "primary", disabled, label }: { title: string; onPress: () => void; variant?: "primary" | "secondary" | "danger"; disabled?: boolean; label?: string }) {
  const { s } = useUI();
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, variant === "secondary" && s.btnSecondary, variant === "danger" && s.btnDanger, disabled && { opacity: 0.45 }]}>
    <Text style={[s.btnText, variant === "secondary" && s.btnTextAlt, variant === "danger" && s.btnTextDanger]}>{title}</Text></TouchableOpacity>;
}
export function Chip({ title, on, onPress, label }: { title: string; on?: boolean; onPress: () => void; label?: string }) {
  const { s } = useUI();
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.chip, on && s.chipOn]}><Text style={[s.chipText, on && s.chipTextOn]}>{title}</Text></TouchableOpacity>;
}
export function Field(props: TextInputProps & { label: string }) {
  const { s, c } = useUI(); const { label, ...rest } = props;
  return <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} style={s.input} {...rest} />;
}
export function Notice({ children, error }: { children: React.ReactNode; error?: boolean }) { const { s } = useUI(); return <View accessibilityRole={error ? "alert" : undefined} style={s.notice}><Text style={error ? s.error : s.muted}>{children}</Text></View>; }
export function ErrorText({ children }: { children: React.ReactNode }) { const { s } = useUI(); return <Text accessibilityRole="alert" style={s.error}>{children}</Text>; }
