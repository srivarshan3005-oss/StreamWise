import { useState } from "react";
import { Wifi, Moon, ShieldCheck, Trash2 } from "lucide-react";

export default function Settings() {
  const [notice, setNotice] = useState("");
  const [low, setLow] = useState(localStorage.getItem("sw-low-data") === "true");
  const [dark, setDark] = useState(localStorage.getItem("sw-dark") !== "false");

  function setData(value: boolean) {
    setLow(value);
    localStorage.setItem("sw-low-data", String(value));
    document.documentElement.dataset.lowData = String(value);
  }
  function setTheme(value: boolean) {
    setDark(value);
    localStorage.setItem("sw-dark", String(value));
    document.documentElement.dataset.theme = value ? "dark" : "light";
  }
  function clearLocalData() {
    if (!window.confirm("Clear StreamWise local preferences, watchlist and group picks from this browser? This cannot be undone.")) return;
    ["sw-low-data", "sw-dark", "sw-smart-library-v1", "sw-party-picks-v1"].forEach((key) => localStorage.removeItem(key));
    setLow(false);
    setDark(true);
    document.documentElement.dataset.lowData = "false";
    document.documentElement.dataset.theme = "dark";
    setNotice("Local StreamWise preferences, watchlist and group picks were cleared from this browser. Exported backup files were not changed.");
  }

  return <main className="content-page">
    <div className="page-intro"><p className="eyebrow">YOUR EXPERIENCE</p><h1>Settings</h1><p>Make StreamWise work the way you prefer.</p></div>
    <div className="settings-list">
      <div className="setting-row"><span className="setting-icon"><Wifi /></span><div><strong>Data-saver mode</strong><p>Use compact result cards and limit image loading.</p></div><button role="switch" aria-checked={low} className={`toggle ${low ? "on" : ""}`} onClick={() => setData(!low)}><span /></button></div>
      <div className="setting-row"><span className="setting-icon"><Moon /></span><div><strong>Dark theme</strong><p>Choose a darker interface for comfortable viewing.</p></div><button role="switch" aria-checked={dark} className={`toggle ${dark ? "on" : ""}`} onClick={() => setTheme(!dark)}><span /></button></div>
      <div className="setting-row"><span className="setting-icon"><ShieldCheck /></span><div><strong>Privacy first</strong><p>No account is required. Preferences and the watchlist stay in this browser's local storage. Search terms are sent to the configured backend and may be sent to the selected search provider when you open an external link.</p></div></div>
      <div className="setting-row"><span className="setting-icon"><Trash2 /></span><div><strong>Clear local data</strong><p>Remove this browser's saved watchlist, group picks, theme and data-saver preferences. This does not delete backup files you downloaded.</p><button className="button small secondary-button" type="button" onClick={clearLocalData}>Clear local data</button></div></div>
    </div>
    {notice && <div className="notice" role="status">{notice}</div>}
    <p className="fine-print">Search provider availability depends on server configuration. Do not enter private or sensitive information in search. Local data clearing cannot delete data already sent to external providers.</p>
  </main>;
}
