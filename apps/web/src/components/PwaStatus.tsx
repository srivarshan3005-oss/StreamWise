import { WifiOff, Download, RefreshCw, X } from "lucide-react";
import { applyUpdate, dismiss, promptInstall, usePwa } from "../pwa";
import { useT } from "../hooks/useT";
/** Offline banner, update prompt, install prompt and iOS install hint. Banners never block the app. */
export default function PwaStatus() {
  const t = useT(); const p = usePwa();
  return <div className="pwa-status" aria-live="polite">
    {!p.online && <div className="pwa-banner offline" role="status"><WifiOff size={16} /><span><strong>{t("pwa.offline")}</strong> — {t("pwa.offlineHint")}</span></div>}
    {p.updateReady && <div className="pwa-banner" role="status"><RefreshCw size={16} /><span>{t("pwa.update")}</span><button type="button" className="button small" onClick={applyUpdate}>{t("pwa.updateBtn")}</button></div>}
    {p.offlineReady && <div className="pwa-banner" role="status"><span>{t("pwa.offlineReady")}</span><button type="button" className="icon-action" aria-label={t("pwa.dismiss")} onClick={() => dismiss("offlineReady")}><X size={14} /></button></div>}
    {p.canInstall && <div className="pwa-banner" role="status"><Download size={16} /><span>{t("pwa.install")}</span><button type="button" className="button small" onClick={() => void promptInstall()}>{t("pwa.installBtn")}</button><button type="button" className="icon-action" aria-label={t("pwa.dismiss")} onClick={() => dismiss("canInstall")}><X size={14} /></button></div>}
    {p.iosHint && <div className="pwa-banner" role="status"><span>{t("pwa.ios")}</span><button type="button" className="icon-action" aria-label={t("pwa.dismiss")} onClick={() => dismiss("iosHint")}><X size={14} /></button></div>}
  </div>;
}
