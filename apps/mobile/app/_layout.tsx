import React from "react";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { LibraryProvider, useLibrary } from "../lib/library";
import { useColors } from "../components/UI";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
const icon = (name: IconName) => ({ color, size }: { color: string; size: number }) => <Ionicons name={name} color={color} size={size} />;

function TabsLayout() {
  const { t, dark } = useLibrary(); const c = useColors();
  const hidden = { href: null } as const;
  return <>
    <StatusBar style={dark ? "light" : "dark"} />
    <Tabs screenOptions={{ headerStyle: { backgroundColor: c.panel }, headerTintColor: c.text, headerTitleStyle: { fontWeight: "700" }, sceneStyle: { backgroundColor: c.bg },
      tabBarStyle: { backgroundColor: c.panel, borderTopColor: c.line }, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted, tabBarLabelStyle: { fontSize: 11 } }}>
      <Tabs.Screen name="index" options={{ title: t("nav.home"), tabBarIcon: icon("home-outline"), tabBarButtonTestID: "tab-home" }} />
      <Tabs.Screen name="search" options={{ title: t("nav.search"), tabBarIcon: icon("search-outline"), tabBarButtonTestID: "tab-search" }} />
      <Tabs.Screen name="watchlist" options={{ title: t("nav.watchlist"), tabBarIcon: icon("bookmark-outline"), tabBarButtonTestID: "tab-watchlist" }} />
      <Tabs.Screen name="collections" options={{ title: t("nav.collections"), tabBarIcon: icon("albums-outline"), tabBarButtonTestID: "tab-collections" }} />
      <Tabs.Screen name="calendar" options={{ title: t("nav.calendar"), tabBarIcon: icon("calendar-outline"), tabBarButtonTestID: "tab-calendar" }} />
      <Tabs.Screen name="settings" options={{ title: t("nav.settings"), tabBarIcon: icon("settings-outline"), tabBarButtonTestID: "tab-settings" }} />
      <Tabs.Screen name="tools" options={{ ...hidden, title: t("nav.tools") }} />
      <Tabs.Screen name="releases" options={{ ...hidden, title: t("nav.releases") }} />
      <Tabs.Screen name="estimator" options={{ ...hidden, title: t("nav.estimator") }} />
      <Tabs.Screen name="about" options={{ ...hidden, title: t("nav.about") }} />
      <Tabs.Screen name="title/[kind]/[id]" options={{ ...hidden, title: "" }} />
    </Tabs>
  </>;
}
export default function Layout() { return <LibraryProvider><TabsLayout /></LibraryProvider>; }
