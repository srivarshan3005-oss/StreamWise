import { Linking } from "react-native";
import { safeExternalHref } from "@streamwise/shared";
/** Opens only allow-listed https links (see shared safeExternalHref). Returns false when the link is refused or cannot be opened. */
export async function openSafe(url: unknown): Promise<boolean> {
  const href = safeExternalHref(url); if (!href) return false;
  try { await Linking.openURL(href); return true; } catch { return false; }
}
