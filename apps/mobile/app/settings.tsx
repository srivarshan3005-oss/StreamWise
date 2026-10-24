import React, { useState, useEffect } from "react";
import { ScrollView, Text, Switch, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLowData, setLowData } from "../services/api";
import { Button, Panel, Label, styles, colors } from "../components/UI";

export default function Settings() {
  const [low, setLow] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => { getLowData().then(setLow).catch(() => {}); }, []);

  function clearLocalPreferences() {
    Alert.alert("Clear local preferences?", "This removes the data-saver preference saved by StreamWise on this device. It does not delete files outside the app or data already sent to external providers.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => {
        AsyncStorage.removeItem("lowData").then(() => {
          setLow(false);
          setNotice("StreamWise local preferences were cleared on this device.");
        }).catch(() => setNotice("Could not clear local preferences. Try again."));
      } },
    ]);
  }

  return <ScrollView style={styles.screen}>
    <Label>PREFERENCES</Label>
    <Text style={styles.title}>Settings</Text>
    <Panel><Text style={styles.heading}>Data-saver mode</Text><Text style={styles.muted}>Save the preference locally on this device.</Text><Switch value={low} onValueChange={value => { setLow(value); setLowData(value).catch(() => {}); }} trackColor={{ true: "#7061e9", false: colors.line }} /></Panel>
    <Panel><Text style={styles.heading}>Privacy</Text><Text style={styles.muted}>No account is required. Search queries are sent to the configured API. Opening an external search link sends the query to that provider. This app does not host movie files.</Text></Panel>
    <Panel><Text style={styles.heading}>Clear local data</Text><Text style={styles.muted}>Remove the data-saver preference saved by StreamWise on this device.</Text><Button title="Clear local preferences" secondary onPress={clearLocalPreferences} /></Panel>
    {notice !== "" && <Panel><Text style={styles.muted}>{notice}</Text></Panel>}
  </ScrollView>;
}
