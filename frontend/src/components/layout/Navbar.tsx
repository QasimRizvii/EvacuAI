import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { EvacuLogo } from './EvacuLogo';
import { useTheme } from '../../context/ThemeContext';
import { useEvacu } from '../../context/EvacuContext';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: '3D Demo', to: '/demo' },
  { label: 'Solutions', to: '/#solutions' },
  { label: 'Pricing', to: '/#pricing' },
  { label: 'About', to: '/#about' },
  { label: 'Contact', to: '/#contact' },
];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { building, activeHazards, backendStatus } = useEvacu();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [buildingMenuOpen, setBuildingMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (to: string, e: React.MouseEvent) => {
    if (to.startsWith('/#')) {
      e.preventDefault();
      const id = to.slice(2);
      setMobileOpen(false);
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-[#edf2f7]/90 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-[#050911]/85">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Logo */}
        <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <EvacuLogo size={36} />
        </Link>

        {/* Center: Clean single-row navigation matching screenshot */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isHash = item.to.startsWith('/#');
            if (isHash) {
              return (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={(e) => handleNavClick(item.to, e)}
                  className="rounded-lg px-3 py-2 text-[13.5px] font-medium text-slate-700 transition-colors hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {item.label}
                </a>
              );
            }
            return (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `relative rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
                    isActive
                      ? 'font-semibold text-slate-950 dark:text-white after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2px] after:rounded-full after:bg-slate-900 dark:after:bg-brand-emerald'
                      : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Right: Select Building Pill + Theme Toggle + Launch 3D Demo */}
        <div className="flex items-center gap-2.5">
          {/* Select Building Search Pill */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setBuildingMenuOpen((o) => !o)}
              className="inline-flex h-10 w-[195px] items-center justify-between gap-2 rounded-full border border-slate-200/90 bg-white px-3.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-brand-emerald/60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">Select Building</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </button>

            {buildingMenuOpen && (
              <div
                className="glass-panel absolute right-0 mt-2 w-64 p-2 text-left"
                onMouseLeave={() => setBuildingMenuOpen(false)}
              >
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Registered Buildings
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBuildingMenuOpen(false);
                    navigate('/demo');
                  }}
                  className="flex w-full items-start justify-between rounded-xl bg-emerald-500/10 px-2.5 py-2 text-left transition hover:bg-emerald-500/15"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {building.shortName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      6 levels (B1–R) · Interactive 3D
                    </div>
                  </div>
                  <span className="rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-500">
                    {activeHazards.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBuildingMenuOpen(false);
                    navigate('/buildings');
                  }}
                  className="mt-1 flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  <span>
                    {backendStatus.connected
                      ? `Live API (${backendStatus.buildingsCount} buildings)`
                      : 'Browse All Buildings'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBuildingMenuOpen(false);
                    navigate('/owner');
                  }}
                  className="mt-1 flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-brand-emeraldDark transition hover:bg-emerald-500/10 dark:text-brand-emerald"
                >
                  <span>Owner Portal (Upload Plans)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm transition hover:border-brand-emerald/60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4 fill-slate-800" />
            )}
          </button>

          {/* Primary CTA Pill */}
          <Link
            to="/demo"
            className="hidden h-10 items-center gap-1.5 rounded-full bg-brand-emerald px-5 text-sm font-bold text-slate-950 shadow-emerald-glow transition hover:bg-brand-emeraldGlow sm:inline-flex"
          >
            <span>Launch 3D Demo</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-800 lg:hidden dark:border-white/15 dark:bg-white/5 dark:text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden dark:border-white/10 dark:bg-[#070d18]">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isHash = item.to.startsWith('/#');
              return isHash ? (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={(e) => handleNavClick(item.to, e)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-emerald-500/15 text-brand-emeraldDark dark:text-brand-emerald'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}
            <NavLink
              to="/buildings"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Public Building Search
            </NavLink>
            <NavLink
              to="/owner"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-brand-emeraldDark hover:bg-emerald-500/10 dark:text-brand-emerald"
            >
              Owner Portal (Upload Plans)
            </NavLink>
            <NavLink
              to="/navigate"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Live Navigation
            </NavLink>
            <NavLink
              to="/routes"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Route Comparison
            </NavLink>
            <NavLink
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            >
              Command Dashboard
            </NavLink>
          </nav>
          <div className="mt-4">
            <Link
              to="/demo"
              onClick={() => setMobileOpen(false)}
              className="btn-emerald w-full py-2.5 text-sm"
            >
              Launch 3D Demo <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
