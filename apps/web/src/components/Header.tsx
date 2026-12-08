import { Link, NavLink } from "react-router-dom";
import { useT } from "../hooks/useT";
import type { TKey } from "@streamwise/shared";
import { Search, Bookmark, CalendarDays, Clapperboard, Compass, FolderOpen, Settings, Sparkles } from "lucide-react";
const links: Array<{ to: string; label: TKey; icon: typeof Bookmark; end?: boolean }> = [
  { to: "/", label: "nav.home", icon: Compass, end: true },
  { to: "/search", label: "nav.search", icon: Search },
  { to: "/releases", label: "nav.releases", icon: Clapperboard },
  { to: "/calendar", label: "nav.calendar", icon: CalendarDays },
  { to: "/watchlist", label: "nav.watchlist", icon: Bookmark },
  { to: "/collections", label: "nav.collections", icon: FolderOpen },
  { to: "/smart-tools", label: "nav.tools", icon: Sparkles },
  { to: "/settings", label: "nav.settings", icon: Settings },
];
export default function Header() {
  const t = useT();
  return <>
    <header className="topbar glass-bar"><Link className="brand" to="/"><span className="brand-icon"><Clapperboard size={22}/></span><span>Stream<span className="accent">Wise</span></span></Link>
      <nav aria-label={t("layout.nav")} className="desktop-nav">{links.map(l => <NavLink key={l.to} to={l.to} end={l.end}><l.icon size={16}/> {t(l.label)}</NavLink>)}</nav></header>
    <nav aria-label={t("layout.navMobile")} className="bottom-nav glass-bar">{[links[0], links[1], links[4], links[5], links[7]].map(l => <NavLink key={l.to} to={l.to} end={l.end}><l.icon size={20}/><span>{t(l.label)}</span></NavLink>)}</nav>
  </>;
}
