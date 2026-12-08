import { lazy, Suspense } from "react";
import { HashRouter, Routes, Route, Link } from "react-router-dom";
import Header from "./components/Header";
import PwaStatus from "./components/PwaStatus";
import Home from "./pages/Home";
const SearchPage = lazy(() => import("./pages/Search"));
const Estimator = lazy(() => import("./pages/Estimator"));
const Settings = lazy(() => import("./pages/Settings"));
const About = lazy(() => import("./pages/About"));
const SmartTools = lazy(() => import("./pages/SmartTools"));
const Releases = lazy(() => import("./pages/Releases"));
const MovieDetails = lazy(() => import("./pages/MovieDetails"));
const SeriesDetails = lazy(() => import("./pages/SeriesDetails"));
const Watchlist = lazy(() => import("./pages/Watchlist"));
const Collections = lazy(() => import("./pages/Collections"));
const CalendarPage = lazy(() => import("./pages/Calendar"));
import { useT } from "./hooks/useT";
import "./styles/global.css";
function Shell(){const t=useT();return <><a className="skip-link" href="#main" onClick={e => { e.preventDefault(); document.getElementById("main")?.focus(); }}>{t("layout.skip")}</a><Header/><PwaStatus/><div id="main" tabIndex={-1}><Suspense fallback={<div className="boot-loading" role="status">{t("common.loading")}</div>}><Routes><Route path="/" element={<Home/>}/><Route path="/search" element={<SearchPage/>}/><Route path="/releases" element={<Releases/>}/><Route path="/calendar" element={<CalendarPage/>}/><Route path="/watchlist" element={<Watchlist/>}/><Route path="/collections" element={<Collections/>}/><Route path="/movie/:id" element={<MovieDetails/>}/><Route path="/title/movie/:id" element={<MovieDetails/>}/><Route path="/title/tv/:id" element={<SeriesDetails/>}/><Route path="/estimator" element={<Estimator/>}/><Route path="/settings" element={<Settings/>}/><Route path="/about" element={<About/>}/><Route path="/smart-tools" element={<SmartTools/>}/><Route path="*" element={<main className="content-page"><h1>{t("layout.notFound")}</h1><Link to="/">{t("layout.backHome")}</Link></main>}/></Routes></Suspense></div><footer className="footer"><Link className="brand" to="/"><span className="brand-icon">S</span>Stream<span className="accent">Wise</span></Link><span>{t("layout.tagline")}</span><div><Link to="/search">{t("nav.search")}</Link><Link to="/releases">{t("nav.releases")}</Link><Link to="/calendar">{t("nav.calendar")}</Link><Link to="/smart-tools">{t("nav.tools")}</Link><Link to="/estimator">{t("nav.estimator")}</Link><Link to="/about">{t("layout.privacyAbout")}</Link><Link to="/settings">{t("nav.settings")}</Link></div><small>© {new Date().getFullYear()} StreamWise · {t("layout.independent")}</small></footer></>}
export default function App(){return <HashRouter><Shell/></HashRouter>}
