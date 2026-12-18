import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { EvacuLogo } from './EvacuLogo';
import { useTheme } from '../../context/ThemeContext';
import { useEvacu } from '../../context/EvacuContext';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Buildings', to: '/buildings' },
  { label: 'Live Demo', to: '/navigate' },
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
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-[#050911]/80">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <EvacuLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isHash = item.to.startsWith('/#');
            if (isHash) {
              return (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={(e) => handleNavClick(item.to, e)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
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
                  `relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-slate-950 dark:text-white after:absolute after:bottom-0 after:left-3 after:right-3 after:h-0.5 after:rounded-full after:bg-brand-emerald'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Compact tablet/laptop nav */}
        <nav className="hidden items-center gap-1 lg:flex xl:hidden" aria-label="Compact navigation">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const isHash = item.to.startsWith('/#');
            return isHash ? (
              <a
                key={item.label}
                href={item.to}
                onClick={(e) => handleNavClick(item.to, e)}
                className="rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                {item.label}
              </a>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-lg px-2.5 py-2 text-sm font-medium ${
                    isActive
                      ? 'text-brand-emeraldDark dark:text-brand-emerald'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Building selector dropdown */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setBuildingMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100/80 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-brand-emerald/50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              <Building2 className="h-3.5 w-3.5 text-brand-emeraldDark dark:text-brand-emerald" />
              <span className="max-w-[140px] truncate">{building.shortName}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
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
                      6 levels (B1–R) · Simulated Twin
                    </div>
                  </div>
                  <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-500">
                    {activeHazards.length} alerts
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
                      ? `Backend API (${backendStatus.buildingsCount} buildings)`
                      : 'View Buildings Directory'}
                  </span>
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
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-700 transition hover:border-brand-emerald/60 hover:text-slate-950 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Primary CTA */}
          <Link
            to="/demo"
            className="hidden items-center gap-1.5 rounded-full bg-brand-emerald px-4 py-2 text-sm font-bold text-slate-950 shadow-emerald-glow transition hover:bg-brand-emeraldGlow sm:inline-flex"
          >
            <span>Launch 3D Demo</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 lg:hidden dark:border-white/15 dark:bg-white/5 dark:text-white"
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
          <div className="mt-4 flex gap-2">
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

