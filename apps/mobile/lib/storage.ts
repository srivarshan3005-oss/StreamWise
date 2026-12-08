import AsyncStorage from "@react-native-async-storage/async-storage";
/** Native (Android/iOS) storage: React Native AsyncStorage. */
export const storage = { getItem: (k: string) => AsyncStorage.getItem(k), setItem: (k: string, v: string) => AsyncStorage.setItem(k, v), removeItem: (k: string) => AsyncStorage.removeItem(k) };
