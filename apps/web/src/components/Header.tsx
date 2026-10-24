import { Link, NavLink } from "react-router-dom";
import { Clapperboard, Calculator, Settings, Sparkles, CalendarDays } from "lucide-react";
export default function Header() {
  return <header className="topbar"><Link className="brand" to="/"><span className="brand-icon"><Clapperboard size={22}/></span><span>Stream<span className="accent">Wise</span></span></Link><nav aria-label="Main navigation"><NavLink to="/">Discover</NavLink><NavLink to="/releases"><CalendarDays size={16}/> New releases</NavLink><NavLink to="/smart-tools"><Sparkles size={16}/> Smart tools</NavLink><NavLink to="/estimator"><Calculator size={16}/> Data estimator</NavLink><NavLink to="/settings"><Settings size={16}/> Settings</NavLink></nav></header>;
}
