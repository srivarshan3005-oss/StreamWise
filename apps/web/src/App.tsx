import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Header from "./components/Header";
import Home from "./pages/Home";
import SearchPage from "./pages/Search";
import Estimator from "./pages/Estimator";
import Settings from "./pages/Settings";
import About from "./pages/About";
import SmartTools from "./pages/SmartTools";
import Releases from "./pages/Releases";
import MovieDetails from "./pages/MovieDetails";
import "./styles/global.css";
function Shell(){useEffect(()=>{const low=localStorage.getItem("sw-low-data")==="true";document.documentElement.dataset.lowData=String(low);document.documentElement.dataset.theme=localStorage.getItem("sw-dark")==="false"?"light":"dark";},[]);return <><Header/><Routes><Route path="/" element={<Home/>}/><Route path="/search" element={<SearchPage/>}/><Route path="/releases" element={<Releases/>}/><Route path="/movie/:id" element={<MovieDetails/>}/><Route path="/estimator" element={<Estimator/>}/><Route path="/settings" element={<Settings/>}/><Route path="/about" element={<About/>}/><Route path="/smart-tools" element={<SmartTools/>}/><Route path="*" element={<main className="content-page"><h1>Page not found</h1><Link to="/">Back to home</Link></main>}/></Routes><footer className="footer"><Link className="brand" to="/"><span className="brand-icon">S</span>Stream<span className="accent">Wise</span></Link><span>Find it. Check it. Watch it officially.</span><div><Link to="/smart-tools">Smart tools</Link><Link to="/about">Privacy & About</Link><Link to="/settings">Settings</Link></div><small>© {new Date().getFullYear()} StreamWise · Independent discovery tool</small></footer></>}
export default function App(){return <BrowserRouter><Shell/></BrowserRouter>}
