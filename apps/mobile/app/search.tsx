import React, { useState, useEffect } from "react";
import { ScrollView, View, Text, TextInput, TouchableOpacity, Linking, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { apiSearch } from "../services/api";
import { buildFallbackSearchResponse, type SearchResult } from "@streamwise/shared";
import { Button, Panel, Label, styles, colors } from "../components/UI";

type SearchType = "all" | "video" | "movie" | "song" | "trailer";
type SearchLanguage = "all" | "ta" | "en";

export default function Search() {
  const params = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(params.q || "");
  const [type, setType] = useState<SearchType>("all");
  const [language, setLanguage] = useState<SearchLanguage>("all");
  const [items, setItems] = useState<SearchResult[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run(query = q, contentType = type, languageFilter = language) {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiSearch(query.trim(), contentType, languageFilter);
      setItems(data.results);
      setWarnings(data.warnings);
    } catch (cause) {
      const fallback = buildFallbackSearchResponse(query.trim(), contentType, languageFilter);
      setItems(fallback.results);
      setWarnings([...fallback.warnings, `StreamWise API is unavailable${cause instanceof Error ? `: ${cause.message}` : ""}. Showing public search links instead.`]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (params.q) {
      setQ(params.q);
      void run(params.q, type, language);
    }
    // Query-driven initial search; manual filter changes are applied when Search is tapped.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.q]);

  return <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled">
    <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => void run()} placeholder="Try GOAT Tamil movie" placeholderTextColor={colors.muted} style={styles.input} returnKeyType="search" />
    <Button title="Search" onPress={() => void run()} />
    <View style={{ height: 14 }} />
    <Label>CONTENT TYPE</Label>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
      {(["all", "video", "movie", "song", "trailer"] as SearchType[]).map((value) => <TouchableOpacity key={value} onPress={() => setType(value)} style={{ padding: 9, borderRadius: 8, backgroundColor: type === value ? "#7061e9" : colors.panel, borderWidth: 1, borderColor: colors.line }}><Text style={{ color: colors.text, fontSize: 12 }}>{value}</Text></TouchableOpacity>)}
    </View>
    <Label>LANGUAGE</Label>
    <View style={{ flexDirection: "row", gap: 7, marginBottom: 14 }}>
      {(["all", "ta", "en"] as SearchLanguage[]).map((value) => <TouchableOpacity key={value} onPress={() => setLanguage(value)} style={{ padding: 9, borderRadius: 8, backgroundColor: language === value ? "#7061e9" : colors.panel, borderWidth: 1, borderColor: colors.line }}><Text style={{ color: colors.text, fontSize: 12 }}>{value === "all" ? "All" : value === "ta" ? "Tamil" : "English"}</Text></TouchableOpacity>)}
    </View>
    {loading && <ActivityIndicator color={colors.teal} size="large" />}
    {error !== "" && <Panel><Text style={{ color: "#fda4af" }}>{error}</Text></Panel>}
    {warnings.map((warning) => <Panel key={warning}><Text style={styles.muted}>{warning}</Text></Panel>)}
    {!loading && !error && items.length === 0 && <Panel><Text style={styles.heading}>No results yet</Text><Text style={styles.muted}>Try a different spelling. Public search links can still work when the StreamWise API is offline.</Text></Panel>}
    {items.map((item) => <Panel key={`${item.source}:${item.id}`}>
      <Label>{item.type.toUpperCase()} · {item.source}</Label>
      <Text style={styles.heading}>{item.title}</Text>
      <Text style={styles.muted}>{item.description || "No description provided."}</Text>
      <View style={{ height: 12 }} />
      <Button title={item.source === "YouTube search link" ? "Find videos ↗" : item.source === "TMDB catalogue link" ? "Search catalogue ↗" : item.source === "Web search link" ? "Search the web ↗" : "Open source ↗"} onPress={() => Linking.openURL(item.url).catch(() => setError("Could not open this link."))} />
      {item.detailsPath && <><View style={{ height: 7 }} /><Button secondary title="Full movie details" onPress={() => router.push(`/movie/${item.id}` as never)} /></>}
      {item.watchOptionsUrl && <><View style={{ height: 7 }} /><Button secondary title="Watch options" onPress={() => Linking.openURL(item.watchOptionsUrl!).catch(() => setError("Could not open watch options."))} /></>}
      {item.trailerSearchUrl && <><View style={{ height: 7 }} /><Button secondary title="Find trailer" onPress={() => Linking.openURL(item.trailerSearchUrl!).catch(() => setError("Could not open trailer search."))} /></>}
    </Panel>)}
  </ScrollView>;
}
